// Intelligenza del robot. Deterministica: usa solo il seme del match.
import { MOVES, SKILL_BY_ID, WEAPON_BY_ID, SKILL_MOVE, WEAPON_MOVE } from './content.js';

const F = 1, B = 2, U = 4, D = 8, LP = 16, HK = 32, WP = 64, SK = 128, BL = 256;

function rand(match) {
  let s = (match.rng + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  match.rng = (t ^ (t >>> 14)) >>> 0;
  return match.rng / 4294967296;
}

function hold(mask, n) {
  const a = [];
  for (let i = 0; i < n; i++) a.push(mask);
  return a;
}

export function botMask(match, f) {
  const mem = f.mem;
  if (!mem.queue.length) mem.queue = plan(match, f);
  return mem.queue.shift() | 0;
}

function plan(match, f) {
  const foe = match.fighters[f.id ^ 1];
  const diff = match.difficulty | 0;
  const r = () => rand(match);
  const dist = Math.abs(foe.x - f.x);
  const forward = f.facing === 1 ? F : B;
  const back = f.facing === 1 ? B : F;
  const delay = diff === 0 ? 11 : diff === 1 ? 6 : 3;
  const wp = WEAPON_BY_ID[f.weapon];
  const sk = SKILL_BY_ID[f.skill];
  const move = foe.move && MOVES[foe.move];
  const activeEnd = move ? move.startup + (move.active || 3) : 0;
  const foeActive = !!(foe.state === 'attack' && move && foe.mf >= Math.max(1, move.startup - 1) && foe.mf <= activeEnd + 1);
  const foeRecover = !!(foe.state === 'attack' && move && foe.mf > activeEnd);
  const skillMove = MOVES[SKILL_MOVE[f.skill]];
  const canSkill = !!skillMove && f.meter >= (skillMove.meter || 0) && f.skillCd <= 0;
  const canWp = f.weaponCd <= 0;

  if (foe.state === 'down' || foe.state === 'wakeup') {
    return hold(forward, 8).concat(hold(canWp ? WP : HK, 4), hold(0, 6));
  }

  if (foeActive && dist < ((move && move.reach) || 0.8) + 1.05) {
    const blockChance = [0.4, 0.72, 0.9][diff];
    if (r() < blockChance) {
      if (move.level === 'low') return hold(0, delay).concat(hold(D | BL | back, 18));
      if (move.level === 'high' && r() < 0.4 + diff * 0.18) return hold(0, delay).concat(hold(D, 14));
      if (move.level === 'overhead') return hold(0, delay).concat(hold(BL, 16));
      if (diff === 2 && r() < 0.45) return hold(0, Math.max(0, delay - 2)).concat([BL], hold(0, 3), hold(BL | back, 12));
      return hold(0, delay).concat(hold(BL | back, 16));
    }
  }

  if (foeRecover && dist < 1.45 && diff > 0 && foe.y < 0.4) {
    let punish = LP;
    if (dist < 0.95) punish = r() < 0.5 ? HK : LP;
    else if (canWp && wp && wp.range !== 'far') punish = WP;
    return hold(0, diff === 2 ? 2 : 6).concat([punish], hold(0, 10));
  }

  if (dist > 2.3 && canWp && wp && (wp.range === 'far' || wp.range === 'mid') && r() < 0.62) {
    return hold(0, 2).concat([WP], hold(0, 12));
  }
  if (dist > 2.0 && canSkill && sk && sk.zoning && r() < 0.28 + diff * 0.18) {
    return hold(0, 2).concat([SK], hold(0, 10));
  }
  if (dist > 1.55) {
    const jump = r() < (diff === 0 ? 0.08 : 0.16) ? U : 0;
    return hold(forward | jump, 8 + ((r() * 10) | 0));
  }

  const roll = r();
  let mask = LP;
  if (roll < 0.2) mask = LP;
  else if (roll < 0.38) mask = HK;
  else if (roll < 0.52) mask = D | HK;
  else if (roll < 0.7 && canWp) mask = WP;
  else if (roll < 0.82 && canSkill && dist < 2.2) mask = SK;
  else if (roll < 0.9) mask = back | BL;
  else mask = LP | HK;
  const windup = diff === 2 ? 1 : 4;
  return hold(0, windup).concat([mask], hold(0, 8));
}
