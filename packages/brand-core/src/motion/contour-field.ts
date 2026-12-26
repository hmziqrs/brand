import { onThemeChange, pointerHost, readColor, reducedMotion, type RGB } from "./canvas.ts";

const VERTEX = "attribute vec2 corner; void main() { gl_Position = vec4(corner, 0.0, 1.0); }";

const FRAGMENT = `
precision highp float;
uniform vec2 res;
uniform float time;
uniform vec3 base;
uniform vec3 hot;
uniform vec3 pointer;
uniform float scale;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
  return v;
}

void main() {
  vec2 p = gl_FragCoord.xy / scale;
  vec2 m = pointer.xy * res / scale;
  float near = pointer.z * exp(-dot(p - m, p - m) * 9.0);
  float level = (fbm(p * 1.6 + vec2(time * 0.04, -time * 0.025)) + near * 0.22) * 16.0;
  float line = 1.0 - smoothstep(0.0, 48.0 / scale, abs(fract(level) - 0.5));
  float major = step(mod(floor(level), 4.0), 0.5);
  float alpha = clamp(line * mix(0.45, 0.95, major) * (1.0 - gl_FragCoord.y / res.y * 0.6), 0.0, 1.0);
  vec3 color = mix(base, hot, clamp(major * 0.5 + near, 0.0, 1.0));
  gl_FragColor = vec4(color * alpha, alpha);
}
`;

const MAX_PIXEL_RATIO = 1.5;
const STILL_SECONDS = 12;
const SCALE_PIXELS = 340;

function link(gl: WebGLRenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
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
    time: at("time"),
    base: at("base"),
    hot: at("hot"),
    pointer: at("pointer"),
    scale: at("scale"),
  };
}

const unit = ([r, g, b]: RGB) => [r / 255, g / 255, b / 255] as const;

type Scene = {
  root: HTMLElement;
  canvas: HTMLCanvasElement;
  gl: WebGLRenderingContext;
  baseProbe: Element;
  hotProbe: Element;
};

function painter({ root, canvas, gl, baseProbe, hotProbe }: Scene, still: boolean) {
  let uniforms = prepare(gl);
  const pointer = { x: 0.5, y: 0.5, toX: 0.5, toY: 0.5, on: 0, toOn: 0 };
  const colors = () => {
    if (!uniforms) return;
    gl.uniform3f(uniforms.base, ...unit(readColor(root, getComputedStyle(baseProbe).color)));
    gl.uniform3f(uniforms.hot, ...unit(readColor(root, getComputedStyle(hotProbe).color)));
  };
  const draw = (now: number) => {
    if (!uniforms) return;
    gl.uniform2f(uniforms.res, canvas.width, canvas.height);
    gl.uniform1f(uniforms.time, still ? STILL_SECONDS : now / 1000);
    gl.uniform3f(uniforms.pointer, pointer.x, pointer.y, pointer.on);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const resize = () => {
    const ratio = Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (!uniforms) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(uniforms.scale, SCALE_PIXELS * ratio);
    draw(performance.now());
  };
  const restore = () => {
    uniforms = prepare(gl);
    colors();
    resize();
  };
  const step = (now: number) => {
    pointer.x += (pointer.toX - pointer.x) * 0.08;
    pointer.y += (pointer.toY - pointer.y) * 0.08;
    pointer.on += (pointer.toOn - pointer.on) * 0.05;
    draw(now);
  };
  const move = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    pointer.toX = (event.clientX - box.left) / box.width;
    pointer.toY = 1 - (event.clientY - box.top) / box.height;
    pointer.toOn = 1;
  };
  const leave = () => {
    pointer.toOn = 0;
  };
  return { ready: Boolean(uniforms), colors, draw, resize, restore, step, move, leave };
}

export function mountContourField(root: HTMLElement): () => void {
  const canvas = root.querySelector("canvas");
  const baseProbe = root.querySelector("[data-contour-base]");
  const hotProbe = root.querySelector("[data-contour-hot]");
  const gl = canvas?.getContext("webgl", { premultipliedAlpha: true, antialias: false });
  if (!canvas || !baseProbe || !hotProbe || !gl) return () => {};
  const still = reducedMotion();
  const paint = painter({ root, canvas, gl, baseProbe, hotProbe }, still);
  if (!paint.ready) return () => {};

  let frame = 0;
  let visible = false;
  const loop = (now: number) => {
    paint.step(now);
    frame = visible ? requestAnimationFrame(loop) : 0;
  };
  const lost = (event: Event) => event.preventDefault();
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", paint.restore);

  paint.colors();
  const sizes = new ResizeObserver(paint.resize);
  sizes.observe(canvas);
  const sight = new IntersectionObserver((entries) => {
    visible = !still && entries.some((entry) => entry.isIntersecting);
    if (visible && !frame) frame = requestAnimationFrame(loop);
  });
  sight.observe(canvas);
  const host = still ? undefined : pointerHost(root);
  host?.addEventListener("pointermove", paint.move);
  host?.addEventListener("pointerleave", paint.leave);
  const offTheme = onThemeChange(() => {
    paint.colors();
    paint.draw(performance.now());
  });

  return () => {
    cancelAnimationFrame(frame);
    sizes.disconnect();
    sight.disconnect();
    host?.removeEventListener("pointermove", paint.move);
    host?.removeEventListener("pointerleave", paint.leave);
    offTheme();
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", paint.restore);
  };
}
