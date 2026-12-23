// PRISM Chain: shared primitives. Accounts, transactions, blocks and votes are all signed with ML-DSA-44 (FIPS 204).
import { ml_dsa44 } from '@noble/post-quantum/ml-dsa.js';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { generateMnemonic, mnemonicToEntropy, validateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';

export const DECIMALS = 18n, UNIT = 10n ** DECIMALS;
export const te = new TextEncoder();
export const hex = b => '0x' + Buffer.from(b).toString('hex');
export const unhex = h => { if (typeof h !== 'string' || !/^0x([0-9a-f]{2})*$/i.test(h)) throw new Error('bad hex'); return new Uint8Array(Buffer.from(h.slice(2), 'hex')); };
export const H = b => hex(keccak_256(typeof b === 'string' ? te.encode(b) : b));

// ---------- keys ----------
export function newWords() { return generateMnemonic(wordlist, 256); } // 24 words
export function keysFromWords(words) {
  const w = String(words).trim().toLowerCase().split(/\s+/).join(' ');
  if (!validateMnemonic(w, wordlist)) throw new Error('Not a valid 24 word phrase.');
  const k = ml_dsa44.keygen(mnemonicToEntropy(w, wordlist));
  return { sk: k.secretKey, pk: k.publicKey, addr: addrOf(k.publicKey) };
}
export function keysFromSeed(seed32) { const k = ml_dsa44.keygen(seed32); return { sk: k.secretKey, pk: k.publicKey, addr: addrOf(k.publicKey) }; }
export const addrOf = pk => '0x' + Buffer.from(keccak_256(pk)).subarray(12).toString('hex');
export const isAddr = a => typeof a === 'string' && /^0x[0-9a-f]{40}$/.test(a);
export const sign = (msg, sk) => ml_dsa44.sign(typeof msg === 'string' ? te.encode(msg) : msg, sk);
export function verify(sig, msg, pk) { try { return ml_dsa44.verify(sig, typeof msg === 'string' ? te.encode(msg) : msg, pk); } catch { return false; } }

// ---------- amounts ----------
export function parseAmt(s) {
  const m = /^(\d{1,12})(?:\.(\d{1,18}))?$/.exec(String(s).trim()); if (!m) throw new Error('Bad amount.');
  return BigInt(m[1]) * UNIT + BigInt((m[2] || '').padEnd(18, '0') || '0');
}
export function fmtAmt(v) { v = BigInt(v); const i = v / UNIT, f = (v % UNIT).toString().padStart(18, '0').replace(/0+$/, ''); return i.toString() + (f ? '.' + f : ''); }

// ---------- transactions ----------
// The signed bytes are a fixed-order string, so every node hashes the same thing.
// v1: a plain transfer. v2 adds `data` (a module call as JSON, or contract code/input as hex) and `gas`.
export function txBody(t) {
  const base = [t.chain, t.from, t.to, BigInt(t.amount).toString(), BigInt(t.fee).toString(), String(t.nonce), t.memo || ''];
  if (t.v === 2) return ['PRISM Chain tx v2', ...base, t.data, String(t.gas || 0)].join('|');
  return ['PRISM Chain tx v1', ...base].join('|');
}
export function makeTx({ chain, keys, to, amount, fee, nonce, memo = '', data, gas }) {
  const t = { chain, from: keys.addr, to: to.toLowerCase(), amount: BigInt(amount).toString(), fee: BigInt(fee).toString(), nonce, memo, pk: hex(keys.pk) };
  if (data !== undefined) { t.v = 2; t.data = typeof data === 'string' ? data : JSON.stringify(data); t.gas = gas || 0; }
  t.sig = hex(sign(txBody(t), keys.sk)); t.hash = txHash(t); return t;
}
export const txHash = t => H(txBody(t) + '|' + t.sig);
// Stateless checks: shape, key matches sender, signature.
export function checkTx(t, chain) {
  if (!t || typeof t !== 'object') throw new Error('No transaction.');
  if (t.chain !== chain) throw new Error('Wrong chain.');
  if (!isAddr(t.from) || !isAddr(t.to)) throw new Error('Bad address.');
  if (!/^\d{1,40}$/.test(t.amount) || !/^\d{1,40}$/.test(t.fee)) throw new Error('Bad amount.');
  if (!Number.isSafeInteger(t.nonce) || t.nonce < 0) throw new Error('Bad nonce.');
  if (typeof t.memo !== 'string' || t.memo.length > 140) throw new Error('Memo too long.');
  if (t.v !== undefined) {
    if (t.v !== 2) throw new Error('Unknown transaction version.');
    if (typeof t.data !== 'string' || t.data.length > 100000) throw new Error('Bad data.');
    if (!Number.isSafeInteger(t.gas) || t.gas < 0 || t.gas > 30000000) throw new Error('Bad gas.');
  } else if (t.data !== undefined || t.gas !== undefined) throw new Error('Data needs a v2 transaction.');
  const pk = unhex(t.pk); if (pk.length !== 1312) throw new Error('Bad public key.');
  if (addrOf(pk) !== t.from) throw new Error('Key does not match sender.');
  const sig = unhex(t.sig); if (sig.length !== 2420) throw new Error('Bad signature length.');
  if (!verify(sig, txBody(t), pk)) throw new Error('Signature check failed.');
  if (t.hash !== txHash(t)) throw new Error('Bad hash.');
  return true;
}

// ---------- blocks and votes ----------
// Bridge mints are part of the header only when a block has them, so older block hashes stay the same.
export const mintRoot = ms => H(ms.map(m => [m.id, m.to, m.amount, m.src].join(':')).join(','));
export function blockHeader(b) { const h = ['PRISM Chain block v1', b.chain, b.height, b.round, b.prev, b.time, b.proposer, b.txRoot]; if (b.mints && b.mints.length) h.push('mints:' + mintRoot(b.mints)); return h.join('|'); }
export const txRoot = txs => H(txs.map(t => t.hash).join(','));
export const blockHash = b => H(blockHeader(b));
export const voteMsg = (chain, height, hash) => `PRISM Chain vote v1|${chain}|${height}|${hash}`;
// v2 consensus (two steps, per round): prevote, then precommit. A block is final with 3 of 4 precommits in one round.
export const proposalMsg = (chain, height, round, hash, polRound) => `PRISM Chain proposal v2|${chain}|${height}|${round}|${hash}|${polRound}`;
export const prevoteMsg = (chain, height, round, hash) => `PRISM Chain prevote v2|${chain}|${height}|${round}|${hash}`;
export const precommitMsg = (chain, height, round, hash) => `PRISM Chain precommit v2|${chain}|${height}|${round}|${hash}`;
export const quorum = n => Math.floor((2 * n) / 3) + 1; // 3 of 4

// ---------- bridge ----------
// The 32-byte digest PrismBridge.release checks: keccak256(abi.encode(DOMAIN, chainid, bridge, to, amount, exitId)).
const word = x => { const v = typeof x === 'bigint' ? x : BigInt(x); return v.toString(16).padStart(64, '0'); };
export function exitDigest(evmChainId, contract, to, amount, exitId) {
  const enc = [H('PRISM_BRIDGE_V1'), BigInt(evmChainId), BigInt(contract), BigInt(to), BigInt(amount), BigInt(exitId)].map(word).join('');
  return hex(keccak_256(Buffer.from(enc, 'hex')));
}
export const isEvmAddr = a => typeof a === 'string' && /^0x[0-9a-fA-F]{40}$/.test(a) && !/^0x0{40}$/.test(a);
