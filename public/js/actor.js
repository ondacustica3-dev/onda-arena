import * as THREE from 'three';
import { hexOf, SKINS, HAIR_COLORS, EYES, TOP_COLORS, BOTTOM_COLORS, SHOE_COLORS } from '/shared/content.js';
import { makeMat } from './shade.js';

const JOINTS = ['hip', 'torso', 'chest', 'head', 'armL', 'foreL', 'armR', 'foreR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];

function pose(p) { return p; }

const P = {
  idle: pose({
    hip: [0, 0, -0.04], torso: [0, 0.12, -0.08], chest: [0.04, -0.08, -0.04], head: [-0.06, 0, 0.02],
    armL: [0.15, 0.05, 0.85], foreL: [0, 0, 0.95], armR: [-0.1, 0, 0.35], foreR: [0, 0, 0.85],
    thighL: [0, 0, 0.06], shinL: [0, 0, -0.1], footL: [0, 0, 0.04],
    thighR: [0, 0, -0.04], shinR: [0, 0, -0.08], footR: [0, 0, 0.02], hipY: 0,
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

function lathe(pts, seg, mat, geos) {
  const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg);
  g.computeVertexNormals();
  geos.push(g);
  return new THREE.Mesh(g, mat);
}

function cap(r, len, mat, geos, radial = 10) {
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
  const flash = { value: 0 };
  const mat = (kind, hex) => {
    const m = makeMat(lights, flash, kind, hex);
    mats.push(m);
    return m;
  };
  const skin = mat(0, hexOf(SKINS, look.skin));
  const hair = mat(5, hexOf(HAIR_COLORS, look.hairColor));
  const eye = mat(7, hexOf(EYES, look.eyes));
  const cloth = mat(look.top === 'giacca' ? 3 : 1, hexOf(TOP_COLORS, look.topColor));
  const pantsMat = mat(look.bottom === 'jeans' ? 2 : 1, hexOf(BOTTOM_COLORS, look.bottomColor));
  const shoe = mat(3, hexOf(SHOE_COLORS, look.shoeColor));
  const metal = mat(4, '#cfd5dd');
  const dark = mat(4, '#2a3038');
  const wood = mat(3, '#6a442c');
  const white = mat(7, '#f4f1ea');
  const pupil = mat(7, '#0c0c0c');

  const female = look.gender === 'f';
  const g = {
    shoulder: female ? 0.155 : 0.2,
    hip: female ? 0.105 : 0.09,
    chest: female ? 0.145 : 0.162,
    waist: female ? 0.1 : 0.118,
    arm: female ? 0.92 : 1,
    leg: female ? 0.96 : 1,
    height: female ? 0.96 : 1,
    head: female ? 0.98 : 1,
  };

  const group = new THREE.Group();
  group.scale.setScalar(g.height);
  const hip = new THREE.Group();
  hip.position.y = 0.92;
  hip.userData.baseY = 0.92;
  group.add(hip);

  const abdomen = lathe([
    [g.waist * 0.9, 0], [g.waist, 0.06], [g.waist * 1.05, 0.12], [g.chest * 0.86, 0.2],
  ], 16, skin, geos);
  hip.add(abdomen);

  const chest = new THREE.Group();
  chest.position.y = 0.2;
  hip.add(chest);
  const rib = lathe([
    [g.chest * 0.86, 0], [g.chest, 0.08], [g.chest * 1.02, 0.16], [g.chest * 0.78, 0.28], [g.chest * 0.42, 0.36],
  ], 18, skin, geos);
  chest.add(rib);

  if (look.top !== 'canotta') {
    const shell = lathe([
      [g.chest * 0.92, 0], [g.chest * 1.08, 0.08], [g.chest * 1.1, 0.18], [g.chest * 0.84, 0.3],
    ], 16, cloth, geos);
    shell.scale.z = look.top === 'felpa' ? 1.16 : 1.08;
    chest.add(shell);
  } else {
    const tank = lathe([
      [g.chest * 0.9, 0.02], [g.chest * 1.04, 0.1], [g.chest * 1.02, 0.2], [g.chest * 0.7, 0.28],
    ], 14, cloth, geos);
    chest.add(tank);
  }
  if (look.top === 'giacca') {
    const lapel = box(0.1, 0.22, 0.02, cloth, geos);
    lapel.position.set(0.12, 0.16, 0.04);
    lapel.rotation.z = 0.35;
    chest.add(lapel);
    const lapel2 = lapel.clone();
    lapel2.position.z = -0.04;
    lapel2.rotation.y = Math.PI;
    chest.add(lapel2);
  }
  const belt = box(0.08, 0.045, g.hip * 2.4, dark, geos);
  belt.position.set(0.02, 0.02, 0);
  hip.add(belt);

  const head = new THREE.Group();
  head.position.y = 0.38;
  chest.add(head);
  const skullGeo = new THREE.SphereGeometry(0.135 * g.head, 20, 16);
  geos.push(skullGeo);
  const skull = new THREE.Mesh(skullGeo, skin);
  skull.scale.set(0.86, 1.05, 0.92);
  skull.position.y = 0.12;
  head.add(skull);
  const nose = box(0.07, 0.045, 0.032, skin, geos);
  nose.position.set(0.12 * g.head, 0.1, 0);
  head.add(nose);
  const mouth = box(0.02, 0.012, 0.04, mat(0, '#8a4038'), geos);
  mouth.position.set(0.11 * g.head, 0.04, 0);
  head.add(mouth);
  for (const z of [0.038, -0.038]) {
    const sc = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), white);
    geos.push(sc.geometry);
    sc.position.set(0.1, 0.14, z);
    head.add(sc);
    const ir = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), eye);
    geos.push(ir.geometry);
    ir.position.set(0.118, 0.14, z);
    head.add(ir);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), pupil);
    geos.push(pu.geometry);
    pu.position.set(0.128, 0.14, z);
    head.add(pu);
  }
  const ear = box(0.02, 0.05, 0.012, skin, geos);
  ear.position.set(0.0, 0.16, 0.1);
  head.add(ear);
  addHair(head, look.hair, hair, geos, box, female);

  const joints = { hip, chest, head };
  const armSpec = [
    ['L', 1, g.shoulder],
    ['R', -1, g.shoulder],
  ];
  for (const [side, sign, sh] of armSpec) {
    const arm = new THREE.Group();
    arm.position.set(0.02, 0.26, sign * sh);
    chest.add(arm);
    const upper = cap(female ? 0.042 : 0.048, 0.22 * g.arm, skin, geos);
    arm.add(upper);
    if (look.top === 'felpa' || look.top === 'giacca' || look.top === 'maglietta') {
      const sleeveLen = look.top === 'maglietta' ? 0.1 : 0.2;
      const sleeve = cap(female ? 0.052 : 0.06, sleeveLen, cloth, geos, 8);
      arm.add(sleeve);
    }
    const fore = new THREE.Group();
    fore.position.y = -(0.22 * g.arm + 0.05);
    arm.add(fore);
    fore.add(cap(female ? 0.036 : 0.04, 0.2 * g.arm, skin, geos));
    const hand = new THREE.Group();
    hand.position.y = -(0.2 * g.arm + 0.045);
    fore.add(hand);
    const palm = box(0.08, 0.04, 0.055, skin, geos);
    palm.rotation.z = Math.PI / 2;
    palm.position.set(0.03, -0.02, 0);
    hand.add(palm);
    joints['arm' + side] = arm;
    joints['fore' + side] = fore;
    joints['hand' + side] = hand;
  }

  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    const thigh = new THREE.Group();
    thigh.position.set(0, -0.02, sign * g.hip);
    hip.add(thigh);
    thigh.add(cap(female ? 0.075 : 0.078, 0.32 * g.leg, skin, geos));
    const pantR = look.bottom === 'tuta' ? 0.086 : look.bottom === 'jeans' ? 0.092 : 0.082;
    thigh.add(cap(pantR, 0.3 * g.leg, pantsMat, geos, 8));
    const shin = new THREE.Group();
    shin.position.y = -(0.32 * g.leg + 0.08);
    thigh.add(shin);
    shin.add(cap(female ? 0.05 : 0.055, 0.3 * g.leg, skin, geos));
    if (look.bottom !== 'tuta') shin.add(cap(look.bottom === 'jeans' ? 0.068 : 0.06, 0.26 * g.leg, pantsMat, geos, 8));
    else shin.add(cap(0.064, 0.28 * g.leg, pantsMat, geos, 8));
    const foot = new THREE.Group();
    foot.position.y = -(0.3 * g.leg + 0.05);
    shin.add(foot);
    const shoeH = look.shoes === 'stivali' ? 0.16 : look.shoes === 'sneakers' ? 0.07 : 0.05;
    const shoeMesh = box(look.shoes === 'scarpe' ? 0.18 : 0.22, shoeH, 0.09, shoe, geos);
    shoeMesh.position.set(0.05, 0, 0);
    foot.add(shoeMesh);
    if (look.shoes === 'stivali') {
      const shaft = cap(0.07, 0.16, shoe, geos, 8);
      shaft.position.y = 0.12;
      foot.add(shaft);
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
  sheath.position.set(-0.02, -0.15, -g.hip - 0.05);
  sheath.rotation.z = -0.55;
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
      const speed = f ? Math.abs(f.vx || 0) : 0;
      phase += dt * (speed > 3 ? 2.6 : 1.6) * Math.max(0.35, speed);
      let poseNow = targetPose(f);
      if (!poseNow) poseNow = walkPose(phase, f && f.state === 'run');
      if (showcase) {
        poseNow = walkPose(performance.now() / 900, false);
        poseNow = lerpPose(P.idle, poseNow, 0.35);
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
      for (const g of geos) g.dispose();
      blob.geometry.dispose();
      blob.material.dispose();
    },
  };
}

