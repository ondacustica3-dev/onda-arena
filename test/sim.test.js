import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, step, BIT } from '../shared/sim.js';
import { randomLoadout, DEFENSES, SKILLS } from '../shared/content.js';

function pump(match, n, mask0 = 0, mask1 = 0) {
  const ev = [];
  for (let i = 0; i < n; i++) {
    if (match.phase === 'fight') {
      if (!match.fighters[0].bot) match.fighters[0].inputMask = mask0;
      if (!match.fighters[1].bot) match.fighters[1].inputMask = mask1;
    }
    ev.push(...step(match));
  }
  return ev;
}

function duel(extra = {}) {
  const match = createMatch({
    p1: { name: 'Ana', human: true, ...(extra.p1 || {}) },
    p2: { name: 'Bo', human: true, ...(extra.p2 || {}) },
    skipIntro: true,
    seed: extra.seed || 7,
    difficulty: 1,
    arena: 'dojo',
  });
  match.fighters[0].x = extra.x0 ?? 0;
  match.fighters[1].x = extra.x1 ?? 0.72;
  match.fighters[0].facing = 1;
  match.fighters[1].facing = -1;
  return match;
}

test('il jab colpisce e toglie vita', () => {
  const m = duel();
  pump(m, 1, BIT.LP, 0);
  pump(m, 12, 0, 0);
  assert.ok(m.fighters[1].hp < 1000, 'hp ' + m.fighters[1].hp);
  assert.ok(m.events.length >= 0);
});

test('un colpo alto manca chi è accovacciato', () => {
  const m = duel();
  pump(m, 18, BIT.LP, BIT.D);
  assert.equal(m.fighters[1].hp, 1000);
});

test('il colpo basso entra in piedi e atterra', () => {
  const m = duel({ x1: 0.85 });
  pump(m, 1, BIT.D | BIT.HK, 0);
  pump(m, 40, BIT.D, 0);
  assert.ok(m.fighters[1].hp < 1000);
  assert.ok(['down', 'launch', 'wakeup', 'hit', 'stagger'].includes(m.fighters[1].state), m.fighters[1].state);
});

test('la guardia ferma il jab e lascia solo il chip', () => {
  const m = duel();
  pump(m, 12, 0, BIT.BL);
  pump(m, 1, BIT.LP, BIT.BL);
  pump(m, 16, 0, BIT.BL);
  const hp = m.fighters[1].hp;
  assert.ok(hp > 970 && hp < 1000, 'hp ' + hp);
});

test('la difesa giusta taglia il danno dell\'abilità', () => {
  const open = duel({ p2: { defense: 'antidoto', human: true }, x1: 2.3 });
  open.fighters[0].skill = 'suono';
  pump(open, 1, BIT.SK, 0);
  pump(open, 50, 0, 0);
  const takenOpen = 1000 - open.fighters[1].hp;

  const shut = duel({ p2: { defense: 'tappi', human: true }, x1: 2.3 });
  shut.fighters[0].skill = 'suono';
  pump(shut, 1, BIT.SK, 0);
  pump(shut, 50, 0, 0);
  const takenShut = 1000 - shut.fighters[1].hp;

  assert.ok(takenOpen > 70, 'aperto ' + takenOpen);
  assert.ok(takenShut < takenOpen * 0.4, `chiuso ${takenShut} aperto ${takenOpen}`);
});

test('ogni difesa ha un\'abilità corrispondente', () => {
  const elements = new Set(SKILLS.map((s) => s.element));
  for (const d of DEFENSES) assert.ok(elements.has(d.counters), d.id);
  assert.equal(DEFENSES.length, 10);
  assert.equal(SKILLS.length, 10);
});

test('i colpi in hitstun alzano la combo', () => {
  const m = duel({ x1: 0.7 });
  pump(m, 1, BIT.LP, 0);
  pump(m, 4, 0, 0);
  pump(m, 1, BIT.LP, 0);
  pump(m, 10, 0, 0);
  assert.ok(m.fighters[1].combo >= 2, 'combo ' + m.fighters[1].combo + ' hp ' + m.fighters[1].hp);
});

test('il tempo che scade assegna il round a chi ha più vita', () => {
  const m = duel();
  m.fighters[0].hp = 400;
  m.fighters[1].hp = 800;
  m.timeLeft = 2;
  pump(m, 5, 0, 0);
  assert.equal(m.phase, 'ko');
  assert.equal(m.fighters[1].rounds, 1);
});

test('nessuno esce dallo stage', () => {
  const m = duel({ x0: -6.4, x1: 6.4 });
  m.fighters[0].vx = -80;
  m.fighters[1].vx = 80;
  pump(m, 10, 0, 0);
  for (const f of m.fighters) {
    assert.ok(f.x >= -6.5 && f.x <= 6.5, f.x);
  }
});

test('il robot fa danni ed è deterministico', () => {
  const run = () => {
    const m = createMatch({
      p1: { name: 'A', bot: true },
      p2: { name: 'AUTOMATA' },
      skipIntro: true,
      seed: 42,
      difficulty: 2,
    });
    for (let i = 0; i < 60 * 12; i++) step(m);
    return [m.fighters[0].hp, m.fighters[1].hp, m.fighters[0].x.toFixed(3)];
  };
  const a = run();
  const b = run();
  assert.deepEqual(a, b);
  assert.ok(a[0] < 1000 || a[1] < 1000, 'hp ' + a.join(','));
});

test('il replay di una partita contro il robot è stabile', async () => {
  const { replayPve } = await import('../shared/sim.js');
  const bot = randomLoadout(99);
  const you = { name: 'Ana', ...randomLoadout(3), human: true };
  const inputs = [];
  for (let i = 0; i < 400; i++) inputs.push(i % 37 === 0 ? BIT.LP : i % 53 === 0 ? BIT.R : 0);
  const a = replayPve({ you, bot, seed: 99, arena: 'cava', difficulty: 1, inputs });
  const b = replayPve({ you, bot, seed: 99, arena: 'cava', difficulty: 1, inputs });
  assert.deepEqual(a, b);
  assert.ok(a.frames > 50);
});
