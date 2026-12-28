/* PRISM light theme layer: orbit background, hero particle prism, living card art, word reveal */
(() => {
  const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2;
  const DPR = () => Math.min(devicePixelRatio || 1, 2);
  const visible = el => el && el.offsetParent !== null;

  /* ---------- orbit background ---------- */
  const orb = document.createElement('canvas');
  orb.id = 'porb'; orb.setAttribute('aria-hidden', 'true');
  document.body.prepend(orb);
  const ox = orb.getContext('2d');
  const OR = [
    { rx: .62, ry: .30, t: -.28, sp: .06, d: [[0, '#7c8cff', 5], [.5, '#7c8cff', 3]] },
    { rx: .80, ry: .42, t: .18, sp: -.04, d: [[.2, '#ff9f43', 5], [.7, '#7c8cff', 3.5]] },
    { rx: .98, ry: .55, t: -.08, sp: .028, d: [[.1, '#3ddc97', 4.5], [.45, '#7c8cff', 3], [.8, '#ff9f43', 3]] },
    { rx: 1.18, ry: .70, t: .32, sp: -.02, d: [[.35, '#7c8cff', 4]] }];
  let OW, OH;
  function osize() { const d = DPR(); OW = innerWidth; OH = innerHeight; orb.width = OW * d; orb.height = OH * d; ox.setTransform(d, 0, 0, d, 0, 0); }
  function opt(o, a, R) { const ex = Math.cos(a) * o.rx * R, ey = Math.sin(a) * o.ry * R, c = Math.cos(o.t), s = Math.sin(o.t); return [ex * c - ey * s, ex * s + ey * c, Math.sin(a)]; }
  function odraw(t) {
    const R = Math.max(OW, OH * 1.3) * .62; ox.clearRect(0, 0, OW, OH); ox.save(); ox.translate(OW / 2, OH * .52);
    for (const o of OR) {
      ox.save(); ox.rotate(o.t); ox.beginPath(); ox.ellipse(0, 0, o.rx * R, o.ry * R, 0, 0, TAU);
      ox.strokeStyle = 'rgba(124,140,255,.18)'; ox.lineWidth = 1.2; ox.setLineDash([3, 6]); ox.stroke(); ox.restore();
      for (const [p, col, r] of o.d) {
        const a = (p + t * o.sp) * TAU;
        for (let k = 14; k >= 1; k--) { const [q, w] = opt(o, a - k * .012 * Math.sign(o.sp), R); ox.beginPath(); ox.arc(q, w, r * (1 - k / 16), 0, 7); ox.fillStyle = col; ox.globalAlpha = .10 * (1 - k / 15); ox.fill(); }
        const [px, py, z] = opt(o, a, R); ox.globalAlpha = .55 + .3 * z;
        ox.beginPath(); ox.arc(px, py, r + 3, 0, 7); ox.fillStyle = '#1b1e23'; ox.fill();
        ox.beginPath(); ox.arc(px, py, r, 0, 7); ox.fillStyle = col; ox.fill(); ox.globalAlpha = 1;
      }
    }
    ox.restore();
  }

  /* ---------- hero particle prism (home only) ---------- */
  let pc = null, px, PW, PH; const P = [];
  const hero = document.querySelector('header.hero[data-page~="home"]');
  function genP() {
    if (P.length) return;
    const tri = [[0, -1], [.92, .62], [-.92, .62]], inn = [[0, -.36], [.5, .4], [-.5, .4]];
    const inT = (p, t) => { const s = (a, b, c) => (a[0] - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (a[1] - c[1]); const d1 = s(p, t[0], t[1]), d2 = s(p, t[1], t[2]), d3 = s(p, t[2], t[0]); return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)); };
    let n = 0;
    while (P.length < 2200 && n < 90000) { n++; const p = [Math.random() * 2 - 1, Math.random() * 2 - 1]; if (inT(p, tri) && !inT(p, inn)) { const e = Math.random(); P.push({ x: p[0], y: p[1], z: (Math.random() - .5) * .28, r: .5 + Math.random() * 1.25, ph: Math.random() * 6.28, c: e < .08 ? '#ff9f43' : e < .14 ? '#3ddc97' : '#7c8cff' }); } }
  }
  if (hero) { genP(); pc = document.createElement('canvas'); pc.id = 'pc'; pc.setAttribute('aria-hidden', 'true'); hero.appendChild(pc); px = pc.getContext('2d'); }
  function chainHero() {
    if (pc || !/^\/chain\/?(index\.html)?$/.test(location.pathname)) return;
    const sv = document.querySelector('main .hero > div > svg'); if (!sv) return;
    genP(); sv.style.display = 'none'; pc = document.createElement('canvas'); pc.className = 'pc-in'; pc.setAttribute('aria-hidden', 'true'); sv.parentElement.appendChild(pc); px = pc.getContext('2d'); psize();
  }
  const PO = [{ a: 1.42, b: .5, tx: 1.15, tz: .35, sp: .11 }, { a: 1.5, b: .58, tx: 1.0, tz: -.55, sp: -.08 }, { a: 1.32, b: .44, tx: 1.3, tz: 1.45, sp: .14 }];
  function psize() { if (!pc) return; const d = DPR(), r = pc.getBoundingClientRect(); PW = r.width; PH = r.height; pc.width = PW * d; pc.height = PH * d; px.setTransform(d, 0, 0, d, 0, 0); }
  function rot3(v, ry, rx, rz) { let [X, Y, Z] = v; let c = Math.cos(rz), s = Math.sin(rz);[X, Y] = [X * c - Y * s, X * s + Y * c]; c = Math.cos(rx); s = Math.sin(rx);[Y, Z] = [Y * c - Z * s, Y * s + Z * c]; c = Math.cos(ry); s = Math.sin(ry);[X, Z] = [X * c + Z * s, -X * s + Z * c]; return [X, Y, Z]; }
  const TL = hero ? [
    ['Start Here', '#ffffff', '/start/', 'New to PRISM? Buy, stake and bridge in 3 steps.'],
    ['Wallet', '#ff5a6e', '/app/', 'Your wallet in the browser. Every send simulated first.'],
    ['PRISM Scan', '#ff9f43', '/scan/', 'Is your wallet already exposed to a quantum attack?'],
    ['PRISM Chain', '#7c8cff', '/chain/', 'Quantum-resistant Layer 1. 4 validators, 5 second blocks.'],
    ['Live', '#3ddc97', '/live/', 'Watch every block and every signer, live.'],
    ['PRISM Stats', '#3ddc97', '/stats/', 'Live numbers read straight from the chain.'],
    ['Staking', '#9bd648', '/stake/', 'Stake PRISM. Earn tokenized NVDA, second by second.'],
    ['Bridge', '#3fd0e0', '/chain/bridge/', 'PRISM moves 1:1 between Robinhood Chain and PRISM Chain.'],
    ['Bridge Tracker', '#4cc9f0', '/track/', 'Follow a bridge transfer live, step by step.'],
    ['GPU Compute', '#ff9f43', '/compute/', 'Rent a GPU by the minute. Unused minutes come back.'],
    ['PRISM Desktop', '#f5c542', '/desk/', 'A desktop your AI agent drives through one MCP link.'],
    ['PRISM APIs', '#3fd0e0', '/apis/', 'AI and image APIs, paid in PRISM.'],
    ['Console', '#ff6b9a', '/console/', 'API keys and usage, signed in with your wallet.'],
    ['AI Desk', '#a28bff', '/ai/', 'Many models, one chat. Reply time measured live.'],
    ['Models', '#7c8cff', '/models/', 'Every model on PRISM, sorted by price.'],
    ['Lumen', '#c38bff', '/mind/', 'A tiny model stored on PRISM Chain. Your browser runs it.'],
    ['Lumen Lab', '#3ddc97', '/lumen-lab/', 'Train a small language model right in your browser.'],
    ['Build', '#f5c542', '/build/', 'Contracts, tokens and multi-sig on PRISM mainnet.'],
    ['Create', '#ff9f43', '/create/', 'A token, an escrow or a multi-sig. No code.'],
    ['Safety Lab', '#ff6b9a', '/lab/', 'Try the risk before it is real.'],
    ['Vault', '#ff5a6e', '/vault/', 'A vault that needs a second key.'],
    ['Lucky Block', '#f5c542', '/lucky/', 'Free giveaways picked by a future PRISM Chain block.'],
    ['Playground', '#9bd648', '/playground/', 'Make an ML-DSA-44 key and sign, side by side with ECDSA.'],
    ['One Bit', '#ff6b9a', '/onebit/', 'Flip one bit of a signature. Watch the check fail.'],
    ['Verify', '#3ddc97', '/verify/', 'Your browser checks a block and every validator signature.'],
    ['Lens', '#a28bff', '/lens/', '12 short chapters on how PRISM works.']] : null;
  const HIT = []; let HOV = -1, SPOT = -1;
  function tdraw(p, tl, fr, t) {
    const i = TL.indexOf(tl), on = i == SPOT, f = 3 / (3 - p[2]), al = fr ? 1 : .45;
    px.save(); px.globalAlpha = on ? 1 : al * .85;
    px.shadowColor = tl[1]; px.shadowBlur = on ? 22 : 10; px.beginPath(); px.arc(p[0], p[1], (on ? 5.5 : 3.6) * f, 0, 7); px.fillStyle = tl[1]; px.fill(); px.shadowBlur = 0;
    if (on) { const rr = 9 + 10 * ((t * 1.4) % 1); px.globalAlpha = 1 - ((t * 1.4) % 1); px.beginPath(); px.arc(p[0], p[1], rr, 0, 7); px.strokeStyle = tl[1]; px.lineWidth = 1.5; px.stroke(); px.globalAlpha = 1; }
    if (!on && (p[0] < 110 || p[0] > PW - 70)) { px.restore(); return; }
    const fs = Math.round((on ? 12.5 : 11) * Math.min(1.12, f)); px.font = '600 ' + fs + "px 'JetBrains Mono',ui-monospace,monospace";
    const w = px.measureText(tl[0]).width + 16, h = fs + 10, lx = Math.max(6, Math.min(PW - w - 6, p[0] - w / 2)), ly = p[1] - 12 - h;
    px.beginPath(); px.roundRect ? px.roundRect(lx, ly, w, h, h / 2) : px.rect(lx, ly, w, h); px.fillStyle = on ? 'rgba(18,20,23,.92)' : 'rgba(18,20,23,.72)'; px.fill();
    px.strokeStyle = tl[1]; px.globalAlpha = on ? 1 : al * .55; px.lineWidth = 1; px.stroke();
    px.globalAlpha = on ? 1 : al * .8; px.fillStyle = '#fff'; px.textAlign = 'center'; px.textBaseline = 'middle'; px.fillText(tl[0], lx + w / 2, ly + h / 2 + .5);
    px.restore(); if (fr || on) HIT.push([lx - 6, ly - 6, w + 12, h + 30, i]);
    if (on) SPOTP = p;
  }
  let SPOTP = null;
  function spotCard(t) {
    if (!TL || SPOT < 0 || pc.id != 'pc' || PW <= 700) return; const tl = TL[SPOT];
    const cw = Math.min(PW * .82, 520), cx0 = PW / 2 - cw / 2, cy0 = Math.min(PH - 70, PH * .5 + Math.min(PW, PH) * .34 * .62 + 64);
    if (SPOTP && cy0 > SPOTP[1]) { px.save(); px.globalAlpha = .5; px.strokeStyle = tl[1]; px.setLineDash([3, 5]); px.beginPath(); px.moveTo(SPOTP[0], SPOTP[1] + 6); px.lineTo(PW / 2, cy0); px.stroke(); px.restore(); }
    px.save(); px.beginPath(); px.roundRect ? px.roundRect(cx0, cy0, cw, 62, 14) : px.rect(cx0, cy0, cw, 62); px.fillStyle = 'rgba(18,20,23,.9)'; px.fill(); px.strokeStyle = tl[1]; px.lineWidth = 1.2; px.stroke();
    px.textAlign = 'left'; px.textBaseline = 'middle'; px.font = "600 11px 'JetBrains Mono',ui-monospace,monospace"; px.fillStyle = tl[1];
    px.fillText(String(SPOT + 1).padStart(2, '0') + ' / ' + TL.length, cx0 + 16, cy0 + 20);
    px.font = "700 15px Inter,system-ui,sans-serif"; px.fillStyle = '#fff'; px.fillText(tl[0] + '  →', cx0 + 86, cy0 + 20);
    px.font = "13px Inter,system-ui,sans-serif"; px.fillStyle = 'rgba(220,224,232,.85)'; px.fillText(tl[3], cx0 + 16, cy0 + 43, cw - 32);
    px.restore(); HIT.push([cx0, cy0, cw, 62, SPOT]);
  }
  if (hero && TL) {
    const at = e => { if (!pc || e.target.closest('a,button,input,textarea,select,.hca,.hgh')) return -1; const r = pc.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; for (let k = HIT.length - 1; k >= 0; k--) { const h = HIT[k]; if (x >= h[0] && x <= h[0] + h[2] && y >= h[1] && y <= h[1] + h[3]) return h[4]; } return -1; };
    hero.addEventListener('pointermove', e => { HOV = at(e); hero.style.cursor = HOV >= 0 ? 'pointer' : ''; });
    hero.addEventListener('pointerleave', () => { HOV = -1; hero.style.cursor = ''; });
    hero.addEventListener('click', e => { const i = at(e); if (i >= 0) location.href = TL[i][2]; });
  }
  function pdraw(t) {
    if (!pc || !visible(pc)) return; { const r = pc.getBoundingClientRect(); if (Math.abs(r.width - (PW || 0)) > .5 || Math.abs(r.height - (PH || 0)) > .5) psize(); if (!PW) return; }
    const S = Math.min(PW, PH) * .34, cx = PW / 2, cy = PH * .5; px.clearRect(0, 0, PW, PH);
    const ry = Math.sin(t * .35) * .45, proj = v => { const f = 3 / (3 - v[2]); return [cx + v[0] * S * f, cy + v[1] * S * f, v[2]]; };
    const g = px.createRadialGradient(cx, cy, 0, cx, cy, S * 1.6); g.addColorStop(0, 'rgba(124,140,255,.13)'); g.addColorStop(1, 'rgba(124,140,255,0)'); px.fillStyle = g; px.fillRect(0, 0, PW, PH);
    const back = [], front = []; HIT.length = 0;
    if (TL) { const k = Math.floor(t / 2.4) % TL.length; SPOT = HOV >= 0 ? HOV : k; }
    for (const o of PO) {
      const pts = []; for (let k = 0; k <= 160; k++) { const a = k / 160 * TAU; pts.push(proj(rot3([Math.cos(a) * o.a, Math.sin(a) * o.b, 0], ry, o.tx, o.tz))); }
      for (let k = 0; k < 160; k++) { (pts[k][2] < 0 ? back : front).push(['l', pts[k], pts[k + 1]]); }
      if (TL && pc.id == 'pc' && PW > 700) { const oi = PO.indexOf(o), mine = TL.filter((_, i) => i % 3 == oi); mine.forEach((tl, j) => { const a = (t * o.sp * .55 + j / mine.length) * TAU; const p = proj(rot3([Math.cos(a) * o.a, Math.sin(a) * o.b, 0], ry, o.tx, o.tz)); (p[2] < 0 ? back : front).push(['t', p, tl]); }); }
      else for (let j = 0; j < 3; j++) { const a = (t * o.sp + j / 3) * TAU; const p = proj(rot3([Math.cos(a) * o.a, Math.sin(a) * o.b, 0], ry, o.tx, o.tz)); (p[2] < 0 ? back : front).push(['n', p, j == 1 ? '#ff9f43' : '#7c8cff']); }
    }
    const seg = (L, al) => { for (const e of L) { if (e[0] == 'l') { px.beginPath(); px.moveTo(e[1][0], e[1][1]); px.lineTo(e[2][0], e[2][1]); px.strokeStyle = 'rgba(124,140,255,' + al + ')'; px.lineWidth = 1.3; px.stroke(); } else if (e[0] == 't') { tdraw(e[1], e[2], al > .3, t); } else { const [p, col] = [e[1], e[2]]; px.save(); px.shadowColor = col; px.shadowBlur = 16; px.globalAlpha = Math.min(1, al * 2.4); px.beginPath(); px.arc(p[0], p[1], 4.2, 0, 7); px.fillStyle = col; px.fill(); px.restore(); } } };
    seg(back, .18);
    for (const p of P) { const v = proj(rot3([p.x, p.y, p.z], ry, 0, 0)); const tw = .55 + .45 * Math.sin(t * 2.2 + p.ph); px.globalAlpha = .35 + .55 * tw; px.beginPath(); px.arc(v[0], v[1], p.r * (1 + v[2] * .4), 0, 7); px.fillStyle = p.c; px.fill(); }
    px.globalAlpha = 1; seg(front, .42); spotCard(t);
  }

  /* ---------- living line art for cards ---------- */
  const SH = {
    // AI model shapes
    ribbon: (u, v, t) => { const a = u * TAU * 1.5 + t; return [(u - .5) * 2.5, Math.sin(u * TAU * .9 + t * .7) * .28 + v * .32 * Math.cos(a), v * .32 * Math.sin(a)]; },
    eight: (u, v, t) => { const a = u * TAU; return [Math.sin(a) * 1.15, Math.sin(2 * a + t * .5) * .42 + v * .12, Math.cos(a) * .45 + v * .08]; },
    sheet: (u, v, t) => [(u - .5) * 2.5, Math.sin(u * TAU * 1.4 + t + v * 1.6) * .32 + v * .22, v * .35],
    coil: (u, v, t) => { const a = u * TAU * 3.2 + t; return [(u - .5) * 2.3 + v * .07, Math.cos(a) * .38, Math.sin(a) * .38]; },
    knot: (u, v, t) => { const a = u * TAU, r = .62 + .24 * Math.cos(3 * a + t * .4); return [r * Math.cos(2 * a) * 1.25 + v * .05, .28 * Math.sin(3 * a + t * .4) * 1.4 + v * .06, r * Math.sin(2 * a) * .8]; },
    rings: (u, v, t) => { const a = u * TAU, r = 1.05 + .18 * Math.sin(3 * a + t + v * 2); return [Math.cos(a) * r, v * .42 + Math.sin(2 * a + t) * .12, Math.sin(a) * r * .32]; },
    // product shapes
    chain: (u, v, t) => { const i = Math.min(2, Math.floor(u * 3)), a = (u * 3 - i) * TAU + t * .6 * (i % 2 ? -1 : 1), r = .5 + v * .07, cx = (i - 1) * .78; return i % 2 ? [cx + Math.cos(a) * r, v * .03, Math.sin(a) * r, i] : [cx + Math.cos(a) * r, Math.sin(a) * r, v * .03, i]; },
    turbine: (u, v, t) => { const i = Math.min(5, Math.floor(u * 6)), q = u * 6 - i, a = i * TAU / 6 + q * 1.5 + t * .8 + v * .14, r = .16 + q * .95; return [Math.cos(a) * r, Math.sin(a) * r * .62, v * .1 + Math.sin(q * 3.1) * .12, i]; },
    screen: (u, v, t) => { const x = (u - .5) * 2.5; return [x, v * .55 + Math.sin(u * TAU * 2 - t * 1.6) * .015 * (1 - Math.abs(v)), -(x * x) * .22 + Math.sin(u * 7 + t * 1.2 + v * 3) * .04]; },
    shield: (u, v, t) => { const a = u * TAU, sc = 1 + v * .2, c = Math.cos(a); const x = .82 * Math.sin(a) * (1 - .3 * (1 - c) / 2), y = c > 0 ? -.55 * Math.pow(c, .3) : -.62 * c + .42 * Math.pow(-c, 3); return [x * sc * .85, (y - .24) * sc * .62 + Math.sin(t + v * 2) * .02, v * .2]; },
    signal: (u, v, t) => { const f = 2 + (v + 1) * 1.6; return [(u - .5) * 2.5, v * .5 + Math.sin(u * TAU * f - t * 2.2) * .12 * (1 - Math.abs(v) * .5), v * .18]; },
    build: (u, v, t) => { const L = .9 + .9 * (.5 + .5 * Math.sin(t * 1.1 + v * 2.4)); return [-1.2 + u * L * 1.3, v * .55, Math.sin(u * 5 + t + v * 2) * .08]; },
    scan: (u, v, t) => { const c = ((t * .25) % 1.4) - .2, g = Math.exp(-Math.pow((u - c) * 7, 2)); return [(u - .5) * 2.6, v * .12 + g * Math.sin(u * 40 - t * 6) * .45 * (1 - Math.abs(v) * .6), v * .25]; },
    seal: (u, v, t) => { const a = u * TAU + t * .5 * (v > 0 ? 1 : -1), r = .35 + (v + 1) * .3; return [Math.cos(a) * r, Math.sin(a) * r * .85, Math.sin(a * 4 + t * 2) * .06]; },
    sphere: (u, v, t) => { const lat = v * Math.PI / 2 * .88, a = u * TAU, r = .88 + .07 * Math.sin(5 * a + 3 * lat + t * 2); return [Math.cos(lat) * Math.cos(a) * r, Math.sin(lat) * r, Math.cos(lat) * Math.sin(a) * r]; }
  };
  const AI_SH = ['ribbon', 'eight', 'sheet', 'coil', 'knot', 'rings'];
  const AI_C = ['#7c8cff', '#ff9f43', '#3ddc97', '#a28bff', '#ff6b9a', '#3fd0e0', '#f5c542', '#665ee8'];
  function rot2([x, y, z, s], ry, rx) { let c = Math.cos(ry), n = Math.sin(ry);[x, z] = [x * c + z * n, -x * n + z * c]; c = Math.cos(rx); n = Math.sin(rx);[y, z] = [y * c - z * n, y * n + z * c]; return [x, y, z, s]; }
  const arts = new Map();
  function artOf(cv) {
    let it = arts.get(cv);
    if (!it) { it = { cv, x: cv.getContext('2d'), ph: Math.random() * 6, W: 0 }; arts.set(cv, it); }
    return it;
  }
  function adraw(it, t) {
    const cv = it.cv; if (!cv.isConnected) { arts.delete(cv); return; }
    if (!visible(cv)) return;
    const r = cv.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    const d = DPR(); if (Math.abs(it.W - r.width) > .5 || !it.H) { it.W = r.width; it.H = r.height; cv.width = r.width * d; cv.height = r.height * d; it.x.setTransform(d, 0, 0, d, 0, 0); }
    const f = SH[cv.dataset.shape] || SH.ribbon, col = cv.dataset.color || '#7c8cff';
    const { x, W, H } = it, tt = t * .9 + it.ph, sc = Math.min(W / 3.3, H / 1.4), cx = W / 2, cy = H / 2;
    x.clearRect(0, 0, W, H); x.strokeStyle = col; x.lineWidth = .9;
    const ry = Math.sin(tt * .35) * .6, rx = .25 + Math.sin(tt * .27) * .15, N = 22, K = 150;
    for (let j = 0; j < N; j++) {
      const v = j / (N - 1) * 2 - 1; x.beginPath(); let avg = 0, sg = null;
      for (let k = 0; k <= K; k++) { const q = f(k / K, v, tt), p = rot2(q, ry, rx); const s = 2.6 / (2.6 - p[2]); avg += p[2]; const X = cx + p[0] * sc * s, Y = cy + p[1] * sc * s; if (k === 0 || q[3] !== sg) { x.moveTo(X, Y); sg = q[3]; } else x.lineTo(X, Y); }
      x.globalAlpha = Math.max(.18, Math.min(.95, .55 + avg / K * .6)); x.stroke();
    }
    x.globalAlpha = 1;
  }
  function tagAI() {
    document.querySelectorAll('#ag .card').forEach((card, i) => {
      const cv = card.querySelector('canvas.rib'); if (!cv) return;
      const col = AI_C[i % AI_C.length];
      cv.dataset.shape = AI_SH[i % AI_SH.length]; cv.dataset.color = col; card.style.setProperty('--rc', col); card.style.setProperty('--sd', (i % 6) * 1.1 + 's');
      artOf(cv);
    });
  }
  function scanArt() { document.querySelectorAll('canvas[data-shape]').forEach(artOf); tagAI(); }

  /* ---------- word reveal ---------- */
  document.documentElement.classList.add('tw-js');
  const io = 'IntersectionObserver' in window && !STILL ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('tw-on'); io.unobserve(e.target); } }), { threshold: .1 }) : null;
  function splitWords(el) {
    if (el.dataset.tw || window.__fxLoaded || /\bfx/.test(el.className) || el.querySelector('.fxl,.fxw,.ln')) return; el.dataset.tw = 1;
    let d = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          if (!n.textContent.trim()) return;
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; } const s = document.createElement('tw-w'); s.className = 'tw-w'; s.textContent = w; s.style.transitionDelay = (d++ * 70) + 'ms'; frag.appendChild(s); });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.id && n.tagName !== 'BR' && n.tagName !== 'svg') walk(n);
      });
    };
    walk(el);
    // gradient text must stay on the words themselves
    el.querySelectorAll('.tw-w').forEach(w => { const p = w.parentElement, cs = getComputedStyle(p); if (cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text') { w.style.background = 'inherit'; w.style.webkitBackgroundClip = 'text'; w.style.backgroundClip = 'text'; w.style.color = 'transparent'; } });
    io ? io.observe(el) : el.classList.add('tw-on');
  }
  function scanText() {
    if (!window.__fxLoaded && !document.querySelector('script[src="/fx.js"]')) document.querySelectorAll('h1:not([data-tw]), h2:not([data-tw])').forEach(splitWords);
    document.querySelectorAll('.lead:not(.tw-rv), .btns:not(.tw-rv)').forEach(e => { e.classList.add('tw-rv'); io ? io.observe(e) : e.classList.add('tw-on'); });
  }
  // safety: never leave text hidden
  setInterval(() => document.querySelectorAll('h1:not(.tw-on),h2:not(.tw-on),.tw-rv:not(.tw-on)').forEach(e => { const r = e.getBoundingClientRect(); if (r.height && r.top < innerHeight && r.bottom > 0) e.classList.add('tw-on'); }), 1500);

  /* ---------- boxes: paper cards with edge and lift ---------- */
  const BOXC = ['#7c8cff', '#ff9f43', '#3ddc97', '#a28bff', '#ff6b9a', '#3fd0e0']; let boxN = 0;
  function scanBoxes() {
    document.querySelectorAll('div,a,section,article,li,aside,form,details').forEach(el => {
      if (el.dataset.bx || el.closest('nav,header.hero,.pdemo,#porb,.fx-space')) return;
      const cs = getComputedStyle(el), r = el.getBoundingClientRect();
      if (!r.width || r.width < 150 || r.height < 56) return;
      const bw = parseFloat(cs.borderTopWidth), rad = parseFloat(cs.borderTopLeftRadius);
      if (!(bw >= 1 && rad >= 10)) return;
      el.dataset.bx = 1;
      let p = el.parentElement, inner = false; while (p) { if (p.classList && (p.classList.contains('pbx') || p.classList.contains('pcard'))) { inner = true; break; } p = p.parentElement; }
      el.classList.add(inner ? 'pbx2' : 'pbx');
      if (!inner) { el.style.setProperty('--bc', BOXC[boxN % BOXC.length]); el.style.setProperty('--sd', (boxN % 6) * 1.1 + 's'); boxN++; } else { let q = el.parentElement; while (q && !q.classList.contains('pbx')) q = q.parentElement; if (q) el.style.setProperty('--bc', q.style.getPropertyValue('--bc')); }
    });
  }
  /* ---------- menu: coloured, letter wave, sweep ---------- */
  const NAVC = ['#7c8cff', '#ff9f43', '#3ddc97', '#a28bff', '#ff6b9a', '#3fd0e0', '#f5c542', '#665ee8'];
  function liveMenu() {
    let k = 0;
    const top = document.querySelector('nav');
    document.querySelectorAll('nav a').forEach(a => {
      if (a.closest('nav') !== top || a.closest('.dtoc,[class*="toc"],aside')) return;
      if (a.dataset.nv || a.matches('.logo,.brand') || a.closest('.logo,.brand')) return;
      const r = a.getBoundingClientRect(); if (!r.width) return;
      const bg = getComputedStyle(a).backgroundColor; if (a.matches('.wbtn,.cta,button') || (bg && bg !== 'rgba(255,255,255, 0)' && bg !== 'transparent' && !a.matches('.on'))) { a.dataset.nv = 1; return; }
      a.dataset.nv = 1; a.classList.add('nvl');
      a.style.setProperty('--nc', NAVC[k % NAVC.length]); a.style.setProperty('--nd', (k * 70) + 'ms'); a.style.setProperty('--ns', (k * .35) + 's'); k++;
      let i = 0;
      [...a.childNodes].forEach(n => {
        if (n.nodeType !== 3 || !n.textContent.trim()) return;
        const f = document.createDocumentFragment();
        for (const ch of n.textContent) { const sp = document.createElement('nv-c'); sp.textContent = ch; sp.style.setProperty('--li', i++); f.appendChild(sp); }
        n.replaceWith(f);
      });
    });
  }
  /* ---------- PRISM Chain nav: same as home (X, GitHub) ---------- */
  function chainNav() {
    const nav = document.querySelector('nav'); if (!nav || !nav.querySelector('.netsw') || nav.querySelector('.csoc')) return;
    const w = nav.querySelector('.wbtn'); if (!w) return;
    w.insertAdjacentHTML('beforebegin', "<span class=\"csoc\"><a href=\"https://x.com/prismprotocolhq\" target=\"_blank\" rel=\"noopener\" aria-label=\"PRISM on X\" title=\"X\"><svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M18.9 2H22l-6.8 7.8L23 22h-6.2l-4.8-6.3L6.4 22H3.3l7.3-8.3L1 2h6.3l4.4 5.8L18.9 2Zm-1.1 18h1.7L6.3 3.9H4.5L17.8 20Z\"/></svg></a><a href=\"https://github.com/prismprotocol-tech/prism\" target=\"_blank\" rel=\"noopener\" aria-label=\"PRISM on GitHub\" title=\"GitHub\"><svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z\"/></svg></a></span>");
  }
  /* ---------- run ---------- */
  function sizeAll() { osize(); psize(); }
  addEventListener('resize', sizeAll);
  let pending = false;
  new MutationObserver(() => { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; scanArt(); scanText(); scanBoxes(); liveMenu(); chainHero(); chainNav(); psize(); }); }).observe(document.body, { childList: true, subtree: true });
  sizeAll(); scanArt(); scanText(); setTimeout(scanBoxes, 300); chainNav(); setTimeout(liveMenu, 120); chainHero();
  function frame(ms) {
    const t = ms / 1000;
    odraw(t); pdraw(t); arts.forEach(it => adraw(it, t));
    if (!STILL) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
