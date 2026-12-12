// Simulazione del picchiaduro. Nessun DOM: gira nel browser e su Node.
// Un passo = 1/60 di secondo. Stesso codice per il robot, il replay e il PvP.
import {
  BIT, STAGE, MAX_HP, MAX_METER, ROUND_SECONDS, MOVES, moveLength,
  SKILL_MOVE, WEAPON_MOVE, DEFENSE_ELEMENT, sanitizeLoadout, ARENAS,
} from './content.js';
import { botMask } from './ai.js';

const DT = 1 / 60;
const GRAV = 20.5;

export { BIT, STAGE };

export function decodeMask(m) {
  m |= 0;
  return {
    left: !!(m & BIT.L), right: !!(m & BIT.R), up: !!(m & BIT.U), down: !!(m & BIT.D),
    light: !!(m & BIT.LP), heavy: !!(m & BIT.HK), weapon: !!(m & BIT.WP),
    skill: !!(m & BIT.SK), block: !!(m & BIT.BL),
  };
}

function buf0() {
  return { light: 0, heavy: 0, weapon: 0, skill: 0, up: 0 };
}

function makeFighter(raw, id, x, facing, bot) {
  const load = sanitizeLoadout(raw);
  return {
    id, name: String(raw?.name || (bot ? 'AUTOMATA' : 'Giocatore')).slice(0, 16),
    bot: !!bot,
    look: load.look, skill: load.skill, weapon: load.weapon, defense: load.defense,
    x, y: 0, vx: 0, vy: 0, facing,
    hp: MAX_HP, maxHp: MAX_HP, meter: 640, maxMeter: MAX_METER, rounds: 0,
    state: 'idle', sf: 0, move: '', mf: 0,
    crouch: false, airborne: false, airAction: false,
    combo: 0, comboTimer: 0, juggle: 0,
    invuln: 0, hitstun: 0, blockstun: 0, staggerT: 0, downT: 0, wake: 0, landLock: 0,
    skillCd: 0, weaponCd: 0,
    burn: 0, poison: 0, slow: 0, root: 0, extraStun: 0,
    inputMask: 0, prevMask: 0, buf: buf0(),
    did: {}, connected: false, markedX: x, pendingDown: false,
    blockHold: 0, blockWas: false,
    tapF: -99, tapB: -99, runHold: 0,
    stepAcc: 0, foot: 0,
    hurtFrame: -1, hurtBy: -1,
    mem: { queue: [] },
  };
}

export function createMatch(opts = {}) {
  const p1 = opts.p1 || {};
  const p2 = opts.p2 || { name: 'AUTOMATA' };
  const arena = ARENAS.some((a) => a.id === opts.arena) ? opts.arena : 'dojo';
  const surface = ARENAS.find((a) => a.id === arena).surface;
  const seconds = opts.seconds || ROUND_SECONDS;
  const match = {
    fighters: [
      makeFighter(p1, 0, -2.55, 1, !!p1.bot),
      makeFighter(p2, 1, 2.55, -1, p2.bot !== false && !p2.human),
    ],
    projectiles: [],
    events: [],
    frame: 0,
    round: 1,
    phase: opts.skipIntro ? 'fight' : 'intro',
    phaseFrame: 0,
    timeLeft: seconds * 60,
    roundFrames: seconds * 60,
    hitstop: 0,
    rng: (opts.seed >>> 0) || 1,
    winner: null,
    arena,
    surface,
    difficulty: Math.max(0, Math.min(2, opts.difficulty | 0)),
    nextPid: 1,
    koDraw: false,
  };
  if (p2.human) match.fighters[1].bot = false;
  if (p1.bot) match.fighters[0].bot = true;
  return match;
}

export function step(match) {
  match.events = [];
  if (match.phase === 'end') return match.events;
  match.frame++;

  if (match.phase === 'intro') {
    if (match.phaseFrame === 0) match.events.push({ t: 'round', n: match.round });
    if (match.phaseFrame === 44) match.events.push({ t: 'fight' });
    match.phaseFrame++;
    if (match.phaseFrame >= 66) {
      match.phase = 'fight';
      match.phaseFrame = 0;
    }
    return match.events;
  }

  if (match.hitstop > 0) {
    if (match.phase === 'fight') {
      for (const f of match.fighters) {
        if (!f.bot) rememberPress(f);
        else f.prevMask = f.inputMask;
      }
    }
    match.hitstop--;
    return match.events;
  }

  const fighting = match.phase === 'fight';
  if (fighting) match.timeLeft--;

  for (const f of match.fighters) {
    if (!fighting) f.inputMask = 0;
    else if (f.bot) f.inputMask = botMask(match, f);
  }

  for (const f of match.fighters) preTick(match, f, fighting);
  resolveMelee(match);
  for (const f of match.fighters) physics(match, f);
  separate(match);
  tickProjectiles(match);
  resolveDeath(match);

  if (fighting && match.phase === 'fight' && match.timeLeft <= 0) timeout(match);

  if (match.phase === 'ko') {
    match.phaseFrame++;
    if (match.phaseFrame > 96) advance(match);
  }

  for (const f of match.fighters) f.prevMask = f.inputMask;
  return match.events;
}

