import { shaderUniforms, type ShaderRecipe } from "./catalog.js";
import { shaderSource } from "./source.js";

export type ShaderRenderOptions = {
  recipe: ShaderRecipe;
  animated: boolean;
  quality: number;
  output: number;
  compare: number;
};
export type ShaderHandle = {
  update: (options: ShaderRenderOptions) => void;
  png: (width: number) => Promise<Blob>;
  dispose: () => void;
};

type GpuSetup = {
  device: GPUDevice;
  context: GPUCanvasContext;
  format: GPUTextureFormat;
  module: GPUShaderModule;
  uniformBuffer: GPUBuffer;
  pipelines: Map<GPUTextureFormat, { pipeline: GPURenderPipeline; bind: GPUBindGroup }>;
};

async function ensurePipeline(
  gpu: Pick<GpuSetup, "device" | "module" | "uniformBuffer" | "pipelines">,
  target: GPUTextureFormat,
) {
  const existing = gpu.pipelines.get(target);
  if (existing) return existing;
  const pipeline = await gpu.device.createRenderPipelineAsync({
    layout: "auto",
    vertex: { module: gpu.module, entryPoint: "vs_main" },
    fragment: { module: gpu.module, entryPoint: "fs_main", targets: [{ format: target }] },
    primitive: { topology: "triangle-list" },
  });
  const bind = gpu.device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer: gpu.uniformBuffer } }],
  });
  const entry = { pipeline, bind };
  gpu.pipelines.set(target, entry);
  return entry;
}

const lossMessage = (info: GPUDeviceLostInfo): string =>
  `GPU connection lost: ${info.message || "showing the preset snapshot."}`;

