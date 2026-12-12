// Catalogo di ONDA Arena.
// Per aggiungere un'abilità: voce in SKILLS, mossa sk_* in MOVES, caso in public/js/fx.js
// e suono in public/js/audio.js. Stessa cosa per armi (WEAPONS) e difese (DEFENSES).

export const BIT = { L: 1, R: 2, U: 4, D: 8, LP: 16, HK: 32, WP: 64, SK: 128, BL: 256 };

export const STAGE = { min: -6.5, max: 6.5 };
export const MAX_HP = 1000;
export const MAX_METER = 1000;
export const ROUND_SECONDS = 60;

const BASE = {
  startup: 8, active: 3, recovery: 12,
  damage: 50, hitstun: 14, blockstun: 9,
  push: 1.8, lift: 0, kd: 0,
  level: 'mid', reach: 0.7, y: 1.15, h: 0.34,
  cancel: [], anim: 'punch', sfx: 'fist',
  element: null, status: null, statusTime: 0,
  meter: 0, cd: 0, dash: 0,
  hits: null, proj: null, volley: null, pellets: null,
  teleport: null, spike: false, throwMove: false,
};

function M(id, extra) {
  return { ...BASE, ...extra, id };
}

export const MOVES = {
  jab: M('jab', {
    startup: 4, active: 3, recovery: 10, damage: 40, hitstun: 15, blockstun: 8,
    push: 1.35, level: 'high', reach: 0.58, y: 1.28, h: 0.22,
    cancel: ['jab', 'heavy', 'weapon', 'skill'], anim: 'punch', sfx: 'fist', dash: 0.6, track: true,
  }),
  heavy: M('heavy', {
    startup: 11, active: 4, recovery: 16, damage: 78, hitstun: 18, blockstun: 12,
    push: 2.4, level: 'mid', reach: 0.78, y: 1.05, h: 0.36,
    cancel: ['weapon', 'skill'], anim: 'kick', sfx: 'foot', dash: 1.1,
  }),
  clight: M('clight', {
    startup: 5, active: 3, recovery: 10, damage: 32, hitstun: 13, blockstun: 8,
    push: 1.1, level: 'low', reach: 0.55, y: 0.48, h: 0.24,
    cancel: ['sweep', 'jab'], anim: 'sweep', sfx: 'fist', track: true,
  }),
  sweep: M('sweep', {
    startup: 12, active: 4, recovery: 18, damage: 74, hitstun: 16, blockstun: 12,
    push: 2.6, kd: 1, level: 'low', reach: 0.95, y: 0.32, h: 0.26,
    cancel: [], anim: 'sweep', sfx: 'foot', dash: 1.4,
  }),
  jlight: M('jlight', {
    startup: 6, active: 6, recovery: 12, damage: 48, hitstun: 14, blockstun: 10,
    push: 1.4, level: 'overhead', reach: 0.55, y: 0.85, h: 0.3,
    anim: 'punch', sfx: 'fist',
  }),
  jheavy: M('jheavy', {
    startup: 9, active: 5, recovery: 14, damage: 86, hitstun: 18, blockstun: 12,
    push: 2.2, lift: 3.2, level: 'overhead', reach: 0.7, y: 0.7, h: 0.36,
    anim: 'kick', sfx: 'foot',
  }),
  presa: M('presa', {
    startup: 7, active: 3, recovery: 18, damage: 120, hitstun: 8, blockstun: 1,
    push: 2.2, lift: 2.8, kd: 2, level: 'throw', reach: 0.62, y: 1.0, h: 0.6,
    anim: 'throw', sfx: 'blunt', throwMove: true,
  }),
  wp_katana1: M('wp_katana1', {
    startup: 6, active: 3, recovery: 12, damage: 50, hitstun: 16, blockstun: 9,
    push: 1.5, level: 'mid', reach: 0.95, y: 1.2, h: 0.4,
    cancel: ['wp_katana2'], anim: 'slash', sfx: 'blade', dash: 1.6, track: true,
  }),
  wp_katana2: M('wp_katana2', {
    startup: 7, active: 3, recovery: 13, damage: 54, hitstun: 16, blockstun: 9,
    push: 1.6, level: 'mid', reach: 1.0, y: 1.15, h: 0.42,
    cancel: ['wp_katana3'], anim: 'slash', sfx: 'blade', dash: 1.2, track: true,
  }),
  wp_katana3: M('wp_katana3', {
    startup: 10, active: 4, recovery: 20, damage: 92, hitstun: 18, blockstun: 12,
    push: 2.8, lift: 6.2, kd: 1, level: 'mid', reach: 1.05, y: 1.25, h: 0.46,
    cancel: ['skill'], anim: 'slash', sfx: 'blade', dash: 1.8, cd: 26,
  }),
  wp_spada1: M('wp_spada1', {
    startup: 10, active: 4, recovery: 14, damage: 72, hitstun: 18, blockstun: 12,
    push: 2.3, level: 'mid', reach: 0.9, y: 1.15, h: 0.42,
    cancel: ['wp_spada2'], anim: 'slash', sfx: 'blade', dash: 0.8,
  }),
  wp_spada2: M('wp_spada2', {
    startup: 13, active: 4, recovery: 20, damage: 118, hitstun: 20, blockstun: 14,
    push: 3.4, lift: 3.4, kd: 1, level: 'mid', reach: 1.0, y: 1.1, h: 0.46,
    anim: 'slash', sfx: 'blade', dash: 1.2, cd: 28,
  }),
  wp_mg: M('wp_mg', {
    startup: 8, active: 1, recovery: 16, damage: 0, reach: 0, level: 'mid',
    anim: 'gun', sfx: 'gun', cd: 48,
    volley: {
      count: 7, every: 4, spread: 0.05,
      proj: { dx: 0.7, dy: 1.25, vx: 16, vy: 0.2, grav: 0, r: 0.07, life: 28, damage: 18, level: 'mid', hitstun: 8, blockstun: 6, push: 0.7, lift: 0, kd: 0, gun: true },
    },
  }),
  wp_pistola: M('wp_pistola', {
    startup: 7, active: 1, recovery: 16, damage: 0, reach: 0, anim: 'gun', sfx: 'gun', cd: 30,
    proj: { dx: 0.65, dy: 1.28, vx: 22, vy: 0, grav: 0, r: 0.08, life: 26, damage: 98, level: 'mid', hitstun: 16, blockstun: 10, push: 2.2, lift: 0.4, kd: 0, gun: true },
  }),
  wp_bomba: M('wp_bomba', {
    startup: 14, active: 1, recovery: 18, damage: 0, reach: 0, anim: 'cast', sfx: 'explode', cd: 50,
    proj: { dx: 0.45, dy: 1.35, vx: 7.2, vy: 6.4, grav: 16, r: 0.18, life: 80, damage: 150, level: 'mid', hitstun: 18, blockstun: 10, push: 4.2, lift: 4.6, kd: 1, explode: 1.5, onGround: 'explode' },
  }),
  wp_arco: M('wp_arco', {
    startup: 13, active: 1, recovery: 16, damage: 0, reach: 0, anim: 'thrust', sfx: 'bow', cd: 28,
    proj: { dx: 0.6, dy: 1.35, vx: 13.5, vy: 3.1, grav: 7, r: 0.08, life: 55, damage: 112, level: 'mid', hitstun: 18, blockstun: 11, push: 2.4, lift: 0.6, kd: 0 },
  }),
  wp_nunchaku: M('wp_nunchaku', {
    startup: 6, active: 2, recovery: 14, damage: 24, hitstun: 12, blockstun: 8,
    push: 0.7, level: 'mid', reach: 0.68, y: 1.15, h: 0.4,
    hits: [7, 11, 15, 19, 23], anim: 'spin', sfx: 'blunt', cd: 24, track: true,
  }),
  wp_lancia: M('wp_lancia', {
    startup: 10, active: 3, recovery: 16, damage: 90, hitstun: 17, blockstun: 11,
    push: 2.6, level: 'mid', reach: 1.42, y: 1.12, h: 0.22,
    anim: 'thrust', sfx: 'blade', dash: 4.6, cd: 22,
  }),
  wp_ascia: M('wp_ascia', {
    startup: 18, active: 5, recovery: 24, damage: 156, hitstun: 20, blockstun: 14,
    push: 3.2, lift: 6.8, kd: 2, level: 'overhead', reach: 0.82, y: 1.35, h: 0.5,
    anim: 'smash', sfx: 'blunt', cd: 40,
  }),
  wp_shotgun: M('wp_shotgun', {
    startup: 12, active: 1, recovery: 22, damage: 0, reach: 0, anim: 'gun', sfx: 'gun', cd: 42,
    pellets: {
      count: 6, spread: 0.16, speed: 15,
      proj: { dx: 0.7, dy: 1.22, grav: 0.4, r: 0.09, life: 9, damage: 30, level: 'mid', hitstun: 14, blockstun: 8, push: 3.4, lift: 1.2, kd: 0, gun: true },
    },
  }),
  sk_suono: M('sk_suono', {
    startup: 12, active: 1, recovery: 16, damage: 0, reach: 0, anim: 'cast', sfx: 'suono',
    element: 'suono', meter: 300, cd: 40,
    proj: { dx: 0.55, dy: 1.2, vx: 11, vy: 0, grav: 0, r: 0.46, life: 36, damage: 108, level: 'mid', hitstun: 26, blockstun: 12, push: 3.2, lift: 0.2, kd: 0, element: 'suono', status: 'stun', statusTime: 48 },
  }),
  sk_fuoco: M('sk_fuoco', {
    startup: 14, active: 1, recovery: 16, damage: 0, reach: 0, anim: 'cast', sfx: 'fuoco',
    element: 'fuoco', meter: 340, cd: 42,
    proj: { dx: 0.5, dy: 1.25, vx: 8.6, vy: 0.4, grav: 0.6, r: 0.34, life: 48, damage: 132, level: 'mid', hitstun: 18, blockstun: 11, push: 2.4, lift: 1.1, kd: 0, element: 'fuoco', status: 'burn', statusTime: 110 },
  }),
  sk_vento: M('sk_vento', {
    startup: 10, active: 3, recovery: 16, damage: 38, hitstun: 12, blockstun: 8,
    push: 5.8, level: 'mid', reach: 1.75, y: 1.1, h: 0.7,
    hits: [11, 17, 23], anim: 'cast', sfx: 'vento', element: 'vento', meter: 320, cd: 40,
  }),
  sk_acqua: M('sk_acqua', {
    startup: 13, active: 1, recovery: 16, damage: 0, reach: 0, anim: 'cast', sfx: 'acqua',
    element: 'acqua', meter: 320, cd: 40,
    proj: { dx: 0.5, dy: 1.15, vx: 9.2, vy: 0, grav: 0, r: 0.4, life: 40, damage: 96, level: 'mid', hitstun: 16, blockstun: 10, push: 2.8, lift: 0, kd: 0, element: 'acqua', status: 'slow', statusTime: 110 },
  }),
  sk_fulmine: M('sk_fulmine', {
    startup: 8, active: 1, recovery: 18, damage: 0, reach: 0, anim: 'cast', sfx: 'fulmine',
    element: 'fulmine', meter: 380, cd: 46,
    proj: { dx: 0.4, dy: 1.3, vx: 24, vy: 0, grav: 0, r: 0.16, life: 22, damage: 148, level: 'mid', hitstun: 22, blockstun: 10, push: 2.2, lift: 0.8, kd: 0, element: 'fulmine', status: 'stun', statusTime: 36 },
  }),
  sk_ghiaccio: M('sk_ghiaccio', {
    startup: 14, active: 1, recovery: 16, damage: 0, reach: 0, anim: 'cast', sfx: 'ghiaccio',
    element: 'ghiaccio', meter: 360, cd: 44,
    proj: { dx: 0.5, dy: 1.35, vx: 10.5, vy: 1.2, grav: 3, r: 0.2, life: 46, damage: 114, level: 'mid', hitstun: 16, blockstun: 10, push: 1.4, lift: 0, kd: 0, element: 'ghiaccio', status: 'root', statusTime: 40 },
  }),
  sk_terra: M('sk_terra', {
    startup: 16, active: 4, recovery: 18, damage: 142, hitstun: 16, blockstun: 12,
    push: 1.2, lift: 7.2, kd: 2, level: 'low', reach: 0.5, y: 0.4, h: 0.7,
    anim: 'cast', sfx: 'terra', element: 'terra', meter: 420, cd: 48, spike: true,
  }),
  sk_luce: M('sk_luce', {
    startup: 16, active: 1, recovery: 18, damage: 0, reach: 0, anim: 'cast', sfx: 'luce',
    element: 'luce', meter: 460, cd: 50,
    proj: { dx: 0.35, dy: 1.3, vx: 28, vy: 0, grav: 0, r: 0.18, life: 18, damage: 176, level: 'mid', hitstun: 18, blockstun: 10, push: 3.1, lift: 0.4, kd: 0, element: 'luce' },
  }),
  sk_ombra: M('sk_ombra', {
    startup: 11, active: 4, recovery: 18, damage: 136, hitstun: 20, blockstun: 12,
    push: 2.2, level: 'mid', reach: 0.72, y: 1.15, h: 0.4,
    anim: 'slash', sfx: 'ombra', element: 'ombra', meter: 400, cd: 46, teleport: 'behind', dash: 0,
  }),
  sk_veleno: M('sk_veleno', {
    startup: 12, active: 1, recovery: 16, damage: 0, reach: 0, anim: 'cast', sfx: 'veleno',
    element: 'veleno', meter: 340, cd: 42,
    proj: { dx: 0.4, dy: 1.2, vx: 7.2, vy: 1.5, grav: 2.2, r: 0.48, life: 70, damage: 64, level: 'mid', hitstun: 12, blockstun: 8, push: 1.2, lift: 0, kd: 0, element: 'veleno', status: 'poison', statusTime: 150, onGround: 'slide' },
  }),
};