function advance(match) {
  const a = match.fighters[0];
  const b = match.fighters[1];
  if (a.rounds >= 2 || b.rounds >= 2 || match.round >= 5) {
    match.phase = 'end';
    match.winner = a.rounds === b.rounds ? -1 : a.rounds > b.rounds ? 0 : 1;
    match.events.push({ t: 'end', winner: match.winner, rounds: [a.rounds, b.rounds] });
    return;
  }
  match.round++;
  resetRound(match);
  match.phase = 'intro';
  match.phaseFrame = 0;
}

function resetRound(match) {
  const xs = [-2.55, 2.55];
  for (const f of match.fighters) {
    f.x = xs[f.id];
    f.y = 0; f.vx = 0; f.vy = 0;
    f.facing = f.id === 0 ? 1 : -1;
    f.hp = f.maxHp;
    f.state = 'idle'; f.sf = 0; f.move = ''; f.mf = 0;
    f.airborne = false; f.crouch = false; f.airAction = false;
    f.burn = f.poison = f.slow = f.root = 0;
    f.combo = 0; f.comboTimer = 0; f.juggle = 0;
    f.invuln = 0; f.hitstun = 0; f.pendingDown = false;
    f.skillCd = 0; f.weaponCd = 0;
    f.meter = Math.max(280, f.meter);
    f.buf = buf0();
    f.inputMask = 0;
    f.mem.queue.length = 0;
  }
  match.projectiles = [];
  match.timeLeft = match.roundFrames;
  match.hitstop = 0;
}

function timeout(match) {
  const a = match.fighters[0];
  const b = match.fighters[1];
  let winner = -1;
  if (a.hp > b.hp) { a.rounds++; winner = 0; }
  else if (b.hp > a.hp) { b.rounds++; winner = 1; }
  match.phase = 'ko';
  match.phaseFrame = 0;
  match.events.push({ t: 'time', winner });
}

function rememberPress(f) {
  const inp = decodeMask(f.inputMask);
  const prev = decodeMask(f.prevMask);
  for (const k of ['light', 'heavy', 'weapon', 'skill', 'up']) {
    if (inp[k] && !prev[k]) f.buf[k] = 12;
  }
  f.prevMask = f.inputMask;
}

function foeOf(match, f) {
  return match.fighters[f.id ^ 1];
}

function holdingBack(f, inp) {
  return f.facing === 1 ? inp.left : inp.right;
}
function holdingForward(f, inp) {
  return f.facing === 1 ? inp.right : inp.left;
}
function slowMul(f) {
  if (f.root > 0) return 0;
  return f.slow > 0 ? 0.58 : 1;
}

