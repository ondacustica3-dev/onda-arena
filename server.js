// ONDA Arena — HTTP, WebSocket, classifica su SQLite, stanze e partite.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import pg from 'pg';
import { WebSocketServer } from 'ws';
import QRCode from 'qrcode';
import { randomLoadout, sanitizeLoadout, ARENA_BY_ID } from './shared/content.js';
import { createMatch, step, replayPve } from './shared/sim.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = +process.env.PORT || 8741;
const PUB = path.join(__dirname, 'public');
const SHARED = path.join(__dirname, 'shared');
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'arena.db');
const THREE = path.join(__dirname, 'node_modules', 'three', 'build', 'three.module.js');
const MAX_INPUTS = 60 * 60 * 8;
// Deve stare prima di openBoard(): quel await gira all'avvio e openPg legge questa stringa.
const PLAYER_TABLE = `CREATE TABLE IF NOT EXISTS players (
  name_key TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  wins INTEGER NOT NULL DEFAULT 0,
  losses INTEGER NOT NULL DEFAULT 0,
  matches INTEGER NOT NULL DEFAULT 0,
  updated BIGINT NOT NULL
)`;

const board = await openBoard();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.json': 'application/json',
};

const BAD = ['nigger', 'negro', 'faggot', 'hitler', 'nazi', 'vaffanculo', 'cazzo', 'minchia', 'troia', 'puttana'];
function cleanName(n) {
  n = String(n || '').replace(/[^\p{L}\p{N} _.'\-]/gu, '').trim().slice(0, 16);
  const low = n.toLowerCase().replace(/[^a-z]/g, '');
  if (!n || BAD.some((b) => low.includes(b))) return 'Giocatore';
  return n;
}

function publicBase(req) {
  const env = String(process.env.RENDER_EXTERNAL_URL || '').trim().replace(/\/$/, '');
  if (env) return env;
  if (!req || !req.headers) return '';
  const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim() || 'http';
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  return host ? `${proto}://${host}` : '';
}

const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function codeOf() {
  let s = '';
  for (let i = 0; i < 6; i++) s += ALPH[(Math.random() * ALPH.length) | 0];
  return rooms.has(s) ? codeOf() : s;
}

const rooms = new Map();
const conns = new Map();
let nextId = 1;

function topRows() {
  return Promise.resolve(board.top(20));
}

function tell(ws, o) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(o));
}
function roomcast(room, o, except) {
  const s = JSON.stringify(o);
  for (const id of [room.host, room.guest]) {
    if (!id || id === except) continue;
    const c = conns.get(id);
    if (c && c.ws.readyState === 1) c.ws.send(s);
  }
}
function everyone(o) {
  const s = JSON.stringify(o);
  for (const c of conns.values()) if (c.ws.readyState === 1) c.ws.send(s);
}

function packVisual(match) {
  return {
    frame: match.frame,
    phase: match.phase,
    phaseFrame: match.phaseFrame,
    round: match.round,
    timeLeft: match.timeLeft,
    roundFrames: match.roundFrames,
    winner: match.winner,
    arena: match.arena,
    hitstop: match.hitstop,
    fighters: match.fighters.map((f) => ({
      id: f.id, name: f.name, hp: f.hp, maxHp: f.maxHp, meter: f.meter, maxMeter: f.maxMeter,
      rounds: f.rounds, x: +f.x.toFixed(3), y: +f.y.toFixed(3),
      vx: +f.vx.toFixed(3), vy: +f.vy.toFixed(3), facing: f.facing,
      state: f.state, sf: f.sf, move: f.move, mf: f.mf, crouch: !!f.crouch,
      combo: f.combo, skill: f.skill, weapon: f.weapon, defense: f.defense, look: f.look,
    })),
    projectiles: match.projectiles.map((p) => ({
      id: p.id, x: +p.x.toFixed(3), y: +p.y.toFixed(3), r: p.r,
      element: p.spec?.element || '', weapon: p.spec?.weapon || '', explode: p.explode || 0,
    })),
  };
}