export function moveLength(m) {
  if (!m) return 1;
  let n = m.startup + m.active + m.recovery;
  if (m.volley) n = m.startup + m.volley.count * m.volley.every + m.recovery;
  if (m.hits && m.hits.length) n = Math.max(n, m.hits[m.hits.length - 1] + m.recovery);
  return n;
}

export const SKILLS = [
  { id: 'suono', name: 'Suono', element: 'suono', move: 'sk_suono', color: '#8fd4ff', zoning: true, desc: 'Onda d\'urto. Stordisce chi non ha protezione.' },
  { id: 'fuoco', name: 'Fuoco', element: 'fuoco', move: 'sk_fuoco', color: '#ff6a2a', zoning: true, desc: 'Palla di fuoco che continua a bruciare.' },
  { id: 'vento', name: 'Vento', element: 'vento', move: 'sk_vento', color: '#d5ffe8', zoning: false, desc: 'Raffica larga che spinge lontano.' },
  { id: 'acqua', name: 'Acqua', element: 'acqua', move: 'sk_acqua', color: '#3aa0ff', zoning: true, desc: 'Getto che rallenta i movimenti.' },
  { id: 'fulmine', name: 'Fulmine', element: 'fulmine', move: 'sk_fulmine', color: '#ffe56a', zoning: true, desc: 'Dardo rapidissimo, colpisce di netto.' },
  { id: 'ghiaccio', name: 'Ghiaccio', element: 'ghiaccio', move: 'sk_ghiaccio', color: '#b9f6ff', zoning: true, desc: 'Scheggia che inchioda a terra.' },
  { id: 'terra', name: 'Terra', element: 'terra', move: 'sk_terra', color: '#c47a3a', zoning: false, desc: 'Punta di roccia. Lancia in aria.' },
  { id: 'luce', name: 'Luce', element: 'luce', move: 'sk_luce', color: '#fff4c8', zoning: true, desc: 'Raggio stretto, danno alto.' },
  { id: 'ombra', name: 'Ombra', element: 'ombra', move: 'sk_ombra', color: '#b9a0ff', zoning: false, desc: 'Passo nell\'ombra e colpo alle spalle.' },
  { id: 'veleno', name: 'Veleno', element: 'veleno', move: 'sk_veleno', color: '#7dff6a', zoning: true, desc: 'Nube tossica che resta a terra.' },
];