function preTick(match, f, allow) {
  const inp = decodeMask(f.inputMask);
  const prev = decodeMask(f.prevMask);
  f.sf++;

  if (f.skillCd > 0) f.skillCd--;
  if (f.weaponCd > 0) f.weaponCd--;
  if (f.invuln > 0) f.invuln--;
  if (f.comboTimer > 0) {
    f.comboTimer--;
    if (f.comboTimer === 0) { f.combo = 0; f.juggle = 0; }
  }
  tickStatus(match, f);

  if (allow) {
    for (const k of ['light', 'heavy', 'weapon', 'skill', 'up']) {
      if (inp[k] && !prev[k]) f.buf[k] = 9;
      else if (f.buf[k] > 0) f.buf[k]--;
    }
    const block = inp.block || holdingBack(f, inp);
    if (block && !f.blockWas) f.blockHold = 1;
    else if (block) f.blockHold++;
    else f.blockHold = 0;
    f.blockWas = block;
  }

  if (!allow) {
    if (f.state === 'down') {
      f.downT--;
      f.invuln = Math.max(f.invuln, 1);
      if (f.downT <= 0) { f.state = 'wakeup'; f.wake = 14; f.invuln = 12; }
    } else if (f.state === 'wakeup') {
      f.wake--;
      if (f.wake <= 0) f.state = 'idle';
    }
    return;
  }

  if (f.state === 'down') {
    f.downT--;
    f.vx *= 0.9;
    f.invuln = Math.max(f.invuln, 1);
    if (f.downT <= 0) { f.state = 'wakeup'; f.wake = 16; f.invuln = 10; }
    return;
  }
  if (f.state === 'wakeup') {
    f.wake--;
    f.vx *= 0.8;
    if (f.wake <= 0) f.state = 'idle';
    return;
  }
  if (f.state === 'hit') {
    f.hitstun--;
    f.vx *= 0.94;
    if (f.hitstun <= 0) f.state = f.y > 0.04 ? 'air' : 'idle';
    return;
  }
  if (f.state === 'stagger') {
    f.staggerT--;
    f.vx *= 0.92;
    if (f.staggerT <= 0) f.state = 'idle';
    return;
  }
  if (f.state === 'launch') return;
  if (f.state === 'land') {
    f.landLock--;
    f.vx *= 0.72;
    if (f.landLock <= 0) f.state = 'idle';
    return;
  }
  if (f.state === 'backdash') {
    f.vx = -f.facing * (f.sf < 10 ? 6.2 : 1.4);
    if (f.sf > 3 && f.sf < 12) f.invuln = Math.max(f.invuln, 1);
    if (f.sf >= 16) f.state = 'idle';
    return;
  }
  if (f.state === 'jumpsquat') {
    f.vx *= 0.7;
    if (f.sf >= 4) {
      f.vy = 7.25;
      f.airborne = true;
      f.state = 'air';
      f.airAction = false;
      match.events.push({ t: 'jump', who: f.id });
    }
    return;
  }
  if (f.blockstun > 0) {
    f.blockstun--;
    f.state = 'block';
    f.vx *= 0.9;
    if (f.blockstun > 0) return;
  }
  if (f.state === 'attack') {
    advanceAttack(match, f);
    return;
  }

  if (f.y > 0.05) {
    f.state = 'air';
    if (!f.airAction && f.root <= 0) {
      const mv = f.buf.heavy > 0 ? 'jheavy' : f.buf.light > 0 ? 'jlight' : '';
      if (mv) { startMove(match, f, mv); f.airAction = true; return; }
    }
    const dir = inp.left && !inp.right ? -1 : inp.right && !inp.left ? 1 : 0;
    const target = dir * 3.5 * (f.root > 0 ? 0 : f.slow > 0 ? 0.58 : 1);
    f.vx += (target - f.vx) * 0.08;
    return;
  }

  const backPress = holdingBack(f, inp) && !holdingBack(f, prev);
  if (backPress) {
    if (match.frame - f.tapB < 16) {
      f.state = 'backdash';
      f.sf = 0;
      return;
    }
    f.tapB = match.frame;
  }
  if (f.buf.up > 0 && !inp.down && f.root <= 0) {
    f.buf.up = 0;
    f.state = 'jumpsquat';
    f.sf = 0;
    return;
  }

  const mv = pickGround(f, inp);
  if (mv && f.root <= 0) { startMove(match, f, mv); return; }

  if ((inp.block || holdingBack(f, inp)) && !holdingForward(f, inp)) {
    f.state = 'block';
    f.crouch = !!inp.down;
    f.vx = holdingBack(f, inp) && !inp.down ? -f.facing * 1.15 * slowMul(f) : 0;
    face(match, f);
    return;
  }

  f.crouch = !!inp.down && f.root <= 0;
  if (f.crouch) {
    f.state = 'crouch';
    f.vx *= 0.7;
    f.runHold = 0;
    face(match, f);
    return;
  }

  const dir = inp.left && !inp.right ? -1 : inp.right && !inp.left ? 1 : 0;
  if (dir !== 0 && f.root <= 0) {
    const forward = dir === f.facing;
    const fwdPress = holdingForward(f, inp) && !holdingForward(f, prev);
    if (fwdPress) {
      if (match.frame - f.tapF < 16) f.runHold = 22;
      f.tapF = match.frame;
    }
    if (forward) f.runHold++;
    else f.runHold = 0;
    const running = forward && f.runHold > 15;
    const spd = (running ? 5.2 : 2.2) * slowMul(f);
    const target = dir * spd;
    const acc = running ? 0.42 : 0.28;
    const d = target - f.vx;
    f.vx += Math.sign(d) * Math.min(Math.abs(d), acc);
    f.state = running ? 'run' : 'walk';
    f.stepAcc++;
    const period = running ? 8 : 13;
    if (f.stepAcc >= period) {
      f.stepAcc = 0;
      f.foot ^= 1;
      match.events.push({ t: 'step', who: f.id, run: running ? 1 : 0, foot: f.foot, surface: match.surface });
    }
  } else {
    f.state = 'idle';
    f.runHold = 0;
    f.vx *= 0.74;
    f.stepAcc = 0;
  }
  face(match, f);
}

function face(match, f) {
  const o = foeOf(match, f);
  if (Math.abs(o.x - f.x) > 0.05) f.facing = o.x >= f.x ? 1 : -1;
}

