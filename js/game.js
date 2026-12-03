// Pied Piper: Skate the Valley — main game.
'use strict';

(() => {
  const cv = document.getElementById('game');
  const ctx = cv.getContext('2d');
  const W = 960, H = 540;
  cv.width = W; cv.height = H;
  ART.setCtx(ctx);
  const { rect, rr, circ, ell, poly, stroke, arcStroke, shade, CH, drawPerson, drawHead, skateboard, stickyNote, food } = ART;
  const { QR, PLAY_URL, ZONES, SEASONS, QUOTES, NEWS, JARED_IDLE, BANTER, PITCH_LINES, FOODS, ANTON_TICKER, BILLBOARDS } = DATA;
  const FONT = '"Press Start 2P", ui-monospace, monospace';

  const rand = (a, b) => a + Math.random() * (b - a);
  const ri = (a, b) => Math.floor(rand(a, b + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

  const store = {
    get(k, d) { try { const v = localStorage.getItem('pps_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('pps_' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };

  // ---------------- text ----------------
  function text(str, x, y, size = 12, color = '#fff', align = 'left', shadow = true) {
    ctx.font = size + 'px ' + FONT; ctx.textAlign = align; ctx.textBaseline = 'top';
    if (shadow) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillText(str, x + 2, y + 2); }
    ctx.fillStyle = color; ctx.fillText(str, x, y);
  }

  // ---------------- comic pop effects ----------------
  const popScale = a => a <= 0 ? 0 : a < 0.12 ? (a / 0.12) * 1.35 : a < 0.24 ? 1.35 - (a - 0.12) / 0.12 * 0.35 : 1;
  function starburst(x, y, r1, r2, n, col, rot = 0) {
    const pts = [];
    for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, r = i % 2 ? r2 : r1; pts.push(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    poly(pts, col);
  }
  function outlined(str, x, y, size, fill, line = '#111', lw = 5) {
    ctx.font = size + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = line; ctx.strokeText(str, x, y);
    ctx.fillStyle = fill; ctx.fillText(str, x, y);
  }
  function popBadge(str, x, y, size, fill, bg, age, burst) {
    const k = popScale(age); if (k <= 0) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(-0.05);
    if (burst) starburst(0, 0, 20 + str.length * size * 0.42, 10 + str.length * size * 0.3, 14, burst, age * 1.5);
    ctx.font = size + 'px ' + FONT; const w = ctx.measureText(str).width + 26, h = size + 20;
    rr(-w / 2 + 4, -h / 2 + 5, w, h, 10, 'rgba(0,0,0,.45)');
    rr(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 12, '#111');
    rr(-w / 2, -h / 2, w, h, 9, bg);
    outlined(str, 0, 1, size, fill, '#111', 4);
    ctx.restore();
  }
  function wrap(str, maxW, size) {
    ctx.font = size + 'px ' + FONT;
    const words = str.split(' '), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur);
    return lines;
  }
  function para(str, x, y, maxW, size, color, lh = 1.7, align = 'left') {
    const lines = wrap(str, maxW, size);
    lines.forEach((l, i) => text(l, x, y + i * size * lh, size, color, align));
    return lines.length * size * lh;
  }

  // ---------------- input ----------------
  const keys = {}; const pressedK = new Set(); let taps = []; let typed = '';
  const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  let konamiI = 0;
  const norm = k => (k === ' ' || k === 'Spacebar') ? ' ' : k.toLowerCase();
  addEventListener('keydown', e => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON' && e.key === 'Enter')) return; // typing a leaderboard name
    const k = norm(e.key);
    if (!keys[k]) pressedK.add(k);
    keys[k] = true;
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    audioInit();
    if (k === KONAMI[konamiI]) { konamiI++; if (konamiI === KONAMI.length) { konamiI = 0; cheat('konami'); } } else konamiI = (k === KONAMI[0]) ? 1 : 0;
    if (e.key.length === 1 && /[a-z]/i.test(e.key)) { typed = (typed + e.key.toLowerCase()).slice(-12); checkTyped(); }
  });
  addEventListener('keyup', e => { keys[norm(e.key)] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  const pressed = (...ks) => ks.some(k => pressedK.has(k));
  const held = (...ks) => ks.some(k => keys[k]);
  const ACTION = [' ', 'enter', 'e'];
  // Pointer: taps for menus and mini-games; while skating, hold the left/right
  // third of the screen to skate and tap the middle to save a scene.
  let holdId = null;
  cv.tabIndex = 0;
  const grabFocus = () => { try { cv.focus({ preventScroll: true }); window.focus(); } catch (e) { /* ignore */ } };
  cv.addEventListener('pointerdown', e => {
    const r = cv.getBoundingClientRect();
    const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
    taps.push({ x, y });
    audioInit(); grabFocus(); e.preventDefault();
    if (scene === 'play' && !paused) {
      if (x < W / 3) { touch.left = true; holdId = e.pointerId; }
      else if (x > W * 2 / 3) { touch.right = true; holdId = e.pointerId; }
      else pressedK.add(y < H / 2 ? 'jump' : ' ');
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    }
  });
  const release = e => { if (e.pointerId === holdId) { touch.left = touch.right = false; holdId = null; } };
  cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
  addEventListener('load', grabFocus);
  // touch buttons
  const touch = { left: false, right: false };
  document.querySelectorAll('[data-k]').forEach(b => {
    const k = b.dataset.k;
    const down = e => { e.preventDefault(); audioInit(); b.classList.add('on'); if (k === 'left' || k === 'right') touch[k] = true; else pressedK.add(k); };
    const up = e => { e.preventDefault(); b.classList.remove('on'); if (k === 'left' || k === 'right') touch[k] = false; };
    b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up);
    b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
  });
  if (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0) document.body.classList.add('touch');

  // ---------------- audio (all synthesized) ----------------
  let AC = null, master = null, muted = store.get('muted', false);
  function audioInit() {
    if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = muted ? 0 : 0.22; master.connect(AC.destination); } catch (e) { AC = null; }
  }
  function tone(f, d = 0.1, type = 'square', vol = 0.3, when = 0, slide = 0) {
    if (!AC || muted) return;
    const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.03);
  }
  const sfx = {
    good: () => { tone(660, 0.08, 'triangle', 0.25); tone(990, 0.1, 'triangle', 0.25, 0.07); },
    bad: () => tone(220, 0.25, 'sawtooth', 0.25, 0, -140),
    click: () => tone(520, 0.03, 'triangle', 0.08),
    note: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.1, 'square', 0.22, i * 0.07)),
    alarm: () => { tone(880, 0.12, 'triangle', 0.3); tone(660, 0.12, 'triangle', 0.3, 0.14); },
    jump: () => tone(260, 0.14, 'square', 0.18, 0, 340),
    fail: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.18, 'sawtooth', 0.2, i * 0.15)),
    honk: () => { tone(330, 0.14, 'sawtooth', 0.18); tone(330, 0.22, 'sawtooth', 0.18, 0.2); },
    pad: i => tone([262, 330, 392, 523][i], 0.28, 'triangle', 0.38),
    win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.16, 'square', 0.22, i * 0.12)),
  };
  // ---------------- music: an original lo-fi, warbly analog-synth loop ----------------
  // Written for this game. Fuzzy detuned saw bass, tape-warble pitch drift,
  // dusty drum machine and soft chord stabs. 96 BPM, 16th-note sequencer.
  let MB = null; // music bus
  function musicBus() {
    if (MB || !AC) return MB;
    const bus = AC.createGain(); bus.gain.value = 0.55;
    const fuzz = AC.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 2.4); }
    fuzz.curve = curve; fuzz.oversample = '2x';
    const tone_ = AC.createBiquadFilter(); tone_.type = 'lowpass'; tone_.frequency.value = 3200; tone_.Q.value = 0.4;
    bus.connect(fuzz); fuzz.connect(tone_); tone_.connect(master);
    // tape warble: slow + fast pitch wobble shared by all pitched voices
    const lfo = AC.createOscillator(); lfo.frequency.value = 0.7;
    const lfoG = AC.createGain(); lfoG.gain.value = 14;
    const lfo2 = AC.createOscillator(); lfo2.frequency.value = 5.3;
    const lfo2G = AC.createGain(); lfo2G.gain.value = 4;
    lfo.connect(lfoG); lfo2.connect(lfo2G); lfo.start(); lfo2.start();
    const noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate);
    const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    MB = { bus, warble: [lfoG, lfo2G], noiseBuf, filter: tone_ };
    return MB;
  }
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function voice(t, midi, dur, { type = 'sawtooth', vol = 0.2, cutoff = 900, res = 6, detune = 9, attack = 0.005, env = 2.2 } = {}) {
    const g = AC.createGain(), f = AC.createBiquadFilter();
    f.type = 'lowpass'; f.Q.value = res;
    f.frequency.setValueAtTime(cutoff * env, t); f.frequency.exponentialRampToValueAtTime(cutoff, t + Math.min(dur, 0.25));
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    for (const d of [-detune, detune]) {
      const o = AC.createOscillator(); o.type = type; o.frequency.value = mtof(midi); o.detune.value = d;
      const wb = MB.warble;
      wb.forEach(w => w.connect(o.detune));
      o.connect(f); o.start(t); o.stop(t + dur + 0.05);
      o.onended = () => { wb.forEach(w => { try { w.disconnect(o.detune); } catch (e) { /* gone */ } }); };
    }
    f.connect(g); g.connect(MB.bus);
  }
  function drum(t, kind) {
    const g = AC.createGain();
    if (kind === 'kick') {
      const o = AC.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      o.connect(g); g.connect(MB.bus); o.start(t); o.stop(t + 0.35);
    } else {
      const n = AC.createBufferSource(); n.buffer = MB.noiseBuf;
      const f = AC.createBiquadFilter();
      if (kind === 'snare') { f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 0.8; g.gain.setValueAtTime(0.45, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); }
      else { f.type = 'highpass'; f.frequency.value = 7000; g.gain.setValueAtTime(kind === 'openhat' ? 0.12 : 0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + (kind === 'openhat' ? 0.18 : 0.04)); }
      n.connect(f); f.connect(g); g.connect(MB.bus); n.start(t); n.stop(t + 0.25);
      if (kind === 'snare') { const o = AC.createOscillator(), og = AC.createGain(); o.type = 'triangle'; o.frequency.value = 190; og.gain.setValueAtTime(0.25, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.09); o.connect(og); og.connect(MB.bus); o.start(t); o.stop(t + 0.1); }
    }
  }
  // 4-bar progression in D minor: Dm - Bb - F - C (roots as MIDI)
  const ROOTS = [38, 34, 41, 36];
  const CHORDS = [[62, 65, 69], [58, 62, 65], [60, 65, 69], [60, 64, 67]];
  // bass rhythm per 16 steps: semitone offsets from root, null = rest
  const BASSPAT = [0, null, 0, 12, null, 0, null, 7, 0, null, 0, 12, null, 10, 7, null];
  const KICK = [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,0,0];
  const SNARE = [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1];
  // lead hook (scale degrees as MIDI), plays on bars 2 and 4 of each 8-bar cycle
  const LEAD = [[0, 74, 3], [3, 77, 2], [6, 76, 2], [8, 74, 4], [12, 72, 2], [14, 69, 2]];
  let mStep = 0, mNext = 0;
  function music(dt, speed = 1) {
    if (!AC || muted || AC.state !== 'running') return;
    if (!musicBus()) return;
    const stepDur = 60 / (96 * speed) / 4;
    if (mNext < AC.currentTime) mNext = AC.currentTime + 0.05;
    while (mNext < AC.currentTime + 0.15) { scheduleStep(mNext, stepDur); mNext += stepDur; mStep++; }
  }
  function scheduleStep(t, stepDur) {
    const st = mStep % 16, bar = Math.floor(mStep / 16) % 8, ch = bar % 4;
    if (KICK[st]) drum(t, 'kick');
    if (SNARE[st]) drum(t, 'snare');
    if (st % 2 === 0) drum(t, st === 14 ? 'openhat' : 'hat');
    const b = BASSPAT[st];
    if (b !== null) voice(t, ROOTS[ch] + b, stepDur * 1.8, { vol: 0.16, cutoff: 420, res: 9, detune: 12 });
    if (st === 0 || st === 10) CHORDS[ch].forEach(n => voice(t, n, stepDur * (st === 0 ? 6 : 4), { type: 'square', vol: 0.035, cutoff: 1300, res: 2, detune: 7, attack: 0.02, env: 1.4 }));
    if (bar % 2 === 1) for (const [s, n, len] of LEAD) if (s === st) voice(t, n + (bar >= 4 ? 12 : 0) - (ch === 1 ? 2 : 0), stepDur * len, { type: 'triangle', vol: 0.09, cutoff: 2400, res: 3, detune: 5, attack: 0.01, env: 1.2 });
  }
  // Offline render of the soundtrack (used to make trailer audio). Leaves the live audio untouched.
  async function renderSoundtrack(sec, speed = 1) {
    const OC = new OfflineAudioContext(2, Math.ceil(44100 * sec), 44100);
    const saved = { AC, master, MB, muted, mStep, mNext };
    AC = OC; master = OC.createGain(); master.gain.value = 0.22; master.connect(OC.destination); MB = null; muted = false; mStep = 0;
    musicBus();
    const stepDur = 60 / (96 * speed) / 4;
    for (let t = 0.02; t < sec; t += stepDur) { scheduleStep(t, stepDur); mStep++; }
    ({ AC, master, MB, muted, mStep, mNext } = saved);
    return OC.startRendering();
  }
  function toggleMute() { muted = !muted; store.set('muted', muted); if (master) master.gain.value = muted ? 0 : 0.22; toast(muted ? 'Sound off' : 'Sound on'); }

  // ---------------- toasts / cheats ----------------
  let toastMsg = null;
  function toast(t, who) { toastMsg = { t, who, time: 2.8 }; }
  let bigHead = false;
  function cheat(kind) {
    if (kind === 'konami' || kind === 'bighead') {
      bigHead = !bigHead;
      if (bigHead && G) { G.notes += 3; }
      toast(bigHead ? 'BIG HEAD MODE: things just work out. +3 sticky notes.' : 'Big Head mode off.', 'bighead');
      sfx.win();
    }
  }
  function checkTyped() {
    const t = typed;
    if (t.endsWith('tabs')) toast('Tabs. Obviously. Spaces are for monsters.', 'richard');
    else if (t.endsWith('spaces')) toast("You use spaces? We can't be together.", 'richard');
    else if (t.endsWith('aviato')) { toast('AVIATO! My company. My car. My legacy.', 'erlich'); sfx.honk(); }
    else if (t.endsWith('hotdog')) toast('Hot dog.', 'jian');
    else if (t.endsWith('bighead')) cheat('bighead');
    else if (t.endsWith('anton')) toast('I am already watching.', 'anton');
    else if (t.endsWith('hooli')) toast('Hooli: making the world a better place.', 'gavin');
    else if (t.endsWith('commas')) toast('Three commas, baby!', 'russ');
  }

  // ---------------- world generation ----------------
  const WORLD_W = 3400, FEET = 455;
  let seed = 11; const srand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const PASTEL = ['#f8bbd0', '#b2dfdb', '#d1c4e9', '#ffe0b2', '#c5e1a5', '#b3e5fc', '#ffccbc', '#f0f4c3'];
  const SIGNS = ['HOOLI', 'ENDFRAME', 'NUCLEUS', 'BREAM HALL', 'BACHMANITY', 'YAO NET', 'K-HOLE', 'HOOLI XYZ', 'INTERSITE'];
  const MID = [];
  for (let x = -40, i = 0; x < 2500; i++) {
    const w = 60 + srand() * 90, h = 60 + srand() * 130;
    MID.push({ x, w, h, c: PASTEL[Math.floor(srand() * PASTEL.length)], sign: srand() < 0.3 ? SIGNS[i % SIGNS.length] : null, roof: srand() });
    x += w + 8 + srand() * 30;
  }
  const FAR = []; for (let x = 0; x < 1600; x += 40) FAR.push(180 + Math.sin(x * 0.006) * 25 + Math.sin(x * 0.021) * 12);
  const TREES = [130, 300, 1760, 1880, 2020, 2560, 2690, 3290, 3360];
  const LAMPS = []; for (let x = 200; x < WORLD_W; x += 420) LAMPS.push(x);

  // ---------------- game state ----------------
  let G = null;
  let scene = 'title';
  let T = 0; // global time
  let best = store.get('best', 0);

  function newGame() {
    G = {
      season: 1, runway: 5, notes: bigHead ? 3 : 0, collected: 0, saves: 0, seasonSaves: 0, score: 0,
      jx: 200, jvx: 0, jh: 0, jvy: 0, stumble: 0, facing: 1, cam: 0,
      spawnT: 2.5, freeze: 0, idleT: 0, idleLine: null,
      cones: [], popups: [], parts: [], mini: null, miniZone: null, miniEnd: 0,
      quote: null, car: { x: 0, t: rand(10, 18), on: false }, newsI: Math.floor(Math.random() * NEWS.length), newsX: W,
      hint: 0,
    };
    ZONES.forEach(z => { z.crisis = false; z.t = 0; z.max = 0; z.pulse = 0; });
    makeCones();
  }
  function makeCones() {
    G.cones = [];
    const n = 2 + G.season;
    let tries = 0;
    while (G.cones.length < n && tries++ < 200) {
      const x = rand(320, WORLD_W - 120);
      if (ZONES.some(z => Math.abs(z.x - x) < 150)) continue;
      if (G.cones.some(c => Math.abs(c.x - x) < 160)) continue;
      G.cones.push({ x, kind: pick(['cone', 'cone', 'scooter', 'box']) });
    }
  }
  const unlocked = z => z.unlock <= G.season;

  // ---------------- popups & particles ----------------
  function popup(txt, wx, y, c = '#fff') { G.popups.push({ txt, x: wx, y, c, t: 1.4 }); }
  function burstNotes(sx, sy, n = 14) {
    for (let i = 0; i < n; i++) G.parts.push({ x: sx, y: sy, vx: rand(-220, 220), vy: rand(-380, -120), r: rand(-3, 3), vr: rand(-6, 6), t: rand(0.9, 1.5), c: pick(['#ffe066', '#ffd1dc', '#b9f6ca', '#b3e5fc']) });
  }

  // ---------------- crises ----------------
  function startCrisis(z) {
    const S = SEASONS[G.season];
    z.crisis = true; z.max = z.t = S.crisis + rand(-2, 3); z.pulse = 0;
    sfx.alarm();
  }
  function quoteFor(zid) { const q = pick(QUOTES[zid]); return { who: q[0], text: q[1] }; }
  function loseRunway(z, why) {
    G.runway--;
    const q = quoteFor(why === 'expire' ? (Math.random() < 0.5 ? 'expire' : z.id) : z.id);
    sfx.fail();
    G.quote = { ...q, t: 0, zone: z, why, after: G.runway <= 0 ? 'over' : 'play' };
    scene = 'quote';
  }

  // ---------------- mini-games ----------------
  const PX = 100, PY = 64, PW = 760, PH = 400;
  function base(title, sub, color) { return { title, sub, color, done: null, msg: '', msgT: 0 }; }
  function flash(m, msg) { m.msg = msg; m.msgT = 1.1; }
  function frame(m) {
    rect(0, 0, W, H, 'rgba(8,14,18,.6)');
    rr(PX - 6, PY - 6, PW + 12, PH + 12, 16, m.color);
    rr(PX, PY, PW, PH, 12, '#121c22');
    rr(PX, PY, PW, 44, 12, m.color); rect(PX, PY + 30, PW, 14, m.color);
    text(m.title, PX + 18, PY + 14, 16, '#111', 'left', false);
    text(m.sub, PX + PW - 18, PY + 17, 10, '#111', 'right', false);
  }
  function strikesUI(x, y, n, max = 3, label = 'STRIKES') {
    text(label, x, y, 10, '#9fb3bf');
    for (let i = 0; i < max; i++) {
      const bx = x + 90 + i * 22;
      rr(bx, y - 3, 16, 16, 3, i < n ? '#ff5252' : '#2a3a44');
      if (i < n) { stroke([bx + 4, y + 1, bx + 12, y + 9], '#fff', 2); stroke([bx + 12, y + 1, bx + 4, y + 9], '#fff', 2); }
    }
  }
  function bar(x, y, w, h, f, c) { rr(x, y, w, h, h / 2, '#26343d'); rr(x, y, Math.max(h, w * clamp(f, 0, 1)), h, h / 2, f < 0.25 ? '#ff5252' : c); }
  function msgUI(m) { if (m.msgT > 0) { const a = Math.min(1, m.msgT * 2); ctx.globalAlpha = a; text(m.msg, W / 2, PY + PH - 34, 12, '#ffcc80', 'center'); ctx.globalAlpha = 1; } }

  // 1) Gilfoyle vs Dinesh: squash bugs, let good commits through
  function mgShip(d, ease) {
    const m = base('SHIP IT', 'GILFOYLE vs DINESH', '#4fc3f7');
    const gateX = PX + PW / 2, laneY = PY + 210, total = 7 + d;
    const speed = 1.5 * (150 + 24 * d) / (1 + ease * 0.6); // 1.5x pace
    let spawned = 0, nextT = 0.7, pk = [], strikes = 0, resolved = 0, splats = [], ban = pick(BANTER), banT = 3, angry = 0;
    m.update = dt => {
      m.msgT -= dt; banT -= dt; angry -= dt;
      if (banT <= 0) { ban = pick(BANTER); banT = 3.2; }
      nextT -= dt;
      if (spawned < total && nextT <= 0) {
        const dir = spawned % 2 ? -1 : 1;
        pk.push({ x: dir > 0 ? PX + 140 : PX + PW - 140, dir, bug: Math.random() < 0.5, st: 0 });
        spawned++; nextT = Math.max(0.5, 1.3 - 0.09 * d) / 1.5 * rand(0.85, 1.25) * (1 + ease * 0.4);
      }
      for (const p of pk) {
        if (p.st === 3) continue;
        p.x += p.dir * speed * dt;
        if (p.st === 0) {
          const past = p.dir > 0 ? p.x > gateX + 38 : p.x < gateX - 38;
          if (past) { p.st = 2; resolved++; if (p.bug) { strikes++; sfx.bad(); flash(m, 'A bug got through! Dinesh is blaming Gilfoyle.'); angry = 1.2; } }
        }
      }
      pk = pk.filter(p => p.st !== 3 && p.x > PX + 100 && p.x < PX + PW - 100);
      if (pressed(...ACTION) || taps.length) {
        const g = pk.find(p => p.st === 0 && Math.abs(p.x - gateX) < 38);
        if (g) {
          g.st = 3; resolved++;
          if (g.bug) { sfx.good(); splats.push({ x: g.x, t: 0.6 }); }
          else { strikes++; sfx.bad(); flash(m, "You deleted a good commit! Gilfoyle is thrilled."); angry = 1.2; }
        } else sfx.click();
      }
      splats.forEach(s => s.t -= dt); splats = splats.filter(s => s.t > 0);
      if (strikes >= 3) m.done = 'lose';
      else if (resolved >= total) m.done = 'win';
    };
    m.draw = () => {
      frame(m);
      const [who, line] = ban;
      text(CH[who].name + ':', PX + 24, PY + 62, 10, '#80deea');
      para('"' + line + '"', PX + 24, PY + 80, PW - 48, 10, '#e0f2f1');
      // desks
      const lx = PX + 80, rx = PX + PW - 80, fy = PY + 330;
      drawPerson(lx, fy, CH.gilfoyle, 1.15, { anim: 'type', t: T, mood: angry > 0 ? 'smug' : 'neutral', look: 1 });
      drawPerson(rx, fy, CH.dinesh, 1.15, { anim: 'type', t: T, mood: angry > 0 ? 'angry' : 'neutral', look: -1 });
      for (const [x, dir] of [[lx, 1], [rx, -1]]) {
        rr(x - 50, fy - 34, 100, 14, 3, '#6d4c41'); rect(x - 44, fy - 20, 8, 22, '#5d4037'); rect(x + 36, fy - 20, 8, 22, '#5d4037');
        rr(x + dir * 38 - 20, fy - 60, 40, 26, 4, '#222'); rect(x + dir * 38 - 17, fy - 57, 34, 20, '#0f3d2e');
        for (let i = 0; i < 3; i++) rect(x + dir * 38 - 14, fy - 54 + i * 6, 8 + ((i * 7 + Math.floor(T * 3)) % 18), 2, '#69f0ae');
      }
      // lane + gate
      for (let x = PX + 150; x < PX + PW - 150; x += 18) rect(x, laneY + 22, 10, 3, '#37474f');
      ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.strokeRect(gateX - 38, laneY - 36, 76, 72); ctx.setLineDash([]);
      text('CODE REVIEW', gateX, laneY - 58, 10, '#ffd54f', 'center');
      ctx.save(); ctx.translate(gateX, laneY + 70); ctx.scale(0.9, 0.9); drawHead(CH.jared, 'worried', T); ctx.restore();
      for (const p of pk) {
        if (p.bug) {
          for (let i = -1; i <= 1; i++) { stroke([p.x + i * 7, laneY - 4, p.x + i * 9, laneY + 14], '#3e0d0d', 2); }
          ell(p.x, laneY, 18, 13, '#d32f2f'); stroke([p.x, laneY - 12, p.x, laneY + 12], '#7f0000', 2);
          circ(p.x + p.dir * 14, laneY - 6, 6, '#7f0000'); circ(p.x + p.dir * 16, laneY - 8, 2, '#fff');
        } else {
          rr(p.x - 20, laneY - 15, 40, 30, 6, '#2e9d5b'); text('</>', p.x, laneY - 5, 10, '#eafff2', 'center', false);
        }
      }
      for (const s of splats) { ctx.globalAlpha = s.t / 0.6; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; circ(s.x + Math.cos(a) * (1 - s.t) * 60, laneY + Math.sin(a) * (1 - s.t) * 40, 5, '#ffeb3b'); } ctx.globalAlpha = 1; }
      strikesUI(PX + 24, PY + PH - 60, strikes);
      text('COMMITS ' + Math.min(resolved, total) + '/' + total, PX + PW - 24, PY + PH - 60, 10, '#9fb3bf', 'right');
      text('SPACE / TAP when a BUG is inside the box', W / 2, PY + 120, 10, '#fff59d', 'center');
      msgUI(m);
    };
    m.peek = () => ({ pk, gateX });
    return m;
  }

  // 2) Board game night with Erlich & Richard: repeat the sequence
  function mgBoard(d, ease) {
    const m = base('BOARD GAME NIGHT', 'RICHARD & ERLICH', '#ffb74d');
    const pads = [
      { n: 'PIVOT', c: '#e57373', k: ['1', 'arrowleft'], h: '1/←' },
      { n: 'DISRUPT', c: '#64b5f6', k: ['2', 'arrowup'], h: '2/↑' },
      { n: 'SYNERGY', c: '#81c784', k: ['3', 'arrowdown'], h: '3/↓' },
      { n: 'MIDDLE-OUT', c: '#ffd54f', k: ['4', 'arrowright'], h: '4/→' },
    ];
    const pw = 136, gap = 14, px0 = PX + (PW - (pw * 4 + gap * 3)) / 2, py0 = PY + 130, ph = 104;
    pads.forEach((p, i) => { p.r = { x: px0 + i * (pw + gap), y: py0, w: pw, h: ph }; });
    const L = 3 + Math.floor(d / 2), rounds = 2;
    const stepOn = Math.max(0.3, 0.6 - 0.04 * d) * (1 + ease * 0.5), stepOff = 0.18;
    let round = 0, seq = [], phase = 'show', idx = 0, t = 0.9, lit = -1, litT = 0, inputT = 0;
    const newRound = () => { seq = []; for (let i = 0; i < L + round; i++) seq.push(ri(0, 3)); phase = 'show'; idx = 0; t = 0.9; };
    newRound();
    m.update = dt => {
      m.msgT -= dt;
      if (litT > 0) { litT -= dt; if (litT <= 0) lit = -1; }
      if (phase === 'show') {
        t -= dt;
        if (t <= 0) {
          if (idx < seq.length) { lit = seq[idx]; litT = stepOn; sfx.pad(lit); idx++; t = stepOn + stepOff; }
          else { phase = 'input'; idx = 0; inputT = 6 * (1 + ease); }
        }
      } else if (phase === 'wait') {
        t -= dt; if (t <= 0) newRound();
      } else if (phase === 'input') {
        inputT -= dt;
        let ch = -1;
        pads.forEach((p, i) => { if (pressed(...p.k)) ch = i; });
        for (const tp of taps) pads.forEach((p, i) => { if (inRect(tp, p.r)) ch = i; });
        if (ch >= 0) {
          lit = ch; litT = 0.2; sfx.pad(ch);
          if (ch === seq[idx]) {
            idx++; inputT = 6 * (1 + ease);
            if (idx >= seq.length) { round++; if (round >= rounds) m.done = 'win'; else { phase = 'wait'; t = 0.8; flash(m, 'ERLICH: Lucky. Again.'); } }
          } else { m.done = 'lose'; }
        }
        if (inputT <= 0 && !m.done) m.done = 'lose';
      }
    };
    m.draw = () => {
      frame(m);
      const showing = phase !== 'input';
      text(showing ? 'ERLICH:' : 'RICHARD:', PX + 24, PY + 62, 10, '#ffcc80');
      text(showing ? '"Watch closely, Richard. Watch... closely."' : '"Okay. Okay okay okay. I got this."', PX + 24, PY + 80, 10, '#fff3e0');
      pads.forEach((p, i) => {
        const on = lit === i;
        rr(p.r.x, p.r.y + 6, p.r.w, p.r.h, 14, shade(p.c, -70));
        rr(p.r.x, p.r.y + (on ? 4 : 0), p.r.w, p.r.h, 14, on ? '#fff' : p.c);
        text(p.n, p.r.x + p.r.w / 2, p.r.y + 40 + (on ? 4 : 0), p.n.length > 8 ? 10 : 12, on ? p.c : '#1b1b1b', 'center', false);
        text(p.h, p.r.x + p.r.w / 2, p.r.y + 70 + (on ? 4 : 0), 9, on ? p.c : 'rgba(0,0,0,.55)', 'center', false);
      });
      const fy = PY + PH - 16;
      drawPerson(PX + 70, fy, CH.erlich, 0.95, { anim: showing ? 'point' : 'fold', t: T, mood: m.done === 'lose' ? 'smug' : (showing ? 'talk' : 'smug'), look: 1 });
      drawPerson(PX + PW - 70, fy, CH.richard, 0.95, { anim: 'idle', t: T, mood: showing ? 'worried' : 'worried', look: -1 });
      // little board
      rr(W / 2 - 110, PY + 262, 220, 60, 8, '#8d6e63'); rr(W / 2 - 100, PY + 268, 200, 46, 6, '#efebe9');
      for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) rect(W / 2 - 100 + i * 20, PY + 268 + j * 15.3, 20, 15.3, '#bcaaa4');
      text('ROUND ' + Math.min(round + 1, rounds) + '/' + rounds + '   MOVES ' + (phase === 'input' ? idx : 0) + '/' + seq.length, W / 2, PY + PH - 50, 10, '#9fb3bf', 'center');
      if (phase === 'input') bar(W / 2 - 140, PY + PH - 30, 280, 10, inputT / (6 * (1 + ease)), '#ffb74d');
      else text('MEMORIZE...', W / 2, PY + PH - 32, 10, '#ffe0b2', 'center');
      msgUI(m);
    };
    m.peek = () => ({ phase, seq, idx, pads });
    return m;
  }

  // 3) Monica: find the errors in the pitch deck
  function mgPitch(d, ease) {
    const m = base('FIX THE PITCH', 'MONICA @ RAVIGA', '#ce93d8');
    const lines = shuffle(PITCH_LINES.slice()).slice(0, 4);
    const words = [];
    const size = 11, sx = PX + 64, maxX = PX + PW - 64;
    let y = PY + 156;
    ctx.font = size + 'px ' + FONT;
    const spaceW = ctx.measureText(' ').width;
    for (const ln of lines) {
      let x = sx + 20;
      words.push({ bullet: true, x: sx, y });
      for (const w of ln.split(' ')) {
        const ww = ctx.measureText(w).width;
        if (x + ww > maxX) { x = sx + 20; y += size * 2.1; }
        words.push({ text: w, orig: w, x, y, w: ww, bad: false, found: false, miss: 0 });
        x += ww + spaceW;
      }
      y += size * 3.4;
    }
    const cand = shuffle(words.filter(w => !w.bullet && /^[A-Za-z]{5,}$/.test(w.text)));
    const E = Math.min(3 + Math.floor(d / 3), 5);
    const corrupt = s => {
      for (let k = 0; k < 10; k++) {
        const i = ri(1, s.length - 3);
        if (s[i] !== s[i + 1]) return s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2);
      }
      return s.replace(/[aeiou]/, v => ({ a: 'e', e: 'a', i: 'o', o: 'i', u: 'o' })[v]);
    };
    cand.slice(0, E).forEach(w => { w.bad = true; w.text = corrupt(w.text); });
    const real = words.filter(w => !w.bullet);
    const tMax = Math.max(10, 20 - d * 1.2) * (1 + ease);
    let time = tMax, found = 0, mistakes = 0, cur = 0;
    const tryWord = w => {
      if (w.found) return;
      if (w.bad) { w.found = true; w.text = w.orig; found++; sfx.good(); }
      else { w.miss = 0.6; mistakes++; sfx.bad(); flash(m, pick(['MONICA: That one was fine!', 'MONICA: No. Focus.', 'MONICA: Laurie will notice that.'])); }
    };
    m.update = dt => {
      m.msgT -= dt; time -= dt;
      real.forEach(w => { if (w.miss > 0) w.miss -= dt; });
      if (pressed(...ACTION)) tryWord(real[cur]); // flag before moving, so a same-frame arrow can't shift the target
      if (pressed('arrowright', 'd')) { cur = (cur + 1) % real.length; sfx.click(); }
      if (pressed('arrowleft', 'a')) { cur = (cur - 1 + real.length) % real.length; sfx.click(); }
      if (pressed('arrowdown', 's')) { const c = real[cur]; let b = null; for (const w of real) if (w.y > c.y && (!b || w.y < b.y || (w.y === b.y && Math.abs(w.x - c.x) < Math.abs(b.x - c.x)))) b = w; if (b) cur = real.indexOf(b); }
      if (pressed('arrowup', 'w')) { const c = real[cur]; let b = null; for (const w of real) if (w.y < c.y && (!b || w.y > b.y || (w.y === b.y && Math.abs(w.x - c.x) < Math.abs(b.x - c.x)))) b = w; if (b) cur = real.indexOf(b); }
      for (const tp of taps) { const w = real.find(w => inRect(tp, { x: w.x - 5, y: w.y - 6, w: w.w + 10, h: size + 12 })); if (w) { cur = real.indexOf(w); tryWord(w); } }
      if (found >= E) m.done = 'win';
      else if (mistakes >= 3 || time <= 0) m.done = 'lose';
    };
    m.draw = () => {
      frame(m);
      text('MONICA:', PX + 24, PY + 62, 10, '#e1bee7');
      text('"' + E + ' typos and Laurie walks. Find them. Now."', PX + 24, PY + 80, 10, '#f3e5f5');
      rr(PX + 40, PY + 104, PW - 80, PH - 168, 6, '#fafafa');
      rect(PX + 40, PY + 104, PW - 80, 30, '#2e9d5b');
      text('PIED PIPER  -  SERIES A', PX + 60, PY + 113, 11, '#fff', 'left', false);
      for (const w of words) {
        if (w.bullet) { circ(w.x + 6, w.y + 6, 4, '#2e9d5b'); continue; }
        const isCur = real[cur] === w;
        if (w.found) rr(w.x - 4, w.y - 4, w.w + 8, size + 8, 3, '#b9f6ca');
        if (w.miss > 0) rr(w.x - 4, w.y - 4, w.w + 8, size + 8, 3, '#ffcdd2');
        text(w.text, w.x, w.y, size, w.found ? '#1b5e20' : '#263238', 'left', false);
        if (isCur && !document.body.classList.contains('touch')) rect(w.x, w.y + size + 3, w.w, 2, '#7b1fa2');
      }
      ctx.save(); ctx.translate(PX + PW - 60, PY + 70); ctx.scale(0.9, 0.9); drawHead(CH.monica, m.done === 'win' ? 'happy' : 'worried', T, -1); ctx.restore();
      text('FOUND ' + found + '/' + E, PX + 24, PY + PH - 56, 10, '#9fb3bf');
      strikesUI(PX + 210, PY + PH - 56, mistakes, 3, 'WRONG');
      bar(PX + PW - 230, PY + PH - 58, 200, 12, time / tMax, '#ce93d8');
      text('TAP typos  |  ARROWS + SPACE', W / 2, PY + PH - 28, 9, '#fff59d', 'center');
      msgUI(m);
    };
    m.peek = () => ({ real, size, E, found, mistakes, time, words });
    return m;
  }

  // 4) Jian-Yang's SeeFood: hot dog or not hot dog
  function mgSeefood(d, ease) {
    const m = base('SEEFOOD', 'JIAN-YANG\'S APP', '#ef9a9a');
    const N = 8 + d, perT = Math.max(1.05, 2.5 - 0.2 * d) * (1 + ease * 0.5);
    let i = 0, item = pick(FOODS), t = perT, mistakes = 0, verdict = null, vT = 0;
    const bL = { x: PX + 40, y: PY + PH - 74, w: 250, h: 52 }, bR = { x: PX + PW - 290, y: PY + PH - 74, w: 250, h: 52 };
    const answer = isHot => {
      const right = isHot === item[1];
      verdict = { hot: item[1], right }; vT = 0.55;
      if (right) sfx.good(); else { mistakes++; sfx.bad(); }
      i++;
    };
    m.update = dt => {
      m.msgT -= dt;
      if (vT > 0) { vT -= dt; if (vT <= 0) { verdict = null; if (i < N) { item = pick(FOODS); t = perT; } } return; }
      if (mistakes >= 3) { m.done = 'lose'; return; }
      if (i >= N) { m.done = 'win'; return; }
      t -= dt;
      if (pressed('arrowleft', 'h', '1', 'a')) answer(true);
      else if (pressed('arrowright', 'n', '2', 'd')) answer(false);
      else for (const tp of taps) { if (inRect(tp, bL)) { answer(true); break; } if (inRect(tp, bR)) { answer(false); break; } }
      if (!verdict && t <= 0) { mistakes++; sfx.bad(); verdict = { hot: item[1], right: false, slow: true }; vT = 0.55; i++; }
      if (mistakes >= 3 && vT <= 0) m.done = 'lose';
    };
    m.draw = () => {
      frame(m);
      text('JIAN-YANG:', PX + 24, PY + 62, 10, '#ffcdd2');
      text('"It is like Shazam. But for food. Only hot dog."', PX + 24, PY + 80, 10, '#ffebee');
      drawPerson(PX + 110, PY + PH - 90, CH.jian, 1.1, { anim: 'idle', t: T, mood: verdict ? (verdict.right ? 'smug' : 'angry') : 'neutral', look: 1 });
      // phone
      const cx = W / 2, cy = PY + 196;
      rr(cx - 104, PY + 100, 208, 200, 20, '#1e1e1e'); rr(cx - 92, PY + 112, 184, 176, 10, '#fff');
      if (!verdict || vT > 0) food(item[0], cx, cy, 1.5);
      if (verdict) {
        const c = verdict.hot ? '#2e9d5b' : '#d32f2f';
        rr(cx - 92, PY + 112, 184, 44, 10, c); rect(cx - 92, PY + 140, 184, 16, c);
        text(verdict.hot ? 'HOT DOG' : 'NOT HOT DOG', cx, PY + 126, 13, '#fff', 'center', false);
        if (!verdict.right) text(verdict.slow ? 'TOO SLOW' : 'WRONG', cx, PY + 262, 11, '#d32f2f', 'center', false);
      } else bar(cx - 80, PY + 270, 160, 8, t / perT, '#ef9a9a');
      rr(bL.x, bL.y, bL.w, bL.h, 10, '#2e9d5b'); text('HOT DOG', bL.x + bL.w / 2, bL.y + 13, 13, '#fff', 'center', false); text('← / H', bL.x + bL.w / 2, bL.y + 34, 8, '#d6ffe6', 'center', false);
      rr(bR.x, bR.y, bR.w, bR.h, 10, '#d32f2f'); text('NOT HOT DOG', bR.x + bR.w / 2, bR.y + 13, 13, '#fff', 'center', false); text('→ / N', bR.x + bR.w / 2, bR.y + 34, 8, '#ffe0e0', 'center', false);
      text('FOOD ' + Math.min(i, N) + '/' + N, PX + PW - 24, PY + 110, 10, '#9fb3bf', 'right');
      strikesUI(PX + PW - 190, PY + 136, mistakes, 3, 'WRONG');
      msgUI(m);
    };
    m.peek = () => ({ item, verdict });
    return m;
  }

  // 5) Son of Anton: two phases.
  //   CONTAIN: whack rogue processes. Red ANTON = 1 tap. Shielded FORK = 2 taps.
  //            Orange SPAWN copies itself into neighbours if it survives.
  //            "PR0D" (with a zero) is Anton in disguise: kill it. Real PROD: never touch.
  //   UNPLUG:  pull Anton's cables in the order Gilfoyle calls. A wrong cable lets Anton reroute.
  function mgAnton(d, ease) {
    const m = base('CONTAIN SON OF ANTON', 'GILFOYLE\'S AI', '#ff5252');
    const need = 12 + 2 * d, cw = 140, ch = 70, gap = 10, gx = PX + (PW - (cw * 4 + gap * 3)) / 2, gy = PY + 106;
    const cells = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) cells.push({ r, c, x: gx + c * (cw + gap), y: gy + r * (ch + gap), w: cw, h: ch, p: null, hitT: 0, hitGood: false });
    const KEYS = 'qwerasdfzxcv';
    const baseTTL = Math.max(1.05, 2.1 - 0.13 * d) * (1 + ease * 0.5);
    let phase = 'contain', hits = 0, strikes = 0, spawnT = 0.6, tick = pick(ANTON_TICKER), tickT = 3, introT = 0;
    // weighted process mix; the tricky types grow with the season
    const MIX = [['anton', 5], ['prod', 2], ['armor', 0.6 + 0.25 * d], ['spawn', 0.5 + 0.2 * d], ['fake', 0.4 + 0.25 * d]];
    const pickType = () => { const tot = MIX.reduce((a, b) => a + b[1], 0); let r = Math.random() * tot; for (const [t, w] of MIX) { if ((r -= w) <= 0) return t; } return 'anton'; };
    const put = (c, type) => { const ttl = type === 'prod' ? 1.9 : type === 'armor' ? baseTTL * 1.35 : type === 'spawn' ? baseTTL * 1.1 : baseTTL; c.p = { type, hp: type === 'armor' ? 2 : 1, ttl, max: ttl }; };
    const isRogue = p => p && p.type !== 'prod';
    // unplug phase
    const NAMES = ['DATABASE', 'CACHE', 'API', 'PIPERNET', 'BACKUPS', 'FRIDGES'];
    const nPlugs = Math.min(6, 4 + Math.floor(d / 3));
    let plugs = [], order = [], pi = 0, plugT = 0, plugMax = 0;
    const startUnplug = () => {
      phase = 'unplug'; introT = 1.0;
      cells.forEach(c => { c.p = null; });
      const names = shuffle(NAMES.slice()).slice(0, nPlugs);
      const cols = ['#ff5252', '#40c4ff', '#ffd740', '#69f0ae', '#e040fb', '#ff9100'];
      const pw = 96, pgap = 14, px0 = PX + (PW - (nPlugs * pw + (nPlugs - 1) * pgap)) / 2;
      plugs = names.map((n, i) => ({ n, c: cols[i], x: px0 + i * (pw + pgap), y: PY + 236, w: pw, h: 70, out: false, shake: 0 }));
      order = shuffle(plugs.map((_, i) => i));
      pi = 0; plugMax = plugT = (2.2 + nPlugs * 1.1) * (1 + ease);
      sfx.alarm();
    };
    const pull = i => {
      const p = plugs[i]; if (!p || p.out) return;
      if (order[pi] === i) { p.out = true; pi++; sfx.good(); if (pi >= order.length) m.done = 'win'; }
      else {
        strikes++; sfx.bad(); p.shake = 0.4;
        flash(m, pick(['Anton rerouted through the fridges. Start over.', 'Wrong cable. Anton is laughing. Again.', 'GILFOYLE: The order, Jared. THE ORDER.']));
        plugs.forEach(q => { q.out = false; }); pi = 0;
        order = shuffle(order.slice());
      }
    };
    m.update = dt => {
      m.msgT -= dt; tickT -= dt; if (tickT <= 0) { tick = pick(ANTON_TICKER); tickT = 3; }
      cells.forEach(c => { if (c.hitT > 0) c.hitT -= dt; });
      if (strikes >= 3) { m.done = 'lose'; return; }
      if (phase === 'contain') {
        spawnT -= dt;
        if (spawnT <= 0) {
          // waves: several red processes appear at once, bigger waves in later seasons
          const empty = shuffle(cells.filter(c => !c.p));
          const wave = Math.min(empty.length, ri(2, 3 + Math.floor(d / 2)));
          for (let k = 0; k < wave; k++) put(empty[k], k === 0 ? pickType() : (Math.random() < 0.8 ? pickType() : 'anton'));
          spawnT = Math.max(0.6, 1.5 - 0.1 * d) * (1 + ease * 0.4) * rand(0.85, 1.15);
        }
        cells.forEach(c => {
          if (!c.p) return;
          c.p.ttl -= dt;
          if (c.p.ttl > 0) return;
          const t = c.p.type; c.p = null;
          if (t === 'prod') return;
          strikes++; sfx.bad();
          if (t === 'spawn') {
            const nb = cells.filter(o => !o.p && Math.abs(o.r - c.r) + Math.abs(o.c - c.c) === 1);
            shuffle(nb).slice(0, 2).forEach(o => put(o, 'anton'));
            flash(m, 'A SPAWN process copied itself!');
          } else flash(m, t === 'fake' ? 'That "PR0D" was Anton in disguise.' : pick(['Son of Anton deleted a repo.', 'Son of Anton "optimized" the database.', 'Son of Anton ordered more beef.']));
        });
        const hit = c => {
          if (!c.p) return;
          if (c.p.type === 'prod') { strikes++; sfx.bad(); c.hitGood = false; c.hitT = 0.3; c.p = null; flash(m, 'You killed PROD. Gilfoyle is weirdly impressed.'); return; }
          c.p.hp--;
          if (c.p.hp > 0) { sfx.click(); c.p.ttl = Math.min(c.p.max, c.p.ttl + 0.4); c.hitGood = true; c.hitT = 0.15; return; }
          hits++; sfx.good(); c.hitGood = true; c.hitT = 0.3; c.p = null;
          if (hits >= need) startUnplug();
        };
        for (let i = 0; i < cells.length; i++) if (pressed(KEYS[i])) hit(cells[i]);
        for (const tp of taps) { const c = cells.find(c => inRect(tp, c)); if (c) hit(c); }
      } else {
        if (introT > 0) { introT -= dt; return; }
        plugT -= dt;
        plugs.forEach(p => { if (p.shake > 0) p.shake -= dt; });
        for (let i = 0; i < plugs.length; i++) if (pressed(String(i + 1))) pull(i);
        for (const tp of taps) { const i = plugs.findIndex(p => inRect(tp, { x: p.x, y: p.y - 40, w: p.w, h: p.h + 40 })); if (i >= 0) pull(i); }
        if (plugT <= 0 && !m.done) m.done = 'lose';
      }
    };
    const drawProc = (c, p) => {
      const cx = c.x + c.w / 2, cy = c.y + c.h / 2, f = p.ttl / p.max;
      if (p.type === 'prod' || p.type === 'fake') {
        // the fake one glitches every so often
        const glitch = p.type === 'fake' && Math.sin(T * 13 + c.x) > 0.75;
        text(p.type === 'prod' ? 'PROD' : 'PR0D', cx + (glitch ? rand(-2, 2) : 0), c.y + 20, 14, glitch ? '#ff5252' : '#69f0ae', 'center', false);
        text('pied-piper', cx, c.y + 42, 8, '#2e9d5b', 'center', false);
        if (p.type === 'fake') rect(c.x + 8, c.y + c.h - 12, (c.w - 16) * f, 4, '#2e9d5b');
        return;
      }
      ctx.save(); ctx.translate(cx - (p.type === 'anton' ? 0 : 26), cy + 4); ctx.scale(0.95, 0.95); ART.drawHead(CH.anton, 'angry', T); ctx.restore();
      if (p.type === 'armor') {
        ctx.strokeStyle = p.hp > 1 ? '#40c4ff' : 'rgba(64,196,255,.35)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx - 26, cy + 2, 25, 0, Math.PI * 2); ctx.stroke();
        text('FORK', cx + 30, cy - 12, 10, '#40c4ff', 'center', false); text(p.hp > 1 ? 'x2' : 'x1', cx + 30, cy + 4, 9, '#b3e5fc', 'center', false);
      } else if (p.type === 'spawn') {
        text('SPAWN', cx + 30, cy - 12, 10, '#ff9100', 'center', false);
        for (let i = 0; i < 3; i++) circ(cx + 18 + i * 12, cy + 8, 3.5, Math.sin(T * 8 + i) > 0 ? '#ff9100' : '#5d2a00');
      }
      rect(c.x + 8, c.y + c.h - 12, (c.w - 16) * f, 4, p.type === 'spawn' ? '#ff9100' : '#ff5252');
    };
    m.draw = () => {
      frame(m);
      if (phase === 'contain') {
        text(tick, PX + 24, PY + 62, 9, '#ff8a80');
        text('Kill ANTON, FORK (2 taps), SPAWN and fake PR0D. Never real PROD.', PX + 24, PY + 82, 9, '#ffebee');
        cells.forEach((c, i) => {
          rr(c.x, c.y, c.w, c.h, 8, '#263238'); rr(c.x + 5, c.y + 5, c.w - 10, c.h - 10, 5, '#0b1217');
          text(String(i + 1), c.x + 10, c.y + 10, 8, '#455a64', 'left', false);
          text(KEYS[i].toUpperCase(), c.x + c.w - 10, c.y + 10, 8, '#455a64', 'right', false);
          if (c.p) drawProc(c, c.p);
          if (c.hitT > 0) { ctx.globalAlpha = c.hitT / 0.3; rr(c.x, c.y, c.w, c.h, 8, c.hitGood ? '#69f0ae' : '#ff1744'); ctx.globalAlpha = 1; }
        });
        text('KILLED ' + hits + '/' + need, PX + PW - 24, PY + PH - 50, 10, '#9fb3bf', 'right');
        text('TAP or keys QWER / ASDF / ZXCV', W / 2, PY + PH - 50, 9, '#fff59d', 'center');
      } else {
        text('PHASE 2: PULL THE PLUG', PX + 24, PY + 62, 11, '#ff8a80');
        text('GILFOYLE: "Unplug them in this exact order, or he reroutes."', PX + 24, PY + 84, 9, '#ffebee');
        // the order to follow
        const ow = 112, ox = W / 2 - (order.length * ow) / 2;
        order.forEach((idx, k) => {
          const done = k < pi, cur = k === pi;
          rr(ox + k * ow + 4, PY + 108, ow - 8, 34, 6, done ? '#1b5e20' : (cur ? '#3e2723' : '#1c262c'));
          text((k + 1) + '. ' + plugs[idx].n, ox + k * ow + ow / 2, PY + 121, 8, done ? '#69f0ae' : (cur ? '#ffd740' : '#90a4ae'), 'center', false);
        });
        // Anton rack top + cables
        rr(PX + 60, PY + 156, PW - 120, 24, 6, '#263238');
        for (let i = 0; i < 12; i++) circ(PX + 80 + i * 52, PY + 168, 3, Math.sin(T * 6 + i) > 0 ? '#ff1744' : '#33444e');
        plugs.forEach((p, i) => {
          const sx = p.shake > 0 ? Math.sin(T * 60) * 4 : 0, cx = p.x + p.w / 2 + sx;
          if (!p.out) stroke([cx, PY + 180, cx + Math.sin(T * 2 + i) * 6, p.y - 10, cx, p.y + 8], p.c, 6);
          rr(p.x + sx, p.y + 8, p.w, p.h - 8, 8, p.out ? '#1c262c' : '#37474f');
          text(p.n, cx, p.y + 26, 8, p.out ? '#455a64' : '#fff', 'center', false);
          text(p.out ? 'UNPLUGGED' : String(i + 1), cx, p.y + 46, 8, p.out ? '#69f0ae' : '#90a4ae', 'center', false);
          if (!p.out) { rr(cx - 10, p.y, 20, 14, 3, p.c); }
        });
        bar(W / 2 - 160, PY + PH - 48, 320, 12, plugT / plugMax, '#ff5252');
        text('TAP the cables or press 1-' + nPlugs, W / 2, PY + PH - 28, 9, '#fff59d', 'center');
        if (introT > 0) { rr(W / 2 - 200, PY + 180, 400, 60, 12, '#b71c1c'); text('HE\'S STILL RUNNING. UNPLUG HIM!', W / 2, PY + 204, 11, '#fff', 'center', false); }
      }
      drawPerson(PX + 50, PY + PH - 14, CH.gilfoyle, 0.75, { anim: 'fold', t: T, mood: 'smug', look: 1 });
      strikesUI(PX + PW - 220, PY + PH - 28, strikes);
      msgUI(m);
    };
    m.peek = () => ({ phase, cells, plugs, order, pi, introT });
    return m;
  }

  const MG = { desks: mgShip, board: mgBoard, pitch: mgPitch, seefood: mgSeefood, anton: mgAnton };

  function startMini(z) {
    const ease = Math.min(G.notes, 10) * 0.035;
    G.mini = MG[z.id](G.season, ease);
    G.miniZone = z; G.miniEnd = 0;
    scene = 'mini'; sfx.click();
  }
  function endMini(result) {
    const z = G.miniZone;
    G.mini = null; G.miniZone = null;
    if (result === 'win') {
      z.crisis = false;
      G.notes++; G.collected++; G.saves++; G.seasonSaves++;
      const pts = 100 * G.season + Math.round(z.t * 5);
      G.score += pts;
      popup('+1 STICKY NOTE', z.x, 250, '#ffe066'); popup('+' + pts, z.x, 296, '#b9f6ca');
      burstNotes(z.x - G.cam, 330, 18);
      sfx.note();
      const S = SEASONS[G.season];
      if (G.seasonSaves >= S.need) {
        if (G.season >= 6) { finish('win'); return; }
        G.season++; G.seasonSaves = 0;
        G.runway = Math.min(G.runway + 1, 6);
        ZONES.forEach(z2 => { z2.crisis = false; });
        G.spawnT = 2.5; makeCones();
        scene = 'season'; G.cardT = 0;
        return;
      }
      scene = 'play';
    } else {
      z.t = Math.max(z.t, 12);
      loseRunway(z, 'fail');
    }
  }
  function finish(kind) {
    best = Math.max(best, G.score); store.set('best', best);
    scene = kind; G.cardT = 0;
    if (kind === 'win') sfx.win();
    LB.offer({ notes: G.collected, score: G.score, season: G.season, won: kind === 'win' });
  }

  // ---------------- world update ----------------
  function updateWorld(dt, active) {
    const S = SEASONS[G.season];
    // crisis timers
    if (G.freeze > 0) G.freeze -= dt;
    else ZONES.forEach(z => {
      if (!z.crisis) return;
      z.t -= dt * (active ? 1 : 0.5);
      if (z.t <= 0 && scene !== 'mini') { z.crisis = false; loseRunway(z, 'expire'); }
      else if (z.t <= 0) z.t = 0.01; // never expire the zone you're currently fixing
    });
    ZONES.forEach(z => { z.pulse += dt; });
    // spawning
    G.spawnT -= dt;
    if (G.spawnT <= 0) {
      const cands = ZONES.filter(z => unlocked(z) && !z.crisis && z !== G.miniZone);
      const active = ZONES.filter(z => z.crisis).length;
      if (cands.length && active < S.maxc) {
        // rotate: prefer the scene that has waited longest, never the same one twice in a row
        let pool = cands.length > 1 ? cands.filter(z => z !== G.lastZone) : cands;
        pool = shuffle(pool.slice()).sort((a, b) => (a.lastT || -1) - (b.lastT || -1));
        const z = pool[0]; z.lastT = T; G.lastZone = z;
        startCrisis(z); G.spawnT = rand(5, 10) * S.spawn;
      }
      else G.spawnT = 1.5;
    }
    // car (Russ)
    const car = G.car;
    if (!car.on) { car.t -= dt; if (car.t <= 0) { car.on = true; car.x = G.cam - 260; car.honked = false; } }
    else { car.x += 620 * dt; if (!car.honked && car.x > G.cam + 200) { sfx.honk(); car.honked = true; } if (car.x > G.cam + W + 300) { car.on = false; car.t = rand(18, 34); } }
    // popups / particles
    G.popups.forEach(p => { p.t -= dt; p.y -= 30 * dt; }); G.popups = G.popups.filter(p => p.t > 0);
    G.parts.forEach(p => { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 700 * dt; p.r += p.vr * dt; }); G.parts = G.parts.filter(p => p.t > 0);
    // news ticker
    G.newsX -= 80 * dt;
    ctx.font = '10px ' + FONT;
    if (G.newsX < -ctx.measureText(NEWS[G.newsI]).width - 40) { G.newsI = (G.newsI + 1) % NEWS.length; G.newsX = W; }
  }

  function nearZone() {
    let best = null, bd = 1e9;
    for (const z of ZONES) { const d = Math.abs(z.x - G.jx); if (d < 85 && d < bd) { bd = d; best = z; } }
    return best;
  }

  function updatePlay(dt) {
    updateWorld(dt, true);
    if (scene !== 'play') return;
    const notesEff = Math.min(G.notes, 15);
    const maxSpd = 260 * (1 + 0.045 * notesEff) * (G.stumble > 0 ? 0.3 : 1) * (bigHead ? 1.1 : 1);
    const dir = (held('arrowright', 'd') || touch.right ? 1 : 0) - (held('arrowleft', 'a') || touch.left ? 1 : 0);
    if (dir) { G.jvx += dir * 1500 * dt; G.facing = dir; G.idleT = 0; G.idleLine = null; }
    else { G.jvx *= Math.pow(0.03, dt); G.idleT += dt; }
    G.jvx = clamp(G.jvx, -maxSpd, maxSpd);
    G.jx += G.jvx * dt;
    if (G.jx < 60) { G.jx = 60; G.jvx = 0; }
    if (G.jx > WORLD_W - 60) { G.jx = WORLD_W - 60; G.jvx = 0; }
    if (G.stumble > 0) G.stumble -= dt;
    // ollie
    if (pressed('arrowup', 'w', 'jump') && G.jh <= 0) { G.jvy = 430; G.jh = 0.1; sfx.jump(); }
    if (G.jh > 0) { G.jvy -= 1400 * dt; G.jh += G.jvy * dt; if (G.jh <= 0) { G.jh = 0; G.jvy = 0; } }
    // obstacles
    for (const c of G.cones) {
      if (Math.abs(c.x - G.jx) < 18 && G.jh < 16 && G.stumble <= 0 && Math.abs(G.jvx) > 40) {
        G.stumble = 0.8; G.jvx *= 0.15; sfx.bad();
        popup(pick(['OOF', 'OW', 'SORRY!', 'MY BAD']), G.jx, 340, '#ffcc80');
      }
    }
    // camera
    const target = clamp(G.jx - W * 0.45 + G.facing * 60, 0, WORLD_W - W);
    G.cam += (target - G.cam) * Math.min(1, dt * 4);
    // idle chatter
    if (G.idleT > 9 && !G.idleLine) G.idleLine = { t: pick(JARED_IDLE), time: 4 };
    if (G.idleLine) { G.idleLine.time -= dt; if (G.idleLine.time <= 0) { G.idleLine = null; G.idleT = 0; } }
    // interact
    const z = nearZone();
    if (z && pressed(...ACTION)) {
      if (!unlocked(z)) { toast('Unlocks in Season ' + z.unlock + '.', 'jared'); }
      else if (z.crisis) startMini(z);
      else toast(pick(['All calm here. Suspiciously calm.', 'Nothing on fire. Yet.', 'This scene is fine. For now.']), 'jared');
    }
    // sticky-note wall
    if (pressed('q', 'pin')) {
      if (G.notes >= 2 && G.freeze <= 0 && ZONES.some(z => z.crisis)) { G.notes -= 2; G.freeze = 8; sfx.note(); toast('STICKY NOTE WALL: all timers frozen for 8s.', 'jared'); }
      else if (G.notes < 2) toast('Need 2 sticky notes to build a sticky-note wall.', 'jared');
    }
  }

  // ---------------- drawing: world ----------------
  function drawSky(cam) {
    const g = ctx.createLinearGradient(0, 0, 0, 420);
    g.addColorStop(0, '#7ec8e3'); g.addColorStop(0.6, '#bfe6f0'); g.addColorStop(1, '#ffe3c7');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 430);
    circ(800 - cam * 0.03, 110, 38, '#fff3c4'); circ(800 - cam * 0.03, 110, 30, '#ffe082');
    // clouds
    for (let i = 0; i < 7; i++) {
      const x = ((i * 260 - cam * 0.08 + T * 6) % (W + 300) + W + 300) % (W + 300) - 150, y = 60 + (i * 37) % 90;
      ell(x, y, 46, 14, 'rgba(255,255,255,.85)'); ell(x + 24, y - 8, 28, 14, 'rgba(255,255,255,.85)'); ell(x - 22, y - 4, 22, 10, 'rgba(255,255,255,.85)');
    }
    // Hooli blimp
    const bx = ((T * 14 - cam * 0.12) % (W + 500) + W + 500) % (W + 500) - 250;
    ell(bx, 150, 70, 22, '#e8eaf6'); ell(bx, 156, 66, 14, '#c5cae9'); rr(bx - 18, 170, 36, 10, 4, '#9fa8da');
    poly([bx + 62, 150, bx + 86, 132, bx + 86, 168], '#c5cae9');
    const hc = ['#4285f4', '#ea4335', '#fbbc05', '#4285f4', '#34a853'];
    'HOOLI'.split('').forEach((ch, i) => text(ch, bx - 38 + i * 16, 143, 12, hc[i], 'left', false));
  }
  function drawFar(cam) {
    const o = cam * 0.25;
    ctx.fillStyle = '#a5d6a7'; ctx.beginPath(); ctx.moveTo(0, 430);
    for (let x = 0; x <= W; x += 20) { const wx = x + o; const i = wx / 40; const a = FAR[Math.floor(i) % FAR.length] || 200; ctx.lineTo(x, 430 - (430 - a) * 0.6 - 60); }
    ctx.lineTo(W, 430); ctx.fill();
    ctx.fillStyle = '#81c784'; ctx.beginPath(); ctx.moveTo(0, 430);
    for (let x = 0; x <= W; x += 20) { const wx = x + o * 1.3; ctx.lineTo(x, 340 + Math.sin(wx * 0.008) * 14 + Math.sin(wx * 0.023) * 6); }
    ctx.lineTo(W, 430); ctx.fill();
  }
  function drawMid(cam) {
    const o = cam * 0.5;
    for (const b of MID) {
      const x = b.x - o; if (x > W || x + b.w < 0) continue;
      const top = 400 - b.h;
      rect(x, top, b.w, b.h + 30, b.c);
      rect(x, top, b.w, 5, shade(b.c, -25));
      for (let wy = top + 14; wy < 390; wy += 18) for (let wx = x + 8; wx < x + b.w - 12; wx += 16) rect(wx, wy, 8, 9, 'rgba(255,255,255,.55)');
      if (b.sign) {
        ctx.font = '9px ' + FONT; const tw = ctx.measureText(b.sign).width + 10;
        rr(x + b.w / 2 - tw / 2, top - 18, tw, 15, 3, '#37474f'); text(b.sign, x + b.w / 2, top - 15, 9, '#fff', 'center', false);
      }
    }
  }
  function drawBillboards(cam) {
    const o = cam * 0.72;
    BILLBOARDS.forEach((b, i) => {
      const x = 160 + i * 420 - o; if (x < -260 || x > W + 40) return;
      rect(x + 40, 230, 8, 80, '#5d4037'); rect(x + 170, 230, 8, 80, '#5d4037');
      rr(x, 160, 220, 76, 6, '#fff'); rr(x + 4, 164, 212, 68, 4, b[2]);
      text(b[0], x + 110, 178, 14, '#fff', 'center', false);
      para(b[1], x + 110, 204, 196, 8, '#fff', 1.6, 'center');
    });
  }
  function drawTree(x) {
    rect(x - 5, 360, 10, 70, '#6d4c41');
    circ(x, 350, 30, '#43a047'); circ(x - 20, 365, 20, '#388e3c'); circ(x + 22, 362, 22, '#4caf50'); circ(x + 6, 330, 18, '#66bb6a');
  }
  function drawHostel(sx) {
    const w = 1400;
    poly([sx - 30, 330, sx + w + 30, 330, sx + w - 40, 286, sx + 40, 286], '#8d6e63');
    rect(sx - 30, 326, w + 60, 6, '#6d4c41');
    rect(sx, 332, w, 98, '#ecdcbc');
    for (let i = 0; i < 8; i++) { const wx = sx + 40 + i * 172; rr(wx, 352, 96, 50, 4, '#fff'); rect(wx + 4, 356, 88, 42, '#9fd4ea'); rect(wx + 46, 356, 4, 42, '#fff'); }
    rr(sx + 640, 350, 60, 80, 4, '#7b5e57'); circ(sx + 690, 392, 3, '#ffd54f');
    rr(sx + 600, 300, 140, 22, 4, '#2e9d5b'); text('HACKER HOSTEL', sx + 670, 307, 9, '#fff', 'center', false);
    text('an Erlich Bachman incubator', sx + 670, 324, 6, '#5d4037', 'center', false);
  }
  function drawRaviga(sx) {
    rect(sx, 200, 400, 230, '#8fb8d8');
    for (let y = 210; y < 420; y += 26) rect(sx, y, 400, 2, '#6f9ac0');
    for (let x = sx + 40; x < sx + 400; x += 50) rect(x, 200, 2, 230, '#6f9ac0');
    rect(sx - 6, 190, 412, 12, '#546e7a');
    text('RAVIGA', sx + 200, 214, 18, '#263238', 'center', false);
    text('CAPITAL', sx + 200, 238, 9, '#37474f', 'center', false);
  }
  function drawPPHQ(sx) {
    rect(sx, 260, 460, 170, '#eceff1'); rect(sx, 252, 460, 10, '#b0bec5');
    for (let x = sx + 20; x < sx + 140; x += 40) rect(x, 290, 28, 40, '#9fd4ea');
    for (let x = sx + 330; x < sx + 450; x += 40) rect(x, 290, 28, 40, '#9fd4ea');
    rr(sx + 120, 200, 220, 46, 8, '#2e9d5b'); text('PIED PIPER', sx + 230, 214, 16, '#fff', 'center', false);
    rect(sx + 160, 320, 140, 110, '#1b2228'); rect(sx + 160, 316, 140, 6, '#90a4ae');
  }
  function drawZone(z, sx) {
    const lock = !unlocked(z);
    const crisis = z.crisis, mood = crisis ? 'worried' : 'neutral';
    if (lock) ctx.globalAlpha = 0.45;
    const fy = 430;
    switch (z.id) {
      case 'desks': {
        drawPerson(sx - 70, fy, CH.gilfoyle, 0.85, { anim: 'type', t: T, mood: crisis ? 'angry' : 'smug', look: 1 });
        drawPerson(sx + 70, fy, CH.dinesh, 0.85, { anim: 'type', t: T, mood: crisis ? 'angry' : 'neutral', look: -1 });
        for (const [x, dir] of [[sx - 70, 1], [sx + 70, -1]]) {
          rr(x - 38, fy - 26, 76, 10, 3, '#795548'); rect(x - 32, fy - 16, 6, 16, '#5d4037'); rect(x + 26, fy - 16, 6, 16, '#5d4037');
          rr(x + dir * 28 - 13, fy - 44, 26, 18, 3, '#222'); rect(x + dir * 28 - 11, fy - 42, 22, 13, crisis ? '#5d0f0f' : '#0f3d2e');
        }
        const f = (T * 0.8) % 1, px = sx - 50 + f * 100, py = fy - 70 - Math.sin(f * Math.PI) * 30;
        if (!lock) { if (crisis) { ell(px, py, 8, 6, '#d32f2f'); } else rr(px - 7, py - 5, 14, 10, 2, '#2e9d5b'); }
        break;
      }
      case 'board': {
        drawPerson(sx - 52, fy, CH.richard, 0.85, { anim: 'idle', t: T, mood: crisis ? 'worried' : 'neutral', look: 1 });
        drawPerson(sx + 56, fy, CH.erlich, 0.85, { anim: crisis ? 'point' : 'fold', t: T, mood: crisis ? 'talk' : 'smug', look: -1 });
        rr(sx - 34, fy - 30, 68, 8, 3, '#8d6e63'); rect(sx - 28, fy - 22, 5, 22, '#6d4c41'); rect(sx + 23, fy - 22, 5, 22, '#6d4c41');
        for (let i = 0; i < 5; i++) rect(sx - 28 + i * 12, fy - 36, 10, 6, i % 2 ? '#ffd54f' : '#e57373');
        break;
      }
      case 'seefood': {
        rr(sx - 60, fy - 40, 120, 40, 4, '#b0bec5'); rect(sx - 60, fy - 44, 120, 6, '#eceff1');
        food('hotdog', sx + 30, fy - 52, 0.35);
        drawPerson(sx - 20, fy - 2, CH.jian, 0.85, { anim: 'idle', t: T, mood: crisis ? 'angry' : 'neutral', look: 1 });
        rr(sx - 4, fy - 62, 10, 16, 2, '#222');
        break;
      }
      case 'pitch': {
        rr(sx + 20, fy - 110, 80, 60, 4, '#fff'); rect(sx + 58, fy - 50, 4, 50, '#78909c');
        for (let i = 0; i < 4; i++) rect(sx + 30 + i * 16, fy - 60 - (i + 1) * 9 * (crisis ? (i % 2 ? 0.4 : 1) : 1), 10, (i + 1) * 9 * (crisis ? (i % 2 ? 0.4 : 1) : 1), crisis ? '#e57373' : '#2e9d5b');
        drawPerson(sx - 30, fy, CH.monica, 0.85, { anim: crisis ? 'point' : 'idle', t: T, mood: crisis ? 'worried' : 'neutral', look: 1 });
        break;
      }
      case 'anton': {
        drawPerson(sx, fy, CH.anton, 0.85, { t: T, mood: crisis ? 'angry' : 'neutral' });
        text('ANTON', sx, fy - 16, 7, '#90a4ae', 'center', false);
        break;
      }
    }
    ctx.globalAlpha = 1;
    // sign
    ctx.font = '8px ' + FONT; const tw = ctx.measureText(z.name).width + 16;
    rr(sx - tw / 2, 252, tw, 18, 4, lock ? '#607d8b' : '#263238'); text(z.name, sx, 257, 8, lock ? '#cfd8dc' : z.color, 'center', false);
    if (lock) text('SEASON ' + z.unlock, sx, 274, 7, '#455a64', 'center', false);
    if (crisis) {
      const f = z.t / z.max, b = Math.sin(z.pulse * 8) * 4;
      circ(sx, 300 + b, 22, '#fff'); arcStroke(sx, 300 + b, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f, f < 0.3 ? '#ff1744' : '#ff9100', 5);
      text('!', sx + 1, 290 + b, 18, '#ff1744', 'center', false);
      text(Math.ceil(z.t) + 's', sx, 328 + b, 8, '#b71c1c', 'center', false);
      if (G.freeze > 0) { ctx.globalAlpha = 0.5; circ(sx, 300 + b, 26, '#81d4fa'); ctx.globalAlpha = 1; }
    }
  }
  function drawCone(c, sx) {
    if (c.kind === 'cone') { poly([sx - 12, 452, sx + 12, 452, sx + 3, 422, sx - 3, 422], '#ff7043'); rect(sx - 8, 436, 16, 5, '#fff'); rect(sx - 15, 450, 30, 4, '#e64a19'); }
    else if (c.kind === 'scooter') { rect(sx - 16, 444, 32, 4, '#455a64'); rect(sx + 12, 418, 3, 28, '#455a64'); rect(sx + 6, 416, 14, 3, '#455a64'); circ(sx - 14, 450, 5, '#222'); circ(sx + 14, 450, 5, '#222'); text('HOOLI', sx - 2, 436, 5, '#fff', 'center', false); }
    else { rr(sx - 14, 426, 28, 26, 3, '#b0bec5'); stroke([sx - 14, 434, sx + 14, 434], '#78909c', 2); text('BOX', sx, 438, 6, '#37474f', 'center', false); }
  }
  function drawCar(x) {
    rr(x - 70, 482, 140, 24, 10, '#ff6d00'); poly([x - 40, 482, x - 20, 464, x + 30, 464, x + 50, 482], '#ff9e40');
    rect(x - 16, 468, 40, 12, '#b3e5fc');
    circ(x - 42, 508, 11, '#212121'); circ(x + 42, 508, 11, '#212121'); circ(x - 42, 508, 4, '#bdbdbd'); circ(x + 42, 508, 4, '#bdbdbd');
    rr(x + 52, 490, 18, 9, 2, '#fff'); text('3,,,', x + 61, 492, 5, '#111', 'center', false);
  }
  function drawAviatoCar(sx) {
    rr(sx - 60, 480, 120, 26, 8, '#eceff1'); poly([sx - 36, 480, sx - 20, 462, sx + 26, 462, sx + 42, 480], '#cfd8dc');
    rect(sx - 14, 466, 34, 12, '#90caf9');
    circ(sx - 36, 508, 10, '#212121'); circ(sx + 36, 508, 10, '#212121');
    text('AVIATO', sx, 488, 8, '#1e88e5', 'center', false);
  }
  function drawJared(sx, y) {
    const lean = clamp(G.jvx / 900, -0.2, 0.2);
    const tilt = G.stumble > 0 ? Math.sin(T * 30) * 0.25 : (G.jh > 0 ? -0.15 * G.facing : 0);
    ctx.save(); ctx.translate(sx, y); ctx.rotate(tilt);
    skateboard(0, 0, 1, 0);
    ctx.save(); ctx.rotate(lean);
    const moving = Math.abs(G.jvx) > 30;
    drawPerson(0, -8, CH.jared, 0.92, { anim: moving || G.jh > 0 ? 'skate' : 'idle', t: T, mood: G.stumble > 0 ? 'shock' : (ZONES.some(z => z.crisis) ? 'worried' : 'happy'), look: G.facing, hs: bigHead ? 1.7 : 1 });
    ctx.restore(); ctx.restore();
    // sticky notes stuck to Jared's board
    for (let i = 0; i < Math.min(G.notes, 6); i++) stickyNote(sx - 24 + i * 9, y - 3 - G.jh * 0, 0.3, (i % 2 ? 0.2 : -0.2));
  }
  function bubble(sx, sy, str, who) {
    const lines = wrap(str, 230, 8);
    const w = Math.max(...lines.map(l => { ctx.font = '8px ' + FONT; return ctx.measureText(l).width; })) + 20, h = lines.length * 14 + 14;
    const x = clamp(sx - w / 2, 8, W - w - 8), y = sy - h;
    rr(x, y, w, h, 8, '#fff'); poly([sx - 6, y + h - 1, sx + 6, y + h - 1, sx, y + h + 8], '#fff');
    lines.forEach((l, i) => text(l, x + 10, y + 8 + i * 14, 8, '#263238', 'left', false));
  }

  function drawWorld() {
    const cam = G.cam;
    drawSky(cam); drawFar(cam); drawMid(cam); drawBillboards(cam);
    // ground
    rect(0, 426, W, 8, '#7cb342');
    rect(0, 432, W, 40, '#d7ccc8');
    for (let x = -(cam % 48); x < W; x += 48) rect(x, 432, 2, 40, '#bcaaa4');
    rect(0, 470, W, 4, '#9e9e9e');
    rect(0, 474, W, 66, '#4a4d57');
    for (let x = -(cam % 80); x < W; x += 80) rect(x, 505, 40, 4, '#ffeb3b');
    // set pieces
    const S = x => x - cam;
    if (S(300) < W && S(1760) > 0) drawHostel(S(340));
    if (S(2040) < W && S(2500) > 0) drawRaviga(S(2080));
    if (S(2740) < W && S(3260) > 0) drawPPHQ(S(2770));
    for (const t of TREES) { const sx = S(t); if (sx > -60 && sx < W + 60) drawTree(sx); }
    for (const l of LAMPS) { const sx = S(l); if (sx > -20 && sx < W + 20) { rect(sx - 2, 330, 4, 102, '#546e7a'); rr(sx - 12, 324, 24, 8, 3, '#546e7a'); ell(sx, 334, 8, 3, '#fff59d'); } }
    // street signs
    const ss = S(1920); if (ss > -80 && ss < W + 80) { rect(ss - 2, 360, 4, 72, '#607d8b'); rr(ss - 50, 344, 100, 20, 3, '#2e7d32'); text('SAND HILL RD', ss, 350, 7, '#fff', 'center', false); }
    const pa = S(90); if (pa > -80 && pa < W + 80) { rect(pa - 2, 370, 4, 62, '#607d8b'); rr(pa - 46, 352, 92, 20, 3, '#1565c0'); text('PALO ALTO', pa, 358, 7, '#fff', 'center', false); }
    const av = S(1830); if (av > -80 && av < W + 80) drawAviatoCar(av);
    for (const z of ZONES) { const sx = S(z.x); if (sx > -160 && sx < W + 160) drawZone(z, sx); }
    for (const c of G.cones) { const sx = S(c.x); if (sx > -30 && sx < W + 30) drawCone(c, sx); }
    if (G.car.on) drawCar(S(G.car.x));
    drawJared(S(G.jx), FEET - G.jh);
    if (G.idleLine && scene === 'play') bubble(S(G.jx), FEET - 110, G.idleLine.t);
    for (const p of G.popups) { ctx.globalAlpha = Math.min(1, p.t * 2); const big = p.txt.includes('STICKY'); popBadge(p.txt, S(p.x), p.y, big ? 15 : 12, p.c, big ? '#d32f2f' : '#263238', 1.4 - p.t, big ? '#ffe066' : null); ctx.globalAlpha = 1; }
    for (const p of G.parts) { ctx.globalAlpha = Math.min(1, p.t * 2); stickyNote(p.x, p.y, 0.7, p.r, p.c); ctx.globalAlpha = 1; }
    if (G.freeze > 0) { ctx.globalAlpha = 0.12; rect(0, 0, W, H, '#4fc3f7'); ctx.globalAlpha = 1; }
  }

  function drawHUD() {
    rr(8, 8, W - 16, 62, 10, 'rgba(12,22,28,.78)');
    // runway
    text('RUNWAY', 22, 18, 8, '#9fb3bf');
    for (let i = 0; i < 6; i++) { const x = 22 + i * 20; if (i < G.runway) { rr(x, 32, 16, 10, 2, '#66bb6a'); text('$', x + 8, 34, 6, '#1b5e20', 'center', false); } else rr(x, 32, 16, 10, 2, '#2a3a44'); }
    text('MONTHS', 22, 50, 6, '#607d8b');
    // notes
    stickyNote(170, 34, 0.9, -0.1);
    text('x' + G.notes, 186, 28, 12, '#ffe066');
    text('COLLECTED ' + G.collected, 162, 58, 6, '#cfd8dc');
    text(G.notes >= 2 ? 'Q: WALL' : 'Q: need 2', 162, 47, 6, G.notes >= 2 ? '#fff59d' : '#607d8b');
    // season
    const S = SEASONS[G.season];
    text('S' + G.season + ': ' + S.title, 300, 17, 10, '#b9f6ca');
    bar(300, 33, 260, 10, G.seasonSaves / S.need, '#2e9d5b');
    text(G.seasonSaves + '/' + S.need + ' SAVED', 570, 33, 8, '#9fb3bf');
    // score
    text('SCORE', W - 22, 18, 8, '#9fb3bf', 'right');
    text(String(G.score), W - 22, 32, 14, '#fff', 'right');
    // minimap
    const mx = 300, mw = 360, my = 56;
    rect(mx, my, mw, 3, '#37474f');
    for (const z of ZONES) {
      const x = mx + z.x / WORLD_W * mw;
      const col = !unlocked(z) ? '#455a64' : (z.crisis ? (Math.sin(T * 10) > 0 ? '#ff1744' : '#ffab91') : '#66bb6a');
      rr(x - 5, my - 4, 10, 10, 2, col);
    }
    const jx = mx + G.jx / WORLD_W * mw; poly([jx - 5, my + 12, jx + 5, my + 12, jx, my + 5], '#ffe066');
    // offscreen crisis arrows
    for (const z of ZONES) {
      if (!z.crisis) continue;
      const sx = z.x - G.cam;
      if (sx < -10 || sx > W + 10) {
        const left = sx < 0, ax = left ? 22 : W - 22, ay = 200;
        const b = Math.sin(T * 8) * 3;
        rr(ax - (left ? 4 : 62), ay - 20, 66, 40, 8, 'rgba(183,28,28,.85)');
        poly(left ? [ax - 14 + b, ay, ax - 2 + b, ay - 10, ax - 2 + b, ay + 10] : [ax + 14 - b, ay, ax + 2 - b, ay - 10, ax + 2 - b, ay + 10], '#fff');
        text(Math.ceil(z.t) + 's', left ? ax + 30 : ax - 30, ay - 12, 9, '#fff', 'center', false);
        text(z.id.toUpperCase().slice(0, 6), left ? ax + 30 : ax - 30, ay + 4, 6, '#ffcdd2', 'center', false);
      }
    }
    // prompt
    const z = nearZone();
    if (z && scene === 'play') {
      let msg, col = '#fff';
      if (!unlocked(z)) { msg = 'LOCKED UNTIL SEASON ' + z.unlock; col = '#b0bec5'; }
      else if (z.crisis) { msg = (document.body.classList.contains('touch') ? 'TAP SAVE' : 'PRESS SPACE') + ' TO SAVE THE SCENE'; col = '#ffeb3b'; }
      else msg = z.sub + ': all calm';
      ctx.font = '10px ' + FONT; const w = ctx.measureText(msg).width + 24;
      rr(W / 2 - w / 2, 92, w, 26, 8, 'rgba(12,22,28,.8)'); text(msg, W / 2, 100, 10, col, 'center', false);
    }
    // hold-to-skate hints for touch / mouse players
    if (scene === 'play' && (document.body.classList.contains('touch') || G.season === 1)) {
      ctx.globalAlpha = 0.22 + 0.08 * Math.sin(T * 3);
      poly([16, 300, 46, 278, 46, 322], '#fff'); poly([W - 16, 300, W - 46, 278, W - 46, 322], '#fff');
      ctx.globalAlpha = 0.5; text('HOLD', 54, 294, 8, '#fff'); text('HOLD', W - 54, 294, 8, '#fff', 'right');
      ctx.globalAlpha = 1;
    }
    // freeze
    if (G.freeze > 0) text('TIMERS FROZEN ' + Math.ceil(G.freeze) + 's', W / 2, 126, 10, '#81d4fa', 'center');
    // ticker
    rect(0, 522, W, 18, 'rgba(12,22,28,.85)');
    rect(0, 522, 92, 18, '#c62828'); text('BREAKING', 8, 527, 8, '#fff', 'left', false);
    ctx.save(); ctx.beginPath(); ctx.rect(96, 522, W - 96, 18); ctx.clip();
    text(NEWS[G.newsI], 96 + G.newsX, 527, 9, '#e0e0e0', 'left', false);
    ctx.restore();
  }

  function drawToast() {
    if (!toastMsg) return;
    const a = Math.min(1, toastMsg.time * 2);
    ctx.globalAlpha = a;
    const lines = wrap(toastMsg.t, 520, 10);
    const h = Math.max(56, lines.length * 18 + 28), w = 640, x = W / 2 - w / 2, y = 136;
    rr(x, y, w, h, 10, 'rgba(255,255,255,.95)');
    if (toastMsg.who && CH[toastMsg.who]) { ctx.save(); ctx.translate(x + 40, y + h / 2 + 2); ctx.scale(0.95, 0.95); drawHead(CH[toastMsg.who], 'talk', T); ctx.restore(); text(CH[toastMsg.who].name, x + 80, y + 12, 8, '#2e9d5b', 'left', false); }
    lines.forEach((l, i) => text(l, x + 80, y + 28 + i * 18, 10, '#263238', 'left', false));
    ctx.globalAlpha = 1;
  }

  function drawQuote() {
    const q = G.quote, c = CH[q.who] || CH.jared;
    rect(0, 0, W, H, 'rgba(10,8,8,.55)');
    const x = 100, y = 300, w = 760, h = 160;
    rr(x - 5, y - 5, w + 10, h + 10, 14, '#ff5252'); rr(x, y, w, h, 12, '#fff');
    rr(x + 16, y + 16, 128, 128, 10, '#ffe0e0');
    ctx.save(); ctx.translate(x + 80, y + 84); ctx.scale(2.3, 2.3); drawHead(c, q.who === 'jared' ? 'sad' : 'talk', T); ctx.restore();
    text(q.why === 'expire' ? 'SCENE CRASHED  -  JARED HEARS:' : 'FAILED  -  JARED HEARS:', x + 166, y + 20, 9, '#c62828', 'left', false);
    text(c.name, x + 166, y + 42, 12, '#2e9d5b', 'left', false);
    para('"' + q.text + '"', x + 166, y + 66, w - 190, 13, '#212121', 1.7);
    text('-1 MONTH OF RUNWAY', x + w - 18, y + h - 22, 8, '#c62828', 'right', false);
    if (q.t > 0.8) text('SPACE / TAP', x + 166, y + h - 22, 8, '#90a4ae', 'left', false);
    // Jared reacting
    drawPerson(x + w - 50, y - 8, CH.jared, 0.9, { anim: 'idle', t: T, mood: 'sad', look: -1, hs: bigHead ? 1.7 : 1 });
  }

  // ---------------- cards ----------------
  function cardBG() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0f2a1f'); g.addColorStop(1, '#173b2c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  // scannable QR code: dark modules on white (the white card doubles as the quiet zone)
  function drawQR(x, y, m) {
    const n = QR.length;
    ctx.fillStyle = '#0b1a14';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (QR[r][c] === '1') ctx.fillRect(x + c * m, y + r * m, m, m);
    return n * m;
  }
  function drawTitle() {
    // attract mode: the valley scrolls behind, blurred and dimmed so the menu reads cleanly
    if (!G) newGame();
    G.cam = (T * 60) % (WORLD_W - W);
    ctx.save();
    ctx.filter = 'blur(5px) saturate(0.8)';
    drawSky(G.cam); drawFar(G.cam); drawMid(G.cam); drawBillboards(G.cam);
    rect(0, 426, W, 8, '#7cb342'); rect(0, 432, W, 40, '#d7ccc8'); rect(0, 470, W, 70, '#4a4d57');
    ctx.restore();
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(6,22,16,.78)'); g.addColorStop(1, 'rgba(6,22,16,.9)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const touchUI = document.body.classList.contains('touch');
    // logo (original wordmark)
    const bob = Math.sin(T * 2) * 2;
    rr(W / 2 - 270, 18 + bob, 540, 96, 16, '#2e9d5b'); rr(W / 2 - 263, 25 + bob, 526, 82, 12, '#1f7a45');
    text('PIED PIPER', W / 2, 38 + bob, 36, '#fff', 'center');
    text('SKATE THE VALLEY', W / 2, 86 + bob, 12, '#b9f6ca', 'center');
    // cast on a stage panel
    rr(W / 2 - 330, 128, 660, 168, 16, 'rgba(255,255,255,.06)');
    ctx.strokeStyle = 'rgba(185,246,202,.18)'; ctx.lineWidth = 2; ctx.strokeRect(W / 2 - 329, 129, 658, 166);
    const cast = ['gilfoyle', 'dinesh', 'jared', 'richard', 'erlich', 'monica', 'jian'];
    cast.forEach((k, i) => {
      const x = W / 2 - 270 + i * 90;
      ell(x, 268, 32, 5, 'rgba(0,0,0,.35)');
      drawPerson(x, 268, CH[k], 0.82, { anim: k === 'jared' ? 'point' : (k === 'gilfoyle' ? 'fold' : 'idle'), t: T + i, mood: k === 'erlich' || k === 'gilfoyle' ? 'smug' : (k === 'richard' ? 'worried' : 'happy'), look: i < 3 ? 1 : -1, hs: k === 'jared' && bigHead ? 1.7 : 1 });
      text(CH[k].name, x, 278, 7, k === 'jared' ? '#ffe066' : '#cfd8dc', 'center', false);
    });
    // primary CTA
    const pulse = 0.85 + 0.15 * Math.sin(T * 4);
    ctx.globalAlpha = pulse;
    rr(W / 2 - 170, 310, 340, 42, 21, '#ffe066');
    ctx.globalAlpha = 1;
    text(!fontsReady ? 'LOADING...' : (touchUI ? 'TAP TO START' : 'PRESS SPACE TO START'), W / 2, 325, 12, '#1b2a20', 'center', false);
    text(touchUI ? 'Hold left / right side to skate   Tap middle to save' : 'ARROWS skate   UP ollie   SPACE save   Q sticky wall   M mute   P pause', W / 2, 364, 7, '#b2c8bd', 'center', false);
    // secondary CTA: scan to play on a phone
    const m = 2, q = QR.length * m, cw = 300, ch = q + 16, cx = W / 2 - cw / 2, cy = 384;
    rr(cx, cy, cw, ch, 10, '#ffffff');
    drawQR(cx + 8, cy + 8, m);
    const tx = cx + q + 24;
    text('SCAN TO PLAY', tx, cy + 14, 10, '#1f7a45', 'left', false);
    text('on your phone, or share', tx, cy + 34, 7, '#37474f', 'left', false);
    text('it with a friend', tx, cy + 47, 7, '#37474f', 'left', false);
    if (best) text('BEST ' + best, tx, cy + 64, 7, '#2e9d5b', 'left', false);
    // footer
    rect(0, 500, W, 40, 'rgba(0,0,0,.45)');
    text('A fan-made tribute to HBO\'s Silicon Valley. Not affiliated with or endorsed by HBO.', W / 2, 507, 7, '#90a4ae', 'center', false);
    text('Original art, code and music. Character names and short quotes belong to their owners.', W / 2, 522, 7, '#78909c', 'center', false);
  }
  function drawSeasonCard() {
    const S = SEASONS[G.season];
    cardBG();
    ctx.globalAlpha = 0.25;
    for (let i = 0; i < 16; i++) stickyNote(60 + (i * 157) % 860, 40 + (i * 89) % 470, 1.4, (i % 5 - 2) * 0.15, ['#ffe066', '#ffd1dc', '#b9f6ca', '#b3e5fc'][i % 4]);
    ctx.globalAlpha = 1;
    rr(130, 60, 700, 420, 16, 'rgba(10,20,16,.92)');
    text('SEASON ' + G.season, W / 2, 92, 14, '#b9f6ca', 'center');
    text(S.title, W / 2, 120, 26, '#fff', 'center');
    para(S.flavor, 180, 184, 600, 11, '#e0f2f1', 1.8);
    text(S.newz, W / 2, 290, 10, '#ffe066', 'center');
    text('GOAL: SAVE ' + S.need + ' SCENES', W / 2, 320, 12, '#ffffff', 'center');
    if (G.season > 1) text('NEW FUNDING ROUND: +1 MONTH OF RUNWAY', W / 2, 344, 9, '#66bb6a', 'center');
    drawPerson(W / 2, 440, CH.jared, 0.9, { anim: 'cheer', t: T, mood: 'happy', hs: bigHead ? 1.7 : 1 });
    if (G.cardT > 0.6) text(document.body.classList.contains('touch') ? 'TAP TO ROLL' : 'SPACE TO ROLL', W / 2, 452, 10, '#ffe066', 'center');
  }
  function drawOver() {
    cardBG();
    rr(130, 50, 700, 440, 16, 'rgba(10,20,16,.92)');
    text('OUT OF RUNWAY', W / 2, 80, 26, '#ff5252', 'center');
    text('Pied Piper has run out of money. Again.', W / 2, 124, 10, '#e0f2f1', 'center');
    drawPerson(W / 2 - 265, 300, CH.richard, 1.1, { anim: 'idle', t: T, mood: 'sad' });
    drawPerson(W / 2 + 290, 300, CH.jared, 1.1, { anim: 'idle', t: T, mood: 'sad', hs: bigHead ? 1.7 : 1 });
    const rows = [['SEASON REACHED', G.season + ' - ' + SEASONS[G.season].title], ['SCENES SAVED', G.saves], ['STICKY NOTES COLLECTED', G.collected], ['SCORE', G.score], ['BEST', best]];
    rows.forEach((r, i) => { text(r[0], W / 2 - 70, 170 + i * 26, 10, '#9fb3bf', 'left'); text(String(r[1]), W / 2 + 230, 170 + i * 26, 10, '#fff', 'right'); });
    text('"Donald \'Jared\' Dunn did his best."', W / 2, 340, 10, '#b9f6ca', 'center');
    if (G.cardT > 1) text(document.body.classList.contains('touch') ? 'TAP TO PIVOT (RESTART)' : 'SPACE TO PIVOT (RESTART)', W / 2, 420, 12, '#ffe066', 'center');
  }
  function drawWin() {
    cardBG();
    for (const p of G.parts) { stickyNote(p.x, p.y, 0.8, p.r, p.c); }
    rr(110, 40, 740, 460, 16, 'rgba(10,20,16,.92)');
    text('SERIES FINALE', W / 2, 68, 12, '#b9f6ca', 'center');
    text('YOU RAN THE VALLEY', W / 2, 92, 24, '#fff', 'center');
    para('PiperNet got so good it was almost dangerous, so the team made the hardest call of all and walked away on purpose. Jared would like to thank every one of his sticky notes.', 160, 140, 640, 10, '#e0f2f1', 1.8);
    const cast = ['gilfoyle', 'dinesh', 'jared', 'richard', 'erlich', 'monica', 'jian', 'bighead'];
    cast.forEach((k, i) => drawPerson(W / 2 - 280 + i * 80, 360, CH[k], 0.8, { anim: 'cheer', t: T + i * 0.3, mood: k === 'gilfoyle' ? 'smug' : 'happy', hs: k === 'jared' && bigHead ? 1.7 : undefined }));
    text('SCORE ' + G.score + '   STICKY NOTES ' + G.collected + '   BEST ' + best, W / 2, 392, 10, '#ffe066', 'center');
    if (G.cardT > 1.2) text(document.body.classList.contains('touch') ? 'TAP TO PLAY AGAIN' : 'SPACE TO PLAY AGAIN', W / 2, 440, 12, '#ffe066', 'center');
  }

  // ---------------- leaderboard (stored in this browser) ----------------
  const LB = (() => {
    const tab = document.getElementById('lb-tab'), panel = document.getElementById('lb-panel'), list = document.getElementById('lb-list');
    const form = document.getElementById('lb-form'), nameIn = document.getElementById('lb-name'), formNote = document.getElementById('lb-form-note');
    let pending = null;
    const load = () => { const v = store.get('board', []); return Array.isArray(v) ? v : []; };
    const rank = a => a.sort((x, y) => y.notes - x.notes || y.score - x.score).slice(0, 10);
    const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    function render() {
      const rows = load();
      list.innerHTML = rows.length ? rows.map((r, i) => `<li><span class="r">${i + 1}</span><span class="n">${esc(r.name)}</span><span class="s">${r.notes}<i></i></span><span class="p">${r.score}</span></li>`).join('')
        : '<li class="empty">No scores yet. Save scenes to collect sticky notes.</li>';
    }
    function open(v) { panel.hidden = !v; tab.setAttribute('aria-expanded', String(v)); if (v) render(); }
    tab.addEventListener('click', e => { e.stopPropagation(); open(panel.hidden); });
    document.getElementById('lb-close').addEventListener('click', () => open(false));
    function offer(entry) {
      if (!entry.notes) return;
      const rows = load();
      if (rows.length >= 10 && rank(rows.slice())[9].notes > entry.notes) return;
      pending = entry;
      formNote.textContent = entry.notes + ' sticky notes collected' + (entry.won ? '. You finished the show!' : '.');
      nameIn.value = store.get('lastName', '');
      open(true); form.hidden = false;
      setTimeout(() => nameIn.focus(), 50);
    }
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!pending) return;
      const name = (nameIn.value.trim() || 'Anonymous').slice(0, 14);
      store.set('lastName', name);
      store.set('board', rank(load().concat([{ name, ...pending, at: Date.now() }])));
      pending = null; form.hidden = true; nameIn.blur(); render();
    });
    document.getElementById('lb-skip').addEventListener('click', () => { pending = null; form.hidden = true; });
    render();
    return { offer, open };
  })();

  // ---------------- main loop ----------------
  let last = performance.now();
  let paused = false;
  let lastScene = null, fadeT = 0, diveT = 0;
  // wait for the pixel font so text layouts (e.g. Monica's slide) are measured with the real glyphs
  let fontsReady = !document.fonts, startQueued = false;
  if (document.fonts) { document.fonts.load('12px "Press Start 2P"').then(() => document.fonts.ready).then(() => { fontsReady = true; }, () => { fontsReady = true; }); setTimeout(() => { fontsReady = true; }, 1500); }
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    T += dt;
    const go = pressed(...ACTION) || taps.length > 0;
    if (pressed('m')) toggleMute();
    if (toastMsg) { toastMsg.time -= dt; if (toastMsg.time <= 0) toastMsg = null; }

    if ((scene === 'play' || scene === 'mini') && pressed('p', 'escape')) paused = !paused;

    if (paused) {
      // keep drawing, skip updates
    } else if (scene === 'title') {
      music(dt, 1);
      if (go && !fontsReady) startQueued = true;
      if (go) LB.open(false); // never drop an early press; start once the font is ready
      if ((go || startQueued) && fontsReady) {
        startQueued = false; newGame(); scene = 'season'; G.cardT = 0; sfx.note(); }
    } else if (scene === 'season') {
      music(dt, 1);
      G.cardT += dt;
      if (go && G.cardT > 0.6) { scene = 'play'; ZONES.forEach(z => { z.crisis = false; }); G.spawnT = 1.5; }
    } else if (scene === 'play') {
      music(dt, 1 + (G.season - 1) * 0.05);
      updatePlay(dt);
    } else if (scene === 'mini') {
      music(dt, 1.1);
      updateWorld(dt, false);
      if (scene === 'mini' && G.mini) {
        if (!G.mini.done) G.mini.update(dt);
        else { G.miniEnd += dt; if (G.miniEnd > 0.9) endMini(G.mini.done); }
      }
    } else if (scene === 'quote') {
      music(dt, 1);
      G.quote.t += dt;
      if ((go && G.quote.t > 0.8) || G.quote.t > 4.5) {
        if (G.quote.after === 'over') finish('over'); else scene = 'play';
        G.quote = null;
      }
    } else if (scene === 'over' || scene === 'win') {
      G.cardT += dt;
      if (scene === 'win') { if (Math.random() < 0.3) G.parts.push({ x: rand(0, W), y: -20, vx: rand(-30, 30), vy: rand(40, 120), r: 0, vr: rand(-2, 2), t: 6, c: pick(['#ffe066', '#ffd1dc', '#b9f6ca', '#b3e5fc']) }); G.parts.forEach(p => { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; }); G.parts = G.parts.filter(p => p.t > 0 && p.y < H + 20); }
      if (go && G.cardT > 1) { newGame(); scene = 'season'; G.cardT = 0; }
    }

    // ----- scene transitions: fade between cards, dive (zoom-in) into the valley -----
    if (scene !== lastScene) {
      if (scene === 'play' && lastScene === 'season') { fadeT = 1; diveT = 1; }
      else if (['season', 'over', 'win'].includes(scene)) fadeT = 1;
      lastScene = scene;
      document.body.dataset.scene = scene;
    }
    if (fadeT > 0) fadeT = Math.max(0, fadeT - dt * 1.8);
    if (diveT > 0) diveT = Math.max(0, diveT - dt * 1.3);

    // ----- draw -----
    ctx.clearRect(0, 0, W, H);
    let dive = diveT > 0 && (scene === 'play' || scene === 'mini');
    if (dive) { const z = 1 + 0.18 * diveT * diveT; ctx.save(); ctx.translate(W / 2, H * 0.62); ctx.scale(z, z); ctx.translate(-W / 2, -H * 0.62); }
    if (scene === 'title') drawTitle();
    else if (scene === 'season') drawSeasonCard();
    else if (scene === 'over') drawOver();
    else if (scene === 'win') drawWin();
    else {
      drawWorld();
      if (dive) { ctx.restore(); dive = false; }
      drawHUD();
      if (scene === 'mini' && G.mini) {
        G.mini.draw();
        if (G.mini.done) {
          const win = G.mini.done === 'win';
          const age = G.miniEnd, k = popScale(age);
          ctx.fillStyle = 'rgba(0,0,0,' + Math.min(0.45, age * 2) + ')'; ctx.fillRect(0, 0, W, H);
          ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(k, k); ctx.rotate(win ? -0.06 : 0.05 + Math.sin(age * 40) * 0.02 * (1 - Math.min(1, age * 2)));
          starburst(0, 0, 230, 150, 16, win ? '#ffe066' : '#ff8a80', age * 0.8);
          starburst(0, 0, 190, 130, 16, win ? '#ff9800' : '#b71c1c', -age * 0.6);
          rr(-178, -50, 356, 100, 16, '#111'); rr(-172, -44, 344, 88, 12, win ? '#2e9d5b' : '#c62828');
          outlined(win ? 'SCENE SAVED!' : 'FAILED!', 0, win ? -12 : 0, 26, '#fff', '#111', 7);
          if (win) { outlined('+1 STICKY NOTE', 0, 24, 13, '#ffe066', '#111', 5); stickyNote(150, -46, 1.4, 0.3); stickyNote(-150, 40, 1.2, -0.3); }
          ctx.restore();
        }
      }
      if (scene === 'quote') drawQuote();
    }
    if (dive) ctx.restore();
    if (fadeT > 0) { ctx.globalAlpha = fadeT * fadeT; rect(0, 0, W, H, '#06160f'); ctx.globalAlpha = 1; }
    drawToast();
    if (paused) { rect(0, 0, W, H, 'rgba(0,0,0,.5)'); text('PAUSED', W / 2, H / 2 - 20, 24, '#fff', 'center'); text('P / ESC to resume', W / 2, H / 2 + 20, 10, '#cfd8dc', 'center'); }

    pressedK.clear(); taps = [];
    requestAnimationFrame(loop);
  }
  // Expose a tiny hook for automated testing
  window.__pps = { renderSoundtrack, get fontsReady() { return fontsReady; }, press: k => pressedK.add(k), tap: (x, y) => taps.push({ x, y }), get G() { return G; }, get scene() { return scene; }, set scene(s) { scene = s; }, startMini: id => startMini(ZONES.find(z => z.id === id)), ZONES };
  requestAnimationFrame(loop);
})();