export const WEAPONS = [
  { id: 'katana', name: 'Katana', move: 'wp_katana1', range: 'close', kind: 'blade', desc: 'Tre fendenti veloci. L\'ultimo lancia.' },
  { id: 'spada', name: 'Spada', move: 'wp_spada1', range: 'close', kind: 'blade', desc: 'Due colpi pesanti e larghi.' },
  { id: 'mitra', name: 'Mitragliatrice', move: 'wp_mg', range: 'far', kind: 'gun', desc: 'Raffica di proiettili.' },
  { id: 'pistola', name: 'Pistola', move: 'wp_pistola', range: 'far', kind: 'gun', desc: 'Colpo singolo, preciso.' },
  { id: 'bombe', name: 'Bombe', move: 'wp_bomba', range: 'mid', kind: 'explosive', desc: 'Granata a parabola. Esplode.' },
  { id: 'arco', name: 'Arco', move: 'wp_arco', range: 'far', kind: 'bow', desc: 'Freccia a medio raggio.' },
  { id: 'nunchaku', name: 'Nunchaku', move: 'wp_nunchaku', range: 'close', kind: 'flurry', desc: 'Raffica ravvicinata.' },
  { id: 'lancia', name: 'Lancia', move: 'wp_lancia', range: 'mid', kind: 'pole', desc: 'Affondo lungo.' },
  { id: 'ascia', name: 'Ascia', move: 'wp_ascia', range: 'close', kind: 'blunt', desc: 'Colpo lento dall\'alto. Schianta.' },
  { id: 'fucile', name: 'Fucile a pompa', move: 'wp_shotgun', range: 'close', kind: 'gun', desc: 'Rosata potente da vicino.' },
];

