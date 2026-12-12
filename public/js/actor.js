import * as THREE from 'three';
import { hexOf, SKINS, HAIR_COLORS, EYES, TOP_COLORS, BOTTOM_COLORS, SHOE_COLORS } from '/shared/content.js';

const JOINTS = ['hip', 'torso', 'chest', 'head', 'armL', 'foreL', 'armR', 'foreR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];

function pose(p) { return p; }

const P = {
  idle: pose({
    hip: [0, 0, -0.05], torso: [0, 0.1, -0.06], chest: [0.1, -0.06, -0.02], head: [-0.1, 0, 0.02],
    armL: [0.28, 0.14, 1.08], foreL: [0, 0.08, 1.2], armR: [-0.22, -0.08, 0.9], foreR: [0, -0.06, 1.08],
    thighL: [0.06, 0, 0.38], shinL: [0, 0, -0.55], footL: [0.08, 0, 0.2],
    thighR: [-0.02, 0, 0.22], shinR: [0, 0, -0.4], footR: [0.02, 0, 0.14], hipY: -0.08,
  }),
  crouch: pose({
    hip: [0, 0, -0.1], hipY: -0.28, torso: [0.1, 0.1, -0.2], chest: [0.15, 0, -0.08], head: [-0.05, 0, 0.08],
    armL: [0.3, 0.1, 1.05], foreL: [0, 0, 1.3], armR: [-0.2, 0, 0.7], foreR: [0, 0, 1.1],
    thighL: [0, 0, 1.15], shinL: [0, 0, -1.35], footL: [0, 0, 0.25],
    thighR: [0, 0, 1.05], shinR: [0, 0, -1.25], footR: [0, 0, 0.2],
  }),
  blockH: pose({
    hip: [0, 0, -0.08], torso: [0, 0.05, -0.12], chest: [0.1, 0, -0.05], head: [0, 0, 0.12],
    armL: [0.4, 0.3, 1.55], foreL: [0, 0.2, 1.7], armR: [-0.35, -0.2, 1.35], foreR: [0, 0, 1.55],
    thighL: [0, 0, 0.2], shinL: [0, 0, -0.35], footL: [0, 0, 0.1],
    thighR: [0, 0, -0.1], shinR: [0, 0, 0.25], footR: [0, 0, -0.05], hipY: 0,
  }),
  blockL: pose({
    hip: [0, 0, -0.12], hipY: -0.22, torso: [0.15, 0, -0.25], chest: [0.2, 0, 0.05], head: [0.05, 0, 0.1],
    armL: [0.2, 0, 0.7], foreL: [0, 0, 1.2], armR: [-0.15, 0, 0.55], foreR: [0, 0, 1.0],
    thighL: [0, 0, 1.2], shinL: [0, 0, -1.4], footL: [0, 0, 0.2],
    thighR: [0, 0, 0.9], shinR: [0, 0, -1.15], footR: [0, 0, 0.15],
  }),
  air: pose({
    hip: [0, 0, -0.05], torso: [0.05, 0, -0.1], chest: [0, 0, 0], head: [-0.1, 0, 0],
    armL: [0.2, 0, 0.8], foreL: [0, 0, 1.1], armR: [-0.2, 0, 0.6], foreR: [0, 0, 0.9],
    thighL: [0, 0, 0.7], shinL: [0, 0, -1.0], footL: [0, 0, 0.3],
    thighR: [0, 0, -0.35], shinR: [0, 0, -0.4], footR: [0, 0, 0.1], hipY: 0,
  }),
  launch: pose({
    hip: [0, 0, -0.35], torso: [0, 0, -0.4], chest: [0, 0, -0.25], head: [0.2, 0, -0.4],
    armL: [0.5, 0, 0.2], foreL: [0, 0, 0.3], armR: [-0.4, 0, 0.15], foreR: [0, 0, 0.25],
    thighL: [0, 0, 0.4], shinL: [0, 0, -0.3], footL: [0, 0, 0],
    thighR: [0, 0, -0.2], shinR: [0, 0, -0.2], footR: [0, 0, 0], hipY: 0,
  }),
  flinch: pose({
    hip: [0, 0, 0.12], torso: [0, 0, 0.22], chest: [0, 0, 0.18], head: [0.15, 0, 0.35],
    armL: [0.4, 0, 0.4], foreL: [0, 0, 0.5], armR: [-0.3, 0, 0.3], foreR: [0, 0, 0.4],
    thighL: [0, 0, 0.1], shinL: [0, 0, -0.2], footL: [0, 0, 0],
    thighR: [0, 0, -0.15], shinR: [0, 0, 0.2], footR: [0, 0, 0], hipY: 0,
  }),
  stagger: pose({
    hip: [0, 0, 0.28], hipY: -0.05, torso: [0, 0, 0.4], chest: [0, 0, 0.25], head: [0.3, 0, 0.45],
    armL: [0.6, 0, -0.2], foreL: [0, 0, 0.2], armR: [-0.5, 0, -0.1], foreR: [0, 0, 0.15],
    thighL: [0, 0, -0.15], shinL: [0, 0, 0.25], footL: [0, 0, 0],
    thighR: [0, 0, 0.2], shinR: [0, 0, -0.15], footR: [0, 0, 0],
  }),
  down: pose({
    hip: [0, 0, 1.45], hipY: -0.62, torso: [0, 0, 0.15], chest: [0, 0, 0.1], head: [0, 0, -0.35],
    armL: [0.8, 0, 0.2], foreL: [0, 0, 0.4], armR: [-0.7, 0, 0.15], foreR: [0, 0, 0.35],
    thighL: [0, 0, 0.35], shinL: [0, 0, -0.7], footL: [0, 0, 0.1],
    thighR: [0, 0, -0.1], shinR: [0, 0, -0.45], footR: [0, 0, 0],
  }),
  land: pose({
    hip: [0, 0, -0.05], hipY: -0.12, torso: [0.2, 0, -0.15], chest: [0.15, 0, 0], head: [0, 0, 0.05],
    armL: [0.2, 0, 0.6], foreL: [0, 0, 0.8], armR: [-0.15, 0, 0.4], foreR: [0, 0, 0.6],
    thighL: [0, 0, 0.7], shinL: [0, 0, -0.9], footL: [0, 0, 0.2],
    thighR: [0, 0, 0.55], shinR: [0, 0, -0.7], footR: [0, 0, 0.15],
  }),
};

const ANIMS = {
  punch: {
    ant: { ...P.idle, armL: [0.2, 0.4, 0.35], foreL: [0, 0.2, 1.6], torso: [0, 0.3, 0.08] },
    hit: { ...P.idle, armL: [0.15, -0.05, 1.55], foreL: [0, 0, 0.12], torso: [0, -0.25, -0.12], chest: [0, -0.2, 0] },
    rec: { ...P.idle, armL: [0.2, 0, 1.15], foreL: [0, 0, 0.45] },
  },
  kick: {
    ant: { ...P.idle, thighL: [0.1, 0, -0.2], shinL: [0, 0, -1.3], torso: [0, 0, 0.1] },
    hit: { ...P.idle, thighL: [0.05, 0, 1.35], shinL: [0, 0, -0.15], footL: [0, 0, -0.1], torso: [0, 0, -0.25], armL: [0.3, 0, 0.4], armR: [-0.3, 0, 0.3] },
    rec: { ...P.idle, thighL: [0, 0, 0.6], shinL: [0, 0, -0.5] },
  },
  sweep: {
    ant: { ...P.crouch, thighL: [0, 0, 0.4] },
    hit: { ...P.crouch, hipY: -0.32, thighL: [0, 0.2, 1.55], shinL: [0, 0, -0.1], torso: [0, 0, -0.35] },
    rec: { ...P.crouch },
  },
  slash: {
    ant: { ...P.idle, armL: [-0.4, 0.2, 0.2], foreL: [0, 0, 0.8], torso: [0, 0.4, 0.15] },
    hit: { ...P.idle, armL: [0.5, -0.3, 1.7], foreL: [0, 0, 0.25], torso: [0, -0.45, -0.28] },
    rec: { ...P.idle, armL: [0.3, -0.2, 1.1], foreL: [0, 0, 0.6] },
  },
  thrust: {
    ant: { ...P.idle, armL: [0.1, 0.3, 0.5], foreL: [0, 0, 1.4] },
    hit: { ...P.idle, armL: [0.05, 0, 1.45], foreL: [0, 0, 0.05], torso: [0, -0.1, -0.2], chest: [0, 0, -0.05] },
    rec: P.idle,
  },
  gun: {
    ant: { ...P.idle, armL: [0.15, 0.1, 1.25], foreL: [0, 0, 0.7] },
    hit: { ...P.idle, armL: [0.1, 0.05, 1.4], foreL: [0, 0, 0.35], chest: [0, 0, 0.06] },
    rec: P.idle,
  },
  cast: {
    ant: { ...P.idle, armL: [0.2, 0, 0.4], armR: [-0.2, 0, 0.35], chest: [0, 0, 0.1] },
    hit: { ...P.idle, armL: [0.35, 0.1, 1.5], foreL: [0, 0, 0.4], armR: [-0.3, 0, 1.2], chest: [0, 0, -0.15] },
    rec: P.idle,
  },
  smash: {
    ant: { ...P.idle, armL: [-0.2, 0, -0.4], foreL: [0, 0, 0.6], torso: [0, 0, 0.35], hipY: 0.04 },
    hit: { ...P.idle, armL: [0.2, 0, 2.2], foreL: [0, 0, 0.15], torso: [0, 0, -0.55], hipY: -0.06 },
    rec: { ...P.idle, armL: [0.1, 0, 1.4], torso: [0, 0, -0.2] },
  },
  spin: {
    ant: P.idle,
    hit: { ...P.idle, armL: [0.8, 0.4, 1.3], foreL: [0, 0.4, 1.4], torso: [0, 0.6, -0.1] },
    rec: { ...P.idle, armL: [-0.4, -0.2, 0.8], torso: [0, -0.4, 0] },
  },
  throw: {
    ant: { ...P.idle, armL: [0.3, 0.2, 0.8], armR: [-0.3, -0.1, 0.7] },
    hit: { ...P.idle, armL: [0.5, 0.4, 1.3], armR: [-0.5, -0.3, 1.2], torso: [0, 0, -0.1] },
    rec: P.idle,
  },
};

function lerpPose(a, b, t) {
  const o = { hipY: (a.hipY || 0) + ((b.hipY || 0) - (a.hipY || 0)) * t };
  for (const k of JOINTS) {
    const pa = a[k] || [0, 0, 0];
    const pb = b[k] || pa;
    o[k] = [pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t, pa[2] + (pb[2] - pa[2]) * t];
  }
  return o;
}

function walkPose(phase, run) {
  const s = Math.sin(phase * Math.PI * 2);
  const c = Math.cos(phase * Math.PI * 2);
  const amp = run ? 0.7 : 0.38;
  return lerpPose(P.idle, {
    ...P.idle,
    thighL: [0, 0, 0.15 + s * amp],
    shinL: [0, 0, -0.25 - Math.max(0, s) * (run ? 0.9 : 0.55)],
    thighR: [0, 0, -0.1 - s * amp],
    shinR: [0, 0, 0.15 + Math.max(0, -s) * (run ? 0.8 : 0.45)],
    armL: [0.2, 0, 1.0 - s * 0.35],
    armR: [-0.15, 0, 0.4 + s * 0.35],
    torso: [0, c * 0.08, -0.04],
    hipY: run ? -0.04 + Math.abs(s) * -0.03 : 0,
  }, 1);
}

function targetPose(f) {
  if (!f) return P.idle;
  if (f.state === 'down') return P.down;
  if (f.state === 'wakeup') return lerpPose(P.down, P.crouch, 1 - Math.min(1, (f.wake || 0) / 14));
  if (f.state === 'launch') return P.launch;
  if (f.state === 'stagger') return P.stagger;
  if (f.state === 'hit') return P.flinch;
  if (f.state === 'land' || f.state === 'jumpsquat') return f.state === 'jumpsquat' ? P.crouch : P.land;
  if (f.state === 'air') return P.air;
  if (f.state === 'backdash') return { ...P.idle, torso: [0, 0, 0.25], thighL: [0, 0, -0.3], thighR: [0, 0, 0.4] };
  if (f.state === 'block') return f.crouch ? P.blockL : P.blockH;
  if (f.state === 'crouch') return P.crouch;
  if (f.state === 'attack') return attackPose(f);
  if (f.state === 'run') return null;
  if (f.state === 'walk') return null;
  return P.idle;
}

function attackPose(f) {
  const id = f.move || '';
  let anim = 'punch';
  if (id.includes('kick') || id === 'heavy' || id === 'jheavy' || id === 'sweep') anim = id === 'sweep' ? 'sweep' : 'kick';
  if (id.startsWith('wp_katana') || id.startsWith('wp_spada') || id === 'sk_ombra') anim = 'slash';
  if (id === 'wp_lancia' || id === 'wp_arco') anim = 'thrust';
  if (id === 'wp_mg' || id === 'wp_pistola' || id === 'wp_shotgun') anim = 'gun';
  if (id === 'wp_ascia') anim = 'smash';
  if (id === 'wp_nunchaku') anim = 'spin';
  if (id === 'presa') anim = 'throw';
  if (id.startsWith('sk_') && id !== 'sk_ombra') anim = 'cast';
  const A = ANIMS[anim] || ANIMS.punch;
  const st = 8, ac = 3, rec = 12;
  const mf = f.mf || 0;
  const startup = guessStartup(id, st);
  if (mf < startup) return lerpPose(A.ant, A.hit, mf / Math.max(1, startup));
  if (mf < startup + ac) return A.hit;
  return lerpPose(A.hit, A.rec, Math.min(1, (mf - startup - ac) / rec));
}

function guessStartup(id, fallback) {
  if (id === 'jab' || id === 'clight') return 4;
  if (id === 'heavy' || id === 'sweep') return 12;
  if (id === 'wp_ascia' || id === 'sk_terra' || id === 'sk_luce') return 16;
  return fallback;
}

function heightNoise(u, v, f) {
  return Math.sin(u * f) * Math.sin(v * f * 0.97);
}
function normalFrom(heightFn, size = 128) {
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) h[y * size + x] = heightFn(x / size, y / size);
  }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const l = h[y * size + ((x + size - 1) % size)];
      const r = h[y * size + ((x + 1) % size)];
      const u = h[((y + size - 1) % size) * size + x];
      const d = h[((y + 1) % size) * size + x];
      const dx = (l - r) * 2.4;
      const dy = (u - d) * 2.4;
      const i = (y * size + x) * 4;
      img.data[i] = (dx * 0.5 + 0.5) * 255;
      img.data[i + 1] = (dy * 0.5 + 0.5) * 255;
      img.data[i + 2] = 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.repeat.set(3, 3);
  return tex;
}
const MAPS = {
  skin: normalFrom((u, v) => heightNoise(u, v, 90) * 0.35 + heightNoise(u, v, 28) * 0.2),
  denim: normalFrom((u, v) => Math.sin(u * Math.PI * 46) * Math.sin(v * Math.PI * 46) * 0.8),
  cloth: normalFrom((u, v) => heightNoise(u, v, 18) * 0.45),
  leather: normalFrom((u, v) => heightNoise(u, v, 14) * 0.55 + heightNoise(u + 0.2, v, 40) * 0.15),
};

