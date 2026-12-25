/*! Lumen runtime · MIT · runs the "lumen-gpt-int8-v1" model with plain IEEE-754 double maths only
 * (+ - * / and sqrt, no Math.exp), so every browser and every machine gets the same words. */
(function (root) {
  'use strict';
  // exp(x) for x <= 0 using only + - * : x = k*ln2 + r, |r| <= ln2/2, Taylor to 13 terms, then scale by 2^k exactly.
  const LN2 = 0.6931471805599453;
  function exp(x) {
    if (x < -700) return 0;
    const k = Math.round(x / LN2), r = x - k * LN2;
    let t = 1, s = 1; for (let n = 1; n <= 13; n++) { t = t * r / n; s = s + t; }
    let p = 1, kk = k; const base = kk < 0 ? 0.5 : 2; kk = Math.abs(kk); while (kk--) p *= base; // exact powers of two
    return s * p;
  }
  function parse(bytes) {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); let o = 0;
    if (String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== 'LUMN') throw new Error('Not a Lumen model');
    o = 4; const ver = bytes[o++]; const V = dv.getUint16(o, true), T = dv.getUint16(o + 2, true), D = dv.getUint16(o + 4, true), H = dv.getUint16(o + 6, true), L = dv.getUint16(o + 8, true); o += 10;
    const cl = dv.getUint16(o, true); o += 2; const chars = Array.from(new TextDecoder().decode(bytes.subarray(o, o + cl))); o += cl;
    const mat = (r, c) => { const s = new Float64Array(r); for (let i = 0; i < r; i++) { s[i] = dv.getFloat32(o, true); o += 4; } const w = new Float64Array(r * c); for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) w[i * c + j] = dv.getInt8(o + i * c + j) * s[i]; o += r * c; return w; };
    const vec = n => { const v = new Float64Array(n); for (let i = 0; i < n; i++) { v[i] = dv.getFloat32(o, true); o += 4; } return v; };
    const m = { ver, V, T, D, H, L, chars, te: mat(V, D), pe: mat(T, D), b: [] };
    for (let i = 0; i < L; i++) m.b.push({ l1w: vec(D), l1b: vec(D), qkv: mat(3 * D, D), qkvb: vec(3 * D), o: mat(D, D), ob: vec(D), l2w: vec(D), l2b: vec(D), f1: mat(4 * D, D), f1b: vec(4 * D), f2: mat(D, 4 * D), f2b: vec(D) });
    m.lfw = vec(D); m.lfb = vec(D); if (o !== bytes.length) throw new Error('Model size mismatch'); return m;
  }
  function ln(x, w, b) { const n = x.length; let mu = 0; for (let i = 0; i < n; i++) mu += x[i]; mu /= n; let v = 0; for (let i = 0; i < n; i++) { const d = x[i] - mu; v += d * d; } v /= n; const r = 1 / Math.sqrt(v + 1e-5); const y = new Float64Array(n); for (let i = 0; i < n; i++) y[i] = (x[i] - mu) * r * w[i] + b[i]; return y; }
  function lin(x, W, b, out) { const n = x.length, y = new Float64Array(out); for (let i = 0; i < out; i++) { let s = b[i]; const r = i * n; for (let j = 0; j < n; j++) s += W[r + j] * x[j]; y[i] = s; } return y; }
  // logits for the next character after ids (uses last T ids)
  function step(m, ids) {
    ids = ids.slice(-m.T); const t = ids.length, D = m.D, H = m.H, hd = D / H, sc = 1 / Math.sqrt(hd);
    let X = ids.map((id, p) => { const x = new Float64Array(D); for (let j = 0; j < D; j++) x[j] = m.te[id * D + j] + m.pe[p * D + j]; return x; });
    for (const B of m.b) {
      const Q = [], K = [], Vv = [];
      for (const x of X) { const z = lin(ln(x, B.l1w, B.l1b), B.qkv, B.qkvb, 3 * D); Q.push(z.subarray(0, D)); K.push(z.subarray(D, 2 * D)); Vv.push(z.subarray(2 * D)); }
      X = X.map((x, p) => {
        const a = new Float64Array(D);
        for (let h = 0; h < H; h++) {
          const off = h * hd, w = new Float64Array(p + 1); let mx = -Infinity;
          for (let q = 0; q <= p; q++) { let s = 0; for (let j = 0; j < hd; j++) s += Q[p][off + j] * K[q][off + j]; w[q] = s * sc; if (w[q] > mx) mx = w[q]; }
          let Z = 0; for (let q = 0; q <= p; q++) { w[q] = exp(w[q] - mx); Z += w[q]; }
          for (let q = 0; q <= p; q++) { const c = w[q] / Z; for (let j = 0; j < hd; j++) a[off + j] += c * Vv[q][off + j]; }
        }
        const o = lin(a, B.o, B.ob, D); const y = new Float64Array(D); for (let j = 0; j < D; j++) y[j] = x[j] + o[j];
        const f = lin(ln(y, B.l2w, B.l2b), B.f1, B.f1b, 4 * D); for (let j = 0; j < f.length; j++) if (f[j] < 0) f[j] = 0;
        const g = lin(f, B.f2, B.f2b, D); for (let j = 0; j < D; j++) y[j] += g[j]; return y;
      });
    }
    const h = ln(X[X.length - 1], m.lfw, m.lfb), lg = new Float64Array(m.V);
    for (let i = 0; i < m.V; i++) { let s = 0; for (let j = 0; j < D; j++) s += m.te[i * D + j] * h[j]; lg[i] = s; }
    return lg;
  }
  // Pick the next character. Sampling uses a fixed random sequence seeded by the prompt itself,
  // so the same prompt always gives the same story, on every machine.
  function seedOf(str) { let h = 2166136261 >>> 0; for (const c of str) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h || 1; }
  function rng(seed) { let x = seed >>> 0; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
  function pick(lg, temp, topk, r) {
    const idx = Array.from(lg.keys()).sort((a, b) => lg[b] - lg[a] || a - b).slice(0, topk);
    if (temp <= 0) return idx[0];
    const mx = lg[idx[0]]; const w = idx.map(i => exp((lg[i] - mx) / temp)); let Z = 0; for (const v of w) Z += v;
    let u = r() * Z; for (let k = 0; k < idx.length; k++) { u -= w[k]; if (u <= 0) return idx[k]; } return idx[idx.length - 1];
  }
  function generate(m, prompt, n, opt = {}) {
    const temp = opt.temp ?? 0.6, topk = opt.topk ?? 6, r = rng(seedOf(prompt)), stopAt = opt.stopAt ?? 110;
    const idx = new Map(m.chars.map((c, i) => [c, i])); const ids = Array.from(prompt).filter(c => idx.has(c)).map(c => idx.get(c)); let out = '';
    for (let k = 0; k < n; k++) {
      const b = pick(step(m, ids), temp, topk, r), ch = m.chars[b]; if (ch === '\x03') break; ids.push(b); out += ch; if (opt.onChar) opt.onChar(ch, out);
      if (ch === '\n' || (out.length > stopAt && /[.!?]["”]?$/.test(out))) break;
    }
    return out;
  }
  function* stream(m, prompt, n, opt = {}) { // same as generate, one character at a time
    const temp = opt.temp ?? 0.6, topk = opt.topk ?? 6, r = rng(seedOf(prompt)), stopAt = opt.stopAt ?? 110;
    const idx = new Map(m.chars.map((c, i) => [c, i])); const ids = Array.from(prompt).filter(c => idx.has(c)).map(c => idx.get(c)); let out = '';
    for (let k = 0; k < n; k++) { const b = pick(step(m, ids), temp, topk, r), ch = m.chars[b]; if (ch === '\x03') return; ids.push(b); out += ch; if (ch === '\n') return; yield ch; if (out.length > stopAt && /[.!?]["”]?$/.test(out)) return; }
  }
  const api = { parse, step, generate, stream, exp };
  if (typeof module !== 'undefined') module.exports = api; else root.Lumen = api;
})(this);