export const DEFENSES = [
  { id: 'tappi', name: 'Tappi', counters: 'suono', color: '#8fd4ff', desc: 'Forte contro Suono. Taglia stordimento e danno.' },
  { id: 'ignifugo', name: 'Tuta ignifuga', counters: 'fuoco', color: '#ff6a2a', desc: 'Forte contro Fuoco. Spegne le bruciature.' },
  { id: 'ancora', name: 'Ancora', counters: 'vento', color: '#d5ffe8', desc: 'Forte contro Vento. Quasi non ti sposta.' },
  { id: 'impermeabile', name: 'Mantello', counters: 'acqua', color: '#3aa0ff', desc: 'Forte contro Acqua. Niente rallentamento.' },
  { id: 'isolante', name: 'Isolante', counters: 'fulmine', color: '#ffe56a', desc: 'Forte contro Fulmine.' },
  { id: 'termico', name: 'Termico', counters: 'ghiaccio', color: '#b9f6ff', desc: 'Forte contro Ghiaccio. Non resti bloccato.' },
  { id: 'sismico', name: 'Stivali sismici', counters: 'terra', color: '#c47a3a', desc: 'Forte contro Terra. Niente lancio.' },
  { id: 'visiera', name: 'Visiera', counters: 'luce', color: '#fff4c8', desc: 'Forte contro Luce.' },
  { id: 'lanterna', name: 'Lanterna', counters: 'ombra', color: '#b9a0ff', desc: 'Forte contro Ombra. Rivela il passo.' },
  { id: 'antidoto', name: 'Antidoto', counters: 'veleno', color: '#7dff6a', desc: 'Forte contro Veleno. Niente nube.' },
];

