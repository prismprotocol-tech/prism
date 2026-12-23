// PRISM Builder Kit: a small client for PRISM Chain and PRISM Compute.
// Read calls need nothing. Sending PRISM needs @noble/post-quantum, @noble/hashes and @scure/bip39.
export const MAINNET = 'https://rpc-mainnet.prismprotocol.tech';
export const TESTNET = 'https://rpc-testnet.prismprotocol.tech';
export const COMPUTE = 'https://api.prismprotocol.tech/compute';
const UNIT = 10n ** 18n;

export function toUnits(s) {
  const m = /^(\d{1,12})(?:\.(\d{1,18}))?$/.exec(String(s).trim()); if (!m) throw new Error('Bad amount.');
  return BigInt(m[1]) * UNIT + BigInt((m[2] || '').padEnd(18, '0') || '0');
}
export function fromUnits(v) { v = BigInt(v); const i = v / UNIT, f = (v % UNIT).toString().padStart(18, '0').replace(/0+$/, ''); return i + (f ? '.' + f : ''); }

async function get(url) {
  const r = await fetch(url); const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error || `HTTP ${r.status}`); return j;
}

export class PrismChain {
  constructor(rpc = MAINNET) { this.rpc = rpc.replace(/\/$/, ''); }
  status() { return get(`${this.rpc}/status`); }
  account(addr) { return get(`${this.rpc}/account/${String(addr).toLowerCase()}`); }
  tx(hash) { return get(`${this.rpc}/tx/${hash}`); }
  blocks(limit = 20) { return get(`${this.rpc}/blocks?limit=${limit}`); }
  // Find a payment to `to` carrying `memo` (e.g. an order id) of at least `amount` PRISM.
  async findPayment({ to, memo, amount }) {
    const min = toUnits(amount), a = await this.account(to);
    const t = a.txs.find(x => x.too === a.addr && x.memo === memo && BigInt(x.amount) >= min);
    return t ? { hash: t.hash, from: t.frm, amount: fromUnits(t.amount), height: t.height, time: t.time } : null;
  }
  // Wait until that payment lands in a final block. Blocks are final once made (3 of 4 validators).
  async waitForPayment({ to, memo, amount, timeoutMs = 10 * 60e3, everyMs = 5000 }) {
    const end = Date.now() + timeoutMs;
    while (Date.now() < end) {
      const p = await this.findPayment({ to, memo, amount }); if (p) return p;
      await new Promise(r => setTimeout(r, everyMs));
    }
    return null;
  }
  // Sign and send PRISM. `keys` comes from keysFromWords() in ./sign.mjs.
  async send({ keys, to, amount, memo = '', fee = '0.001' }) {
    const { makeTx } = await import('./sign.mjs');
    const st = await this.status(), me = await this.account(keys.addr);
    const t = makeTx({ chain: st.chain, keys, to, amount: toUnits(amount), fee: toUnits(fee), nonce: me.nonce, memo });
    const r = await fetch(`${this.rpc}/tx`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(t) });
    const j = await r.json(); if (j.error) throw new Error(j.error); return j.hash;
  }
}

export class PrismCompute {
  constructor(base = COMPUTE) { this.base = base.replace(/\/$/, ''); }
  status() { return get(`${this.base}/status`); }
  job(id) { return get(`${this.base}/job/${Number(id)}`); }
}