function startPvp(room) {
  const host = conns.get(room.host);
  const guest = conns.get(room.guest);
  if (!host || !guest) return;
  const arena = ARENA_BY_ID[room.arena] ? room.arena : 'dojo';
  const seed = (Math.random() * 0x7fffffff) | 0 || 1;
  room.match = createMatch({
    p1: { ...host.profile, name: host.name, human: true, bot: false },
    p2: { ...guest.profile, name: guest.name, human: true, bot: false },
    seed, arena, difficulty: 1,
  });
  room.mode = 'pvp';
  room.mask = [0, 0];
  room.recorded = false;
  room.acc = 0;
  const base = {
    t: 'pvp', seed, arena,
    p1: { name: host.name, ...host.profile },
    p2: { name: guest.name, ...guest.profile },
  };
  tell(host.ws, { ...base, youAre: 0 });
  tell(guest.ws, { ...base, youAre: 1 });
}

async function scoreHumans(name, win) {
  await board.add(name, win);
  everyone({ t: 'board', rows: await topRows() });
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  try {
    if (u.pathname === '/favicon.ico') {
      res.writeHead(302, { location: '/favicon.svg' });
      return res.end();
    }
    if (u.pathname === '/health') {
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ ok: true, rooms: rooms.size, players: conns.size, storage: board.kind }));
    }
    if (u.pathname === '/api/classifica') {
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      return res.end(JSON.stringify({ rows: await topRows() }));
    }
    if (u.pathname === '/qr.png') {
      const target = (u.searchParams.get('u') || '').slice(0, 400);
      const buf = await QRCode.toBuffer(target || 'https://example.com', { width: 460, margin: 1, color: { dark: '#1a120c', light: '#f6edd9' } });
      res.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'no-store' });
      return res.end(buf);
    }
    if (u.pathname === '/vendor/three.module.js') {
      res.writeHead(200, { 'content-type': MIME['.js'], 'cache-control': 'public, max-age=86400' });
      return fs.createReadStream(THREE).pipe(res);
    }
    let rel = u.pathname === '/' ? '/index.html' : decodeURIComponent(u.pathname);
    const root = rel.startsWith('/shared/') ? SHARED : PUB;
    const sub = rel.startsWith('/shared/') ? rel.slice('/shared'.length) : rel;
    const file = path.normalize(path.join(root, sub));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); return res.end('404');
    }
    const ext = path.extname(file);
    const cache = ext === '.js' || ext === '.html' || ext === '.css' ? 'no-cache' : 'public, max-age=86400';
    res.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream', 'cache-control': cache });
    fs.createReadStream(file).pipe(res);
  } catch (err) {
    res.writeHead(500); res.end('errore');
    console.error(err);
  }
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 400000 });