export const SKILL_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
export const WEAPON_BY_ID = Object.fromEntries(WEAPONS.map((s) => [s.id, s]));
export const DEFENSE_BY_ID = Object.fromEntries(DEFENSES.map((s) => [s.id, s]));
export const SKILL_MOVE = Object.fromEntries(SKILLS.map((s) => [s.id, s.move]));
export const WEAPON_MOVE = Object.fromEntries(WEAPONS.map((s) => [s.id, s.move]));
export const DEFENSE_ELEMENT = Object.fromEntries(DEFENSES.map((d) => [d.id, d.counters]));

export const GENDERS = [
  { id: 'm', label: 'Maschio' },
  { id: 'f', label: 'Femmina' },
];
export const SKINS = [
  { id: 'chiara', label: 'Chiara', hex: '#f3d0b8' },
  { id: 'pesca', label: 'Pesca', hex: '#e0aa84' },
  { id: 'oliva', label: 'Oliva', hex: '#a56b40' },
  { id: 'scura', label: 'Scura', hex: '#5a3a2a' },
];
export const HAIRS = [
  { id: 'rasato', label: 'Rasato' },
  { id: 'corto', label: 'Corto' },
  { id: 'medio', label: 'Medio' },
  { id: 'lungo', label: 'Lungo' },
  { id: 'coda', label: 'Coda' },
  { id: 'ricci', label: 'Ricci' },
  { id: 'cresta', label: 'Cresta' },
  { id: 'treccia', label: 'Treccia' },
];
export const HAIR_COLORS = [
  { id: 'nero', label: 'Nero', hex: '#1a120e' },
  { id: 'castano', label: 'Castano', hex: '#6b3e22' },
  { id: 'biondo', label: 'Biondo', hex: '#e6c36a' },
  { id: 'rame', label: 'Rame', hex: '#b7410e' },
  { id: 'bianco', label: 'Bianco', hex: '#efeae2' },
  { id: 'blu', label: 'Blu', hex: '#243f88' },
  { id: 'viola', label: 'Viola', hex: '#6a2d86' },
];
export const EYES = [
  { id: 'marrone', label: 'Marrone', hex: '#5a3a22' },
  { id: 'azzurro', label: 'Azzurro', hex: '#3c88c8' },
  { id: 'verde', label: 'Verde', hex: '#3f8f62' },
  { id: 'grigio', label: 'Grigio', hex: '#8d97a3' },
  { id: 'ambra', label: 'Ambra', hex: '#c4842a' },
  { id: 'viola', label: 'Viola', hex: '#7a4ea3' },
];
export const TOPS = [
  { id: 'maglietta', label: 'Maglietta' },
  { id: 'felpa', label: 'Felpa' },
  { id: 'giacca', label: 'Giacca' },
  { id: 'canotta', label: 'Canotta' },
];
export const TOP_COLORS = [
  { id: 'nero', label: 'Nero', hex: '#1b1d22' },
  { id: 'bianco', label: 'Bianco', hex: '#e7e2d8' },
  { id: 'rosso', label: 'Rosso', hex: '#9d2b2b' },
  { id: 'blu', label: 'Blu', hex: '#243e66' },
  { id: 'verde', label: 'Verde', hex: '#2f5a45' },
  { id: 'sabbia', label: 'Sabbia', hex: '#c2a36b' },
  { id: 'bordeaux', label: 'Bordeaux', hex: '#6e2438' },
  { id: 'grigio', label: 'Grigio', hex: '#6e737c' },
];
export const BOTTOMS = [
  { id: 'jeans', label: 'Jeans' },
  { id: 'pantaloni', label: 'Pantaloni' },
  { id: 'tuta', label: 'Tuta' },
];
export const BOTTOM_COLORS = [
  { id: 'denim', label: 'Denim', hex: '#35527a' },
  { id: 'nero', label: 'Nero', hex: '#1a1c20' },
  { id: 'grigio', label: 'Grigio', hex: '#5c6168' },
  { id: 'cachi', label: 'Cachi', hex: '#6d6842' },
  { id: 'marrone', label: 'Marrone', hex: '#5a3e2b' },
];
export const SHOES = [
  { id: 'sneakers', label: 'Sneakers' },
  { id: 'stivali', label: 'Stivali' },
  { id: 'scarpe', label: 'Scarpe' },
];
export const SHOE_COLORS = [
  { id: 'nero', label: 'Nero', hex: '#141414' },
  { id: 'bianco', label: 'Bianco', hex: '#ece7df' },
  { id: 'rosso', label: 'Rosso', hex: '#8e2a2a' },
  { id: 'marrone', label: 'Marrone', hex: '#6a4a32' },
];

