export const carbonRanges = {
  zoom: [0.4, 3, 0.01, "Zoom"],
  freq: [4, 24, 0.1, "Weave density"],
  angle: [-0.8, 0.8, 0.01, "Weave angle"],
  warp: [0, 0.3, 0.002, "Weave wobble"],
  bundlePow: [0.15, 1.5, 0.01, "Bundle roundness"],
  filCount: [0, 20, 1, "Filaments per bundle"],
  filAmt: [0, 0.2, 0.002, "Filament strength"],
  over: [0, 1.2, 0.01, "Over-strand shine"],
  under: [0, 1.2, 0.01, "Under-strand shine"],
  sweep: [0, 1, 0.01, "Diagonal sheen"],
  sweepFreq: [0.2, 3, 0.01, "Sheen width"],
  lift: [-0.3, 0.5, 0.005, "Brightness"],
  contrast: [0.5, 2.5, 0.01, "Contrast"],
  resinAmt: [0, 0.2, 0.002, "Resin cloudiness"],
  resinScale: [0.5, 8, 0.05, "Resin scale"],
  relief: [0, 2, 0.01, "Relief"],
  lightAngle: [-3.1416, 3.1416, 0.01, "Light angle"],
  shine: [0, 1.5, 0.01, "Specular"],
  rough: [0, 1, 0.01, "Roughness"],
  vignette: [0, 0.6, 0.01, "Vignette"],
}

export const carbonColors = ["dark", "mid", "bright"]

export const carbonDefaults = {
  zoom: 1, freq: 10.56, angle: 0, warp: 0.028, bundlePow: 0.42, filCount: 10, filAmt: 0.065,
  over: 0.32, under: 0.02, sweep: 0, sweepFreq: 1, lift: 0, contrast: 1.4, resinAmt: 0.05, resinScale: 2.4,
  relief: 0.62, lightAngle: -0.65, shine: 0.72, rough: 0.3, vignette: 0,
  dark: "#080808", mid: "#4a4a4a", bright: "#e0ded9",
}

export const carbonPresets = {
  "carbon-flat-dark": {},
  "carbon-flat-mid": { over: 0.62, under: 0.24, lift: 0.1 },
  "carbon-flat-light": { over: 1, under: 0.55, lift: 0.27 },
  "carbon-twill (kit)": { sweep: 1, vignette: 0.2, warp: 0.022 },
}

export const STORAGE_KEY = "hmziq-carbon-tweaks"

const hex = /^#[0-9a-f]{6}$/i

export function clampCarbon(patch, base = carbonDefaults) {
  const next = { ...base }
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) return next
  for (const [key, [min, max]] of Object.entries(carbonRanges)) {
    const v = patch[key]
    if (typeof v === "number" && Number.isFinite(v)) next[key] = Math.min(max, Math.max(min, v))
  }
  for (const key of carbonColors) {
    if (typeof patch[key] === "string" && hex.test(patch[key])) next[key] = patch[key].toLowerCase()
  }
  return next
}

export function presetSettings(name) {
  return clampCarbon({ ...carbonDefaults, ...carbonPresets[name] })
}

