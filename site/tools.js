// Shared pay-per-use panel for PRISM tool pages. Uses the same browser key as /apis (pg_main_seed).
// Needs /apis/pg.js loaded first. Renders into <div id="wallet"></div> and exposes window.T.
(() => {
  const GATE = 'https://prism-apis.prismprotocoltech.workers.dev';
  const RPC = 'https://rpc-mainnet.prismprotocol.tech', CHAIN = 'prism-mainnet-1', FEE = '0.001';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const J = async (u, o) => { const r = await fetch(u, o); let j; try { j = await r.json(); } catch { throw new Error('No answer (' + r.status + '). Try again.'); } if (!r.ok || j.error) throw new Error(j.error || r.status); return j; };
  const post = (u, b) => J(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  const sl = ms => new Promise(r => setTimeout(r, ms));
  let K = null, INFO = null, prices = {};
  function key() {
    let s = null; try { s = localStorage.getItem('pg_main_seed'); } catch {}
    if (!s) { s = PG.hex(crypto.getRandomValues(new Uint8Array(32))); try { localStorage.setItem('pg_main_seed', s); } catch {} }
    K = PG.keysFromSeed(PG.unhex(s));
  }
  const $ = id => document.getElementById(id);
  const say = (t, cls = '') => { const m = $('wMsg'); if (m) { m.textContent = t; m.className = 'msg ' + cls; } };
  function render(el) {
    el.innerHTML = `<div class="wal"><div class="wh"><b>Pay per use with PRISM</b><span class="pill">ML-DSA-44 signed</span></div>
<p class="sm">This page uses a key kept in your browser, the same one as on <a href="/apis/">PRISM APIs</a>. Send PRISM on PRISM Chain to it, move some into your APIs balance, and each run takes only its price. You get a signed receipt every time, and nothing is charged if a run fails.</p>
<div class="kv"><span>Browser key</span><code id="wAddr">…</code><button class="b2" id="wCopy" type="button">Copy</button></div>
<div class="nums"><div><small>On PRISM Chain</small><b id="wChain">…</b></div><div><small>APIs balance</small><b id="wGate">…</b></div></div>
<div class="row"><input id="wAmt" inputmode="decimal" value="5000" aria-label="Amount of PRISM to top up"><button class="b1" id="wTop" type="button">Top up balance</button><button class="b2" id="wBack" type="button">Take back unused</button></div>
<p class="sm warn">Send PRISM on PRISM Chain, not Robinhood Chain. Use the <a href="/chain/bridge/">Bridge</a> to move it over. This key lives only in this browser: keep small amounts here.</p>
<div class="msg" id="wMsg" aria-live="polite"></div></div>`;
    $('wCopy').onclick = async () => { try { await navigator.clipboard.writeText(K.addr); $('wCopy').textContent = 'Copied'; } catch { $('wCopy').textContent = 'Select it'; } setTimeout(() => $('wCopy').textContent = 'Copy', 1500); };
    $('wTop').onclick = top; $('wBack').onclick = back;
  }
  async function refresh() {
    if (!$('wAddr')) return;
    $('wAddr').textContent = K.addr;
    try { const c = await J(RPC + '/account/' + K.addr); $('wChain').textContent = c.balance + ' PRISM'; } catch { $('wChain').textContent = '–'; }
    try { const g = await J(GATE + '/balance/' + K.addr); $('wGate').textContent = g.balance + ' PRISM'; } catch { $('wGate').textContent = '–'; }
  }
  async function top() {
    const b = $('wTop'); b.disabled = true; say('Signing a PRISM Chain transfer with your browser key…');
    try {
      await ready; const c = await J(RPC + '/account/' + K.addr); let amt;
      try { amt = PG.parseAmt($('wAmt').value.trim()); } catch { throw new Error('Type an amount, for example 5000'); }
      if (amt <= 0n) throw new Error('Type an amount, for example 5000');
      if (amt + PG.parseAmt(FEE) > PG.parseAmt(c.balance)) throw new Error(`Not enough PRISM on this key: ${c.balance} PRISM. Send PRISM on PRISM Chain to it first.`);
      const t = PG.makeTx({ chain: CHAIN, keys: K, to: INFO.gate, amount: amt, fee: PG.parseAmt(FEE), nonce: c.nonce });
      await post(RPC + '/tx', t); say('Sent. Waiting for the block…');
      for (let i = 0; i < 12; i++) { await sl(2500); try { const d = await post(GATE + '/deposit', { hash: t.hash }); if ('credited' in d) { say('APIs balance: ' + d.balance + ' PRISM. Ready.', 'ok'); break; } } catch (e) { if (!/waiting|not found/i.test(e.message)) throw e; } }
    } catch (e) { say(e.message, 'err'); }
    b.disabled = false; refresh();
  }
  async function back() {
    const b = $('wBack'); b.disabled = true;
    try {
      await ready; const g = await J(GATE + '/balance/' + K.addr);
      if (PG.parseAmt(g.balance) < PG.parseAmt('100')) throw new Error('Less than 100 PRISM in your APIs balance, nothing to take back.');
      const nonce = PG.hex(crypto.getRandomValues(new Uint8Array(8))).slice(2), ts = Date.now();
      const sig = PG.hex(PG.sign(PG.withdrawMsg(CHAIN, INFO.gate, K.addr, g.balance, nonce, ts), K.sk));
      const r = await post(GATE + '/withdraw', { addr: K.addr, pk: PG.hex(K.pk), nonce, ts, amount: g.balance, sig });
      say(`Sent ${r.amount} PRISM back to this key on PRISM Chain.`, 'ok'); await sl(6000);
    } catch (e) { say(e.message, 'err'); }
    b.disabled = false; refresh();
  }
  async function call(api, params) {
    await ready;
    const nonce = PG.hex(crypto.getRandomValues(new Uint8Array(8))).slice(2), ts = Date.now();
    const sig = PG.hex(PG.sign(PG.callMsg(CHAIN, INFO.gate, K.addr, api, nonce, ts, PG.H(PG.canon(params))), K.sk));
    const r = await post(GATE + '/call/' + api, { addr: K.addr, pk: PG.hex(K.pk), nonce, ts, params, sig });
    r.verified = PG.verify(r.receipt.sig, PG.receiptMsg(r.receipt), INFO.gatePk) && r.receipt.res === PG.H(PG.canon(r.result));
    refresh(); return r;
  }
  key();
  const ready = J(GATE + '/').then(i => { INFO = i; for (const a of i.apis) prices[a.id] = a.price; return i; });
  // signed request for gate endpoints other than /call (msg builds the exact string the gate checks)
  async function signed(msg) { await ready; const nonce = PG.hex(crypto.getRandomValues(new Uint8Array(8))).slice(2), ts = Date.now(); return { addr: K.addr, pk: PG.hex(K.pk), nonce, ts, sig: PG.hex(PG.sign(msg(CHAIN, INFO.gate, K.addr, nonce, ts), K.sk)) }; }
  window.PT = window.T = { GATE, esc, J, post, call, signed, ready, prices, refresh, addr: () => K.addr, receipt: r => `Paid ${esc(r.receipt.priceText)} PRISM · receipt #${r.receipt.id} · signature ${r.verified ? 'checked ✓' : 'not checked'} · ${esc(r.balance)} PRISM left` };
  const boot = () => { const el = $('wallet'); if (el) { render(el); refresh(); } };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', boot) : boot();
})();