export const DEFAULT_LOOK = {
  gender: 'm', skin: 'pesca', hair: 'corto', hairColor: 'castano', eyes: 'marrone',
  top: 'giacca', topColor: 'nero', bottom: 'jeans', bottomColor: 'denim',
  shoes: 'stivali', shoeColor: 'nero',
};

function pick(list, id, fallback) {
  return list.some((x) => x.id === id) ? id : fallback;
}

export function sanitizeLook(look) {
  const l = look || {};
  const d = DEFAULT_LOOK;
  return {
    gender: pick(GENDERS, l.gender, d.gender),
    skin: pick(SKINS, l.skin, d.skin),
    hair: pick(HAIRS, l.hair, d.hair),
    hairColor: pick(HAIR_COLORS, l.hairColor, d.hairColor),
    eyes: pick(EYES, l.eyes, d.eyes),
    top: pick(TOPS, l.top, d.top),
    topColor: pick(TOP_COLORS, l.topColor, d.topColor),
    bottom: pick(BOTTOMS, l.bottom, d.bottom),
    bottomColor: pick(BOTTOM_COLORS, l.bottomColor, d.bottomColor),
    shoes: pick(SHOES, l.shoes, d.shoes),
    shoeColor: pick(SHOE_COLORS, l.shoeColor, d.shoeColor),
  };
}