wss.on('connection', (ws, req) => {
  const conn = { id: nextId++, ws, name: '', profile: null, room: null, role: null, pending: null, alive: true, publicBase: publicBase(req) };
  conns.set(conn.id, conn);
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  topRows().then((rows) => tell(ws, { t: 'hello', board: rows, publicBase: conn.publicBase })).catch((err) => console.error(err));

  ws.on('message', async (buf) => {
    let m;
    try { m = JSON.parse(buf.toString()); } catch { return; }
    if (!m || typeof m !== 'object') return;

    if (m.t === 'join') {
      const name = cleanName(m.name);
      const profile = sanitizeLoadout(m.profile);
      conn.name = name;
      conn.profile = profile;
      const want = String(m.room || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (want) {
        const room = rooms.get(want);
        if (!room) return tell(ws, { t: 'err', code: 'gone', text: 'Stanza non trovata. Puoi aprirne una tua.' });
        if (room.guest && room.guest !== conn.id) return tell(ws, { t: 'full', text: 'La stanza è piena.' });
        if (room.host === conn.id) return tell(ws, { t: 'room', code: room.code, role: 'host', board: await topRows(), publicBase: conn.publicBase });
        room.guest = conn.id;
        conn.room = room.code;
        conn.role = 'guest';
        const host = conns.get(room.host);
        tell(ws, { t: 'room', code: room.code, role: 'guest', host: host?.name || 'Ospite', board: await topRows(), publicBase: conn.publicBase });
        if (host) tell(host.ws, { t: 'rival', name, profile });
        return;
      }
      if (conn.room && rooms.get(conn.room)?.host === conn.id) {
        return tell(ws, { t: 'room', code: conn.room, role: 'host', board: await topRows(), publicBase: conn.publicBase });
      }
      const code = codeOf();
      rooms.set(code, { code, host: conn.id, guest: null, arena: 'dojo', mode: 'lobby', mask: [0, 0], match: null, recorded: false, acc: 0 });
      conn.room = code;
      conn.role = 'host';
      tell(ws, { t: 'room', code, role: 'host', board: await topRows(), publicBase: conn.publicBase });
      return;
    }

    const room = conn.room && rooms.get(conn.room);
    if (!room) return;

    if (m.t === 'profile' && conn.role === 'host') {
      conn.profile = sanitizeLoadout(m.profile || conn.profile);
      if (m.name) conn.name = cleanName(m.name);
      return;
    }

    if (m.t === 'bot' && conn.role === 'host') {
      const arena = ARENA_BY_ID[m.arena] ? m.arena : 'dojo';
      let difficulty = Math.max(0, Math.min(2, m.difficulty | 0));
      if (m.progressive) difficulty = Math.min(2, difficulty + Math.floor((await board.wins(conn.name)) / 2));
      const seed = (Math.random() * 0x7fffffff) | 0 || 1;
      const bot = randomLoadout(seed ^ 0x9e3779b9);
      room.arena = arena;
      room.mode = 'pve';
      conn.pending = { you: { ...conn.profile, name: conn.name }, bot, seed, arena, difficulty };
      tell(ws, { t: 'bot', seed, arena, difficulty, bot, you: conn.pending.you });
      return;
    }

    if (m.t === 'pve' && conn.role === 'host' && conn.pending) {
      const inputs = Array.isArray(m.inputs) ? m.inputs.slice(0, MAX_INPUTS).map((n) => n | 0) : null;
      const pend = conn.pending;
      conn.pending = null;
      if (!inputs) return tell(ws, { t: 'err', text: 'Incontro non valido.' });
      const result = replayPve({ ...pend, inputs });
      if (result.phase !== 'end') return tell(ws, { t: 'err', text: 'Incontro interrotto, non contato.' });
      if (result.winner === 0) await scoreHumans(conn.name, true);
      else if (result.winner === 1) await scoreHumans(conn.name, false);
      else everyone({ t: 'board', rows: await topRows() });
      tell(ws, { t: 'scored', win: result.winner === 0, draw: result.winner === -1, board: await topRows() });
      if (room.guest && conns.get(room.guest)) startPvp(room);
      return;
    }

    if (m.t === 'choice' && conn.role === 'host') {
      if (m.profile) conn.profile = sanitizeLoadout(m.profile);
      if (ARENA_BY_ID[m.arena]) room.arena = m.arena;
      if (m.take === 'human' && room.guest && conns.get(room.guest)) {
        conn.pending = null;
        startPvp(room);
      } else {
        const guest = conns.get(room.guest);
        if (guest) tell(guest.ws, { t: 'wait', text: `${conn.name} sta finendo il round col robot.` });
        tell(ws, { t: 'stay' });
      }
      return;
    }

    if (m.t === 'in' && room.mode === 'pvp') {
      const idx = conn.role === 'host' ? 0 : conn.role === 'guest' ? 1 : -1;
      if (idx >= 0) room.mask[idx] = m.mask | 0;
      return;
    }

    if (m.t === 'ping') tell(ws, { t: 'pong', n: m.n | 0, now: Date.now() });

    if (m.t === 'giveup' && room.mode === 'pvp' && !room.recorded) {
      room.recorded = true;
      room.mode = 'lobby';
      room.match = null;
      const host = conns.get(room.host);
      const guest = conns.get(room.guest);
      const winner = conn.role === 'host' ? 1 : 0;
      if (host && guest) {
        await scoreHumans(winner === 0 ? host.name : guest.name, true);
        await scoreHumans(winner === 0 ? guest.name : host.name, false);
      }
      roomcast(room, { t: 'over', winner, giveup: true });
    }
  });

  ws.on('close', () => drop(conn));
});

function drop(conn) {
  conns.delete(conn.id);
  const room = conn.room && rooms.get(conn.room);
  if (!room) return;
  if (room.host === conn.id) {
    const guest = conns.get(room.guest);
    if (guest) {
      guest.room = null;
      guest.role = null;
      tell(guest.ws, { t: 'err', code: 'host-left', text: 'Chi ospitava ha chiuso la stanza.' });
    }
    rooms.delete(room.code);
  } else if (room.guest === conn.id) {
    room.guest = null;
    if (room.mode === 'pvp') {
      room.mode = 'lobby';
      room.match = null;
    }
    const host = conns.get(room.host);
    if (host) tell(host.ws, { t: 'rival-left' });
  }
}

let ticking = false;
setInterval(() => {
  if (ticking) return;
  ticking = true;
  tickRooms().catch((err) => console.error(err)).finally(() => { ticking = false; });
}, 1000 / 60);

async function tickRooms() {
  for (const room of rooms.values()) {
    if (room.mode !== 'pvp' || !room.match) continue;
    const match = room.match;
    if (match.phase !== 'end') {
      if (match.phase === 'fight' || match.hitstop > 0) {
        match.fighters[0].inputMask = room.mask[0] | 0;
        match.fighters[1].inputMask = room.mask[1] | 0;
      }
      const events = step(match);
      room.acc++;
      const important = events.some((e) => e.t === 'hit' || e.t === 'ko' || e.t === 'end' || e.t === 'round' || e.t === 'fight' || e.t === 'parry' || e.t === 'explode');
      if (room.acc % 2 === 0 || important) {
        roomcast(room, { t: 'st', state: packVisual(match), events });
      }
      if (match.phase === 'end' && !room.recorded) {
        room.recorded = true;
        const host = conns.get(room.host);
        const guest = conns.get(room.guest);
        if (match.winner === 0 && host && guest) {
          await scoreHumans(host.name, true);
          await scoreHumans(guest.name, false);
        } else if (match.winner === 1 && host && guest) {
          await scoreHumans(guest.name, true);
          await scoreHumans(host.name, false);
        }
        roomcast(room, { t: 'over', winner: match.winner, rounds: [match.fighters[0].rounds, match.fighters[1].rounds] });
      }
    }
  }
}

setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false;
    ws.ping();
  }
}, 10000);

