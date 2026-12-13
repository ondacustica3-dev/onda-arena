import {
  GENDERS, SKINS, HAIRS, HAIR_COLORS, EYES, TOPS, TOP_COLORS, BOTTOMS, BOTTOM_COLORS, SHOES, SHOE_COLORS,
  SKILLS, WEAPONS, DEFENSES, ARENAS, DIFFICULTIES, DEFAULT_LOOK, SKILL_BY_ID, WEAPON_BY_ID, DEFENSE_BY_ID, sanitizeLoadout,
} from '/shared/content.js';

const SAVE_KEY = 'onda-arena-character-v1';
const ID_KEY = 'onda-arena-player-id';

function ensurePlayerId(hint) {
  try {
    const existing = localStorage.getItem(ID_KEY);
    if (existing && /^[0-9a-f-]{8,64}$/i.test(existing)) return existing;
    const id = typeof hint === 'string' && /^[0-9a-f-]{8,64}$/i.test(hint) ? hint : crypto.randomUUID();
    localStorage.setItem(ID_KEY, id);
    return id;
  } catch {
    return '';
  }
}

function readCharacter() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    const name = String(data.name || '').trim().slice(0, 16);
    if (!name) return null;
    const lookSrc = data.look && typeof data.look === 'object' ? data.look : data;
    const loadout = sanitizeLoadout({ ...data, look: lookSrc });
    const arena = ARENAS.some((a) => a.id === data.arena) ? data.arena : 'dojo';
    const diffN = Number(data.difficulty);
    const difficulty = DIFFICULTIES.some((d) => d.id === diffN) ? diffN : 1;
    return {
      v: 1,
      id: ensurePlayerId(data.id),
      name,
      ...loadout,
      arena,
      difficulty,
      progressive: data.progressive === true,
    };
  } catch {
    try { localStorage.removeItem(SAVE_KEY); } catch { /* dati illeggibili */ }
    return null;
  }
}

