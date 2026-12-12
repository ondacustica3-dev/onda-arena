// Audio originale sintetizzato con la Web Audio API. Niente sample di terzi.
// Catena: sorgenti -> bus -> riverbero leggero -> compressore -> limiter -> volume.
// La musica di sottofondo è un jig originale in 6/8 (sol maggiore): non è, e non deve
// avvicinarsi a, alcuna melodia Nintendo. Piombo tipo ocarina, basso, percussioni leggere.

const VOWELS = {
  a: [800, 1200, 2500],
  e: [450, 1900, 2600],
  i: [320, 2200, 3000],
  o: [500, 900, 2500],
  u: [340, 750, 2400],
};

const LINES = {
  fight: [['k', 45], ['o', 90], ['m', 40], ['b', 35], ['a', 110], ['t', 40], ['i', 130]],
  ko: [['k', 60], ['a', 150], ['o', 200]],
  tempo: [['t', 40], ['e', 110], ['m', 50], ['p', 40], ['o', 170]],
  round: [['r', 40], ['a', 80], ['u', 70], ['n', 40]],
  uno: [['u', 90], ['n', 40], ['o', 140]],
  due: [['d', 40], ['u', 80], ['e', 140]],
  tre: [['t', 40], ['r', 30], ['e', 150]],
};