server.listen(PORT, () => {
  console.log(new Date().toISOString(), 'ONDA Arena su http://localhost:' + PORT);
});

async function openBoard() {
  if (process.env.DATABASE_URL) return openPg(process.env.DATABASE_URL);
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  try {
    return openSqlite(DB_PATH);
  } catch (err) {
    console.error('SQLite non disponibile, uso JSON', err.message);
    return jsonBoard(DB_PATH + '.json');
  }
}

function pgOptions(raw) {
  let host = '';
  try { host = new URL(raw).hostname; } catch { host = ''; }
  const local = host === 'localhost' || host === '127.0.0.1';
  // URL interno Render: host dpg-…-a, senza dominio. Non parla SSL.
  // Se la stringa ha sslmode=require, pg lo riaccende: va tolto.
  const internal = (host.startsWith('dpg-') && !host.includes('.')) || /@dpg-[a-z0-9]+-[a-z0-9]+\//i.test(raw);
  if (local || internal) {
    let connectionString = raw;
    try {
      const u = new URL(raw);
      u.searchParams.delete('sslmode');
      connectionString = u.toString();
    } catch { /* password con caratteri strani: usa la stringa originale */ }
    return { connectionString, max: 5, ssl: false };
  }
  // URL esterno (hostname.render.com): SSL, senza rifiutare il certificato di Render.
  return { connectionString: raw, max: 5, ssl: { rejectUnauthorized: false } };
}

