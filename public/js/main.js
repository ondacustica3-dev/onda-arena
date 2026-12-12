import { createMatch, step } from '/shared/sim.js';
import { createView } from './render.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createNet } from './net.js';
import { createUI } from './ui.js';
import { DEFAULT_LOOK } from '/shared/content.js';

const params = new URLSearchParams(location.search);
const guestCode = (params.get('stanza') || '').toUpperCase();

const view = createView(document.getElementById('view'));
const audio = createAudio();
const input = createInput();
const net = createNet();
let ui;

let mode = 'menu';
let role = guestCode ? 'guest' : 'host';
let match = null;
let inputs = [];
let submitted = false;
let youAre = 0;
let pvp = null;
let pvpPrev = null;
let snapAt = 0;
let rivalOpen = false;
let roomCode = '';
let shareBase = '';

function linkFor(code) {
  const base = (shareBase || location.origin).replace(/\/$/, '');
  const u = new URL(`${base}/`);
  u.searchParams.set('stanza', code);
  return u.toString();
}

function rememberBase(m) {
  if (m && m.publicBase) shareBase = String(m.publicBase).replace(/\/$/, '');
}

ui = createUI(document.getElementById('ui'), {
  guestCode: () => (role === 'guest' ? guestCode : ''),
  onVolume: (v) => audio.setVolume(v),
  onMusic: (v) => audio.setMusicVolume(v),
  onUnlock: () => audio.unlock(),
  onLook: (look) => { if (mode === 'menu') view.setShowcase(look); },
  onArena: (id) => view.setArena(id),
  onBoard: () => net.send({ t: 'ping', n: 0 }),
  onReady: (profile) => {
    audio.unlock();
    net.send({ t: 'join', name: profile.name, profile, room: role === 'guest' ? guestCode : '' });
  },
  onBot: (opts) => net.send({ t: 'bot', ...opts }),
  onChoice: (take, profile) => {
    rivalOpen = false;
    net.send({ t: 'choice', take, profile, arena: ui.arena() });
    if (take === 'human') {
      mode = 'wait';
      submitted = true;
      ui.showWait('Si passa all\'umano…');
    } else if (mode !== 'pve') {
      net.send({ t: 'bot', arena: ui.arena(), difficulty: ui.difficulty(), progressive: ui.progressive() });
    }
  },
  onAbandon: () => {
    if (mode === 'pvp') net.send({ t: 'giveup' });
    leaveFight();
    if (role === 'host') ui.showLobby();
    else ui.showWait('Sei uscito dall\'incontro.');
  },
  onRematch: () => {
    if (role === 'guest') {
      ui.showWait('In attesa della rivincita.');
      return;
    }
    net.send({ t: 'bot', arena: ui.arena(), difficulty: ui.difficulty(), progressive: ui.progressive() });
  },
});

input.bindTouch(ui.touchRoot);
view.setShowcase(DEFAULT_LOOK);
view.setArena('dojo');
audio.setVolume(0.85);
ui.setVolume(0.85);

function leaveFight() {
  mode = 'menu';
  match = null;
  pvp = null;
  document.body.classList.remove('fighting');
  view.setShowcase(ui.look());
}

function beginPve(msg) {
  match = createMatch({
    p1: { ...msg.you, name: msg.you.name, human: true, bot: false },
    p2: { ...msg.bot, name: 'AUTOMATA', bot: true },
    seed: msg.seed,
    arena: msg.arena,
    difficulty: msg.difficulty,
  });
  inputs = [];
  submitted = false;
  youAre = 0;
  mode = 'pve';
  view.setArena(msg.arena);
  view.setMatch(match);
  ui.showFight();
  audio.ambience(msg.arena);
}

function visualFrom(msg) {
  const base = (p, id, x, facing) => ({
    id, name: p.name, ...p, x, y: 0, vx: 0, vy: 0, facing,
    hp: 1000, maxHp: 1000, meter: 640, maxMeter: 1000, rounds: 0,
    state: 'idle', sf: 0, move: '', mf: 0, crouch: false, combo: 0,
  });
  return {
    phase: 'intro', phaseFrame: 0, round: 1, timeLeft: 3600, roundFrames: 3600,
    arena: msg.arena, winner: null, hitstop: 0, frame: 0, projectiles: [],
    fighters: [base(msg.p1, 0, -2.55, 1), base(msg.p2, 1, 2.55, -1)],
  };
}

function shownPvp() {
  if (!pvp) return null;
  if (!pvpPrev) return pvp;
  const t = Math.min(1, (performance.now() - snapAt) / 34);
  return {
    ...pvp,
    fighters: pvp.fighters.map((f, i) => {
      const p = pvpPrev.fighters[i] || f;
      return { ...f, x: p.x + (f.x - p.x) * t, y: p.y + (f.y - p.y) * t };
    }),
  };
}

