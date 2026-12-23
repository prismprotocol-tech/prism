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

  // ---- testnet faucet: 10 test PRISM, once per address per day ----
  async faucet(addr) { return post(`${this.rpc}/faucet`, { addr }); }

  // ---- low level: sign and send a v2 call (modules and contracts), then wait for its block ----
  async submit({ keys, to, amount = '0', data, gas = 0, fee = '0.001' }) {
    const { makeTx } = await import('./sign.mjs');
    const st = await this.status(), me = await this.account(keys.addr);
    const t = makeTx({ chain: st.chain, keys, to, amount: toUnits(amount), fee: toUnits(fee), nonce: me.nonce, data, gas });
    return (await post(`${this.rpc}/tx`, t)).hash;
  }
  async waitTx(hash, timeoutMs = 60e3) {
    const end = Date.now() + timeoutMs;
    while (Date.now() < end) { const r = await fetch(`${this.rpc}/tx/${hash}`).then(x => x.json()).catch(() => ({})); if (r.tx) return r.tx; await new Promise(r => setTimeout(r, 2000)); }
    throw new Error('Not in a block yet: ' + hash);
  }

  // ---- built-in modules ----
  async createToken({ keys, symbol, name, decimals = 18, supply }) {
    const tx = await this.waitTx(await this.submit({ keys, to: MODULES.token, data: { op: 'create', symbol, name, decimals, supply: String(supply) }, fee: '0.1' }));
    if (!tx.result?.token) throw new Error(tx.result?.error || 'Token not created'); return { token: tx.result.token, hash: tx.hash, height: tx.height };
  }
  async sendToken({ keys, token, to, amount }) { return this.waitTx(await this.submit({ keys, to: MODULES.token, data: { op: 'transfer', token, to, amount: String(amount) } })); }
  token(id, addr) { return get(`${this.rpc}/token/${id}${addr ? '/' + String(addr).toLowerCase() : ''}`); }

  // ---- smart contracts (Solidity / EVM) ----
  // Gas price is fixed: 1,000,000 gas = 0.01 PRISM. You pay for gas used; the rest comes back.
  async deploy({ keys, bytecode, args = '', gas = 3_000_000, amount = '0' }) {
    const tx = await this.waitTx(await this.submit({ keys, to: CREATE, amount, data: bytecode + args.replace(/^0x/, ''), gas, fee: gasFee(gas) }));
    if (tx.result?.status !== 'ok') throw new Error('Deploy failed: ' + (tx.result?.error || tx.result?.status));
    return { contract: tx.result.contract, hash: tx.hash, height: tx.height, gasUsed: tx.result.gasUsed, fee: tx.result.fee };
  }
  async call({ keys, to, data, gas = 1_000_000, amount = '0' }) {
    const tx = await this.waitTx(await this.submit({ keys, to, amount, data, gas, fee: gasFee(gas) }));
    return { status: tx.result?.status, hash: tx.hash, height: tx.height, gasUsed: tx.result?.gasUsed, fee: tx.result?.fee, logs: tx.result?.logs || [], error: tx.result?.error };
  }
  // Read a contract without a transaction (free).
  async read({ to, data, from }) { const r = await post(`${this.rpc}/call`, { to, data, from }); if (!r.ok) throw new Error(r.error || 'call reverted'); return r.ret; }
  code(addr) { return get(`${this.rpc}/code/${String(addr).toLowerCase()}`); }
}

export const CREATE = '0x0000000000000000000000000000000000000000';
export const MODULES = { token: '0x00000000000000000000000000000000000070ce', escrow: '0x00000000000000000000000000000000000e5c40', multisig: '0x0000000000000000000000000000000000005160' };
const gasFee = gas => fromUnits(BigInt(gas) * 10n ** 10n);
async function post(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(j.error || `HTTP ${r.status}`); return j;
}
// Minimal ABI helpers for simple calls: fn('transfer(address,uint256)', to, 100n)
export async function fn(sig, ...args) {
  const { keccak_256 } = await import('@noble/hashes/sha3.js');
  const sel = Buffer.from(keccak_256(new TextEncoder().encode(sig))).toString('hex').slice(0, 8);
  return '0x' + sel + args.map(word).join('');
}
export function word(v) { return (typeof v === 'string' && v.startsWith('0x') ? v.slice(2) : BigInt(v).toString(16)).padStart(64, '0'); }

export class PrismCompute {
  constructor(base = COMPUTE) { this.base = base.replace(/\/$/, ''); }
  status() { return get(`${this.base}/status`); }
  job(id) { return get(`${this.base}/job/${Number(id)}`); }
}
