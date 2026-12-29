export type ContourPaint = {
  width: number;
  height: number;
  fullHeight?: number;
  yOffset?: number;
  alpha: boolean;
  time: number;
  scale: number;
  base: number[];
  hot: number[];
  pointer: number[];
};

declare global {
  interface Window {
    paintContour: (paint: ContourPaint) => string;
    paintContourCanvas: (paint: ContourPaint) => HTMLCanvasElement;
  }
}

export function installContour({ vertex, fragment }: { vertex: string; fragment: string }): void {
  function link(gl: WebGLRenderingContext) {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
  }
  function prepare(gl: WebGLRenderingContext) {
    const program = link(gl);
    if (!program) return null;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, "corner");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    const at = (name: string) => gl.getUniformLocation(program, name);
    return {
      res: at("res"),
      yOffset: at("yOffset"),
      time: at("time"),
      base: at("base"),
      hot: at("hot"),
      pointer: at("pointer"),
      scale: at("scale"),
    };
  }
  type SharedGl = {
    alpha: boolean;
    canvas: HTMLCanvasElement;
    gl: WebGLRenderingContext;
    uniforms: NonNullable<ReturnType<typeof prepare>>;
  };
  let shared: SharedGl | null = null;
  function getShared(alpha: boolean): SharedGl {
    if (shared && shared.alpha === alpha) return shared;
    if (shared) shared.gl.getExtension("WEBGL_lose_context")?.loseContext();
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl", { alpha, preserveDrawingBuffer: true });
    if (!gl?.getExtension("OES_standard_derivatives")) throw new Error("WebGL derivatives unavailable");
    const uniforms = prepare(gl);
    if (!uniforms) throw new Error("Contour shader failed to compile");
    shared = { alpha, canvas, gl, uniforms };
    return shared;
  }
  window.paintContourCanvas = ({ width, height, fullHeight, yOffset = 0, alpha, time, scale, base, hot, pointer }) => {
    const { canvas, gl, uniforms } = getShared(alpha);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    gl.uniform2f(uniforms.res, width, fullHeight ?? height);
    gl.uniform1f(uniforms.yOffset, yOffset);
    gl.uniform3fv(uniforms.pointer, pointer);
    gl.uniform1f(uniforms.time, time);
    gl.uniform1f(uniforms.scale, scale);
    gl.uniform3fv(uniforms.base, base);
    gl.uniform3fv(uniforms.hot, hot);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return canvas;
  };
  window.paintContour = (paint) => window.paintContourCanvas(paint).toDataURL();
}