function detailTex(fn) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = Math.max(0, Math.min(1, fn(x / size, y / size)));
      const c = v * 255;
      const i = (y * size + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = c;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(2, 2);
  return tex;
}
const ALBEDO = {
  skin: detailTex((u, v) => 0.96 + heightNoise(u, v, 48) * 0.035 + heightNoise(u, v, 110) * 0.015),
  denim: detailTex((u, v) => {
    const weave = 0.5 + 0.5 * Math.sin(u * Math.PI * 52);
    const weft = 0.5 + 0.5 * Math.sin(v * Math.PI * 52);
    return 0.88 + 0.1 * weave * (0.65 + 0.35 * weft);
  }),
  cloth: detailTex((u, v) => 0.94 + heightNoise(u, v, 18) * 0.05),
  leather: detailTex((u, v) => 0.9 + heightNoise(u, v, 10) * 0.07),
};

function faceMap(skinHex, eyeHex, hairHex, female) {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = S;
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, S, S);
  g.save();
  g.beginPath();
  g.ellipse(128, 140, 96, 112, 0, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = skinHex;
  g.fillRect(0, 0, S, S);
  const shade = g.createLinearGradient(28, 0, 228, 0);
  shade.addColorStop(0, 'rgba(0,0,0,0.2)');
  shade.addColorStop(0.2, 'rgba(0,0,0,0)');
  shade.addColorStop(0.8, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.2)');
  g.fillStyle = shade;
  g.fillRect(0, 0, S, S);
  g.fillStyle = 'rgba(168, 64, 58, 0.14)';
  g.beginPath(); g.ellipse(78, 168, 26, 14, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(178, 168, 26, 14, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f7f4ee';
  for (const x of [88, 168]) {
    g.beginPath(); g.ellipse(x, 122, 24, 15, 0, 0, Math.PI * 2); g.fill();
  }
  for (const x of [90, 170]) {
    g.fillStyle = eyeHex;
    g.beginPath(); g.arc(x, 124, 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#120e0c';
    g.beginPath(); g.arc(x + 1, 124, 4.2, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath(); g.arc(x - 2, 125.5, 1.6, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = hairHex;
  g.lineWidth = female ? 3.2 : 5;
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(66, 104); g.quadraticCurveTo(90, 94, 114, 106); g.stroke();
  g.beginPath(); g.moveTo(142, 106); g.quadraticCurveTo(166, 94, 192, 104); g.stroke();
  g.strokeStyle = 'rgba(70, 36, 28, 0.5)';
  g.lineWidth = 2.2;
  g.beginPath(); g.moveTo(128, 120); g.quadraticCurveTo(120, 148, 116, 164); g.stroke();
  g.beginPath(); g.moveTo(128, 120); g.quadraticCurveTo(136, 148, 140, 164); g.stroke();
  g.fillStyle = 'rgba(150, 72, 70, 0.92)';
  g.beginPath(); g.ellipse(128, 196, 18, 7, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(90, 36, 38, 0.45)';
  g.fillRect(112, 195, 32, 1.5);
  g.restore();
  g.globalCompositeOperation = 'destination-in';
  const a = g.createRadialGradient(128, 142, 46, 128, 148, 120);
  a.addColorStop(0, 'rgba(0,0,0,1)');
  a.addColorStop(0.7, 'rgba(0,0,0,0.9)');
  a.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = a;
  g.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function pbr(kind, hex) {
  const color = new THREE.Color(hex);
  if (kind === 'skin') {
    return new THREE.MeshPhysicalMaterial({
      color, roughness: 0.46, metalness: 0,
      clearcoat: 0.16, clearcoatRoughness: 0.48,
      sheen: 0.28, sheenRoughness: 0.55, sheenColor: color.clone().offsetHSL(0.01, 0.05, 0.06),
      map: ALBEDO.skin,
      normalMap: MAPS.skin, normalScale: new THREE.Vector2(0.35, 0.35),
      emissive: new THREE.Color(0x000000),
    });
  }
  if (kind === 'denim') {
    return new THREE.MeshPhysicalMaterial({
      color, roughness: 0.86, metalness: 0.02,
      sheen: 0.12, sheenRoughness: 0.8, sheenColor: color,
      map: ALBEDO.denim,
      normalMap: MAPS.denim, normalScale: new THREE.Vector2(0.55, 0.55),
    });
  }
  if (kind === 'leather') {
    return new THREE.MeshPhysicalMaterial({
      color, roughness: 0.48, metalness: 0.08,
      clearcoat: 0.22, clearcoatRoughness: 0.4,
      map: ALBEDO.leather,
      normalMap: MAPS.leather, normalScale: new THREE.Vector2(0.4, 0.4),
    });
  }
  if (kind === 'metal') {
    return new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.82 });
  }
  if (kind === 'hair') {
    return new THREE.MeshPhysicalMaterial({
      color, roughness: 0.32, metalness: 0.04,
      sheen: 0.7, sheenRoughness: 0.25, sheenColor: color.clone().offsetHSL(0, 0, 0.15),
      clearcoat: 0.12, clearcoatRoughness: 0.35,
    });
  }
  if (kind === 'eye') {
    return new THREE.MeshPhysicalMaterial({
      color, roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05,
    });
  }
  return new THREE.MeshPhysicalMaterial({
    color, roughness: 0.78, metalness: 0,
    sheen: 0.18, sheenRoughness: 0.7, sheenColor: color,
    map: ALBEDO.cloth,
    normalMap: MAPS.cloth, normalScale: new THREE.Vector2(0.3, 0.3),
  });
}

function lathe(pts, seg, mat, geos) {
  const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg);
  g.computeVertexNormals();
  geos.push(g);
  return new THREE.Mesh(g, mat);
}

function cap(r, len, mat, geos, radial = 14) {
  const g = new THREE.CapsuleGeometry(r, len, 4, radial);
  geos.push(g);
  const m = new THREE.Mesh(g, mat);
  m.position.y = -(len / 2 + r);
  return m;
}

function box(w, h, d, mat, geos) {
  const g = new THREE.BoxGeometry(w, h, d);
  geos.push(g);
  return new THREE.Mesh(g, mat);
}

export function buildActor(look, lights) {
  const geos = [];
  const mats = [];
  const owned = [];
  const flash = { value: 0 };
  const skinMats = [];
  const mat = (kind, hex) => {
    const m = pbr(kind, hex);
    mats.push(m);
    if (kind === 'skin') skinMats.push(m);
    return m;
  };
  const skin = mat('skin', hexOf(SKINS, look.skin));
  const hair = mat('hair', hexOf(HAIR_COLORS, look.hairColor));
  const eye = mat('eye', hexOf(EYES, look.eyes));
  const cloth = mat(look.top === 'giacca' ? 'leather' : 'cloth', hexOf(TOP_COLORS, look.topColor));
  const pantsMat = mat(look.bottom === 'jeans' ? 'denim' : 'cloth', hexOf(BOTTOM_COLORS, look.bottomColor));
  const shoe = mat('leather', hexOf(SHOE_COLORS, look.shoeColor));
  const metal = mat('metal', '#d5dbe3');
  const dark = mat('metal', '#2c3138');
  const wood = mat('leather', '#6a442c');
  const white = mat('eye', '#f7f4ee');
  const pupil = mat('eye', '#0c0c0c');
  void lights;

  const female = look.gender === 'f';
  const g = {
    shoulder: female ? 0.22 : 0.28,
    hip: female ? 0.145 : 0.12,
    chest: female ? 0.15 : 0.168,
    waist: female ? 0.112 : 0.128,
    arm: female ? 0.92 : 1,
    leg: female ? 0.98 : 1,
    height: female ? 0.94 : 1,
    head: female ? 0.98 : 1,
    armR: female ? 0.048 : 0.056,
    thighR: female ? 0.086 : 0.096,
    depth: female ? 0.82 : 0.78,
    width: female ? 1.08 : 1.2,
  };

  const group = new THREE.Group();
  group.scale.setScalar(g.height);
  const hip = new THREE.Group();
  hip.position.y = 0.96;
  hip.userData.baseY = 0.96;
  group.add(hip);

  const abdomen = lathe([
    [g.hip * 1.05, 0], [g.waist, 0.06], [g.waist * 0.98, 0.12], [g.chest * 0.92, 0.2],
  ], 18, skin, geos);
  abdomen.scale.set(g.depth, 1, g.width);
  hip.add(abdomen);
  const belly = lathe([
    [g.hip * 1.14, 0.012], [g.waist * 1.1, 0.08], [g.chest * 1.02, 0.2],
  ], 16, cloth, geos);
  belly.scale.set(g.depth * 1.06, 1, g.width * 1.02);
  hip.add(belly);

  const chest = new THREE.Group();
  chest.position.y = 0.2;
  hip.add(chest);
  const rib = lathe([
    [g.chest * 0.92, 0], [g.chest, 0.06], [g.chest * 1.08, 0.14], [g.chest * 0.9, 0.24], [g.chest * 0.48, 0.32],
  ], 18, skin, geos);
  rib.scale.set(g.depth, 1, g.width);
  chest.add(rib);
  if (female) {
    for (const z of [0.05, -0.05]) {
      const pec = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), skin);
      geos.push(pec.geometry);
      pec.scale.set(0.72, 0.7, 0.85);
      pec.position.set(g.chest * g.depth * 0.95, 0.13, z);
      chest.add(pec);
    }
  }
  const shell = lathe(look.top === 'canotta'
    ? [[g.chest * 1.02, 0.04], [g.chest * 1.16, 0.12], [g.chest * 1.05, 0.2], [g.chest * 0.62, 0.26]]
    : [[g.chest * 1.0, 0], [g.chest * 1.18, 0.08], [g.chest * 1.16, 0.16], [g.chest * 0.92, 0.24], [g.chest * 0.52, 0.3]],
  16, cloth, geos);
  shell.scale.set(g.depth * 1.07, 1, g.width * 1.03);
  chest.add(shell);
  if (look.top === 'giacca' || look.top === 'felpa') {
    const collar = lathe([[0.062, 0], [0.078, 0.025], [0.06, 0.05]], 12, cloth, geos);
    collar.position.y = 0.3;
    chest.add(collar);
  }
  if (look.top === 'giacca') {
    const zip = box(0.01, 0.26, 0.012, metal, geos);
    zip.position.set(g.chest * g.depth + 0.015, 0.14, 0);
    chest.add(zip);
    const lapel = box(0.018, 0.16, 0.055, cloth, geos);
    lapel.position.set(g.chest * g.depth + 0.02, 0.16, 0.045);
    lapel.rotation.z = -0.4;
    chest.add(lapel);
    const lapel2 = lapel.clone();
    lapel2.position.z = -0.045;
    lapel2.rotation.z = 0.4;
    chest.add(lapel2);
  }
  const belt = box(g.waist * g.depth * 2.3, 0.038, g.hip * g.width * 2.5, dark, geos);
  belt.position.set(0, 0.02, 0);
  hip.add(belt);

  const neck = cap(0.068 * g.head, 0.04, skin, geos, 12);
  neck.position.y = 0.36;
  chest.add(neck);
  const head = new THREE.Group();
  head.position.y = 0.34;
  chest.add(head);
  const skull = lathe([
    [0.05 * g.head, 0.02],
    [0.078 * g.head, 0.06],
    [0.092 * g.head, 0.11],
    [0.096 * g.head, 0.16],
    [0.084 * g.head, 0.21],
    [0.042 * g.head, 0.25],
  ], 22, skin, geos);
  skull.scale.set(0.94, 1, 1.05);
  head.add(skull);
  const nose = lathe([
    [0.006, 0], [0.014, 0.01], [0.018, 0.026], [0.008, 0.048],
  ], 8, skin, geos);
  nose.rotation.z = -Math.PI / 2;
  nose.position.set(0.095 * g.head, 0.15, 0);
  head.add(nose);
  const lipHex = '#' + new THREE.Color(hexOf(SKINS, look.skin)).offsetHSL(-0.01, 0.1, -0.05).getHexString();
  const lip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), mat('skin', lipHex));
  geos.push(lip.geometry);
  lip.scale.set(0.65, 0.45, 1.35);
  lip.position.set(0.108 * g.head, 0.09, 0);
  head.add(lip);
  for (const z of [0.036, -0.036]) {
    const sc = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), white);
    geos.push(sc.geometry);
    sc.scale.set(0.75, 0.9, 0.62);
    sc.position.set(0.055 * g.head, 0.155, z * 2.4);
    head.add(sc);
    const ir = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), eye);
    geos.push(ir.geometry);
    ir.position.set(0.062 * g.head, 0.155, z * 2.4);
    head.add(ir);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), pupil);
    geos.push(pu.geometry);
    pu.position.set(0.068 * g.head, 0.155, z * 2.4);
    head.add(pu);
  }
  for (const z of [1, -1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.02 * g.head, 8, 6), skin);
    geos.push(ear.geometry);
    ear.scale.set(0.42, 1, 0.62);
    ear.position.set(0.01, 0.16, z * 0.112 * g.head);
    head.add(ear);
  }
  const faceTex = faceMap(hexOf(SKINS, look.skin), hexOf(EYES, look.eyes), hexOf(HAIR_COLORS, look.hairColor), female);
  owned.push(faceTex);
  const faceMat = new THREE.MeshPhysicalMaterial({
    map: faceTex, transparent: true, roughness: 0.52, metalness: 0,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  mats.push(faceMat);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.17 * g.head, 0.2 * g.head), faceMat);
  geos.push(face.geometry);
  face.rotation.y = Math.PI / 2;
  face.position.set(0.1 * g.head, 0.135, 0);
  head.add(face);
  addHair(head, look, hair, cloth, geos, box, female);

  const joints = { hip, chest, head };
  const armSpec = [
    ['L', 1, g.shoulder],
    ['R', -1, g.shoulder],
  ];
  for (const [side, sign, sh] of armSpec) {
    const arm = new THREE.Group();
    arm.position.set(0.015, 0.22, sign * sh);
    chest.add(arm);
    const delt = new THREE.Mesh(new THREE.SphereGeometry(g.armR * 1.45, 12, 10), look.top === 'canotta' ? skin : cloth);
    geos.push(delt.geometry);
    delt.scale.set(0.85, 0.8, 1);
    arm.add(delt);
    const upper = cap(g.armR, 0.2 * g.arm, skin, geos);
    arm.add(upper);
    if (look.top === 'felpa' || look.top === 'giacca' || look.top === 'maglietta') {
      const sleeveLen = look.top === 'maglietta' ? 0.07 : 0.16;
      const sleeve = cap(g.armR * 1.22, sleeveLen, cloth, geos, 10);
      arm.add(sleeve);
    }
    const fore = new THREE.Group();
    fore.position.y = -(0.18 * g.arm + g.armR);
    arm.add(fore);
    fore.add(cap(g.armR * 0.78, 0.17 * g.arm, skin, geos));
    const hand = new THREE.Group();
    hand.position.y = -(0.16 * g.arm + g.armR * 0.85);
    fore.add(hand);
    const fist = box(0.07, 0.048, 0.05, skin, geos);
    fist.position.set(0.03, -0.01, 0);
    hand.add(fist);
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), skin);
    geos.push(thumb.geometry);
    thumb.position.set(0.02, 0.012, sign * 0.02);
    hand.add(thumb);
    joints['arm' + side] = arm;
    joints['fore' + side] = fore;
    joints['hand' + side] = hand;
  }

  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    const thigh = new THREE.Group();
    thigh.position.set(0, 0.01, sign * g.hip);
    hip.add(thigh);
    thigh.add(cap(g.thighR, 0.36 * g.leg, skin, geos));
    const pantR = g.thighR * (look.bottom === 'tuta' ? 1.1 : look.bottom === 'jeans' ? 1.18 : 1.14);
    thigh.add(cap(pantR, 0.32 * g.leg, pantsMat, geos, 10));
    const shin = new THREE.Group();
    shin.position.y = -(0.34 * g.leg + g.thighR);
    thigh.add(shin);
    const shinR = g.thighR * 0.58;
    shin.add(cap(shinR, 0.34 * g.leg, skin, geos));
    shin.add(cap(shinR * (look.bottom === 'tuta' ? 1.16 : 1.24), 0.28 * g.leg, pantsMat, geos, 10));
    const foot = new THREE.Group();
    foot.position.y = -(0.32 * g.leg + shinR);
    shin.add(foot);
    const shoeH = look.shoes === 'stivali' ? 0.07 : look.shoes === 'sneakers' ? 0.05 : 0.04;
    const shoeLen = look.shoes === 'scarpe' ? 0.16 : 0.2;
    const shoeMesh = box(shoeLen, shoeH, 0.078, shoe, geos);
    shoeMesh.position.set(shoeLen * 0.22, -shoeH * 0.15, 0);
    foot.add(shoeMesh);
    if (look.shoes === 'stivali') {
      const shaft = cap(0.058, 0.12, shoe, geos, 10);
      shaft.position.y = 0.08;
      foot.add(shaft);
    } else if (look.shoes === 'sneakers') {
      const sole = box(shoeLen * 1.05, 0.018, 0.084, dark, geos);
      sole.position.set(shoeLen * 0.22, -shoeH * 0.85, 0);
      foot.add(sole);
    }
    joints['thigh' + side] = thigh;
    joints['shin' + side] = shin;
    joints['foot' + side] = foot;
  }

  const handL = joints.handL;
  const weaponRoot = new THREE.Group();
  handL.add(weaponRoot);
  const built = {};
  for (const id of ['katana', 'spada', 'mitra', 'pistola', 'bombe', 'arco', 'nunchaku', 'lancia', 'ascia', 'fucile']) {
    built[id] = makeWeapon(id, { metal, dark, wood, geos, box });
    built[id].visible = false;
    weaponRoot.add(built[id]);
  }
  const sheath = makeWeapon('katana', { metal, dark, wood, geos, box });
  sheath.scale.setScalar(0.85);
  sheath.position.set(-0.12, -0.04, -g.hip * 0.35);
  sheath.rotation.z = -1.05;
  sheath.rotation.y = 0.2;
  hip.add(sheath);

  const blob = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 18),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.015;
  group.add(blob);

  const cur = structuredClone(P.idle);
  let phase = 0;

  function apply(p) {
    for (const k of JOINTS) {
      const r = p[k];
      if (r && joints[k]) joints[k].rotation.set(r[0], r[1], r[2]);
    }
    hip.position.y = hip.userData.baseY + (p.hipY || 0);
  }

  function toward(p, k) {
    cur.hipY = (cur.hipY || 0) + ((p.hipY || 0) - (cur.hipY || 0)) * k;
    for (const name of JOINTS) {
      const t = p[name] || [0, 0, 0];
      const c = cur[name] || t.slice();
      c[0] += (t[0] - c[0]) * k;
      c[1] += (t[1] - c[1]) * k;
      c[2] += (t[2] - c[2]) * k;
      cur[name] = c;
    }
    apply(cur);
  }

  return {
    group,
    flash,
    poke(v) { flash.value = Math.min(1.4, flash.value + v); },
    sync(f, dt, showcase) {
      flash.value *= 0.86;
      const glow = flash.value * 0.22;
      for (const m of skinMats) m.emissive.setRGB(glow, glow * 0.72, glow * 0.55);
      const speed = f ? Math.abs(f.vx || 0) : 0;
      phase += dt * (speed > 3 ? 2.6 : 1.6) * Math.max(0.35, speed);
      let poseNow = targetPose(f);
      if (!poseNow) poseNow = walkPose(phase, f && f.state === 'run');
      if (showcase) {
        poseNow = walkPose(performance.now() / 900, false);
        poseNow = lerpPose(P.idle, poseNow, 0.12);
      }
      if (!f || f.state === 'idle') {
        poseNow = {
          ...poseNow,
          chest: [
            (poseNow.chest?.[0] || 0) + Math.sin(performance.now() / 420) * 0.015,
            poseNow.chest?.[1] || 0,
            poseNow.chest?.[2] || 0,
          ],
        };
      }
      toward(poseNow, f && f.state === 'attack' ? 0.45 : 0.22);
      const x = f ? f.x : 0;
      const y = f ? f.y : 0;
      const facing = f ? f.facing : 1;
      group.position.set(x, y, 0);
      group.rotation.set(0, facing === 1 ? 0 : Math.PI, 0);
      const squash = f && f.state === 'land' ? 0.92 : 1;
      group.scale.set(g.height, g.height * squash, g.height);
      blob.position.x = 0;
      blob.scale.setScalar(1.05 - Math.min(0.7, (f?.y || 0) * 0.35));
      blob.material.opacity = 0.4 - Math.min(0.32, (f?.y || 0) * 0.12);
      const wid = f?.weapon || 'katana';
      for (const id of Object.keys(built)) built[id].visible = id === wid;
      const drawn = f && f.state === 'attack' && String(f.move || '').startsWith('wp_');
      const blade = wid === 'katana' || wid === 'spada';
      sheath.visible = blade && !drawn;
      if (blade) sheath.traverse((o) => { if (o.material && o.material.uniforms?.uColor) { /* keep */ } });
      weaponRoot.visible = !blade || drawn || !blade;
      if (blade && !drawn) built[wid].visible = false;
    },
    dispose() {
      for (const m of mats) m.dispose();
      for (const t of owned) t.dispose();
      for (const g of geos) g.dispose();
      blob.geometry.dispose();
      blob.material.dispose();
    },
  };
}