function onFightEvent(e, local) {
  audio.play(e);
  if (e.t === 'hit' || e.t === 'parry' || e.t === 'explode') {
    view.bump((e.strength || 0.4) * (e.t === 'explode' ? 1 : 0.6));
  }
  if (e.t === 'hit') {
    view.poke(e.to, e.resisted ? 0.2 : 0.7);
    const pos = view.project(e.x, e.y || 1.2);
    ui.floater(e.resisted ? 'RESISTITO' : String(e.dmg || ''), pos.x, pos.y);
    if (local && e.to === youAre && navigator.vibrate) navigator.vibrate(e.kd ? 28 : 10);
  }
  if (e.t === 'round') ui.banner('ROUND ' + e.n);
  if (e.t === 'fight') ui.banner('COMBATTI');
  if (e.t === 'ko') ui.banner('K.O.');
  if (e.t === 'time') ui.banner('TEMPO');
}

net.on('hello', (m) => { rememberBase(m); ui.setBoard(m.board); });
net.on('board', (m) => ui.setBoard(m.board));
net.on('room', (m) => {
  rememberBase(m);
  role = m.role;
  roomCode = m.code;
  if (m.board) ui.setBoard(m.board);
  if (m.role === 'host') {
    ui.setLink(linkFor(m.code));
    ui.showLobby();
    view.setArena(ui.arena());
  } else {
    ui.hideShare();
    ui.showWait(`${m.host || 'L\'ospite'} sta preparando l'incontro.`);
  }
});
net.on('bot', (m) => beginPve(m));
net.on('rival', (m) => {
  rivalOpen = true;
  ui.askRival(m);
});
net.on('rival-left', () => {
  rivalOpen = false;
  ui.closeAsk();
  ui.toast('L\'avversario è uscito.');
});
net.on('stay', () => { rivalOpen = false; });
net.on('wait', (m) => {
  if (role === 'guest') ui.showWait(m.text);
});
net.on('pvp', (m) => {
  youAre = m.youAre | 0;
  mode = 'pvp';
  match = null;
  pvpPrev = null;
  pvp = visualFrom(m);
  snapAt = performance.now();
  view.setArena(m.arena);
  view.setMatch(pvp);
  ui.showFight();
  audio.ambience(m.arena);
  if (role === 'host') ui.setLink(linkFor(roomCode));
});
net.on('st', (m) => {
  if (mode !== 'pvp') return;
  pvpPrev = pvp;
  pvp = m.state;
  snapAt = performance.now();
  view.setMatch(shownPvp());
  for (const e of m.events || []) onFightEvent(e, false);
});
net.on('over', (m) => {
  if (!pvp) return;
  pvp.winner = m.winner;
  pvp.phase = 'end';
  mode = 'menu';
  const note = m.giveup ? 'Qualcuno ha abbandonato.' : 'Registrata in classifica.';
  ui.showResult(pvp, youAre, note);
  view.setShowcase(ui.look());
});
net.on('scored', (m) => {
  ui.toast(m.draw ? 'Pareggio, non conta.' : m.win ? 'Vittoria in classifica.' : 'Sconfitta segnata.');
  if (m.board) ui.setBoard(m.board);
});
net.on('err', (m) => {
  ui.toast(m.text || 'Errore');
  if (m.code === 'gone' || m.code === 'host-left') {
    role = 'host';
    net.send({ t: 'join', name: ui.name() || 'Giocatore', profile: ui.profile(), room: '' });
  }
});
net.on('full', (m) => ui.toast(m.text || 'Stanza piena.'));
net.on('close', () => { if (mode === 'pve' || mode === 'pvp') ui.toast('Connessione persa, riprovo…'); });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (mode === 'pve' && match && match.phase !== 'end') {
    if (match.phase === 'fight') {
      const mask = input.mask();
      match.fighters[0].inputMask = mask;
      inputs.push(mask);
    }
    const ev = step(match);
    for (const e of ev) onFightEvent(e, true);
    view.setMatch(match);
    ui.updateFight(match, 0);
    if (match.phase === 'end' && !submitted) {
      submitted = true;
      net.send({ t: 'pve', inputs });
      ui.showResult(match, 0, 'Salvo il risultato…');
      mode = 'menu';
      view.setShowcase(ui.look());
    }
  } else if (mode === 'pvp' && pvp) {
    net.send({ t: 'in', mask: input.mask() });
    const viewState = shownPvp();
    view.setMatch(viewState);
    ui.updateFight(viewState, youAre);
  }
  view.frame(dt);
  audio.tick();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

addEventListener('pointerdown', () => audio.unlock(), { once: false });