async function setupGpu(canvas: HTMLCanvasElement, signal: AbortSignal, aborted: () => boolean): Promise<GpuSetup> {
  if (!navigator.gpu) throw new Error("WebGPU unavailable. Showing the preset snapshot.");
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: "low-power" });
  if (!adapter) throw new Error("No GPU adapter. Showing the preset snapshot.");
  const device = await adapter.requestDevice();
  const context = canvas.getContext("webgpu");
  try {
    if (signal.aborted) throw new Error("Shader mount cancelled.");
    if (!context) throw new Error("GPU canvas unavailable. Showing the preset snapshot.");
    const format = navigator.gpu.getPreferredCanvasFormat();
    context.configure({ device, format, alphaMode: "opaque" });
    const uniformBuffer = device.createBuffer({ size: 256, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const module = device.createShaderModule({ code: shaderSource });
    const info = await module.getCompilationInfo();
    const errors = info.messages.filter((message) => message.type === "error");
    if (errors.length)
      throw new Error(errors.map((message) => `Line ${message.lineNum}: ${message.message}`).join("\n"));
    const pipelines = new Map<GPUTextureFormat, { pipeline: GPURenderPipeline; bind: GPUBindGroup }>();
    if (signal.aborted) throw new Error("Shader mount cancelled.");
    await ensurePipeline({ device, module, uniformBuffer, pipelines }, format);
    const lost = await Promise.race([device.lost, Promise.resolve(undefined)]);
    if (lost) throw new Error(lossMessage(lost));
    if (signal.aborted || aborted()) throw new Error("Shader mount cancelled.");
    return { device, context, format, module, uniformBuffer, pipelines };
  } catch (error) {
    device.destroy();
    throw error;
  }
}

type RenderPass = { compare: number; readback?: { buffer: GPUBuffer; stride: number } };
type RenderTarget = { width: number; height: number; texture: GPUTexture; format: GPUTextureFormat };
type RenderState = {
  gpu: GpuSetup;
  options: () => ShaderRenderOptions;
  activeTime: () => number;
  disposed: () => boolean;
};

function renderGpu(
  { gpu, options, activeTime, disposed }: RenderState,
  { width, height, texture, format }: RenderTarget,
  { compare, readback }: RenderPass,
) {
  if (disposed()) throw new Error("Shader renderer is unavailable.");
  const { device, uniformBuffer, pipelines } = gpu;
  device.queue.writeBuffer(
    uniformBuffer,
    0,
    shaderUniforms({ ...options().recipe, time: activeTime() }, width, height, options().output, compare),
  );
  const encoder = device.createCommandEncoder();
  const pass = encoder.beginRenderPass({
    colorAttachments: [{ view: texture.createView(), loadOp: "clear", storeOp: "store", clearValue: [0, 0, 0, 1] }],
  });
  const entry = pipelines.get(format);
  if (!entry) throw new Error("Shader pipeline is missing.");
  pass.setPipeline(entry.pipeline);
  pass.setBindGroup(0, entry.bind);
  pass.draw(3);
  pass.end();
  if (readback)
    encoder.copyTextureToBuffer(
      { texture },
      { buffer: readback.buffer, bytesPerRow: readback.stride, rowsPerImage: height },
      [width, height],
    );
  device.queue.submit([encoder.finish()]);
}

function resizeTarget(device: GPUDevice, canvas: HTMLCanvasElement, quality: number, schedule: () => void) {
  const rect = canvas.getBoundingClientRect();
  const ratio = Math.min(devicePixelRatio || 1, 1.5) * Math.max(0.25, Math.min(1, quality));
  const limit = device.limits.maxTextureDimension2D;
  const width = Math.max(1, Math.min(limit, Math.round(rect.width * ratio)));
  const height = Math.max(1, Math.min(limit, Math.round(rect.height * ratio)));
  // why: assigning a canvas size clears the canvas, even when the size is the same.
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  schedule();
}

async function exportPng(
  device: GPUDevice,
  canvas: HTMLCanvasElement,
  draw: (width: number, height: number, target: GPUTexture, pass: RenderPass) => void,
  requestedWidth: number,
): Promise<Blob> {
  const width = Math.round(
    Math.max(
      64,
      Math.min(4096, Number.isFinite(requestedWidth) ? requestedWidth : 2048, device.limits.maxTextureDimension2D),
    ),
  );
  const rect = canvas.getBoundingClientRect();
  const aspect = rect.width > 0 ? rect.height / rect.width : canvas.height / canvas.width;
  const height = Math.max(1, Math.round(width * aspect));
  if (height > device.limits.maxTextureDimension2D)
    throw new Error("Export height exceeds the GPU limit. Choose a smaller width.");
  const stride = Math.ceil((width * 4) / 256) * 256;
  const texture = device.createTexture({
    size: [width, height],
    format: "rgba8unorm",
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
  });
  const buffer = device.createBuffer({
    size: stride * height,
    usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
  });
  try {
    draw(width, height, texture, { compare: -1, readback: { buffer, stride } });
    await buffer.mapAsync(GPUMapMode.READ);
    const source = new Uint8Array(buffer.getMappedRange());
    const pixels = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) pixels.set(source.subarray(y * stride, y * stride + width * 4), y * width * 4);
    const image = document.createElement("canvas");
    image.width = width;
    image.height = height;
    const ctx = image.getContext("2d");
    if (!ctx) throw new Error("PNG canvas unavailable.");
    ctx.putImageData(new ImageData(pixels, width, height), 0, 0);
    return await new Promise<Blob>((resolve, reject) =>
      image.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("PNG encoding failed."))), "image/png"),
    );
  } finally {
    buffer.unmap();
    buffer.destroy();
    texture.destroy();
  }
}

function watchGpuErrors(device: GPUDevice, disposed: () => boolean, fail: (message: string) => void) {
  void device.lost.then((info) => {
    if (!disposed()) fail(lossMessage(info));
  });
  device.addEventListener("uncapturederror", (event) => {
    if (!disposed()) fail(event.error.message);
  });
}

function drawCanvas(state: RenderState, canvas: HTMLCanvasElement, compare: number) {
  renderGpu(
    state,
    {
      width: canvas.width,
      height: canvas.height,
      texture: state.gpu.context.getCurrentTexture(),
      format: state.gpu.format,
    },
    { compare },
  );
}

function renderFrame(
  state: RenderState,
  canvas: HTMLCanvasElement,
  compare: number,
  fail: (message: string) => void,
): boolean {
  try {
    drawCanvas(state, canvas, compare);
    return true;
  } catch (error) {
    fail(error instanceof Error ? error.message : "GPU rendering failed.");
    return false;
  }
}