function addHair(head, look, mat, cloth, geos, box, female) {
  const style = look.hair;
  const R = female ? 0.108 : 0.114;
  if (style === 'rasato') {
    const buzz = new THREE.Mesh(new THREE.SphereGeometry(R * 0.96, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.46), mat);
    geos.push(buzz.geometry);
    buzz.position.set(-0.012, 0.22, 0);
    head.add(buzz);
  } else {
    const capGeo = new THREE.SphereGeometry(R, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
    geos.push(capGeo);
    const cap = new THREE.Mesh(capGeo, mat);
    cap.position.set(-0.02, 0.21, 0);
    cap.scale.set(1.02, 0.88, 1.04);
    head.add(cap);
  }
  if (style === 'corto' || style === 'medio' || style === 'lungo') {
    const len = style === 'corto' ? 0.045 : style === 'medio' ? 0.11 : 0.24;
    const back = box(0.045, len, 0.12, mat, geos);
    back.position.set(-0.075, 0.16 - len * 0.32, 0);
    head.add(back);
    const fringe = box(0.028, 0.03, 0.1, mat, geos);
    fringe.position.set(0.055, 0.25, 0);
    head.add(fringe);
  }
  if (style === 'coda' || style === 'treccia') {
    const n = style === 'treccia' ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(style === 'treccia' ? 0.026 : 0.032, 8, 6), mat);
      geos.push(ball.geometry);
      ball.position.set(-0.09, 0.14 - i * 0.042, 0);
      head.add(ball);
    }
  }
  if (style === 'ricci') {
    for (let i = 0; i < 8; i++) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), mat);
      geos.push(ball.geometry);
      const a = (i / 8) * Math.PI * 2;
      ball.position.set(-0.01 + Math.cos(a) * 0.04, 0.25 + Math.sin(a) * 0.02, Math.sin(a) * 0.07);
      head.add(ball);
    }
  }
  if (style === 'cresta') {
    const fin = box(0.028, 0.12, 0.09, mat, geos);
    fin.position.set(0, 0.32, 0);
    head.add(fin);
  }
  if (look.top === 'felpa') {
    const hood = new THREE.Mesh(new THREE.SphereGeometry(R + 0.03, 16, 12), cloth);
    geos.push(hood.geometry);
    hood.position.set(-0.05, 0.19, 0);
    hood.scale.set(0.58, 1.05, 1.12);
    head.add(hood);
  }
}

