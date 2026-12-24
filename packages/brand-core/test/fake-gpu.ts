import { stubGlobal } from "./globals.js";

type Loss = { reason: "unknown"; message: string };

const settled = Promise.resolve();

export class FakeDevice extends EventTarget {
  readonly limits = { maxTextureDimension2D: 8192 };
  readonly lost: Promise<Loss>;
  draws = 0;
  pipelineGate: Promise<void> = settled;
  onDraw: (() => void) | undefined;
  readonly queue = {
    writeBuffer: () => {},
    submit: () => {
      this.draws += 1;
      this.onDraw?.();
    },
  };
  private readonly resolveLost: (loss: Loss) => void;

  constructor() {
    super();
    const { promise, resolve } = Promise.withResolvers<Loss>();
    this.lost = promise;
    this.resolveLost = resolve;
  }

  lose(message: string) {
    this.resolveLost({ reason: "unknown", message });
  }

  destroy() {}

  createBuffer() {
    return { destroy: () => {} };
  }

  createShaderModule() {
    return { getCompilationInfo: () => Promise.resolve({ messages: [] }) };
  }

  async createRenderPipelineAsync() {
    await this.pipelineGate;
    return { getBindGroupLayout: () => ({}) };
  }

  createBindGroup() {
    return {};
  }

  createCommandEncoder() {
    const pass = { setPipeline: () => {}, setBindGroup: () => {}, draw: () => {}, end: () => {} };
    return { beginRenderPass: () => pass, finish: () => ({}) };
  }
}

export type FakeGpu = {
  devices: FakeDevice[];
  adapterGate: Promise<void>;
  hasAdapter: boolean;
  prepare: ((device: FakeDevice) => void) | undefined;
};

export function installFakeGpu(): FakeGpu {
  const gpu: FakeGpu = { devices: [], adapterGate: settled, hasAdapter: true, prepare: undefined };
  const requestDevice = () => {
    const device = new FakeDevice();
    gpu.prepare?.(device);
    gpu.devices.push(device);
    return Promise.resolve(device);
  };
  stubGlobal("GPUBufferUsage", { UNIFORM: 1, COPY_DST: 2, MAP_READ: 4 });
  stubGlobal("navigator", {
    gpu: {
      getPreferredCanvasFormat: () => "bgra8unorm",
      requestAdapter: async () => {
        await gpu.adapterGate;
        return gpu.hasAdapter ? { requestDevice } : null;
      },
    },
  });
  return gpu;
}

export function fakeCanvasContext() {
  return {
    configure: () => {},
    unconfigure: () => {},
    getCurrentTexture: () => ({ createView: () => ({}) }),
  };
}
