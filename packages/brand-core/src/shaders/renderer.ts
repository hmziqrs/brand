import { writeShaderUniforms, type ShaderRecipe } from "./catalog.js";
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

type SharedGpuRuntime = {
  gpu: GPU;
  device: GPUDevice;
  module: GPUShaderModule;
  pipelines: Map<GPUTextureFormat, Promise<GPURenderPipeline>>;
  refs: number;
  lost: boolean;
};

type GpuSetup = {
  runtime: SharedGpuRuntime;
  device: GPUDevice;
  context: GPUCanvasContext;
  format: GPUTextureFormat;
  uniformBuffer: GPUBuffer;
  binds: Map<GPUTextureFormat, { pipeline: GPURenderPipeline; bind: GPUBindGroup }>;
};

let sharedRuntime: SharedGpuRuntime | undefined;
let sharedRuntimePromise: Promise<SharedGpuRuntime> | undefined;

const lossMessage = (info: GPUDeviceLostInfo): string =>
  `GPU connection lost: ${info.message || "showing the preset snapshot."}`;

function detachRuntime(runtime: SharedGpuRuntime): void {
  runtime.lost = true;
  if (sharedRuntime === runtime) sharedRuntime = undefined;
}

function releaseRuntime(runtime: SharedGpuRuntime): void {
  runtime.refs = Math.max(0, runtime.refs - 1);
  if (runtime.refs > 0) return;
  detachRuntime(runtime);
  runtime.device.destroy();
}

async function createSharedRuntime(gpu: GPU, adapter: GPUAdapter): Promise<SharedGpuRuntime> {
  const device = await adapter.requestDevice();
  try {
    const module = device.createShaderModule({ code: shaderSource });
    const info = await module.getCompilationInfo();
    const errors = info.messages.filter((message) => message.type === "error");
    if (errors.length)
      throw new Error(errors.map((message) => `Line ${message.lineNum}: ${message.message}`).join("\n"));
    const runtime: SharedGpuRuntime = { gpu, device, module, pipelines: new Map(), refs: 0, lost: false };
    void device.lost.then(() => detachRuntime(runtime));
    return runtime;
  } catch (error) {
    device.destroy();
    throw error;
  }
}

async function acquireSharedRuntime(): Promise<SharedGpuRuntime> {
  const gpu = navigator.gpu;
  if (!gpu) throw new Error("WebGPU unavailable. Showing the preset snapshot.");
  const adapter = await gpu.requestAdapter({ powerPreference: "low-power" });
  if (!adapter) throw new Error("No GPU adapter. Showing the preset snapshot.");
  if (sharedRuntime && !sharedRuntime.lost && sharedRuntime.gpu === gpu) {
    sharedRuntime.refs += 1;
    return sharedRuntime;
  }
  if (!sharedRuntimePromise || sharedRuntime?.gpu !== gpu) {
    const pending = createSharedRuntime(gpu, adapter).then(
      (runtime) => {
        if (sharedRuntimePromise === pending) sharedRuntimePromise = undefined;
        if (!runtime.lost && navigator.gpu === gpu) sharedRuntime = runtime;
        return runtime;
      },
      (error: unknown) => {
        if (sharedRuntimePromise === pending) sharedRuntimePromise = undefined;
        throw error;
      },
    );
    sharedRuntimePromise = pending;
  }
  const runtime = await sharedRuntimePromise;
  if (runtime.lost || runtime.gpu !== gpu) return acquireSharedRuntime();
  runtime.refs += 1;
  return runtime;
}

async function ensurePipeline(gpu: GpuSetup, target: GPUTextureFormat) {
  const existing = gpu.binds.get(target);
  if (existing) return existing;
  let pending = gpu.runtime.pipelines.get(target);
  if (!pending) {
    pending = gpu.device.createRenderPipelineAsync({
      layout: "auto",
      vertex: { module: gpu.runtime.module, entryPoint: "vs_main" },
      fragment: { module: gpu.runtime.module, entryPoint: "fs_main", targets: [{ format: target }] },
      primitive: { topology: "triangle-list" },
    });
    gpu.runtime.pipelines.set(target, pending);
  }
  const pipeline = await pending;
  const bind = gpu.device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer: gpu.uniformBuffer } }],
  });
  const entry = { pipeline, bind };
  gpu.binds.set(target, entry);
  return entry;
}