function makeWeapon(id, ctx) {
  const { metal, dark, wood, geos, box } = ctx;
  const g = new THREE.Group();
  const add = (mesh, x, y, z, rz = 0) => {
    mesh.position.set(x, y, z);
    mesh.rotation.z = rz;
    g.add(mesh);
  };
  if (id === 'katana') {
    add(box(0.92, 0.02, 0.008, metal, geos), 0.48, 0, 0, -0.05);
    add(box(0.12, 0.035, 0.02, dark, geos), -0.02, -0.01, 0);
  } else if (id === 'spada') {
    add(box(0.78, 0.055, 0.018, metal, geos), 0.42, 0, 0);
    add(box(0.16, 0.04, 0.025, wood, geos), -0.02, -0.02, 0);
    add(box(0.16, 0.02, 0.08, metal, geos), 0.08, 0, 0);
  } else if (id === 'mitra') {
    add(box(0.46, 0.045, 0.045, dark, geos), 0.2, 0.02, 0);
    add(box(0.08, 0.16, 0.04, dark, geos), 0.02, -0.08, 0);
    add(box(0.18, 0.05, 0.03, wood, geos), -0.05, 0.02, 0);
  } else if (id === 'pistola') {
    add(box(0.22, 0.04, 0.035, dark, geos), 0.1, 0.02, 0);
    add(box(0.05, 0.12, 0.032, dark, geos), 0.02, -0.05, 0);
  } else if (id === 'fucile') {
    add(box(0.62, 0.04, 0.04, dark, geos), 0.28, 0.03, 0);
    add(box(0.2, 0.045, 0.05, wood, geos), 0.05, 0.0, 0);
    add(box(0.05, 0.1, 0.04, dark, geos), 0.16, -0.04, 0);
  } else if (id === 'bombe') {
    add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), dark), 0.05, 0, 0);
    geos.push(g.children[g.children.length - 1].geometry);
    add(box(0.02, 0.06, 0.02, wood, geos), 0.05, 0.08, 0);
  } else if (id === 'arco') {
    const limb = box(0.08, 0.7, 0.02, wood, geos);
    limb.position.set(0, 0.05, 0);
    g.add(limb);
    add(box(0.28, 0.008, 0.008, metal, geos), 0.12, 0.05, 0);
  } else if (id === 'nunchaku') {
    add(box(0.28, 0.035, 0.035, wood, geos), 0.05, 0.08, 0, 0.6);
    add(box(0.28, 0.035, 0.035, wood, geos), 0.12, -0.08, 0, -0.5);
  } else if (id === 'lancia') {
    add(box(1.35, 0.025, 0.025, wood, geos), 0.45, 0, 0);
    add(box(0.22, 0.06, 0.02, metal, geos), 1.05, 0, 0);
  } else if (id === 'ascia') {
    add(box(0.55, 0.035, 0.035, wood, geos), 0.15, -0.05, 0, 1.1);
    add(box(0.18, 0.16, 0.03, metal, geos), 0.32, 0.12, 0);
  }
  return g;
}
