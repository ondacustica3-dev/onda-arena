import * as THREE from 'three';

export const VERT = /* glsl */ `
varying vec3 vN;
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const FRAG = /* glsl */ `
precision highp float;
varying vec3 vN;
varying vec3 vW;
uniform vec3 uColor;
uniform float uKind;
uniform vec3 uKeyColor;
uniform vec3 uFillColor;
uniform vec3 uRimColor;
uniform vec3 uKeyDir;
uniform vec3 uFillDir;
uniform vec3 uRimDir;
uniform float uKeyI;
uniform float uFillI;
uniform float uRimI;
uniform vec3 uCamPos;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
uniform float uFlash;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

vec3 film(vec3 c) {
  c = max(c, 0.0);
  vec3 x = c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14);
  return pow(clamp(x, 0.0, 1.0), vec3(0.95));
}

void main() {
  vec3 n = normalize(vN);
  vec3 V = normalize(uCamPos - vW);
  float nd = dot(n, normalize(uKeyDir));
  float wrap = clamp(nd * 0.55 + 0.48, 0.0, 1.0);
  float skin = 1.0 - step(0.5, uKind);
  float sss = pow(clamp(1.0 - nd, 0.0, 1.0), 1.6) * skin;
  vec3 col = uColor * pow(wrap, 1.05) * uKeyI * uKeyColor;
  col += uColor * sss * vec3(1.0, 0.42, 0.32) * uKeyI;
  float nf = clamp(dot(n, normalize(uFillDir)) * 0.5 + 0.5, 0.0, 1.0);
  col += uColor * nf * uFillI * uFillColor;
  vec3 H = normalize(normalize(uKeyDir) + V);
  float specP = skin > 0.5 ? 42.0 : (uKind > 3.5 && uKind < 4.5 ? 90.0 : (uKind > 4.5 && uKind < 5.5 ? 28.0 : 18.0));
  float specI = skin > 0.5 ? 0.22 : (uKind > 3.5 && uKind < 4.5 ? 0.85 : (uKind > 5.5 ? 0.7 : 0.1));
  col += pow(max(dot(n, H), 0.0), specP) * specI * uKeyColor * uKeyI;
  float rim = pow(1.0 - max(dot(n, V), 0.0), 2.2);
  col += rim * uRimI * uRimColor * (0.45 + 0.55 * skin);
  if (skin > 0.5) {
    float pore = noise(vW.xy * 55.0 + vW.zy * 30.0);
    col *= 0.92 + 0.1 * pore;
  }
  if (uKind > 1.5 && uKind < 2.5) {
    float w = 0.5 + 0.5 * sin(vW.y * 160.0) * sin((vW.x + vW.z) * 90.0);
    col *= 0.78 + 0.28 * w;
    col *= vec3(0.85, 0.92, 1.08);
  }
  if (uKind > 4.5 && uKind < 5.5) {
    float band = pow(abs(sin(dot(n, V) * 6.0 + vW.y * 18.0)), 8.0);
    col += band * 0.35 * uRimColor;
  }
  if (uKind > 6.5) {
    col = uColor * (0.35 + 0.9 * pow(wrap, 0.6));
    col += pow(max(dot(n, H), 0.0), 30.0) * 1.4;
  }
  float ao = mix(0.62, 1.0, smoothstep(0.05, 1.45, vW.y));
  ao *= mix(0.78, 1.0, n.y * 0.5 + 0.5);
  col *= ao;
  col += vec3(uFlash * 0.22);
  float fog = smoothstep(uFogNear, uFogFar, length(uCamPos - vW));
  col = mix(col, uFogColor, fog * 0.72);
  gl_FragColor = vec4(film(col), 1.0);
}
`;

export function createLights() {
  return {
    uKeyColor: { value: new THREE.Color('#ffb15a') },
    uFillColor: { value: new THREE.Color('#8ea0c4') },
    uRimColor: { value: new THREE.Color('#ffd2a8') },
    uKeyDir: { value: new THREE.Vector3(-0.35, 0.85, 0.4).normalize() },
    uFillDir: { value: new THREE.Vector3(0.55, 0.15, 0.75).normalize() },
    uRimDir: { value: new THREE.Vector3(0.1, 0.35, -0.9).normalize() },
    uKeyI: { value: 1.25 },
    uFillI: { value: 0.42 },
    uRimI: { value: 0.7 },
    uCamPos: { value: new THREE.Vector3() },
    uFogColor: { value: new THREE.Color('#2a1c16') },
    uFogNear: { value: 9 },
    uFogFar: { value: 30 },
  };
}

export function makeMat(lights, flash, kind, hex) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      ...lights,
      uFlash: flash,
      uColor: { value: new THREE.Color(hex) },
      uKind: { value: kind },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
  });
  material.side = THREE.DoubleSide;
  return material;
}

export function applyArena(lights, arena) {
  lights.uKeyColor.value.set(arena.key);
  lights.uFillColor.value.set(arena.fill);
  lights.uRimColor.value.set(arena.rim);
  lights.uKeyI.value = arena.keyI;
  lights.uFillI.value = arena.fillI;
  lights.uRimI.value = arena.rimI;
  lights.uFogColor.value.set(arena.fog);
}