function pickGround(f, inp) {
  const sk = SKILL_MOVE[f.skill];
  const wp = WEAPON_MOVE[f.weapon];
  const skMove = sk && MOVES[sk];
  if (f.buf.skill > 0 && skMove && f.meter >= (skMove.meter || 0) && f.skillCd <= 0) return sk;
  if (f.buf.weapon > 0 && wp && MOVES[wp] && f.weaponCd <= 0) return wp;
  const down = f.crouch || inp.down;
  if (f.buf.light > 0 && f.buf.heavy > 0 && !down) return 'presa';
  if (down) {
    if (f.buf.heavy > 0) return 'sweep';
    if (f.buf.light > 0) return 'clight';
  }
  if (f.buf.heavy > 0) return 'heavy';
  if (f.buf.light > 0) return 'jab';
  return '';
}

function startMove(match, f, id) {
  const m = MOVES[id];
  if (!m) return;
  f.state = 'attack';
  f.move = id;
  f.mf = 0;
  f.sf = 0;
  f.did = {};
  f.connected = false;
  f.crouch = false;
  if (m.meter) f.meter = Math.max(0, f.meter - m.meter);
  if (m.cd) {
    if (m.element) f.skillCd = m.cd;
    else f.weaponCd = m.cd;
  }
  if (m.element) f.buf.skill = 0;
  else if (id.startsWith('wp_')) f.buf.weapon = 0;
  else if (id === 'presa') { f.buf.light = 0; f.buf.heavy = 0; }
  else if (id === 'heavy' || id === 'sweep' || id === 'jheavy') f.buf.heavy = 0;
  else f.buf.light = 0;
  if (m.spike) f.markedX = foeOf(match, f).x;
  match.events.push({
    t: 'swing', who: f.id, anim: m.anim, sfx: m.sfx, weapon: f.weapon,
    skill: m.element ? f.skill : '', element: m.element || '', x: f.x, y: 1.2,
  });
}

function advanceAttack(match, f) {
  const m = MOVES[f.move];
  if (!m) { f.state = 'idle'; f.move = ''; return; }
  f.mf++;
  if (f.mf === 2 && m.dash) f.vx = f.facing * m.dash;
  else if (!m.dash) f.vx *= 0.86;

  if (m.teleport && f.mf === m.startup) {
    const foe = foeOf(match, f);
    const resisted = DEFENSE_ELEMENT[foe.defense] === 'ombra';
    const dir = resisted ? foe.facing : -foe.facing;
    f.x = clamp(foe.x + dir * 0.9, STAGE.min, STAGE.max);
    f.facing = foe.x >= f.x ? 1 : -1;
    match.events.push({ t: 'blink', who: f.id, x: f.x, y: 1.1, resisted });
  }

  spawnOwned(match, f, m);

  const cancelFrom = m.startup;
  const cancelTo = m.startup + Math.max(m.active, 2) + 5;
  if (f.connected && f.mf >= cancelFrom && f.mf <= cancelTo) {
    const next = pickCancel(f, m);
    if (next) { startMove(match, f, next); return; }
  }
  if (f.mf >= moveLength(m)) {
    f.state = f.y > 0.05 ? 'air' : 'idle';
    f.move = '';
  }
}

function spawnOwned(match, f, m) {
  if (m.proj && f.mf === m.startup) spawnProj(match, f, m.proj, 0, 0);
  if (m.volley && f.mf >= m.startup) {
    const k = f.mf - m.startup;
    if (k % m.volley.every === 0) {
      const n = k / m.volley.every;
      if (n < m.volley.count) spawnProj(match, f, m.volley.proj, n, m.volley.spread || 0);
    }
  }
  if (m.pellets && f.mf === m.startup) {
    const c = m.pellets.count;
    for (let i = 0; i < c; i++) {
      const ang = (i - (c - 1) / 2) * m.pellets.spread;
      spawnProj(match, f, m.pellets.proj, i, 0, ang, m.pellets.speed);
    }
  }
}

function spawnProj(match, f, p, index, spread, ang = 0, speed = 0) {
  const vx = speed ? f.facing * speed * Math.cos(ang) : f.facing * p.vx;
  const vy = speed ? speed * Math.sin(ang) : (p.vy || 0) + (index - 3) * (spread || 0) * 3;
  const spec = {
    damage: p.damage, hitstun: p.hitstun, blockstun: p.blockstun,
    push: p.push, lift: p.lift || 0, kd: p.kd || 0, level: p.level || 'mid',
    element: p.element || null, status: p.status || null, statusTime: p.statusTime || 0,
    sfx: p.gun ? 'gun' : (p.element || 'blunt'), weapon: p.gun ? f.weapon : '',
    skill: p.element ? f.skill : '', y: p.dy,
  };
  match.projectiles.push({
    id: match.nextPid++, owner: f.id,
    x: f.x + f.facing * p.dx, y: f.y + p.dy,
    vx, vy, grav: p.grav || 0, r: p.r, life: p.life,
    spec, explode: p.explode || 0, onGround: p.onGround || 'die', alive: true,
  });
  if (p.gun && index === 0) {
    match.events.push({ t: 'shot', who: f.id, weapon: f.weapon, x: f.x, y: p.dy });
  }
}