export function createAudio() {
  const ctx = new AudioContext();
  const sfxLevel0 = Number(localStorage.getItem('onda-arena-volume') ?? 0.85);
  const master = ctx.createGain();
  master.gain.value = 1;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -2;
  limiter.knee.value = 1;
  limiter.ratio.value = 16;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.18;
  const glue = ctx.createDynamicsCompressor();
  glue.threshold.value = -12;
  glue.knee.value = 8;
  glue.ratio.value = 3.2;
  glue.attack.value = 0.008;
  glue.release.value = 0.2;
  const sfx = ctx.createGain();
  sfx.gain.value = 0.9 * sfxLevel0;
  const amb = ctx.createGain();
  amb.gain.value = 0.22 * sfxLevel0;
  const voice = ctx.createGain();
  voice.gain.value = 0.8 * sfxLevel0;
  const music = ctx.createGain();
  music.gain.value = Number(localStorage.getItem('onda-arena-music') ?? 0.55);
  const musicDuck = ctx.createGain();
  musicDuck.gain.value = 1;
  const send = ctx.createGain();
  send.gain.value = 0.2;
  const conv = ctx.createConvolver();
  conv.buffer = impulse(ctx, 1.15, 0.18);
  sfx.connect(glue);
  sfx.connect(send);
  send.connect(conv);
  conv.connect(glue);
  amb.connect(glue);
  voice.connect(glue);
  const musicSend = ctx.createGain();
  musicSend.gain.value = 0.1;
  music.connect(musicDuck);
  musicDuck.connect(glue);
  music.connect(musicSend);
  musicSend.connect(conv);
  glue.connect(limiter);
  limiter.connect(master);
  master.connect(ctx.destination);

  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  let n = 0;
  for (let i = 0; i < data.length; i++) {
    n = (n + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = n * 3.5 + (Math.random() * 2 - 1) * 0.15;
  }

  let bed = null;
  let crowdTimer = 0;
  let voiceUntil = 0;
  let unlocked = false;

  function noise(duration, { type = 'bandpass', freq = 800, q = 0.7, gain = 0.3, attack = 0.005, decay, dest = sfx, when = ctx.currentTime } = {}) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    const t = when;
    const d = decay ?? duration;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(f); f.connect(g); g.connect(dest);
    const off = Math.random() * Math.max(0, noiseBuf.duration - duration - 0.05);
    src.start(t, off, duration + 0.02);
    src.stop(t + duration + 0.03);
    return g;
  }

  function tone(freq, duration, { type = 'sine', gain = 0.2, slide = 1, dest = sfx, when = ctx.currentTime, attack = 0.008 } = {}) {
    const o = ctx.createOscillator();
    o.type = type;
    const t = when;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + duration);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + duration + 0.02);
  }

  function impact(strength, kind, salt = 0) {
    const s = Math.max(0.15, Math.min(1, strength || 0.4));
    const vary = 0.92 + ((Math.sin(salt * 12.9) * 437) % 1) * 0.16;
    const body = kind === 'blade' ? 180 : kind === 'blunt' ? 90 : kind === 'foot' ? 110 : kind === 'gun' ? 220 : 140;
    tone(body * vary, 0.12 + s * 0.08, { type: 'sine', gain: 0.22 * s, slide: 0.45, attack: 0.004 });
    noise(0.06 + s * 0.05, { freq: kind === 'blade' ? 2400 : kind === 'gun' ? 1800 : 900, q: kind === 'blade' ? 3 : 0.8, gain: 0.28 * s, attack: 0.002 });
    if (kind === 'blade') tone(1400 * vary, 0.09, { type: 'triangle', gain: 0.06 * s, slide: 0.7 });
    if (kind === 'blunt') noise(0.1, { freq: 240, q: 1.2, gain: 0.2 * s });
    if (s > 0.65) tone(55, 0.22, { gain: 0.18 * s, slide: 0.6 });
  }

  function gun(weapon) {
    const shotgun = weapon === 'fucile';
    const mg = weapon === 'mitra';
    noise(shotgun ? 0.22 : mg ? 0.05 : 0.09, { freq: shotgun ? 500 : 1400, q: 0.6, gain: shotgun ? 0.45 : mg ? 0.18 : 0.28, attack: 0.001 });
    tone(shotgun ? 90 : 160, shotgun ? 0.28 : 0.08, { gain: shotgun ? 0.3 : 0.12, slide: 0.4, attack: 0.002 });
    noise(0.03, { type: 'highpass', freq: 3000, q: 0.5, gain: 0.12, attack: 0.001 });
  }

  function skill(id, resisted) {
    const g = resisted ? 0.12 : 0.28;
    if (id === 'suono') {
      tone(420, 0.35, { type: 'sine', gain: g, slide: 2.2 });
      tone(640, 0.35, { type: 'triangle', gain: g * 0.5, slide: 1.8 });
      noise(0.3, { freq: 1000, q: 2, gain: g * 0.4 });
    } else if (id === 'fuoco') {
      noise(0.45, { freq: 400, q: 0.5, gain: g });
      tone(80, 0.4, { gain: g * 0.6, slide: 0.5 });
    } else if (id === 'vento') {
      noise(0.5, { freq: 700, q: 0.4, gain: g * 0.8 });
      tone(300, 0.4, { type: 'sine', gain: g * 0.2, slide: 1.6 });
    } else if (id === 'acqua') {
      tone(220, 0.25, { type: 'sine', gain: g * 0.5, slide: 1.4 });
      noise(0.3, { freq: 1200, q: 1.5, gain: g * 0.35 });
    } else if (id === 'fulmine') {
      noise(0.12, { freq: 2500, q: 0.6, gain: g * 1.2, attack: 0.001 });
      tone(1800, 0.08, { type: 'sawtooth', gain: g * 0.15, slide: 0.3, attack: 0.001 });
    } else if (id === 'ghiaccio') {
      [1568, 1976, 2349].forEach((f, i) => tone(f, 0.22, { type: 'sine', gain: g * 0.25, slide: 1.02, when: ctx.currentTime + i * 0.03 }));
    } else if (id === 'terra') {
      noise(0.4, { freq: 120, q: 0.8, gain: g });
      tone(48, 0.45, { gain: g * 0.8, slide: 0.55 });
    } else if (id === 'luce') {
      tone(880, 0.25, { type: 'sine', gain: g * 0.4, slide: 1.5 });
      tone(1760, 0.2, { type: 'triangle', gain: g * 0.15, slide: 1.2 });
    } else if (id === 'ombra') {
      noise(0.4, { freq: 180, q: 1.1, gain: g * 0.7 });
      tone(90, 0.35, { gain: g * 0.4, slide: 0.4 });
    } else if (id === 'veleno') {
      noise(0.45, { freq: 900, q: 4, gain: g * 0.35 });
      tone(160, 0.3, { type: 'sine', gain: g * 0.2, slide: 0.8 });
    }
    if (resisted) tone(520, 0.12, { type: 'triangle', gain: 0.08, slide: 1.4 });
  }

  function formant(freqs, t, dur, f0) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0, t);
    const mix = ctx.createGain();
    mix.gain.value = 0.22;
    for (let i = 0; i < freqs.length; i++) {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freqs[i];
      bp.Q.value = 7;
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.7 : 0.35;
      o.connect(bp); bp.connect(g); g.connect(mix);
    }
    const eg = ctx.createGain();
    eg.gain.setValueAtTime(0.0001, t);
    eg.gain.exponentialRampToValueAtTime(1, t + Math.min(0.04, dur * 0.4));
    eg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    mix.connect(eg); eg.connect(voice);
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.value = f0;
    const sg = ctx.createGain();
    sg.gain.value = 0.18;
    sub.connect(sg); sg.connect(eg);
    o.start(t); o.stop(t + dur + 0.02);
    sub.start(t); sub.stop(t + dur + 0.02);
  }

  function consonant(kind, t, dur) {
    const fr = kind === 's' ? 5000 : kind === 'f' ? 1800 : kind === 'm' || kind === 'n' ? 280 : 1400;
    noise(Math.max(0.03, dur), { freq: fr, q: kind === 's' ? 2 : 0.8, gain: kind === 'm' || kind === 'n' ? 0.08 : 0.14, dest: voice, when: t, attack: 0.004 });
    if ('bdgkpt'.includes(kind)) tone(kind === 'g' || kind === 'b' || kind === 'd' ? 90 : 180, 0.05, { gain: 0.12, dest: voice, when: t, attack: 0.002, slide: 0.5 });
  }

  function speak(line, when, f0 = 112) {
    let t = when;
    for (const [ph, ms] of line) {
      const dur = ms / 1000;
      if (VOWELS[ph]) formant(VOWELS[ph], t, dur, f0);
      else consonant(ph, t, dur);
      t += dur * 0.9;
    }
    return t;
  }

  function sting(when, big) {
    const notes = big ? [55, 82, 110, 164] : [98, 146, 196];
    for (const f of notes) {
      tone(f, big ? 0.55 : 0.28, { type: 'sawtooth', gain: big ? 0.05 : 0.035, slide: 0.7, dest: voice, when, attack: 0.01 });
    }
    noise(0.08, { freq: 200, q: 0.6, gain: big ? 0.2 : 0.1, dest: voice, when, attack: 0.002 });
  }

  function say(id, extra) {
    const now = ctx.currentTime + 0.02;
    const t = Math.max(now, voiceUntil);
    if (id === 'fight' || id === 'ko') sting(t, id === 'ko');
    const line = LINES[id];
    if (line) voiceUntil = speak(line, t + (id === 'ko' || id === 'fight' ? 0.08 : 0), id === 'ko' ? 96 : 114);
    if (extra && LINES[extra]) voiceUntil = speak(LINES[extra], voiceUntil + 0.05, 120);
    amb.gain.cancelScheduledValues(t);
    amb.gain.setValueAtTime(amb.gain.value, t);
    amb.gain.linearRampToValueAtTime(0.08, t + 0.05);
    amb.gain.linearRampToValueAtTime(0.22, (voiceUntil || t) + 0.2);
  }

  function startBed(kind) {
    stopBed();
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = kind === 'rain' ? 'highpass' : 'lowpass';
    f.frequency.value = kind === 'rain' ? 900 : kind === 'canyon' ? 420 : 280;
    const g = ctx.createGain();
    g.gain.value = kind === 'rain' ? 0.35 : 0.5;
    src.connect(f); f.connect(g); g.connect(amb);
    src.start();
    bed = src;
    if (kind === 'rain') {
      const drip = () => {
        if (bed !== src) return;
        noise(0.05, { freq: 1800 + Math.random() * 800, q: 2, gain: 0.04, dest: amb });
        setTimeout(drip, 180 + Math.random() * 420);
      };
      drip();
    }
  }
  function stopBed() {
    if (bed) { try { bed.stop(); } catch { /* già fermo */ } bed = null; }
  }

  function duckMusic(amount = 0.42, back = 0.32) {
    const t = ctx.currentTime;
    musicDuck.gain.cancelScheduledValues(t);
    const now = musicDuck.gain.value;
    musicDuck.gain.setValueAtTime(now, t);
    musicDuck.gain.linearRampToValueAtTime(amount, t + 0.02);
    musicDuck.gain.linearRampToValueAtTime(1, t + back);
  }

  const EIGHTH = 60 / 138;
  const LEAD = [
    67, 71, 74, 72, 71, 69,
    67, 69, 71, 74, 72, 71,
    64, 67, 69, 71, 69, 67,
    62, 64, 67, 69, 67, 64,
    71, 74, 76, 74, 71, 67,
    69, 71, 74, 76, 74, 71,
    67, 69, 71, 72, 74, 76,
    74, 71, 67, 69, 67, null,
  ];
  const BASS = [55, 55, 52, 50, 59, 57, 55, 55];
  let musicStep = 0;
  let nextEighth = 0;

  function midi(m) { return 440 * 2 ** ((m - 69) / 12); }

  function envGain(dest, t, peak, dur, attack = 0.018) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(dest);
    return g;
  }

  function ocarina(midiNote, t) {
    if (midiNote == null) return;
    const f = midi(midiNote);
    const dur = EIGHTH * 0.92;
    const g = envGain(music, t, 0.074, dur, 0.02);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2800;
    lp.Q.value = 0.6;
    lp.connect(g);
    for (const det of [1, 1.004]) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(f * det, t);
      const vib = ctx.createOscillator();
      vib.frequency.value = 5.2;
      const vd = ctx.createGain();
      vd.gain.value = 3.2;
      vib.connect(vd);
      vd.connect(o.frequency);
      o.connect(lp);
      o.start(t); o.stop(t + dur + 0.02);
      vib.start(t); vib.stop(t + dur + 0.02);
    }
    const harm = ctx.createOscillator();
    harm.type = 'triangle';
    harm.frequency.value = f * 2;
    const hg = ctx.createGain();
    hg.gain.value = 0.08;
    harm.connect(hg); hg.connect(lp);
    harm.start(t); harm.stop(t + dur + 0.02);
  }

  function bassNote(midiNote, t) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(midi(midiNote), t);
    o.frequency.exponentialRampToValueAtTime(midi(midiNote) * 0.92, t + EIGHTH * 2.4);
    const g = envGain(music, t, 0.048, EIGHTH * 2.6, 0.012);
    o.connect(g);
    o.start(t); o.stop(t + EIGHTH * 2.7);
  }

  function kick(t) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.09);
    const g = envGain(music, t, 0.04, 0.1, 0.004);
    o.connect(g);
    o.start(t); o.stop(t + 0.12);
  }

  function shaker(t, accent) {
    noise(0.035, { freq: accent ? 3200 : 5000, q: 0.8, gain: accent ? 0.02 : 0.01, dest: music, when: t, attack: 0.002 });
  }

  function wood(t) {
    tone(760, 0.04, { type: 'triangle', gain: 0.014, slide: 0.55, dest: music, when: t, attack: 0.001 });
  }

  function scheduleMusic() {
    if (!unlocked || music.gain.value <= 0.001) {
      nextEighth = 0;
      return;
    }
    const horizon = ctx.currentTime + 0.28;
    if (!nextEighth || nextEighth < ctx.currentTime - 0.02) nextEighth = ctx.currentTime + 0.06;
    let guard = 0;
    while (nextEighth < horizon && guard++ < 8) {
      const step = musicStep % 48;
      const bar = (step / 6) | 0;
      const beat = step % 6;
      ocarina(LEAD[step], nextEighth);
      if (beat === 0) { bassNote(BASS[bar], nextEighth); kick(nextEighth); wood(nextEighth); }
      if (beat === 3) { bassNote(BASS[bar] + 7, nextEighth); wood(nextEighth); }
      shaker(nextEighth, beat === 0 || beat === 3);
      musicStep = (musicStep + 1) % 48;
      nextEighth += EIGHTH;
    }
  }

  function crowd() {
    if (!unlocked) return;
    noise(0.18 + Math.random() * 0.2, {
      freq: 400 + Math.random() * 500, q: 3, gain: 0.015 + Math.random() * 0.02, dest: amb,
    });
  }

  return {
    ctx,
    async unlock() {
      if (ctx.state !== 'running') await ctx.resume();
      unlocked = true;
      if (!nextEighth) nextEighth = ctx.currentTime + 0.08;
    },
    setVolume(v) {
      const n = Math.max(0, Math.min(1, v));
      sfx.gain.value = 0.9 * n;
      voice.gain.value = 0.8 * n;
      amb.gain.value = 0.22 * n;
      localStorage.setItem('onda-arena-volume', String(n));
    },
    getVolume() { return sfx.gain.value / 0.9; },
    setMusicVolume(v) {
      const n = Math.max(0, Math.min(1, v));
      music.gain.value = n;
      localStorage.setItem('onda-arena-music', String(n));
    },
    getMusicVolume() { return music.gain.value; },
    ambience(id) {
      const kind = id === 'cava' ? 'canyon' : 'day';
      startBed(kind);
    },
    stop() { stopBed(); },
    tick() {
      if (!unlocked) return;
      scheduleMusic();
      crowdTimer--;
      if (crowdTimer <= 0) { crowd(); crowdTimer = 28 + (Math.random() * 40) | 0; }
    },
    play(e) {
      if (!unlocked || !e) return;
      if (e.t === 'hit' || e.t === 'shot' || e.t === 'explode' || e.t === 'parry' || (e.t === 'swing' && e.element)) duckMusic(e.t === 'explode' ? 0.28 : 0.45, e.t === 'explode' ? 0.5 : 0.3);
      if (e.t === 'hit') {
        const kind = e.sfx || (e.element ? e.element : 'fist');
        if (e.element) skill(e.element, e.resisted);
        else if (kind === 'gun' || e.weapon === 'pistola' || e.weapon === 'mitra' || e.weapon === 'fucile') gun(e.weapon);
        else impact(e.resisted ? 0.25 : (e.strength || 0.4), kind, e.dmg || 1);
        if (e.kd) tone(70, 0.3, { gain: 0.2, slide: 0.4 });
      } else if (e.t === 'block') {
        noise(0.06, { freq: 500, q: 1.4, gain: 0.16 });
        tone(180, 0.07, { type: 'triangle', gain: 0.08, slide: 0.6 });
      } else if (e.t === 'parry') {
        tone(980, 0.12, { type: 'triangle', gain: 0.12, slide: 1.5 });
        tone(1460, 0.1, { type: 'sine', gain: 0.06 });
        noise(0.04, { freq: 3000, q: 2, gain: 0.08 });
      } else if (e.t === 'swing') {
        if (e.sfx === 'gun') gun(e.weapon);
        else if (e.element) skill(e.element, false);
        else if (e.sfx === 'blade' || e.sfx === 'bow') noise(0.12, { freq: e.sfx === 'bow' ? 900 : 1600, q: 1.2, gain: 0.12 });
        else if (e.sfx === 'explode') { /* parte all'esplosione */ }
        else noise(0.09, { freq: 700, q: 0.6, gain: 0.07 });
      } else if (e.t === 'shot') gun(e.weapon);
      else if (e.t === 'explode') {
        tone(48, 0.45, { gain: 0.4, slide: 0.35, attack: 0.002 });
        noise(0.4, { freq: 180, q: 0.5, gain: 0.4, attack: 0.002 });
        noise(0.15, { freq: 1400, q: 0.4, gain: 0.15 });
      } else if (e.t === 'step') {
        const wet = e.surface === 'wet';
        const stone = e.surface === 'stone';
        noise(wet ? 0.08 : 0.045, { freq: stone ? 900 : wet ? 500 : 280, q: stone ? 2 : 0.8, gain: e.run ? 0.09 : 0.05 });
        tone(stone ? 140 : 90, 0.05, { gain: 0.04, slide: 0.6, attack: 0.002 });
      } else if (e.t === 'jump') tone(240, 0.08, { gain: 0.05, slide: 1.8 });
      else if (e.t === 'land') {
        impact(0.25 + (e.force || 0) * 0.5, 'foot', 2);
      } else if (e.t === 'wall') impact(0.55, 'blunt', 3);
      else if (e.t === 'dot') noise(0.05, { freq: e.element === 'fuoco' ? 600 : 1000, q: 2, gain: 0.04 });
      else if (e.t === 'round') { say('round', e.n === 1 ? 'uno' : e.n === 2 ? 'due' : 'tre'); }
      else if (e.t === 'fight') say('fight');
      else if (e.t === 'ko') say('ko');
      else if (e.t === 'time') say('tempo');
    },
  };
}

function impulse(ctx, seconds, decay) {
  const rate = ctx.sampleRate;
  const len = rate * seconds;
  const buf = ctx.createBuffer(2, len, rate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay * 8);
    }
  }
  return buf;
}