async function exportShaderPng(state: RenderState, canvas: HTMLCanvasElement, requestedWidth: number): Promise<Blob> {
  if (state.disposed()) throw new Error("PNG export needs a live GPU renderer.");
  await ensurePipeline(state.gpu, "rgba8unorm");
  if (state.disposed()) throw new Error("PNG export needs a live GPU renderer.");
  return exportPng(
    state.gpu.device,
    canvas,
    (width, height, target, pass) => renderGpu(state, { width, height, texture: target, format: "rgba8unorm" }, pass),
    requestedWidth,
  );
}

function observeShaderCanvas(
  canvas: HTMLCanvasElement,
  reduced: MediaQueryList,
  onResize: () => void,
  onVisible: (visible: boolean) => void,
  schedule: () => void,
) {
  const resizeObserver = new ResizeObserver(onResize);
  resizeObserver.observe(canvas);
  const intersection = new IntersectionObserver((entries) => {
    onVisible(entries.some((entry) => entry.isIntersecting));
    schedule();
  });
  intersection.observe(canvas);
  document.addEventListener("visibilitychange", schedule);
  reduced.addEventListener("change", schedule);
  return () => {
    resizeObserver.disconnect();
    intersection.disconnect();
    reduced.removeEventListener("change", schedule);
    document.removeEventListener("visibilitychange", schedule);
  };
}

export async function mountShader(
  canvas: HTMLCanvasElement,
  initial: ShaderRenderOptions,
  signal: AbortSignal,
  onFailure: (message: string) => void,
  onTime?: (time: number) => void,
): Promise<ShaderHandle> {
  let disposed = false;
  let gpu: GpuSetup | undefined;
  let frameId = 0,
    lastFrame = 0,
    lastReport = 0;
  let stopObserving: (() => void) | undefined;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let options = initial;
  let activeTime = initial.recipe.time;
  let visible = true,
    dirty = true;
  let drawFrame: FrameRequestCallback | undefined;

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frameId);
    stopObserving?.();
    signal.removeEventListener("abort", dispose);
    gpu?.uniformBuffer.destroy();
    gpu?.context.unconfigure();
    gpu?.device.destroy();
  }
  const fail = (message: string) => {
    dispose();
    onFailure(message);
  };
  signal.addEventListener("abort", dispose, { once: true });
  try {
    gpu = await setupGpu(canvas, signal, () => disposed);
    const { device } = gpu;
    watchGpuErrors(device, () => disposed, fail);
    const state: RenderState = { gpu, options: () => options, activeTime: () => activeTime, disposed: () => disposed };
    const resize = () => resizeTarget(device, canvas, options.quality, schedule);

    function frame(now: number) {
      frameId = 0;
      if (disposed || !visible || document.hidden) {
        lastFrame = 0;
        return;
      }
      const moving = options.animated && !reduced.matches;
      if (moving) {
        if (lastFrame) activeTime = (activeTime + Math.min((now - lastFrame) / 1000, 0.12) * options.recipe.speed) % 60;
        lastFrame = now;
      } else lastFrame = 0;
      if (dirty || moving) {
        if (!renderFrame(state, canvas, options.compare, fail)) return;
        dirty = false;
      }
      if (moving) {
        if (now - lastReport > 100) {
          lastReport = now;
          onTime?.(activeTime);
        }
        frameId = requestAnimationFrame(frame);
      }
    }

    drawFrame = frame;
    stopObserving = observeShaderCanvas(
      canvas,
      reduced,
      resize,
      (nextVisible) => {
        visible = nextVisible;
        lastFrame = 0;
      },
      schedule,
    );
    resize();
    drawCanvas(state, canvas, options.compare);

    return {
      update(next) {
        if (disposed) return;
        if (next.recipe.time !== options.recipe.time) activeTime = next.recipe.time;
        const qualityChanged = next.quality !== options.quality;
        options = next;
        if (qualityChanged) resize();
        else schedule();
      },
      png: (requestedWidth) => exportShaderPng(state, canvas, requestedWidth),
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }

  function schedule() {
    dirty = true;
    const paused = document.hidden || !visible;
    if (paused) lastFrame = 0;
    else if (drawFrame && !frameId && !disposed) frameId = requestAnimationFrame(drawFrame);
  }
}