export function savedCarbon() {
  try { return clampCarbon(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null")) } catch { return clampCarbon(null) }
}

const fragment = `#version 300 es
precision highp float;
uniform vec2 res;
uniform float zoom, freq, angle, warp, bundlePow, filCount, filAmt, overS, underS, sweep, sweepFreq, lift, contrast, resinAmt, resinScale, relief, lightAngle, shine, rough, vignette;
uniform vec3 dark, mid, bright;
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += noise(p) * a; p = p * 2.07 + vec2(13.7, 3.2); a *= 0.5; } return s / 0.9375; }
vec2 rot(vec2 p, float a) { return vec2(cos(a) * p.x - sin(a) * p.y, sin(a) * p.x + cos(a) * p.y); }
vec2 field(vec2 p) {
  vec2 w = vec2(fbm(p * 0.62 + vec2(5.2, 1.3)), fbm(p * 0.62 + vec2(1.1, 9.2))) - 0.5;
  vec2 cl = rot(p + w * warp, 0.7854 + angle) * freq;
  vec2 c = floor(cl), f = fract(cl);
  bool ov = mod(c.x - c.y, 4.0) < 2.0;
  float across = ov ? f.y : f.x, along = ov ? f.x : f.y;
  float bundle = pow(max(0.0, sin(across * 3.14159265)), bundlePow);
  float fil = 0.5 + 0.5 * sin(across * 6.2831853 * filCount);
  float sw = pow(0.5 + 0.5 * sin((p.x * 0.85 + p.y * 0.55) * sweepFreq + (ov ? 1.4 : 0.0)), 4.0);
  float refl = mix(ov ? overS : underS, sw, sweep);
  float resin = fbm(p * resinScale);
  float t = 0.08 + bundle * 0.22 + refl * bundle * 0.36 + fil * filAmt + (resin - 0.5) * resinAmt;
  t = (t - 0.5) * contrast + 0.45 + lift;
  return vec2(clamp(t, 0.0, 1.0), 0.35 + bundle * 0.035 + sin(along * 3.14159265) * 0.006);
}
vec3 ramp(float t) { vec3 lo = mix(dark, mid, smoothstep(0.03, 0.63, t)); return mix(lo, bright, smoothstep(0.57, 1.0, t)); }
void main() {
  vec2 frag = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y);
  float unit = 3.0 / res.y / zoom;
  vec2 p = (frag - res * 0.5) * unit;
  vec2 a = field(p);
  float gx = (field(p + vec2(unit, 0)).y - a.y) / unit, gy = (field(p + vec2(0, unit)).y - a.y) / unit;
  vec3 n = normalize(vec3(-gx * relief, -gy * relief, 1.0));
  vec3 L = normalize(vec3(cos(lightAngle) * 0.65, sin(lightAngle) * 0.65, 0.8));
  float dif = max(0.0, dot(n, L));
  float sp = pow(max(0.0, dot(n, normalize(L + vec3(0, 0, 1)))), mix(100.0, 5.0, rough)) * shine;
  vec3 col = ramp(a.x) * mix(1.0, 0.48 + dif * 0.72, 0.42) + bright * sp * 0.231;
  vec2 sc = frag / res;
  col *= 1.0 - vignette * smoothstep(0.15, 0.75, length((sc - 0.5) * vec2(1.0, 0.8)));
  color = vec4(clamp(col, 0.0, 1.0), 1.0);
}`

const vertex = `#version 300 es
in vec2 pos;
void main() { gl_Position = vec4(pos, 0.0, 1.0); }`

let gl = null
let program = null

function context() {
  if (gl) return gl
  const c = document.createElement("canvas")
  gl = c.getContext("webgl2", { preserveDrawingBuffer: true })
  if (!gl) throw new Error("WebGL2 is not available")
  const compile = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
    return s
  }
  program = gl.createProgram()
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex))
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(program, "pos")
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  return gl
}

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)

export function renderCarbon(settings, width = 480, height = 300, supersample = 2) {
  const g = context()
  const s = clampCarbon(settings)
  const w = width * supersample, h = height * supersample
  g.canvas.width = w; g.canvas.height = h
  g.viewport(0, 0, w, h)
  const u = (name) => g.getUniformLocation(program, name)
  g.uniform2f(u("res"), w, h)
  const names = { over: "overS", under: "underS" }
  for (const key of Object.keys(carbonRanges)) g.uniform1f(u(names[key] ?? key), s[key])
  for (const key of carbonColors) g.uniform3f(u(key), ...rgb(s[key]))
  g.drawArrays(g.TRIANGLES, 0, 3)
  const out = document.createElement("canvas")
  out.width = width; out.height = height
  const x = out.getContext("2d")
  x.imageSmoothingQuality = "high"
  x.drawImage(g.canvas, 0, 0, width, height)
  return out
}
