/*! PRISM Connect v1 · MIT · https://prismprotocol.tech/build/
 * Add a "Connect PRISM Wallet" button to any website. One script tag:
 *   <script src="https://prismprotocol.tech/connect.js"></script>
 * Then:
 *   const { address } = await PrismConnect.connect({ network: 'testnet' });
 *   const r = await PrismConnect.call({ to: contract, data: PrismConnect.fn('bump()') });
 * Keys never leave the PRISM wallet. Every transaction is shown to the user in a PRISM popup
 * and signed there with quantum-safe ML-DSA-44 only after they press Confirm.
 */
(function () {
  'use strict';
  var me = document.currentScript;
  var ORIGIN = (me && me.dataset.origin) || 'https://prismprotocol.tech';
  var NETS = {
    mainnet: { rpc: 'https://rpc-mainnet.prismprotocol.tech', chain: 'prism-mainnet-1' },
    testnet: { rpc: 'https://rpc-testnet.prismprotocol.tech', chain: 'prism-testnet-1' }
  };
  if (me && me.dataset.rpcTestnet) NETS.testnet.rpc = me.dataset.rpcTestnet;
  if (me && me.dataset.rpcMainnet) NETS.mainnet.rpc = me.dataset.rpcMainnet;
  var CREATE = '0x0000000000000000000000000000000000000000';
  var MODULES = { token: '0x00000000000000000000000000000000000070ce', escrow: '0x00000000000000000000000000000000000e5c40', multisig: '0x0000000000000000000000000000000000005160' };
  var UNIT = 10n ** 18n, GAS_PRICE = 10n ** 10n;
  var state = { address: null, network: 'testnet' };
  var listeners = [];

  // ---------- small helpers ----------
  function toUnits(s) {
    s = String(s == null ? '0' : s).trim();
    if (!/^\d+(\.\d{1,18})?$/.test(s)) throw new Error('Bad amount: ' + s);
    var p = s.split('.'); return BigInt(p[0]) * UNIT + BigInt((p[1] || '').padEnd(18, '0'));
  }
  function fromUnits(v) {
    v = BigInt(v); var i = v / UNIT, f = (v % UNIT).toString().padStart(18, '0').replace(/0+$/, '');
    return i + (f ? '.' + f : '');
  }
  function rpc(net) { var n = NETS[net || state.network]; if (!n) throw new Error('Unknown network: ' + net); return n.rpc; }
  function getJSON(url) { return fetch(url).then(function (r) { return r.json(); }); }
  function postJSON(url, b) { return fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(function (r) { return r.json(); }); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  // keccak-256 (for function selectors). Small and dependency-free.
  var RC = [1n, 0x8082n, 0x800000000000808an, 0x8000000080008000n, 0x808bn, 0x80000001n, 0x8000000080008081n, 0x8000000000008009n, 0x8an, 0x88n, 0x80008009n, 0x8000000an, 0x8000808bn, 0x800000000000008bn, 0x8000000000008089n, 0x8000000000008003n, 0x8000000000008002n, 0x8000000000000080n, 0x800an, 0x800000008000000an, 0x8000000080008081n, 0x8000000000008080n, 0x80000001n, 0x8000000080008008n];
  var ROT = [0, 1, 62, 28, 27, 36, 44, 6, 55, 20, 3, 10, 43, 25, 39, 41, 45, 15, 21, 8, 18, 2, 61, 56, 14];
  var M = (1n << 64n) - 1n;
  function rotl(x, n) { n = BigInt(n); return n === 0n ? x : ((x << n) | (x >> (64n - n))) & M; }
  function keccakF(s) {
    for (var r = 0; r < 24; r++) {
      var C = [], D = [], x, y;
      for (x = 0; x < 5; x++) C[x] = s[x] ^ s[x + 5] ^ s[x + 10] ^ s[x + 15] ^ s[x + 20];
      for (x = 0; x < 5; x++) D[x] = C[(x + 4) % 5] ^ rotl(C[(x + 1) % 5], 1);
      for (x = 0; x < 25; x++) s[x] ^= D[x % 5];
      var B = [];
      for (x = 0; x < 5; x++) for (y = 0; y < 5; y++) B[y + 5 * ((2 * x + 3 * y) % 5)] = rotl(s[x + 5 * y], ROT[x + 5 * y]);
      for (x = 0; x < 5; x++) for (y = 0; y < 5; y++) s[x + 5 * y] = B[x + 5 * y] ^ ((~B[(x + 1) % 5 + 5 * y] & M) & B[(x + 2) % 5 + 5 * y]);
      s[0] ^= RC[r];
    }
  }
  function keccak256(bytes) {
    var rate = 136, s = new Array(25).fill(0n), p = Array.from(bytes);
    p.push(1); while (p.length % rate) p.push(0); p[p.length - 1] |= 0x80;
    for (var o = 0; o < p.length; o += rate) {
      for (var i = 0; i < rate / 8; i++) { var w = 0n; for (var b = 7; b >= 0; b--) w = (w << 8n) | BigInt(p[o + i * 8 + b]); s[i] ^= w; }
      keccakF(s);
    }
    var out = ''; for (var j = 0; j < 4; j++) for (var k = 0; k < 8; k++) out += Number((s[j] >> BigInt(8 * k)) & 0xffn).toString(16).padStart(2, '0');
    return out;
  }
  // ABI helpers for simple calls. Values: numbers/bigints, '0x..' addresses or bytes32, booleans.
  function word(v) {
    if (typeof v === 'boolean') v = v ? 1 : 0;
    if (typeof v === 'string' && /^0x[0-9a-fA-F]*$/.test(v)) return v.slice(2).toLowerCase().padStart(64, '0');
    var n = BigInt(v); if (n < 0n) n = (1n << 256n) + n; return n.toString(16).padStart(64, '0');
  }
  function fn(sig) {
    var args = Array.prototype.slice.call(arguments, 1);
    return '0x' + keccak256(new TextEncoder().encode(sig)).slice(0, 8) + args.map(word).join('');
  }
  function decodeUint(ret) { return BigInt(ret && ret !== '0x' ? ret.slice(0, 66) : 0); }
  function decodeAddress(ret) { return '0x' + String(ret || '').slice(26, 66); }

  // ---------- the popup ----------
  var seq = 0;
  function popup(req) {
    var w = window.open(ORIGIN + '/connect/', 'prism-connect-' + Date.now() + '-' + seq, 'width=440,height=720');
    if (!w) return Promise.reject(new Error('The PRISM popup was blocked. Allow popups for this site and try again.'));
    var id = 'r' + Date.now() + '-' + (++seq);
    return new Promise(function (resolve, reject) {
      var sent = false, done = false;
      function finish(err, val) { if (done) return; done = true; window.removeEventListener('message', onMsg); clearInterval(timer); err ? reject(err) : resolve(val); }
      function onMsg(e) {
        if (e.origin !== ORIGIN || e.source !== w || !e.data || e.data.prism !== 1) return;
        if (e.data.type === 'ready' && !sent) { sent = true; w.postMessage(Object.assign({ prism: 1, id: id }, req), ORIGIN); return; }
        if (e.data.id !== id) return;
        if (e.data.type === 'result') e.data.ok ? finish(null, e.data) : finish(new Error(e.data.error || 'Rejected in the PRISM wallet.'));
      }
      window.addEventListener('message', onMsg);
      var timer = setInterval(function () { if (w.closed) finish(new Error('The PRISM popup was closed.')); }, 500);
    });
  }

  // ---------- public API ----------
  function connect(opts) {
    opts = opts || {};
    var net = opts.network || state.network;
    return popup({ type: 'connect', network: net }).then(function (r) {
      state.address = r.address; state.network = net;
      listeners.forEach(function (f) { try { f(state.address); } catch (e) {} });
      return { address: r.address, network: net };
    });
  }
  function need() { if (!state.address) throw new Error('Connect a PRISM wallet first.'); }
  function waitTx(hash, net, timeoutMs) {
    var end = Date.now() + (timeoutMs || 60000);
    return (function loop() {
      return getJSON(rpc(net) + '/tx/' + hash).then(function (r) {
        if (r && r.tx) return r.tx;
        if (Date.now() > end) throw new Error('Not in a block yet: ' + hash);
        return sleep(1500).then(loop);
      }, function () { return sleep(1500).then(loop); });
    })();
  }
  // Ask the wallet to sign and send one transaction, then wait for its block.
  function send(tx) {
    try { need(); } catch (e) { return Promise.reject(e); }
    var t = {
      to: String(tx.to || '').toLowerCase(),
      amount: toUnits(tx.amount || '0').toString(),
      memo: tx.memo || '',
      fee: tx.fee != null ? toUnits(tx.fee).toString() : null
    };
    if (tx.data !== undefined) { t.data = typeof tx.data === 'string' ? tx.data : JSON.stringify(tx.data); t.gas = tx.gas || 0; }
    if (t.fee == null) t.fee = t.gas ? (BigInt(t.gas) * GAS_PRICE > toUnits('0.001') ? BigInt(t.gas) * GAS_PRICE : toUnits('0.001')).toString() : toUnits('0.001').toString();
    var net = state.network;
    return popup({ type: 'sign', network: net, address: state.address, tx: t, label: tx.label || '' }).then(function (r) {
      return waitTx(r.hash, net).then(function (done) { return { hash: r.hash, height: done.height, result: done.result || null, tx: done }; });
    });
  }
  var api = {
    version: 1,
    CREATE: CREATE, MODULES: MODULES,
    get address() { return state.address; },
    get network() { return state.network; },
    onConnect: function (f) { listeners.push(f); },
    connect: connect,
    disconnect: function () { state.address = null; listeners.forEach(function (f) { try { f(null); } catch (e) {} }); },
    // PRISM
    sendPrism: function (o) { return send({ to: o.to, amount: o.amount, memo: o.memo }); },
    balance: function (addr, net) { return getJSON(rpc(net) + '/account/' + String(addr || state.address).toLowerCase()).then(function (a) { return a.balance; }); },
    // Built-in modules (no contract code needed)
    createToken: function (o) {
      return send({ to: MODULES.token, data: { op: 'create', symbol: o.symbol, name: o.name, decimals: Number(o.decimals == null ? 18 : o.decimals), supply: String(o.supply) }, fee: '0.1', label: 'Create token ' + o.symbol })
        .then(function (r) { if (!r.result || !r.result.token) throw new Error((r.result && r.result.error) || 'Token not created.'); r.token = r.result.token; return r; });
    },
    sendToken: function (o) { return send({ to: MODULES.token, data: { op: 'transfer', token: o.token, to: String(o.to).toLowerCase(), amount: String(o.amount) }, label: 'Send token' }); },
    tokenBalance: function (token, addr, net) { return getJSON(rpc(net) + '/token/' + token + '/' + String(addr || state.address).toLowerCase()).then(function (r) { return r.balance; }); },
    createEscrow: function (o) {
      var d = { op: 'open', payee: String(o.payee).toLowerCase(), expires: Number(o.expires) };
      if (o.arbiter) d.arbiter = String(o.arbiter).toLowerCase();
      return send({ to: MODULES.escrow, amount: o.amount, data: d, fee: '0.1', label: 'Open escrow' }).then(function (r) { r.escrow = r.result && r.result.escrow; return r; });
    },
    releaseEscrow: function (id) { return send({ to: MODULES.escrow, data: { op: 'release', id: id }, label: 'Release escrow' }); },
    refundEscrow: function (id) { return send({ to: MODULES.escrow, data: { op: 'refund', id: id }, label: 'Refund escrow' }); },
    createMultisig: function (o) {
      return send({ to: MODULES.multisig, data: { op: 'create', owners: o.owners.map(function (a) { return String(a).toLowerCase(); }), need: Number(o.need) }, fee: '0.1', label: 'Create multi-sig' })
        .then(function (r) { r.account = r.result && r.result.account; return r; });
    },
    proposeMultisig: function (o) {
      var d = { op: 'propose', account: String(o.account).toLowerCase(), to: String(o.to).toLowerCase(), amount: toUnits(o.amount).toString() };
      if (o.token) { d.token = o.token; d.amount = String(o.amount); }
      return send({ to: MODULES.multisig, data: d, label: 'Propose payment' }).then(function (r) { r.proposal = r.result && r.result.proposal; return r; });
    },
    approveMultisig: function (id) { return send({ to: MODULES.multisig, data: { op: 'approve', id: id }, label: 'Approve payment' }); },
    // Smart contracts (Solidity / EVM)
    deploy: function (o) {
      return send({ to: CREATE, amount: o.amount || '0', data: o.bytecode + String(o.args || '').replace(/^0x/, ''), gas: o.gas || 3000000, label: 'Deploy contract' })
        .then(function (r) { if (!r.result || r.result.status !== 'ok') throw new Error('Deploy failed: ' + ((r.result && (r.result.error || r.result.status)) || 'unknown')); r.contract = r.result.contract; return r; });
    },
    call: function (o) { return send({ to: o.to, amount: o.amount || '0', data: o.data, gas: o.gas || 1000000, label: o.label || 'Contract call' }); },
    read: function (o) {
      return postJSON(rpc(o.network) + '/call', { to: o.to, data: o.data, from: o.from || state.address || undefined }).then(function (r) { if (!r.ok) throw new Error(r.error || 'Call reverted.'); return r.ret; });
    },
    // Helpers
    send: send, waitTx: waitTx, fn: fn, word: word, keccak256: function (s) { return '0x' + keccak256(typeof s === 'string' ? new TextEncoder().encode(s) : s); },
    decodeUint: decodeUint, decodeAddress: decodeAddress, toUnits: toUnits, fromUnits: fromUnits, networks: NETS
  };
  window.PrismConnect = api;
})();