function openPg(url) {
  const pool = new pg.Pool(pgOptions(url));
  return pool.query(PLAYER_TABLE).then(() => ({
    kind: 'postgres',
    async add(name, win) {
      const key = name.toLowerCase();
      const now = Date.now();
      const sql = win
        ? `INSERT INTO players (name_key, name, wins, losses, matches, updated)
           VALUES ($1, $2, 1, 0, 1, $3)
           ON CONFLICT (name_key) DO UPDATE SET name = EXCLUDED.name, wins = players.wins + 1, matches = players.matches + 1, updated = EXCLUDED.updated`
        : `INSERT INTO players (name_key, name, wins, losses, matches, updated)
           VALUES ($1, $2, 0, 1, 1, $3)
           ON CONFLICT (name_key) DO UPDATE SET name = EXCLUDED.name, losses = players.losses + 1, matches = players.matches + 1, updated = EXCLUDED.updated`;
      await pool.query(sql, [key, name, now]);
    },
    async wins(name) {
      const r = await pool.query('SELECT wins FROM players WHERE name_key = $1', [name.toLowerCase()]);
      return r.rows[0] ? Number(r.rows[0].wins) : 0;
    },
    async top(n) {
      const r = await pool.query('SELECT name, wins, losses, matches FROM players ORDER BY wins DESC, matches ASC LIMIT $1', [n]);
      return r.rows.map((row) => ({ name: row.name, wins: Number(row.wins), losses: Number(row.losses), matches: Number(row.matches) }));
    },
  }));
}

function openSqlite(file) {
  try {
    const db = new DatabaseSync(file);
    db.exec(`CREATE TABLE IF NOT EXISTS players (
      name_key TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      wins INTEGER NOT NULL DEFAULT 0,
      losses INTEGER NOT NULL DEFAULT 0,
      matches INTEGER NOT NULL DEFAULT 0,
      updated INTEGER NOT NULL
    )`);
    const upsertWin = db.prepare(`INSERT INTO players (name_key, name, wins, losses, matches, updated)
      VALUES (?, ?, 1, 0, 1, ?)
      ON CONFLICT(name_key) DO UPDATE SET name=excluded.name, wins=wins+1, matches=matches+1, updated=excluded.updated`);
    const upsertLoss = db.prepare(`INSERT INTO players (name_key, name, wins, losses, matches, updated)
      VALUES (?, ?, 0, 1, 1, ?)
      ON CONFLICT(name_key) DO UPDATE SET name=excluded.name, losses=losses+1, matches=matches+1, updated=excluded.updated`);
    const readWins = db.prepare(`SELECT wins FROM players WHERE name_key = ?`);
    const readTop = db.prepare(`SELECT name, wins, losses, matches FROM players ORDER BY wins DESC, matches ASC LIMIT ?`);
    return {
      kind: 'sqlite',
      add(name, win) {
        const key = name.toLowerCase();
        const now = Date.now();
        (win ? upsertWin : upsertLoss).run(key, name, now);
      },
      wins(name) {
        const row = readWins.get(name.toLowerCase());
        return row ? row.wins : 0;
      },
      top(n) { return readTop.all(n); },
    };
  } catch (err) {
    console.error('SQLite non disponibile, uso JSON', err.message);
    return jsonBoard(file + '.json');
  }
}

function jsonBoard(file) {
  let data = { players: {} };
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* file nuovo */ }
  const save = () => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data));
    fs.renameSync(tmp, file);
  };
  return {
    kind: 'json',
    add(name, win) {
      const key = name.toLowerCase();
      const row = data.players[key] || { name, wins: 0, losses: 0, matches: 0 };
      row.name = name;
      row.matches += 1;
      if (win) row.wins += 1; else row.losses += 1;
      data.players[key] = row;
      save();
    },
    wins(name) { return data.players[name.toLowerCase()]?.wins || 0; },
    top(n) {
      return Object.values(data.players)
        .sort((a, b) => b.wins - a.wins || a.matches - b.matches)
        .slice(0, n);
    },
  };
}