export function hexOf(list, id) {
  return (list.find((x) => x.id === id) || list[0]).hex;
}

export function sanitizeLoadout(p) {
  const src = p || {};
  return {
    skill: SKILL_BY_ID[src.skill] ? src.skill : 'fuoco',
    weapon: WEAPON_BY_ID[src.weapon] ? src.weapon : 'katana',
    defense: DEFENSE_BY_ID[src.defense] ? src.defense : 'ignifugo',
    look: sanitizeLook(src.look),
  };
}

export const ARENAS = [
  {
    id: 'dojo', name: 'Dojo delle lanterne', surface: 'wood', ambient: 'dojo',
    sky: '#140e0c', fog: '#2a1c16', ground: '#4a3022',
    key: '#ffb15a', keyI: 1.35, fill: '#8ea0c4', fillI: 0.42, rim: '#ffd2a8', rimI: 0.72,
    backdrop: '/assets/arena-dojo.jpg', crop: 0.28, expo: 1.05,
  },
  {
    id: 'tetto', name: 'Tetto sotto la pioggia', surface: 'wet', ambient: 'rain',
    sky: '#070b12', fog: '#101826', ground: '#12161c',
    key: '#b7ddff', keyI: 1.05, fill: '#163a62', fillI: 0.55, rim: '#ff4f92', rimI: 0.9,
    backdrop: '/assets/arena-rooftop.jpg', crop: 0.34, expo: 0.98,
  },
  {
    id: 'cava', name: 'Cava al tramonto', surface: 'stone', ambient: 'canyon',
    sky: '#2a120c', fog: '#4a2818', ground: '#6a5344',
    key: '#ff7a3c', keyI: 1.45, fill: '#4a3058', fillI: 0.38, rim: '#ffd27a', rimI: 0.8,
    backdrop: '/assets/arena-quarry.jpg', crop: 0.22, expo: 1.12,
  },
];
export const ARENA_BY_ID = Object.fromEntries(ARENAS.map((a) => [a.id, a]));

export const DIFFICULTIES = [
  { id: 0, name: 'Facile', blurb: 'Reagisce tardi, blocca poco.' },
  { id: 1, name: 'Normale', blurb: 'Usa armi, abilità e parate.' },
  { id: 2, name: 'Difficile', blurb: 'Punisci lento e ti punisce.' },
];

export function randomLoadout(seed) {
  let v = (seed >>> 0) || 1;
  const r = () => {
    v = (Math.imul(v ^ (v >>> 15), 2246822519) + 0x6d2b79f5) >>> 0;
    return v / 4294967296;
  };
  const pickR = (list) => list[(r() * list.length) | 0].id;
  return sanitizeLoadout({
    skill: pickR(SKILLS),
    weapon: pickR(WEAPONS),
    defense: pickR(DEFENSES),
    look: {
      gender: pickR(GENDERS),
      skin: pickR(SKINS),
      hair: pickR(HAIRS),
      hairColor: pickR(HAIR_COLORS),
      eyes: pickR(EYES),
      top: pickR(TOPS),
      topColor: pickR(TOP_COLORS),
      bottom: pickR(BOTTOMS),
      bottomColor: pickR(BOTTOM_COLORS),
      shoes: pickR(SHOES),
      shoeColor: pickR(SHOE_COLORS),
    },
  });
}