function pickCancel(f, m) {
  const allow = m.cancel || [];
  const want = [];
  if (f.buf.skill > 0) want.push(SKILL_MOVE[f.skill]);
  if (f.buf.weapon > 0) want.push(WEAPON_MOVE[f.weapon]);
  if (f.buf.heavy > 0) want.push('heavy');
  if (f.buf.light > 0) want.push('jab');
  for (const token of allow) {
    const id = token === 'weapon' ? WEAPON_MOVE[f.weapon] : token === 'skill' ? SKILL_MOVE[f.skill] : token;
    if (!id || !want.includes(id) || !MOVES[id]) continue;
    const mv = MOVES[id];
    if (mv.meter && f.meter < mv.meter) continue;
    if (mv.element && f.skillCd > 0) continue;
    if (!mv.element && mv.cd && id.startsWith('wp_') && f.weaponCd > 0 && !m.cancel.includes(id)) continue;
    return id;
  }
  return '';
}

function resolveMelee(match) {
  const pending = [];
  for (const f of match.fighters) {
    if (f.state !== 'attack' || !f.move) continue;
    const m = MOVES[f.move];
    if (!m || m.reach <= 0) continue;
    const frames = m.hits || [m.startup];
    if (!frames.includes(f.mf) || f.did[f.mf]) continue;
    const foe = foeOf(match, f);
    if (!inReach(f, foe, m)) continue;
    f.did[f.mf] = 1;
    pending.push({ atk: f, def: foe, spec: specFromMove(f, m) });
  }
  for (const s of pending) {
    const res = applyStrike(match, s.atk, s.def, s.spec);
    if (res === 'hit' || res === 'block') s.atk.connected = res === 'hit' ? true : s.atk.connected;
    if (res === 'hit') s.atk.connected = true;
  }
}

function specFromMove(f, m) {
  return {
    damage: m.damage, hitstun: m.hitstun, blockstun: m.blockstun,
    push: m.push, lift: m.lift, kd: m.kd, level: m.level,
    element: m.element, status: m.status, statusTime: m.statusTime,
    sfx: m.sfx, weapon: f.weapon, skill: m.element ? f.skill : '',
    y: m.y, throwMove: m.throwMove, track: !!m.track, reach: m.reach,
  };
}

function inReach(f, foe, m) {
  if (m.spike) return Math.abs(foe.x - f.markedX) < 0.62 && foe.y < 1.35;
  const gap = Math.abs(foe.x - f.x) - 0.26;
  if (m.throwMove) {
    return gap < m.reach && foe.y < 0.25 && foe.state !== 'launch' && foe.state !== 'down' && foe.state !== 'air';
  }
  if (gap > m.reach) return false;
  if ((foe.x - f.x) * f.facing < -0.2) return false;
  const boxBot = f.y + m.y - m.h;
  const boxTop = f.y + m.y + m.h;
  const foeTop = foe.y + ((foe.crouch || foe.state === 'crouch') ? 1.05 : 1.72);
  if (boxTop < foe.y || boxBot > foeTop) return false;
  return true;
}

function mitigate(element, def, dmg, statusTime) {
  if (!element) return { dmg, statusTime, pushScale: 1, liftScale: 1, resisted: false };
  if (DEFENSE_ELEMENT[def.defense] === element) {
    return {
      dmg: Math.max(1, Math.round(dmg * 0.22)),
      statusTime: Math.round((statusTime || 0) * 0.12),
      pushScale: element === 'vento' ? 0.28 : 0.55,
      liftScale: element === 'terra' ? 0.18 : 0.4,
      resisted: true,
    };
  }
  return { dmg, statusTime: statusTime || 0, pushScale: 1, liftScale: 1, resisted: false };
}

