// Pied Piper: Skate the Valley — art helpers and original cartoon caricatures.
// Everything here is drawn with canvas primitives. No external images are used.
'use strict';

const ART = (() => {
  let ctx = null;
  const setCtx = c => { ctx = c; };

  // ---------- primitives ----------
  function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  function rr(x, y, w, h, r, c) {
    r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fillStyle = c; ctx.fill();
  }
  function circ(x, y, r, c) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill(); }
  function ell(x, y, rx, ry, c, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill(); }
  function poly(pts, c) {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath(); ctx.fillStyle = c; ctx.fill();
  }
  function stroke(pts, c, w = 2, close = false) {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    if (close) ctx.closePath();
    ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  }
  function arcStroke(x, y, r, a0, a1, c, w = 2) {
    ctx.beginPath(); ctx.arc(x, y, r, a0, a1); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
  }
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) + amt, g = ((n >> 8) & 255) + amt, b = (n & 255) + amt;
    r = Math.max(0, Math.min(255, r)); g = Math.max(0, Math.min(255, g)); b = Math.max(0, Math.min(255, b));
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  // ---------- cast (original caricatures; colour cues only) ----------
  const CH = {
    jared:   { name: 'JARED', skin: '#f7dccb', hair: 'neat', hc: '#4a2f22', top: 'sweater', shirt: '#a7a9b8', collar: '#f4f1ea', pants: '#6f7383', shoe: '#3b3b44', cuffs: true, tall: true, slim: true, tablet: true },
    richard: { name: 'RICHARD', skin: '#f4cdb3', hair: 'curly', hc: '#6b4026', top: 'hoodie', shirt: '#c0392b', inner: '#f3d9d9', pants: '#3d5a80', shoe: '#e8e8e8' },
    erlich:  { name: 'ERLICH', skin: '#f2c3a7', hair: 'mane', hc: '#b5562b', beard: 'goatee', bc: '#9c4722', top: 'turtleblazer', shirt: '#4a1f2b', blazer: '#7d7a76', pants: '#3a3f4a', shoe: '#2b2b2b', big: true },
    gilfoyle:{ name: 'GILFOYLE', skin: '#efc9ae', hair: 'long', hc: '#3a2a22', beard: 'full', bc: '#1e1612', top: 'plaid', shirt: '#b3262e', plaid: '#2a0e10', inner: '#4f5a52', pants: '#1d1d22', shoe: '#111', glasses: 'clear', pendant: true },
    dinesh:  { name: 'DINESH', skin: '#9a6544', hair: 'short', hc: '#1a1410', beard: 'stache', bc: '#1a1410', top: 'rugby', shirt: '#4b5a46', stripe: '#6d6a72', collar: '#f1e6e6', pants: '#2d3142', shoe: '#222' },
    monica:  { name: 'MONICA', skin: '#f6d5c0', hair: 'bob', hc: '#e3c071', top: 'blazer', shirt: '#f5f5f5', blazer: '#2c3e66', pants: '#1f2a44', shoe: '#111' },
    jian:    { name: 'JIAN-YANG', skin: '#f0cfa5', hair: 'bangs', hc: '#141414', top: 'tee', shirt: '#8d99a6', pants: '#3c4f73', shoe: '#222' },
    bighead: { name: 'BIG HEAD', skin: '#f3cdb4', hair: 'curly', hc: '#8a5a33', top: 'tee', shirt: '#e5793b', pants: '#3c4f73', shoe: '#555', hs: 1.45 },
    gavin:   { name: 'GAVIN', skin: '#efc6a8', hair: 'short', hc: '#c9c9c9', beard: 'trim', bc: '#bdbdbd', top: 'blazer', shirt: '#1d1d1d', blazer: '#262626', pants: '#262626', shoe: '#111' },
    russ:    { name: 'RUSS', skin: '#efb48d', hair: 'spiky', hc: '#d8b26a', glasses: 'shades', top: 'tee', shirt: '#e0409a', pants: '#1f1f1f', shoe: '#f5f5f5', pendant: true },
    laurie:  { name: 'LAURIE', skin: '#f7e0d2', hair: 'bob', hc: '#f1e3b0', glasses: 'clear', top: 'blazer', shirt: '#ffffff', blazer: '#3d3d3d', pants: '#333', shoe: '#111' },
    anton:   { name: 'SON OF ANTON', robot: true },
  };

  // ---------- head ----------
  // (0,0) is the centre of the face. Face radius ~15.
  function hairBack(c) {
    const h = c.hc;
    switch (c.hair) {
      case 'long':
        rr(-19, -16, 38, 44, 12, h); break;
      case 'bob':
        rr(-19, -16, 38, 32, 14, h); break;
      case 'mane':
        for (const [x, y, r] of [[-17, -6, 9], [17, -6, 9], [-19, 6, 8], [19, 6, 8], [-17, 16, 7], [17, 16, 7], [-12, -15, 10], [12, -15, 10], [0, -19, 11]]) circ(x, y, r, h);
        break;
    }
  }
  function hairFront(c) {
    const h = c.hc, hl = shade(h, 25);
    switch (c.hair) {
      case 'neat':
        ell(0, -12, 16, 8, h);
        poly([-16, -10, -15, -2, -10, -9, 4, -11, 12, -6, 16, -2, 16, -11, 6, -19, -8, -19], h);
        ell(4, -17, 9, 4, hl, -0.2);
        break;
      case 'curly':
        for (const [x, y, r] of [[-13, -9, 6], [-7, -15, 7], [1, -17, 7], [9, -15, 7], [14, -9, 6], [-15, -2, 4.5], [15, -2, 4.5], [-3, -10, 5], [6, -10, 5]]) circ(x, y, r, h);
        for (const [x, y] of [[-6, -16], [3, -18], [10, -14]]) circ(x, y, 2.2, hl);
        break;
      case 'mane':
        for (const [x, y, r] of [[-11, -13, 8], [-2, -16, 8], [8, -15, 8], [14, -9, 6], [-15, -6, 5]]) circ(x, y, r, h);
        for (const [x, y] of [[-8, -16], [2, -19], [11, -13]]) circ(x, y, 2.5, hl);
        break;
      case 'long':
        poly([-16, -6, -15, -15, -4, -19, 0, -14, 4, -19, 15, -15, 16, -6, 9, -12, 0, -11, -9, -12], h);
        break;
      case 'short':
        ell(0, -13, 15.5, 7, h);
        poly([-15, -12, -15, -4, -12, -9, 12, -9, 15, -4, 15, -12], h);
        break;
      case 'bob':
        ell(0, -12, 17, 8, h);
        poly([-16, -10, 8, -8, 16, -11, 10, -18, -8, -18], h);
        ell(-4, -16, 8, 3, hl, -0.1);
        break;
      case 'bangs':
        ell(0, -12, 16, 8, h);
        rect(-14, -12, 28, 6, h);
        for (let i = -12; i <= 10; i += 5) poly([i, -7, i + 5, -7, i + 2.5, -3], h);
        break;
      case 'spiky':
        ell(0, -11, 15, 6, h);
        for (let i = -14; i <= 10; i += 6) poly([i, -10, i + 6, -10, i + 4, -24], h);
        for (let i = -14; i <= 10; i += 6) circ(i + 4, -21, 1.6, '#fff5d6');
        break;
    }
  }
  function drawHead(c, mood = 'neutral', t = 0, look = 0) {
    if (c.robot) { drawAntonHead(t); return; }
    hairBack(c);
    // ears + face
    circ(-15, 2, 4, shade(c.skin, -12)); circ(15, 2, 4, shade(c.skin, -12));
    ell(0, 0, 15, 17, c.skin);
    // cheeks
    ctx.globalAlpha = 0.25; circ(-8, 6, 3.5, '#e26d6d'); circ(8, 6, 3.5, '#e26d6d'); ctx.globalAlpha = 1;
    // beard (under mouth)
    if (c.beard === 'full') {
      poly([-15, 0, -14, 12, -6, 20, 0, 22, 6, 20, 14, 12, 15, 0, 9, 6, 4, 9, -4, 9, -9, 6], c.bc);
    } else if (c.beard === 'goatee') {
      poly([-6, 10, 6, 10, 4, 21, 0, 23, -4, 21], c.bc);
      poly([-9, 7, -3, 6, 0, 7, 3, 6, 9, 7, 9, 9, 3, 8, -3, 8, -9, 9], c.bc);
    } else if (c.beard === 'trim') {
      ctx.globalAlpha = 0.8; poly([-14, 3, -12, 13, -4, 18, 4, 18, 12, 13, 14, 3, 8, 9, -8, 9], c.bc); ctx.globalAlpha = 1;
    }
    // eyes
    const blink = ((t * 1.7 + (c.name.length)) % 4) < 0.12;
    const ex = look * 1.5;
    if (blink) { stroke([-8, -1, -4, -1], '#2a1e1e', 1.6); stroke([4, -1, 8, -1], '#2a1e1e', 1.6); }
    else {
      ell(-6, -1, 2.8, 3.2, '#fff'); ell(6, -1, 2.8, 3.2, '#fff');
      circ(-6 + ex, -0.5, 1.8, '#2a1e1e'); circ(6 + ex, -0.5, 1.8, '#2a1e1e');
    }
    // brows
    const bcol = c.beard ? c.bc : shade(c.hc, -10);
    if (mood === 'angry') { stroke([-10, -8, -3, -5], bcol, 2); stroke([10, -8, 3, -5], bcol, 2); }
    else if (mood === 'sad' || mood === 'worried') { stroke([-10, -5, -3, -7], bcol, 2); stroke([10, -5, 3, -7], bcol, 2); }
    else if (mood === 'smug') { stroke([-10, -6, -3, -6], bcol, 2); stroke([10, -9, 3, -7], bcol, 2); }
    else { stroke([-9, -6, -3, -7], bcol, 1.8); stroke([9, -6, 3, -7], bcol, 1.8); }
    // glasses
    if (c.glasses === 'clear') {
      ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 1.4;
      ctx.strokeRect(-11, -5, 9, 8); ctx.strokeRect(2, -5, 9, 8); stroke([-2, -2, 2, -2], '#3a3a3a', 1.4);
    } else if (c.glasses === 'shades') {
      rr(-12, -5, 10, 7, 2, '#111'); rr(2, -5, 10, 7, 2, '#111'); stroke([-2, -3, 2, -3], '#111', 2);
      rect(-10, -4, 3, 1.5, 'rgba(255,255,255,.5)'); rect(4, -4, 3, 1.5, 'rgba(255,255,255,.5)');
    }
    // nose
    stroke([1, 1, 2.5, 5, 0, 5.5], shade(c.skin, -45), 1.3);
    // mouth
    const mc = '#7a3434';
    if (c.beard === 'stache') poly([-6, 8, 6, 8, 4, 10, -4, 10], c.bc);
    switch (mood) {
      case 'happy': ctx.beginPath(); ctx.arc(0, 9, 5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.fillStyle = mc; ctx.fill(); break;
      case 'shock': ell(0, 12, 3, 4, mc); break;
      case 'sad': case 'worried': arcStroke(0, 16, 5, 1.25 * Math.PI, 1.75 * Math.PI, mc, 1.8); break;
      case 'angry': stroke([-4, 12, 4, 12], mc, 2); break;
      case 'smug': stroke([-4, 12, 2, 12, 5, 10], mc, 1.8); break;
      case 'talk': ell(0, 11.5, 3.5, 2 + Math.abs(Math.sin(t * 14)) * 2, mc); break;
      default: arcStroke(0, 8, 4, 0.3 * Math.PI, 0.7 * Math.PI, mc, 1.8);
    }
    hairFront(c);
  }
  function drawAntonHead(t) {
    rr(-17, -16, 34, 30, 6, '#2c3a44');
    rr(-13, -12, 26, 20, 4, '#0b1217');
    const p = 0.55 + 0.45 * Math.sin(t * 5);
    ctx.globalAlpha = p; ell(0, -2, 9, 5, '#ff1744'); ctx.globalAlpha = 1;
    circ(0, -2, 3, '#ffd7dc');
    rect(-1, -24, 2, 8, '#90a4ae'); circ(0, -25, 3, '#ff5252');
    for (let i = -10; i <= 6; i += 4) rect(i, 10, 2, 2, '#4dd0e1');
  }

  // ---------- body ----------
  // feet at (0,0). Returns nothing. o: {anim, t, mood, hs, look, flip}
  function drawPerson(x, y, c, sc, o = {}) {
    const anim = o.anim || 'idle', t = o.t || 0, mood = o.mood || 'neutral';
    const hs = o.hs || c.hs || 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(sc * (o.flip ? -1 : 1), sc);
    if (c.robot) { drawRack(t, o.mood === 'angry'); ctx.restore(); return; }
    const legH = c.tall ? 32 : 24;
    const bw = c.big ? 40 : (c.slim ? 26 : 30);
    const tH = c.big ? 34 : 30;
    const tTop = -legH - tH + 4;
    const bob = anim === 'idle' ? Math.sin(t * 2.2 + x * 0.05) * 0.8 : 0;
    if (c.cape) { // superhero cape, flows back harder while skating
      const fl = anim === 'skate' ? 22 : 6, w = Math.sin(t * 9) * (anim === 'skate' ? 4 : 1.5);
      poly([-bw / 2 + 2, tTop + 2, bw / 2 - 2, tTop + 2, bw / 2 - 4 - fl * 0.5, -6 + w, -bw / 2 - 4 - fl, -2 - w], c.cape);
      poly([bw / 2 - 4 - fl * 0.5, -6 + w, -bw / 2 - 4 - fl, -2 - w, -bw / 2 - 2 - fl, -7 - w, bw / 2 - 6 - fl * 0.5, -10 + w], shade(c.cape, -25));
    }
    // legs
    let la = 0, lb = 0;
    if (anim === 'walk') { la = Math.sin(t * 10) * 4; lb = -la; }
    if (anim === 'skate') { la = -3; lb = 3; }
    rr(-bw / 2 + 4 + la, -legH, 10, legH, 4, c.pants);
    rr(bw / 2 - 14 + lb, -legH, 10, legH, 4, shade(c.pants, -10));
    ell(-bw / 2 + 8 + la, -2, 8, 3.6, c.shoe);
    ell(bw / 2 - 8 + lb, -2, 8, 3.6, c.shoe);
    ctx.translate(0, bob);
    // back arm
    const sleeve = (c.top === 'turtleblazer' || c.top === 'blazer') ? c.blazer : c.shirt;
    const arm = (side, kind) => {
      const sx = side * (bw / 2 - 1);
      ctx.save(); ctx.translate(sx, tTop + 6);
      // positive k * -side swings the arm outward, side * k swings it across the body
      let a = -side * 0.12;
      if (kind === 'up') a = -side * 2.7;
      else if (kind === 'out') a = -side * 1.2;
      else if (kind === 'fwd') a = side * 0.5;
      else if (kind === 'type') a = side * 0.9 + Math.sin(t * 22 + side) * 0.12;
      else if (kind === 'point') a = -side * 2.5;
      else if (kind === 'hold') a = side * 0.7;
      else if (kind === 'fold') a = side * 1.1;
      ctx.rotate(a);
      rr(-4.5, -2, 9, 26, 4.5, sleeve);
      if (c.top === 'plaid') { rect(-4.5, 6, 9, 2, c.plaid); rect(-4.5, 14, 9, 2, c.plaid); rect(-1, -2, 2, 26, c.plaid); }
      if (c.top === 'rugby') { rect(-4.5, 6, 9, 4, c.stripe); rect(-4.5, 16, 9, 4, c.stripe); }
      if (c.cuffs) rr(-4.5, 21, 9, 3.5, 1.5, c.collar);
      circ(0, 26, 4.5, c.glove || c.skin);
      if (kind === 'point') rr(-1.5, 26, 3, 9, 1.5, c.skin);
      ctx.restore();
    };
    let armL = 'idle', armR = 'idle';
    if (anim === 'type') { armL = 'type'; armR = 'type'; }
    else if (anim === 'cheer') { armL = 'up'; armR = 'up'; }
    else if (anim === 'skate') { armL = 'out'; armR = 'out'; }
    else if (anim === 'point') { armL = 'hold'; armR = 'point'; }
    else if (anim === 'fold') { armL = 'fold'; armR = 'fold'; }
    else if (c.tablet && anim === 'idle') { armL = 'hold'; }
    // torso
    const tx = -bw / 2;
    rr(tx, tTop, bw, tH, 10, c.shirt);
    switch (c.top) {
      case 'sweater':
        // V-neck sweater over a buttoned dress shirt
        poly([-7, tTop - 1, 7, tTop - 1, 0, tTop + 13], c.collar);
        stroke([-7, tTop - 1, 0, tTop + 13, 7, tTop - 1], shade(c.shirt, -22), 2);
        poly([-7, tTop - 2, -1, tTop + 2, -5, tTop + 6], '#ffffff'); poly([7, tTop - 2, 1, tTop + 2, 5, tTop + 6], '#ffffff');
        stroke([0, tTop + 2, 0, tTop + 12], shade(c.collar, -18), 1);
        circ(0, tTop + 6, 0.9, '#8d8d8d'); circ(0, tTop + 10, 0.9, '#8d8d8d');
        rect(tx + 2, tTop + tH - 5, bw - 4, 4, shade(c.shirt, -14));
        break;
      case 'hoodie':
        poly([-7, tTop, 0, tTop + 12, 7, tTop], c.inner);
        rr(tx - 2, tTop - 4, bw + 4, 9, 4, shade(c.shirt, -18));
        stroke([0, tTop + 12, 0, tTop + tH - 2], shade(c.shirt, -35), 1.5);
        stroke([-4, tTop + 4, -5, tTop + 14], '#eee', 1.2); stroke([4, tTop + 4, 5, tTop + 14], '#eee', 1.2);
        rr(tx + 5, tTop + tH - 12, bw - 10, 8, 3, shade(c.shirt, -12));
        break;
      case 'plaid':
        ctx.save(); ctx.beginPath(); ctx.rect(tx, tTop, bw, tH); ctx.clip();
        for (let i = tx; i < -tx; i += 7) rect(i, tTop, 2.5, tH, c.plaid);
        for (let j = tTop + 3; j < 0; j += 7) rect(tx, j, bw, 2.5, c.plaid);
        ctx.restore();
        poly([-7, tTop, 7, tTop, 5, tTop + tH - 2, -5, tTop + tH - 2], c.inner);
        break;
      case 'rugby':
        for (let j = tTop + 7; j < tTop + tH - 3; j += 9) rect(tx + 1, j, bw - 2, 4.5, c.stripe);
        poly([-8, tTop - 1, 0, tTop + 6, 8, tTop - 1, 8, tTop + 3, 0, tTop + 9, -8, tTop + 3], c.collar);
        rect(-1, tTop + 6, 2, 8, c.collar);
        break;
      case 'turtleblazer':
        rr(tx, tTop, bw, tH, 10, c.blazer);
        poly([-9, tTop, 9, tTop, 7, tTop + tH, -7, tTop + tH], c.shirt);
        rr(-9, tTop - 6, 18, 9, 4, shade(c.shirt, 10));
        break;
      case 'blazer':
        rr(tx, tTop, bw, tH, 10, c.blazer);
        poly([-6, tTop, 6, tTop, 0, tTop + 16], c.shirt);
        break;
      case 'super':
        rect(tx + 1, tTop + tH - 8, bw - 2, 5, '#ffd23f'); rect(-3, tTop + tH - 8, 6, 5, '#f9a825');
        ctx.save(); ctx.translate(0, tTop + 12); ctx.rotate(-0.08);
        poly([-9, -7, 9, -7, 9, 3, 4, 8, -9, 8], '#ffe066'); poly([9, 3, 4, 8, 4, 3], '#e0b800');
        ctx.fillStyle = '#d32f2f'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('J', 0, 1);
        ctx.restore();
        poly([-7, tTop, 7, tTop, 0, tTop + 4], '#e53935');
        break;
      case 'tee':
        ell(0, tTop + 1, 7, 3, shade(c.shirt, -20));
        break;
    }
    if (c.pendant) { stroke([-4, tTop, 0, tTop + 9, 4, tTop], '#d0d0d0', 1); circ(0, tTop + 10, 1.8, '#d0d0d0'); }
    // neck
    rect(-4, tTop - 5, 8, 6, shade(c.skin, -8));
    // arms in front
    arm(-1, armL); arm(1, armR);
    if (c.tablet && armL === 'hold') { ctx.save(); ctx.translate(-8, tTop + 20); ctx.rotate(-0.25); rr(-8, -10, 16, 20, 2, '#2f3136'); rect(-6, -8, 12, 16, '#8fd3f4'); ctx.restore(); }
    // head
    ctx.save(); ctx.translate(0, tTop - 18 * hs); ctx.scale(hs, hs);
    drawHead(c, mood, t, o.look || 0);
    ctx.restore();
    ctx.restore();
  }

  function drawRack(t, angry) {
    rr(-26, -110, 52, 110, 4, '#263238');
    rr(-22, -104, 44, 98, 3, '#11181d');
    for (let i = 0; i < 8; i++) {
      rect(-19, -100 + i * 11, 38, 8, '#1f2b33');
      const on = Math.sin(t * (3 + i) + i * 7) > 0;
      circ(14, -96 + i * 11, 1.8, on ? (angry ? '#ff1744' : '#69f0ae') : '#33444e');
      circ(9, -96 + i * 11, 1.8, on ? '#ffd740' : '#33444e');
    }
    ctx.save(); ctx.translate(0, -122); drawAntonHead(t); ctx.restore();
  }

  // ---------- props ----------
  function skateboard(x, y, s = 1, tilt = 0) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(s, s);
    rr(-30, -6, 60, 6, 3, '#2e9d5b');
    rect(-24, -5, 48, 1.5, '#7ee2a8');
    circ(-20, 2, 4, '#f3f3f3'); circ(20, 2, 4, '#f3f3f3');
    circ(-20, 2, 1.6, '#666'); circ(20, 2, 1.6, '#666');
    ctx.restore();
  }
  function stickyNote(x, y, s = 1, rot = 0, c = '#ffe066') {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
    rect(-10, -10, 20, 20, c); poly([10, 4, 10, 10, 4, 10], shade(c, -40));
    stroke([-6, -4, 5, -4], 'rgba(0,0,0,.35)', 1.2); stroke([-6, 0, 3, 0], 'rgba(0,0,0,.35)', 1.2); stroke([-6, 4, 1, 4], 'rgba(0,0,0,.35)', 1.2);
    ctx.restore();
  }

  // ---------- food (for SeeFood) ----------
  function food(kind, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    switch (kind) {
      case 'hotdog':
      case 'chilidog':
        ell(0, 4, 34, 11, '#e0a458');
        ell(0, -2, 36, 7, '#b5462e');
        ell(-30, -2, 5, 6, '#9c3a25'); ell(30, -2, 5, 6, '#9c3a25');
        if (kind === 'chilidog') { for (let i = -26; i <= 26; i += 8) circ(i, -6, 5, '#7b3f1e'); }
        stroke([-26, -5, -18, -1, -10, -6, -2, -1, 6, -6, 14, -1, 22, -6], '#ffd23f', 3);
        ell(0, 7, 32, 7, '#d49243');
        break;
      case 'pizza':
        poly([-30, -22, 30, -22, 0, 30], '#f4c55c');
        rr(-32, -28, 64, 9, 4, '#d38b3c');
        for (const [a, b] of [[-14, -12], [10, -10], [0, 4], [-4, 18]]) circ(a, b, 5, '#c0392b');
        break;
      case 'burger':
        ell(0, -12, 30, 14, '#e0a458'); rect(-30, -12, 60, 2, '#e0a458');
        rr(-32, -4, 64, 6, 3, '#6ab04c'); rr(-30, 1, 60, 10, 4, '#6b3b23'); rr(-31, 9, 62, 4, 2, '#f7c948');
        rr(-29, 13, 58, 9, 4, '#d9984f');
        for (const [a, b] of [[-12, -16], [4, -19], [14, -13]]) ell(a, b, 2, 1, '#fff6d8');
        break;
      case 'shoe':
        rr(-30, -6, 60, 18, 8, '#ececec'); rr(-30, 8, 60, 6, 3, '#c0c0c0');
        rr(-22, -20, 26, 22, 8, '#3f7fd1'); stroke([-16, -12, -4, -12], '#fff', 2); stroke([-16, -6, -4, -6], '#fff', 2);
        break;
      case 'banana':
        ctx.beginPath(); ctx.arc(0, -30, 40, 0.25 * Math.PI, 0.75 * Math.PI); ctx.lineWidth = 14; ctx.strokeStyle = '#f7d038'; ctx.lineCap = 'round'; ctx.stroke();
        circ(-28, -2, 3, '#5a4a1a');
        break;
      case 'taco':
        ctx.beginPath(); ctx.arc(0, 10, 30, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#f1c15b'; ctx.fill();
        for (let i = -20; i <= 20; i += 10) circ(i, -12 + Math.abs(i) * 0.2, 6, i % 20 ? '#6ab04c' : '#c0392b');
        ctx.beginPath(); ctx.arc(0, 10, 26, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#f7d07a'; ctx.fill();
        break;
      case 'carrot':
        poly([-8, -20, 8, -20, 0, 34], '#f08a24');
        poly([-2, -20, -10, -34, 0, -26, 6, -36, 4, -20], '#4caf50');
        stroke([-4, -6, 2, -6], '#c76a12', 2); stroke([-2, 8, 2, 8], '#c76a12', 2);
        break;
      case 'dachshund':
        rr(-32, -10, 56, 18, 9, '#8d5524');
        rr(-28, 6, 6, 12, 3, '#7a4a1e'); rr(10, 6, 6, 12, 3, '#7a4a1e');
        ell(26, -12, 11, 9, '#8d5524'); ell(34, -9, 6, 4, '#7a4a1e'); circ(38, -10, 2, '#222'); circ(26, -14, 1.8, '#222');
        ell(20, -6, 4, 8, '#5e3615', 0.4);
        stroke([-32, -4, -40, -12], '#8d5524', 4);
        break;
    }
    ctx.restore();
  }

  return { setCtx, rect, rr, circ, ell, poly, stroke, arcStroke, shade, CH, drawHead, drawPerson, skateboard, stickyNote, food, drawRack };
})();
