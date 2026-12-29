#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 res;
uniform float yOffset;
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
  float invScale = 1.0 / scale;
  vec2 p = (gl_FragCoord.xy + vec2(0.0, yOffset)) * invScale;
  float near = 0.0;
  if (pointer.z > 0.0) {
    vec2 m = pointer.xy * res * invScale;
    vec2 d = p - m;
    near = pointer.z * exp(-dot(d, d) * 9.0);
  }
  float level = (fbm(p * 1.6 + vec2(time * 0.04, -time * 0.025)) + near * 0.22) * 17.0;
  float dist = abs(fract(level)-0.5)/max(length(vec2(dFdx(level),dFdy(level))),0.00001);
  float major = step(mod(floor(level), 4.0), 0.5);
  float line = 1.0-smoothstep(0.0,1.0,dist - mix(1.95,3.3,major)); float alpha=line*mix(0.27,0.46,major) ;
  vec3 color = mix(base, hot, clamp(major * 0.5 + near, 0.0, 1.0));
  gl_FragColor = vec4(color * alpha, alpha);
}