function applyStrike(match, atk, def, spec) {
  if (!def || def.invuln > 0 || def.state === 'down' || def.state === 'wakeup') return 'whiff';
  const self = atk === def;
  const inp = decodeMask(def.inputMask);
  const crouch = def.crouch || inp.down || def.state === 'crouch';
  if (!self && spec.level === 'high' && crouch && def.y <= 0.08) return 'whiff';

  const back = holdingBack(def, inp);
  const canGuard = !self && def.y <= 0.1 && def.state !== 'hit' && def.state !== 'stagger' && def.state !== 'launch' && def.state !== 'attack' && def.state !== 'jumpsquat' && def.state !== 'air';
  const holding = canGuard && (inp.block || back || def.state === 'block');
  let blocked = false;
  if (holding && spec.level !== 'throw') {
    if (spec.level === 'low') blocked = crouch;
    else if (spec.level === 'overhead') blocked = !crouch;
    else if (spec.level === 'high') blocked = !crouch;
    else blocked = true;
  }

  let mit = mitigate(spec.element, def, spec.damage || 0, spec.statusTime || 0);
  if (def.combo > 0) mit = { ...mit, dmg: Math.max(1, Math.round(mit.dmg * Math.max(0.4, 1 - 0.11 * def.combo))) };

  if (!self && blocked && def.blockHold > 0 && def.blockHold <= 6 && spec.level !== 'throw') {
    atk.state = 'stagger';
    atk.sf = 0;
    atk.staggerT = 16;
    atk.move = '';
    atk.vx = -atk.facing * 1.4;
    def.meter = Math.min(def.maxMeter, def.meter + 90);
    match.hitstop = Math.max(match.hitstop, 8);
    match.events.push({ t: 'parry', by: def.id, to: atk.id, x: (atk.x + def.x) / 2, y: 1.2 });
    return 'parry';
  }

  if (def.hurtFrame === match.frame && def.hurtBy === atk.id) {
    const extra = Math.max(1, Math.round(mit.dmg * (def.state === 'block' ? 0.08 : 0.45)));
    if (def.state === 'block') {
      if (def.hp > extra) def.hp -= extra;
    } else def.hp = Math.max(0, def.hp - extra);
    return def.state === 'block' ? 'block' : 'hit';
  }

  if (blocked) {
    const chip = Math.max(1, Math.round(mit.dmg * 0.08));
    if (def.hp > chip) def.hp -= chip;
    def.state = 'block';
    def.sf = 0;
    def.blockstun = spec.blockstun || 8;
    def.vx = (spec.radial ? Math.sign(def.x - (spec.srcX || atk.x)) || 1 : -def.facing) * (spec.push || 1) * 0.4 * mit.pushScale;
    def.meter = Math.min(def.maxMeter, def.meter + 22);
    if (!self) atk.meter = Math.min(atk.maxMeter, atk.meter + 28);
    match.hitstop = Math.max(match.hitstop, 3);
    match.events.push({
      t: 'block', by: atk.id, to: def.id, x: def.x, y: spec.y || 1.15,
      element: spec.element || '', resisted: mit.resisted, sfx: spec.sfx || 'fist', strength: Math.min(1, mit.dmg / 150),
    });
    def.hurtFrame = match.frame;
    def.hurtBy = atk.id;
    return 'block';
  }

  def.hp -= mit.dmg;
  if (def.hp < 0) def.hp = 0;
  if (!self) {
    def.combo += 1;
    def.comboTimer = 50;
    atk.meter = Math.min(atk.maxMeter, atk.meter + 70);
  }
  def.meter = Math.min(def.maxMeter, def.meter + 16);
  if (spec.status) applyStatus(def, spec.status, mit.statusTime);
  if (spec.element === 'suono' && !mit.resisted) def.extraStun += 12;

  const airborne = def.y > 0.12;
  if (airborne) def.juggle = (def.juggle || 0) + 1;
  let lift = (spec.lift || 0) * mit.liftScale;
  let kd = spec.kd || 0;
  if (def.juggle >= 3) { lift = Math.min(lift, 1.2); kd = 2; }

  const pushDir = spec.radial ? (Math.sign(def.x - (spec.srcX || atk.x)) || def.facing) : -def.facing;
  const kill = def.hp <= 0;
  if (kill || kd >= 2 || (kd === 1 && lift < 2.5 && !airborne)) {
    def.pendingDown = true;
    def.state = 'launch';
    def.sf = 0;
    def.move = '';
    def.vy = Math.max(lift, kill ? 4.2 : 2.6);
    def.vx = pushDir * Math.max(spec.push || 2, 2.4) * mit.pushScale;
    def.hitstun = 24 + (def.extraStun || 0);
    def.airborne = true;
  } else if (lift > 2.4 || airborne) {
    def.state = 'launch';
    def.sf = 0;
    def.move = '';
    def.vy = Math.max(def.vy, lift > 0 ? lift : 3.4);
    def.vx = pushDir * (spec.push || 1.4) * 0.55 * mit.pushScale;
    def.hitstun = (spec.hitstun || 16) + (def.extraStun || 0);
    def.airborne = true;
  } else if ((mit.dmg > 100) || kd === 1) {
    def.state = 'stagger';
    def.sf = 0;
    def.move = '';
    def.staggerT = (spec.hitstun || 16) + 8 + (def.extraStun || 0);
    def.vx = pushDir * (spec.push || 2) * mit.pushScale;
  } else {
    def.state = 'hit';
    def.sf = 0;
    def.move = '';
    def.hitstun = (spec.hitstun || 12) + (def.extraStun || 0);
    def.vx = pushDir * (spec.push || 1.4) * 0.85 * mit.pushScale;
  }
  def.extraStun = 0;
  if (!self && spec.track && def.combo <= 3 && def.y < 0.3) {
    const desired = def.x - atk.facing * Math.min((spec.reach || 0.6) * 0.72, 0.68);
    const dx = desired - atk.x;
    if (dx * atk.facing > 0) atk.x = clamp(atk.x + dx * 0.7, STAGE.min, STAGE.max);
  }
  def.hurtFrame = match.frame;
  def.hurtBy = atk.id;
  match.hitstop = Math.max(match.hitstop, kill ? 12 : Math.min(8, 3 + Math.round(mit.dmg / 40)));
  match.events.push({
    t: 'hit', by: atk.id, to: def.id, dmg: mit.dmg, combo: def.combo,
    x: def.x, y: spec.y || 1.2, element: spec.element || '', resisted: !!mit.resisted,
    launch: def.state === 'launch' && (lift > 2 || !!def.pendingDown), kd: !!def.pendingDown,
    strength: Math.min(1, mit.dmg / 150), sfx: spec.sfx || 'fist',
    weapon: spec.weapon || '', skill: spec.skill || '', level: spec.level || 'mid',
  });
  return 'hit';
}