async function setupGpu(canvas: HTMLCanvasElement, signal: AbortSignal, aborted: () => boolean): Promise<GpuSetup> {
  const runtime = await acquireSharedRuntime();
  const { device } = runtime;
  let uniformBuffer: GPUBuffer | undefined;
  let context: GPUCanvasContext | null = null;
  try {
    if (signal.aborted || aborted()) throw new Error("Shader mount cancelled.");
    context = canvas.getContext("webgpu");
    if (!context) throw new Error("GPU canvas unavailable. Showing the preset snapshot.");
    const format = navigator.gpu.getPreferredCanvasFormat();
    context.configure({ device, format, alphaMode: "opaque" });
    uniformBuffer = device.createBuffer({ size: 256, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const setup: GpuSetup = { runtime, device, context, format, uniformBuffer, binds: new Map() };
    await ensurePipeline(setup, format);
    const lost = await Promise.race([device.lost, Promise.resolve(undefined)]);
    if (lost) throw new Error(lossMessage(lost));
    if (signal.aborted || aborted()) throw new Error("Shader mount cancelled.");
    return setup;
  } catch (error) {
    uniformBuffer?.destroy();
    context?.unconfigure();
    releaseRuntime(runtime);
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
  uniforms: Float32Array;
  lastKey: { recipe?: ShaderRecipe; width: number; height: number; output: number; compare: number };
};

function uploadUniforms(state: RenderState, width: number, height: number, compare: number): void {
  const { device, uniformBuffer } = state.gpu;
  const opts = state.options();
  const time = state.activeTime();
  const key = state.lastKey;
  if (
    key.recipe === opts.recipe &&
    key.width === width &&
    key.height === height &&
    key.output === opts.output &&
    key.compare === compare
  ) {
    state.uniforms[2] = time;
    device.queue.writeBuffer(uniformBuffer, 8, state.uniforms, 2, 1);
    return;
  }
  writeShaderUniforms(state.uniforms, opts.recipe, { width, height, output: opts.output, compare });
  state.uniforms[2] = time;
  key.recipe = opts.recipe;
  key.width = width;
  key.height = height;
  key.output = opts.output;
  key.compare = compare;
  device.queue.writeBuffer(uniformBuffer, 0, state.uniforms);
}

function renderGpu(
  state: RenderState,
  { width, height, texture, format }: RenderTarget,
  { compare, readback }: RenderPass,
) {
  if (state.disposed()) throw new Error("Shader renderer is unavailable.");
  const { device, binds } = state.gpu;
  uploadUniforms(state, width, height, compare);
  const encoder = device.createCommandEncoder();
  const pass = encoder.beginRenderPass({
    colorAttachments: [{ view: texture.createView(), loadOp: "clear", storeOp: "store", clearValue: [0, 0, 0, 1] }],
  });
  const entry = binds.get(format);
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

function resizeTarget(
  device: GPUDevice,
  canvas: HTMLCanvasElement,
  quality: number,
  schedule: () => void,
  size?: { width: number; height: number },
) {
  const rect = size ?? canvas.getBoundingClientRect();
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
  const rowBytes = width * 4;
  const stride = Math.ceil(rowBytes / 256) * 256;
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
    const pixels = new Uint8ClampedArray(rowBytes * height);
    if (stride === rowBytes) {
      pixels.set(source.subarray(0, rowBytes * height));
    } else {
      for (let y = 0; y < height; y++) pixels.set(source.subarray(y * stride, y * stride + rowBytes), y * rowBytes);
    }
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

function watchGpuErrors(device: GPUDevice, disposed: () => boolean, fail: (message: string) => void): () => void {
  void device.lost.then((info) => {
    if (!disposed()) fail(lossMessage(info));
  });
  const onError = (event: GPUUncapturedErrorEvent) => {
    if (!disposed()) fail(event.error.message);
  };
  device.addEventListener("uncapturederror", onError);
  return () => device.removeEventListener("uncapturederror", onError);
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
  onResize: (entries?: readonly ResizeObserverEntry[]) => void,
  onVisible: (visible: boolean) => void,
  schedule: () => void,
) {
  const resizeObserver = new ResizeObserver((entries) => onResize(entries));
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

function createShaderLoop(
  state: RenderState,
  canvas: HTMLCanvasElement,
  reduced: MediaQueryList,
  hooks: { fail: (message: string) => void; onTime?: (time: number) => void; onAdvance: (time: number) => void },
) {
  let frameId = 0;
  let lastFrame = 0;
  let lastReport = 0;
  let visible = true;
  let dirty = true;
  const frame = (now: number) => {
    frameId = 0;
    if (state.disposed() || !visible || document.hidden) {
      lastFrame = 0;
      return;
    }
    const opts = state.options();
    const moving = opts.animated && !reduced.matches;
    if (moving) {
      if (lastFrame) {
        const nextTime = (state.activeTime() + Math.min((now - lastFrame) / 1000, 0.12) * opts.recipe.speed) % 60;
        hooks.onAdvance(nextTime);
      }
      lastFrame = now;
    } else lastFrame = 0;
    if (dirty || moving) {
      if (!renderFrame(state, canvas, opts.compare, hooks.fail)) return;
      dirty = false;
    }
    if (moving) {
      if (now - lastReport > 100) {
        lastReport = now;
        hooks.onTime?.(state.activeTime());
      }
      frameId = requestAnimationFrame(frame);
    }
  };
  const schedule = () => {
    dirty = true;
    if (document.hidden || !visible) lastFrame = 0;
    else if (!frameId && !state.disposed()) frameId = requestAnimationFrame(frame);
  };
  return {
    schedule,
    setVisible(next: boolean) {
      visible = next;
      lastFrame = 0;
    },
    cancel() {
      cancelAnimationFrame(frameId);
      frameId = 0;
    },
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
  let stopObserving: (() => void) | undefined;
  let stopErrors: (() => void) | undefined;
  let cancelLoop: (() => void) | undefined;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let options = initial;
  let activeTime = initial.recipe.time;

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelLoop?.();
    stopObserving?.();
    stopErrors?.();
    signal.removeEventListener("abort", dispose);
    if (gpu) {
      gpu.uniformBuffer.destroy();
      gpu.context.unconfigure();
      releaseRuntime(gpu.runtime);
      gpu = undefined;
    }
  }
  const fail = (message: string) => {
    dispose();
    onFailure(message);
  };
  signal.addEventListener("abort", dispose, { once: true });
  try {
    gpu = await setupGpu(canvas, signal, () => disposed);
    const { device } = gpu;
    stopErrors = watchGpuErrors(device, () => disposed, fail);
    const state: RenderState = {
      gpu,
      options: () => options,
      activeTime: () => activeTime,
      disposed: () => disposed,
      uniforms: new Float32Array(64),
      lastKey: { width: -1, height: -1, output: -1, compare: -2 },
    };
    const loop = createShaderLoop(state, canvas, reduced, {
      fail,
      onTime,
      onAdvance: (next) => {
        activeTime = next;
      },
    });
    cancelLoop = loop.cancel;
    const resize = (entries?: readonly ResizeObserverEntry[]) => {
      const box = entries?.[0]?.contentRect;
      resizeTarget(device, canvas, options.quality, loop.schedule, box && box.width > 0 ? box : undefined);
    };
    stopObserving = observeShaderCanvas(canvas, reduced, resize, loop.setVisible, loop.schedule);
    resize();
    drawCanvas(state, canvas, options.compare);
    return {
      update(next) {
        if (disposed) return;
        if (next.recipe.time !== options.recipe.time) activeTime = next.recipe.time;
        const qualityChanged = next.quality !== options.quality;
        options = next;
        if (qualityChanged) resize();
        else loop.schedule();
      },
      png: (requestedWidth) => exportShaderPng(state, canvas, requestedWidth),
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