function addHair(head, style, mat, geos, box, female) {
  const capGeo = new THREE.SphereGeometry(female ? 0.118 : 0.124, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58);
  geos.push(capGeo);
  const cap = new THREE.Mesh(capGeo, mat);
  cap.position.y = 0.2;
  cap.position.x = -0.01;
  if (style !== 'rasato') head.add(cap);
  else {
    const buzz = new THREE.Mesh(new THREE.SphereGeometry(0.112, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mat);
    geos.push(buzz.geometry);
    buzz.position.y = 0.22;
    head.add(buzz);
    return;
  }
  if (style === 'corto' || style === 'medio' || style === 'lungo') {
    const len = style === 'corto' ? 0.06 : style === 'medio' ? 0.14 : 0.28;
    const back = box(0.06, len, 0.12, mat, geos);
    back.position.set(-0.06, 0.18 - len * 0.4, 0);
    head.add(back);
    const fringe = box(0.05, 0.05, 0.12, mat, geos);
    fringe.position.set(0.09, 0.24, 0);
    head.add(fringe);
  }
  if (style === 'coda' || style === 'treccia') {
    const n = style === 'treccia' ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(style === 'treccia' ? 0.028 : 0.035, 8, 6), mat);
      geos.push(ball.geometry);
      ball.position.set(-0.08, 0.12 - i * 0.045, 0);
      head.add(ball);
    }
  }
  if (style === 'ricci') {
    for (let i = 0; i < 7; i++) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), mat);
      geos.push(ball.geometry);
      const a = (i / 7) * Math.PI;
      ball.position.set(Math.cos(a) * 0.05, 0.26, Math.sin(a) * 0.08);
      head.add(ball);
    }
  }
  if (style === 'cresta') {
    const fin = box(0.03, 0.14, 0.1, mat, geos);
    fin.position.set(0, 0.34, 0);
    head.add(fin);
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
