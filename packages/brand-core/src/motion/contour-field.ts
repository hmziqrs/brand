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
  float near = 0.0;
  if (pointer.z > 0.001) {
    vec2 d = p - pointer.xy * res / scale;
    near = pointer.z * exp(-dot(d, d) * 9.0);
  }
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

type PreparedGl = {
  program: WebGLProgram;
  buffer: WebGLBuffer;
  res: WebGLUniformLocation | null;
  time: WebGLUniformLocation | null;
  base: WebGLUniformLocation | null;
  hot: WebGLUniformLocation | null;
  pointer: WebGLUniformLocation | null;
  scale: WebGLUniformLocation | null;
};

function link(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  if (!program) return null;
  const shaders: WebGLShader[] = [];
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      for (const s of shaders) gl.deleteShader(s);
      gl.deleteProgram(program);
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    shaders.push(shader);
  }
  gl.linkProgram(program);
  for (const s of shaders) {
    gl.detachShader(program, s);
    gl.deleteShader(s);
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function prepare(gl: WebGLRenderingContext): PreparedGl | null {
  const program = link(gl);
  if (!program) return null;
  const buffer = gl.createBuffer();
  if (!buffer) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  return {
    program,
    buffer,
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

function painter({ root, canvas, gl, baseProbe, hotProbe }: Scene, isStill: () => boolean) {
  let uniforms = prepare(gl);
  let cachedBox: DOMRect | undefined;
  const pointer = { x: 0.5, y: 0.5, toX: 0.5, toY: 0.5, on: 0, toOn: 0 };
  const invalidateBox = () => {
    cachedBox = undefined;
  };
  const colors = () => {
    if (!uniforms) return;
    gl.uniform3f(uniforms.base, ...unit(readColor(root, getComputedStyle(baseProbe).color)));
    gl.uniform3f(uniforms.hot, ...unit(readColor(root, getComputedStyle(hotProbe).color)));
  };
  const draw = (now: number) => {
    if (!uniforms) return;
    gl.uniform1f(uniforms.time, isStill() ? STILL_SECONDS : now / 1000);
    gl.uniform3f(uniforms.pointer, pointer.x, pointer.y, pointer.on);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const resize = () => {
    invalidateBox();
    const ratio = Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (!uniforms) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uniforms.res, canvas.width, canvas.height);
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
    const box = cachedBox ?? (cachedBox = canvas.getBoundingClientRect());
    if (!(box.width > 0 && box.height > 0)) return;
    pointer.toX = (event.clientX - box.left) / box.width;
    pointer.toY = 1 - (event.clientY - box.top) / box.height;
    pointer.toOn = 1;
  };
  const leave = () => {
    pointer.toOn = 0;
  };
  const destroy = () => {
    if (!uniforms) return;
    gl.deleteBuffer(uniforms.buffer);
    gl.deleteProgram(uniforms.program);
    uniforms = null;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
  return { ready: Boolean(uniforms), colors, draw, resize, restore, step, move, leave, invalidateBox, destroy };
}

export function mountContourField(root: HTMLElement): () => void {
  const canvas = root.querySelector("canvas");
  const baseProbe = root.querySelector("[data-contour-base]");
  const hotProbe = root.querySelector("[data-contour-hot]");
  const gl = canvas?.getContext("webgl", { premultipliedAlpha: true, antialias: false });
  if (!canvas || !baseProbe || !hotProbe || !gl) return () => {};
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  let still = reducedMotion();
  const paint = painter({ root, canvas, gl, baseProbe, hotProbe }, () => still);
  if (!paint.ready) return () => {};

  let frame = 0;
  let visible = false;
  const active = () => !still && visible && !document.hidden;
  const loop = (now: number) => {
    paint.step(now);
    frame = active() ? requestAnimationFrame(loop) : 0;
  };
  const syncPlayback = () => {
    if (active() && !frame) {
      frame = requestAnimationFrame(loop);
    } else if (!active() && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
  const onMotion = () => {
    still = media.matches;
    syncPlayback();
    if (still) paint.draw(performance.now());
  };
  const lost = (event: Event) => event.preventDefault();
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", paint.restore);

  paint.colors();
  const sizes = new ResizeObserver(paint.resize);
  sizes.observe(canvas);
  const sight = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
    syncPlayback();
  });
  sight.observe(canvas);
  const host = pointerHost(root);
  const onMove = (event: PointerEvent) => {
    if (!still) paint.move(event);
  };
  host.addEventListener("pointerenter", paint.invalidateBox, { passive: true });
  host.addEventListener("pointermove", onMove, { passive: true });
  host.addEventListener("pointerleave", paint.leave, { passive: true });
  window.addEventListener("scroll", paint.invalidateBox, { passive: true });
  document.addEventListener("visibilitychange", syncPlayback);
  media.addEventListener("change", onMotion);
  const offTheme = onThemeChange(() => {
    paint.colors();
    paint.draw(performance.now());
  });

  return () => {
    cancelAnimationFrame(frame);
    sizes.disconnect();
    sight.disconnect();
    host.removeEventListener("pointerenter", paint.invalidateBox);
    host.removeEventListener("pointermove", onMove);
    host.removeEventListener("pointerleave", paint.leave);
    window.removeEventListener("scroll", paint.invalidateBox);
    document.removeEventListener("visibilitychange", syncPlayback);
    media.removeEventListener("change", onMotion);
    offTheme();
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", paint.restore);
    paint.destroy();
  };
}