export function createUI(root, hooks) {
  const state = {
    name: '',
    look: { ...DEFAULT_LOOK },
    skill: 'fuoco',
    weapon: 'katana',
    defense: 'ignifugo',
    arena: 'dojo',
    difficulty: 1,
    progressive: false,
    link: '',
  };
  const saved = readCharacter();
  if (saved) {
    state.name = saved.name;
    state.look = saved.look;
    state.skill = saved.skill;
    state.weapon = saved.weapon;
    state.defense = saved.defense;
    state.arena = saved.arena;
    state.difficulty = saved.difficulty;
    state.progressive = saved.progressive;
  }
  ensurePlayerId(saved?.id);
  const delayHp = [1000, 1000];

  root.innerHTML = `
    <header class="topbar">
      <div class="brand">ONDA ARENA<small>Picchiaduro</small></div>
      <div class="spacer"></div>
      <div class="vols">
        <label class="vol">Effetti <input id="volume" type="range" min="0" max="100" value="85"></label>
        <label class="vol">Musica <input id="music" type="range" min="0" max="100" value="55"></label>
      </div>
      <button class="ghost" id="open-board" type="button">Classifica</button>
    </header>
    <section class="screen" id="screen-name"><div class="panel" id="panel-name"></div></section>
    <section class="screen hidden" id="screen-create"><div class="panel" id="panel-create"></div></section>
    <section class="screen hidden" id="screen-load"><div class="panel" id="panel-load"></div></section>
    <section class="screen hidden" id="screen-lobby"><div class="panel" id="panel-lobby"></div></section>
    <section class="screen hidden" id="screen-wait"><div class="panel" id="panel-wait"></div></section>
    <section class="screen hidden" id="screen-result"><div class="panel" id="panel-result"></div></section>
    <div id="hud" class="hidden"></div>
    <div class="qr hidden" id="share">
      <img alt="Inquadra per unirti alla stanza" id="qr-img">
      <p id="qr-link"></p>
      <button class="solid" id="copy-link" type="button">Copia link</button>
    </div>
    <div id="touch">
      <div id="stick"><div id="knob"></div></div>
      <div class="pad">
        <button type="button" data-act="up">Salto</button>
        <button type="button" data-act="block">Blocco</button>
        <button type="button" data-act="light">Pugno</button>
        <button type="button" data-act="heavy">Calcio</button>
        <button type="button" data-act="weapon">Arma</button>
        <button type="button" data-act="skill">Abilità</button>
      </div>
    </div>
    <div id="modal" class="hidden"></div>
    <div id="board" class="hidden"></div>
    <div class="banner" id="banner"></div>
    <div id="floaters"></div>
    <div class="toast hidden" id="toast"></div>
  `;

  const vol = root.querySelector('#volume');
  const music = root.querySelector('#music');
  vol.addEventListener('input', () => hooks.onVolume(vol.value / 100));
  music.addEventListener('input', () => hooks.onMusic?.(music.value / 100));
  root.querySelector('#open-board').onclick = () => root.querySelector('#board').classList.remove('hidden');

  const screens = [...root.querySelectorAll('.screen')];
  function show(id) {
    for (const s of screens) s.classList.toggle('hidden', s.id !== id);
    root.querySelector('#hud').classList.toggle('hidden', id !== 'screen-fight' && id !== null);
    document.body.classList.toggle('fighting', id === null);
  }

  function chipRow(list, current, pick, withDot) {
    return `<div class="chips">${list.map((item) => {
      const dot = withDot && item.hex ? `<i class="dot" style="background:${item.hex}"></i>` : '';
      return `<button type="button" class="chip${item.id === current ? ' on' : ''}" data-id="${item.id}">${dot}${item.label}</button>`;
    }).join('')}</div>`;
  }

  function paintName() {
    root.querySelector('#panel-name').innerHTML = `
      <h1>Entra nell'arena</h1>
      <p class="lead">Scrivi il nome che comparirà sulla classifica. Nessun account.</p>
      <label class="field" for="nome">Il tuo nome</label>
      <input id="nome" type="text" maxlength="16" autocomplete="nickname" placeholder="Il tuo nome" value="${escapeHtml(state.name)}">
      <div class="actions"><button class="solid" id="go-create" type="button">Continua</button></div>
    `;
    const input = root.querySelector('#nome');
    root.querySelector('#go-create').onclick = () => {
      state.name = input.value.trim().slice(0, 16);
      if (!state.name) { toast('Scrivi un nome.'); return; }
      hooks.onUnlock?.();
      paintCreate();
      show('screen-create');
      hooks.onLook?.(state.look);
    };
  }

  function paintCreate() {
    const L = state.look;
    const block = (title, list, key, dots) => `
      <h2>${title}</h2>
      <div data-key="${key}">${chipRow(list, L[key], null, dots)}</div>`;
    root.querySelector('#panel-create').innerHTML = `
      <h1>Creatore</h1>
      <p class="lead">Quello che scegli lo porti sul ring. Trascina non serve: il lottatore è già di lato, come in un incontro.</p>
      ${block('Genere', GENDERS, 'gender')}
      ${block('Pelle', SKINS, 'skin', true)}
      ${block('Capelli', HAIRS, 'hair')}
      ${block('Colore capelli', HAIR_COLORS, 'hairColor', true)}
      ${block('Occhi', EYES, 'eyes', true)}
      ${block('Sopra', TOPS, 'top')}
      ${block('Colore sopra', TOP_COLORS, 'topColor', true)}
      ${block('Sotto', BOTTOMS, 'bottom')}
      ${block('Colore sotto', BOTTOM_COLORS, 'bottomColor', true)}
      ${block('Scarpe', SHOES, 'shoes')}
      ${block('Colore scarpe', SHOE_COLORS, 'shoeColor', true)}
      <div class="actions">
        <button class="ghost" id="back-name" type="button">Indietro</button>
        <button class="solid" id="go-load" type="button">Abilità e armi</button>
      </div>`;
    root.querySelector('#panel-create').onclick = (e) => {
      const btn = e.target.closest('.chip');
      if (!btn) return;
      const key = btn.parentElement.parentElement.dataset.key;
      state.look = { ...state.look, [key]: btn.dataset.id };
      paintCreate();
      hooks.onLook?.(state.look);
    };
    root.querySelector('#back-name').onclick = () => { paintName(); show('screen-name'); };
    root.querySelector('#go-load').onclick = () => { paintLoad(); show('screen-load'); };
  }

  function cardRow(list, current, group) {
    return `<div class="cards" data-group="${group}">${list.map((item) => `
      <button type="button" class="card${item.id === current ? ' on' : ''}" data-id="${item.id}" style="--c:${item.color || '#d6b25e'}">
        <b>${item.name}</b><span>${item.desc || item.blurb || ''}</span>
      </button>`).join('')}</div>`;
  }

  function paintLoad() {
    const guest = hooks.guestCode?.();
    root.querySelector('#panel-load').innerHTML = `
      <h1>Equipaggiamento</h1>
      <p class="lead">Una abilità, un'arma, una difesa. La difesa giusta contro l'abilità avversaria ne taglia gran parte del danno.</p>
      <h2>Abilità</h2>${cardRow(SKILLS, state.skill, 'skill')}
      <h2>Arma</h2>${cardRow(WEAPONS, state.weapon, 'weapon')}
      <h2>Difesa</h2>${cardRow(DEFENSES, state.defense, 'defense')}
      <div class="actions">
        <button class="ghost" id="back-create" type="button">Indietro</button>
        <button class="solid" id="go-lobby" type="button">${guest ? 'Entra nella stanza' : 'All\'arena'}</button>
      </div>`;
    root.querySelector('#panel-load').onclick = (e) => {
      const btn = e.target.closest('.card');
      if (!btn) return;
      const group = btn.parentElement.dataset.group;
      state[group] = btn.dataset.id;
      paintLoad();
    };
    root.querySelector('#back-create').onclick = () => { paintCreate(); show('screen-create'); };
    root.querySelector('#go-lobby').onclick = () => {
      writeSave();
      hooks.onReady?.(profile());
    };
  }

  function writeSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        v: 1,
        id: ensurePlayerId(),
        name: state.name,
        skill: state.skill,
        weapon: state.weapon,
        defense: state.defense,
        look: state.look,
        arena: state.arena,
        difficulty: state.difficulty,
        progressive: state.progressive,
      }));
    } catch { /* memoria privata: il personaggio resta solo per questa visita */ }
  }

  function paintLobby() {
    root.querySelector('#panel-lobby').innerHTML = `
      <h1>Scegli l'arena</h1>
      <p class="lead">Il personaggio resta salvato su questo dispositivo. Il robot ha un equipaggiamento casuale. Per un umano, fai inquadrare il codice.</p>
      <h2>Arena</h2>${cardRow(ARENAS, state.arena, 'arena')}
      <h2>Difficoltà del robot</h2>${cardRow(DIFFICULTIES, state.difficulty, 'difficulty')}
      <label class="check"><input id="prog" type="checkbox" ${state.progressive ? 'checked' : ''}> Difficoltà progressiva, sale con le vittorie</label>
      <p class="help">Tasti: WASD o frecce, J pugno, K calcio, L arma, I abilità, U o spazio blocco. Tieni avanti per correre. Indietro due volte: passo indietro.</p>
      <h2>Classifica</h2>
      <div id="mini-board" class="help">Ancora nessuna vittoria.</div>
      <div class="actions">
        <button class="ghost" id="edit-character" type="button">Modifica personaggio</button>
        <button class="solid" id="fight-bot" type="button">Combatti il robot</button>
      </div>`;
    root.querySelector('#panel-lobby').onclick = (e) => {
      const btn = e.target.closest('.card');
      if (!btn) return;
      const group = btn.parentElement.dataset.group;
      state[group] = group === 'difficulty' ? Number(btn.dataset.id) : btn.dataset.id;
      if (group === 'arena') hooks.onArena?.(state.arena);
      writeSave();
      paintLobby();
    };
    root.querySelector('#prog').onchange = (e) => { state.progressive = e.target.checked; writeSave(); };
    root.querySelector('#edit-character').onclick = () => {
      paintCreate();
      show('screen-create');
      hooks.onLook?.(state.look);
    };
    root.querySelector('#fight-bot').onclick = () => hooks.onBot?.({
      arena: state.arena, difficulty: state.difficulty, progressive: state.progressive,
    });
    setBoard();
  }

  function paintWait(text) {
    root.querySelector('#panel-wait').innerHTML = `
      <h1>In attesa</h1>
      <p class="lead">${escapeHtml(text || 'L\'altro giocatore sta scegliendo.')}</p>
      <p class="help">Tieni questa pagina aperta. L'incontro parte da solo.</p>`;
  }

  function profile() {
    return { name: state.name, skill: state.skill, weapon: state.weapon, defense: state.defense, look: state.look };
  }

  function hud() {
    root.querySelector('#hud').innerHTML = `
      <div class="bars">
        <div>
          <div class="who"><b id="n0"></b><span id="r0"></span></div>
          <div class="hp"><em id="d0"></em><i id="h0"></i></div>
          <div class="meter"><i id="m0"></i></div>
          <div class="pips" id="p0"></div>
        </div>
        <div class="timer" id="timer">60</div>
        <div class="right">
          <div class="who"><b id="n1"></b><span id="r1"></span></div>
          <div class="hp"><em id="d1"></em><i id="h1"></i></div>
          <div class="meter"><i id="m1"></i></div>
          <div class="pips" id="p1"></div>
        </div>
      </div>
      <div class="combo" id="combo"></div>
      <button class="danger" id="abandon" type="button">Abbandona</button>
    `;
    root.querySelector('#abandon').onclick = () => hooks.onAbandon?.();
  }

  let shareOn = false;
  function paintShare() {
    const box = root.querySelector('#share');
    if (!state.link || !shareOn) { box.classList.add('hidden'); return; }
    box.classList.remove('hidden');
  }
  function setLink(url) {
    state.link = url || '';
    const img = root.querySelector('#qr-img');
    const p = root.querySelector('#qr-link');
    if (!url) { paintShare(); return; }
    img.src = '/qr.png?u=' + encodeURIComponent(url);
    p.textContent = url.replace(/^https?:\/\//, '');
    root.querySelector('#copy-link').onclick = async () => {
      try { await navigator.clipboard.writeText(state.link); toast('Link copiato.'); }
      catch { toast(state.link); }
    };
    paintShare();
  }

  function updateFight(match, youAre) {
    if (!match) return;
    const t = root.querySelector('#timer');
    if (!t) return;
    t.textContent = String(Math.ceil((match.timeLeft || 0) / 60));
    match.fighters.forEach((f, i) => {
      root.querySelector('#n' + i).textContent = f.name || '';
      const pct = Math.max(0, f.hp / f.maxHp);
      root.querySelector('#h' + i).style.width = (pct * 100) + '%';
      delayHp[i] += (f.hp - delayHp[i]) * 0.08;
      root.querySelector('#d' + i).style.width = (Math.max(0, delayHp[i] / f.maxHp) * 100) + '%';
      root.querySelector('#m' + i).style.width = ((f.meter / f.maxMeter) * 100) + '%';
      const pips = root.querySelector('#p' + i);
      pips.innerHTML = [0, 1].map((n) => `<s class="${n < f.rounds ? 'on' : ''}"></s>`).join('');
      if (f.combo >= 2 && i !== youAre) {
        const c = root.querySelector('#combo');
        c.textContent = f.combo + ' COLPI';
        c.style.opacity = '1';
      }
    });
    if ((match.fighters[0].combo || 0) < 2 && (match.fighters[1].combo || 0) < 2) {
      root.querySelector('#combo').style.opacity = '0';
    }
  }

  function showResult(match, youAre, note) {
    shareOn = false;
    paintShare();
    const you = match.fighters?.[youAre];
    const foe = match.fighters?.[youAre ^ 1];
    const win = match.winner === youAre;
    const draw = match.winner === -1 || match.winner == null;
    root.querySelector('#panel-result').innerHTML = `
      <h1>${draw ? 'Pareggio' : win ? 'Vittoria' : 'Sconfitta'}</h1>
      <p class="lead">${escapeHtml(you?.name || '')} ${win ? 'batte' : draw ? 'pareggia con' : 'perde contro'} ${escapeHtml(foe?.name || '')}.
      Round ${you?.rounds ?? 0} a ${foe?.rounds ?? 0}.</p>
      <p class="help">${escapeHtml(note || '')}</p>
      <div class="actions">
        <button class="solid" id="rematch" type="button">Rivincita</button>
        <button class="ghost" id="edit" type="button">Modifica personaggio</button>
      </div>`;
    show('screen-result');
    document.body.classList.remove('fighting');
    root.querySelector('#hud').classList.add('hidden');
    root.querySelector('#rematch').onclick = () => hooks.onRematch?.();
    root.querySelector('#edit').onclick = () => { paintCreate(); show('screen-create'); hooks.onLook?.(state.look); };
  }

  function askRival(msg) {
    const p = msg.profile || {};
    const sk = SKILL_BY_ID[p.skill];
    const wp = WEAPON_BY_ID[p.weapon];
    const df = DEFENSE_BY_ID[p.defense];
    root.querySelector('#modal').classList.remove('hidden');
    root.querySelector('#modal').innerHTML = `
      <div class="panel">
        <h1>${escapeHtml(msg.name)} è entrato</h1>
        <p class="lead">Puoi finire il robot oppure passare subito all'umano.</p>
        <div class="loadout-mini">
          <span class="tag">${escapeHtml(sk?.name || '')}</span>
          <span class="tag">${escapeHtml(wp?.name || '')}</span>
          <span class="tag">${escapeHtml(df?.name || '')}</span>
        </div>
        <p class="help">Se cambi equipaggiamento qui, vale solo per l'umano.</p>
        <h2>La tua abilità</h2>${cardRow(SKILLS, state.skill, 'skill')}
        <h2>La tua arma</h2>${cardRow(WEAPONS, state.weapon, 'weapon')}
        <h2>La tua difesa</h2>${cardRow(DEFENSES, state.defense, 'defense')}
        <div class="actions">
          <button class="ghost" id="stay-bot" type="button">Finisci il robot</button>
          <button class="solid" id="fight-human" type="button">Combatti adesso</button>
        </div>
      </div>`;
    const box = root.querySelector('#modal');
    box.onclick = (e) => {
      const btn = e.target.closest('.card');
      if (!btn) return;
      state[btn.parentElement.dataset.group] = btn.dataset.id;
      askRival(msg);
    };
    root.querySelector('#stay-bot').onclick = () => { writeSave(); closeAsk(); hooks.onChoice?.('robot', profile()); };
    root.querySelector('#fight-human').onclick = () => { writeSave(); closeAsk(); hooks.onChoice?.('human', profile()); };
  }

  function closeAsk() { root.querySelector('#modal').classList.add('hidden'); }

  let cachedRows = [];
  function setBoard(rows) {
    if (rows) cachedRows = rows;
    const body = cachedRows.map((r, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(r.name)}</td><td>${r.wins}</td><td>${r.losses}</td></tr>`).join('')
      || '<tr><td colspan="4">Ancora nessuno.</td></tr>';
    const box = root.querySelector('#board');
    const open = !box.classList.contains('hidden');
    box.innerHTML = `
      <div class="panel">
        <h1>Classifica</h1>
        <table><thead><tr><th>#</th><th>Nome</th><th>Vittorie</th><th>Sconfitte</th></tr></thead><tbody>${body}</tbody></table>
        <div class="actions"><button class="ghost" id="close-board" type="button">Chiudi</button></div>
      </div>`;
    if (!open) box.classList.add('hidden');
    root.querySelector('#close-board').onclick = () => box.classList.add('hidden');
    const mini = root.querySelector('#mini-board');
    if (mini) mini.innerHTML = cachedRows.slice(0, 5).map((r, i) => `${i + 1}. ${escapeHtml(r.name)} — ${r.wins}`).join('<br>') || 'Ancora nessuna vittoria.';
  }

  let toastTimer = 0;
  function toast(text) {
    const el = root.querySelector('#toast');
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  function banner(text) {
    const el = root.querySelector('#banner');
    el.textContent = text || '';
    if (!text) return;
    el.style.opacity = '1';
    clearTimeout(banner._t);
    banner._t = setTimeout(() => { el.style.opacity = '0'; }, 900);
  }

  function floater(text, x, y) {
    const el = document.createElement('div');
    el.className = 'float';
    el.textContent = text;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    root.querySelector('#floaters').appendChild(el);
    setTimeout(() => el.remove(), 700);
  }

  function storedUnit(key, fallback) {
    try {
      const n = Number(localStorage.getItem(key));
      return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : fallback;
    } catch {
      return fallback;
    }
  }
  const sfx0 = storedUnit('onda-arena-volume', 0.85);
  const mus0 = storedUnit('onda-arena-music', 0.55);
  vol.value = String(Math.round(sfx0 * 100));
  music.value = String(Math.round(mus0 * 100));
  if (saved) {
    writeSave();
    if (hooks.guestCode?.()) {
      paintWait('Rientro nella stanza…');
      show('screen-wait');
    } else {
      paintLobby();
      show('screen-lobby');
    }
    hooks.onLook?.(state.look);
    hooks.onArena?.(state.arena);
    hooks.onReady?.(profile());
  } else paintName();
  hud();
  hooks.onVolume?.(sfx0);
  hooks.onMusic?.(mus0);

  return {
    profile, look: () => state.look, name: () => state.name,
    arena: () => state.arena, difficulty: () => state.difficulty, progressive: () => state.progressive,
    showLobby() { shareOn = true; paintLobby(); show('screen-lobby'); paintShare(); },
    showWait(text) { shareOn = false; paintShare(); paintWait(text); show('screen-wait'); },
    showFight() {
      shareOn = false;
      paintShare();
      for (const s of screens) s.classList.add('hidden');
      root.querySelector('#hud').classList.remove('hidden');
      document.body.classList.add('fighting');
      delayHp[0] = delayHp[1] = 1000;
    },
    showResult, updateFight, setBoard, askRival, closeAsk, toast, banner, floater, setLink,
    hideShare() { root.querySelector('#share').classList.add('hidden'); },
    setVolume(v) { vol.value = String(Math.round(v * 100)); },
    setMusic(v) { music.value = String(Math.round(v * 100)); },
    touchRoot: root.querySelector('#touch'),
  };
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