function applyStatus(f, status, time) {
  if (!status || time <= 0) return;
  if (status === 'burn') f.burn = Math.max(f.burn, time);
  else if (status === 'poison') f.poison = Math.max(f.poison, time);
  else if (status === 'slow') f.slow = Math.max(f.slow, time);
  else if (status === 'root') f.root = Math.max(f.root, time);
  else if (status === 'stun') f.extraStun += Math.round(time / 5);
}

function tickStatus(match, f) {
  if (f.burn > 0) {
    f.burn--;
    if (f.burn % 24 === 0) dot(match, f, 11, 'fuoco');
  }
  if (f.poison > 0) {
    f.poison--;
    if (f.poison % 24 === 0) dot(match, f, 8, 'veleno');
  }
  if (f.slow > 0) f.slow--;
  if (f.root > 0) f.root--;
}

function dot(match, f, dmg, element) {
  f.hp = Math.max(0, f.hp - dmg);
  match.events.push({ t: 'dot', who: f.id, dmg, element, x: f.x, y: 1.35 });
}

function physics(match, f) {
  if (f.y > 0 || f.vy > 0) f.vy -= GRAV * DT;
  f.x += f.vx * DT;
  f.y += f.vy * DT;
  if (f.y <= 0) {
    const impact = -f.vy;
    const wasAir = f.airborne || impact > 1.2;
    f.y = 0;
    if (wasAir) {
      f.airborne = false;
      f.airAction = false;
      if (impact > 1.2) match.events.push({ t: 'land', who: f.id, force: Math.min(1, impact / 11) });
      if (f.pendingDown || f.state === 'launch') {
        f.pendingDown = false;
        f.state = 'down';
        f.sf = 0;
        f.move = '';
        f.downT = impact > 6 ? 50 : 36;
        f.vx *= 0.45;
        f.invuln = Math.max(f.invuln, 1);
      } else if (f.state === 'air' || f.state === 'attack' || f.state === 'jump') {
        f.state = 'land';
        f.sf = 0;
        f.landLock = 4;
        f.move = '';
      }
      f.vy = 0;
    } else f.vy = 0;
  } else f.airborne = true;

  if (f.x < STAGE.min) {
    if (f.vx < -2.4 && (f.state === 'hit' || f.state === 'stagger' || f.state === 'launch')) {
      f.vx = -f.vx * 0.42;
      f.hitstun += 6;
      match.events.push({ t: 'wall', who: f.id, x: f.x, y: 1.1 });
    } else if (f.vx < 0) f.vx = 0;
    f.x = STAGE.min;
  } else if (f.x > STAGE.max) {
    if (f.vx > 2.4 && (f.state === 'hit' || f.state === 'stagger' || f.state === 'launch')) {
      f.vx = -f.vx * 0.42;
      f.hitstun += 6;
      match.events.push({ t: 'wall', who: f.id, x: f.x, y: 1.1 });
    } else if (f.vx > 0) f.vx = 0;
    f.x = STAGE.max;
  }
}

function separate(match) {
  const a = match.fighters[0];
  const b = match.fighters[1];
  let dx = b.x - a.x;
  const min = 0.52;
  if (Math.abs(dx) >= min) return;
  if (Math.abs(dx) < 1e-4) dx = 0.01;
  const pen = min - Math.abs(dx);
  const dir = Math.sign(dx);
  const aWall = a.x <= STAGE.min + 0.02 || a.x >= STAGE.max - 0.02;
  const bWall = b.x <= STAGE.min + 0.02 || b.x >= STAGE.max - 0.02;
  if (aWall && !bWall) b.x += dir * pen;
  else if (bWall && !aWall) a.x -= dir * pen;
  else { a.x -= dir * pen * 0.5; b.x += dir * pen * 0.5; }
  a.x = clamp(a.x, STAGE.min, STAGE.max);
  b.x = clamp(b.x, STAGE.min, STAGE.max);
}

function tickProjectiles(match) {
  for (const p of match.projectiles) {
    if (!p.alive) continue;
    p.vy -= p.grav * DT;
    p.x += p.vx * DT;
    p.y += p.vy * DT;
    p.life--;
    if (p.y <= p.r && p.vy <= 0) {
      p.y = p.r;
      if (p.explode || p.onGround === 'explode') { explode(match, p); continue; }
      if (p.onGround === 'slide') { p.vy = 0; p.vx *= 0.96; }
      else { p.alive = false; continue; }
    }
    if (p.life <= 0) {
      if (p.explode) explode(match, p);
      else p.alive = false;
      continue;
    }
    if (p.x < STAGE.min - 1.2 || p.x > STAGE.max + 1.2) { p.alive = false; continue; }
    const foe = match.fighters[p.owner ^ 1];
    if (hitBody(p, foe)) {
      if (p.explode) explode(match, p);
      else {
        applyStrike(match, match.fighters[p.owner], foe, p.spec);
        p.alive = false;
      }
    }
  }
  match.projectiles = match.projectiles.filter((p) => p.alive);
}

function hitBody(p, f) {
  const crouch = f.crouch || f.state === 'crouch';
  const top = f.y + (crouch ? 1.02 : 1.68);
  const dx = Math.abs(p.x - f.x);
  const dy = p.y < f.y ? f.y - p.y : p.y > top ? p.y - top : 0;
  return dx < 0.34 + p.r && dy < p.r + 0.05 && f.state !== 'down';
}

function explode(match, p) {
  if (!p.alive && p.spent) return;
  p.alive = false;
  p.spent = true;
  const r = p.explode || 1.4;
  match.events.push({ t: 'explode', x: p.x, y: Math.max(0.3, p.y), r, weapon: 'bombe' });
  const owner = match.fighters[p.owner];
  for (const f of match.fighters) {
    const d = Math.hypot(f.x - p.x, (f.y + 0.8) - p.y);
    if (d > r + 0.35) continue;
    const fall = 1 - d / (r + 0.35);
    const spec = {
      ...p.spec,
      damage: Math.round((p.spec.damage || 140) * (0.4 + 0.6 * fall) * (f.id === p.owner ? 0.45 : 1)),
      push: 5 * fall,
      lift: 4.2 * fall,
      kd: fall > 0.55 ? 1 : 0,
      radial: true,
      srcX: p.x,
      sfx: 'explode',
      element: null,
    };
    applyStrike(match, owner, f, spec);
  }
}

function resolveDeath(match) {
  if (match.phase !== 'fight') return;
  const dead = match.fighters.filter((f) => f.hp <= 0);
  if (!dead.length) return;
  match.phase = 'ko';
  match.phaseFrame = 0;
  if (dead.length === 2) {
    match.events.push({ t: 'ko', loser: -1, winner: -1 });
    return;
  }
  const loser = dead[0];
  const winner = match.fighters[loser.id ^ 1];
  winner.rounds += 1;
  match.events.push({ t: 'ko', loser: loser.id, winner: winner.id });
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

export function replayPve({ you, bot, seed, arena, difficulty, inputs, seconds }) {
  const match = createMatch({
    p1: { ...you, human: true, bot: false },
    p2: { ...bot, name: 'AUTOMATA', bot: true },
    seed, arena, difficulty, seconds, skipIntro: false,
  });
  match.fighters[0].bot = false;
  match.fighters[1].bot = true;
  let i = 0;
  let guard = 60 * 60 * 8;
  const list = inputs || [];
  while (match.phase !== 'end' && guard-- > 0) {
    if (match.phase === 'fight') {
      match.fighters[0].inputMask = list[i] | 0;
      i++;
    }
    step(match);
  }
  return {
    phase: match.phase,
    winner: match.winner,
    rounds: [match.fighters[0].rounds, match.fighters[1].rounds],
    frames: match.frame,
  };
}
