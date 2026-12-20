// Runs the vault against a local EVM with real ML-DSA-44 signatures from @noble/post-quantum.
import { createEVM } from '@ethereumjs/evm';
import { Address, hexToBytes, bytesToHex, Account } from '@ethereumjs/util';
import { ml_dsa44 } from '@noble/post-quantum/ml-dsa.js';
import { Interface, keccak256, AbiCoder, id, getAddress } from 'ethers';
import { randomBytes } from 'node:crypto'; import fs from 'node:fs';
const B = JSON.parse(fs.readFileSync(new URL('./build.json', import.meta.url)));
const V = new Interface(B.PQVault.abi), T = new Interface(B.TestToken.abi);
const evm = await createEVM({ allowUnlimitedContractSize: false });
const sm = evm.stateManager;
const owner = new Address(hexToBytes('0x'+'aa'.repeat(20))), attacker = new Address(hexToBytes('0x'+'bb'.repeat(20)));
const dead = '0x000000000000000000000000000000000000dEaD';
for (const a of [owner, attacker]) await sm.putAccount(a, new Account(0n, 10n**21n));
let NOW = 1_800_000_000n; const CHAIN = 46630n;
evm.common._chainParams = evm.common._chainParams; // keep
const call = async (from, to, data, value=0n) => { const r = await evm.runCall({ caller: from, to, data: hexToBytes(data), value, gasLimit: 30_000_000n, block: { header: { timestamp: NOW, number: 1n, getBlobGasPrice(){return 0n}, baseFeePerGas: 0n } } }); return r; };
const deploy = async (from, bytecode, args='0x') => { const r = await evm.runCall({ caller: from, data: hexToBytes('0x'+bytecode+args.slice(2)), gasLimit: 30_000_000n }); if (r.execResult.exceptionError) throw r.execResult.exceptionError; return { addr: r.createdAddress, gas: r.execResult.executionGasUsed }; };
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ✓', m) } else { fail++; console.log('  ✗ FAIL', m) } };
const errName = r => { const d = bytesToHex(r.execResult.returnValue); try { return V.parseError(d)?.name } catch { return r.execResult.exceptionError?.error || d } };

// keys
const seed = randomBytes(32); const k = ml_dsa44.keygen(seed); const pk = bytesToHex(k.publicKey);
const k2 = ml_dsa44.keygen(randomBytes(32));
const LIMIT = 10n**17n; // 0.1 ETH/day
const ctorArgs = AbiCoder.defaultAbiCoder().encode(['bytes32','uint256'], [keccak256(pk), LIMIT]);
const vault = await deploy(owner, B.PQVault.bytecode, ctorArgs); const VA = vault.addr.toString();
console.log('deploy gas', vault.gas);
// fund vault with 1 ETH
await sm.putAccount(vault.addr, new Account(0n, 10n**18n));
const chainId = (await call(owner, vault.addr, '0x')).execResult; // noop
const read = async (fn, args=[]) => V.decodeFunctionResult(fn, bytesToHex((await call(owner, vault.addr, V.encodeFunctionData(fn, args))).execResult.returnValue));
const nonce = async () => (await read('nonce'))[0];
const sign = async (op, token, to, amount, extra, deadline, key=k, n=null) => { const nn = n ?? await nonce(); const d = (await read('digest', [op, token, to, amount, extra, deadline, nn]))[0]; return bytesToHex(ml_dsa44.sign(hexToBytes(d), key.secretKey)); };
const Z = '0x'+'00'.repeat(32), ETH = '0x0000000000000000000000000000000000000000';
const bal = async a => (await sm.getAccount(a instanceof Address ? a : new Address(hexToBytes(a))))?.balance ?? 0n;

console.log('Withdraw ETH');
let dl = NOW + 300n; let amt = 5n*10n**16n;
let sig = await sign(1, ETH, dead, amt, Z, dl);
let r = await call(owner, vault.addr, V.encodeFunctionData('withdraw', [ETH, dead, amt, dl, pk, sig]));
ok(!r.execResult.exceptionError, 'valid withdraw 0.05 ETH succeeds (gas '+r.execResult.executionGasUsed+')');
ok(await bal(dead) === amt, 'burn address received exactly 0.05 ETH');
ok(await nonce() === 1n, 'nonce is now 1');
r = await call(owner, vault.addr, V.encodeFunctionData('withdraw', [ETH, dead, amt, dl, pk, sig]));
ok(errName(r) === 'BadSignature', 'replaying the same signature fails: '+errName(r));
sig = await sign(1, ETH, dead, amt, Z, dl);
r = await call(attacker, vault.addr, V.encodeFunctionData('withdraw', [ETH, dead, amt, dl, pk, sig]));
ok(errName(r) === 'NotOwner', 'valid vault signature but wrong wallet fails: '+errName(r));
r = await call(owner, vault.addr, V.encodeFunctionData('withdraw', [ETH, attacker.toString(), amt, dl, pk, sig]));
ok(errName(r) === 'BadSignature', 'changing the recipient after signing fails: '+errName(r));
r = await call(owner, vault.addr, V.encodeFunctionData('withdraw', [ETH, dead, amt+1n, dl, pk, sig]));
ok(errName(r) === 'BadSignature', 'changing the amount after signing fails: '+errName(r));
let s2 = await sign(1, ETH, dead, amt, Z, dl, k2);
r = await call(owner, vault.addr, V.encodeFunctionData('withdraw', [ETH, dead, amt, dl, bytesToHex(k2.publicKey), s2]));
ok(errName(r) === 'BadKey', 'a different vault key fails: '+errName(r));
const bad = hexToBytes(sig); bad[500] ^= 1;
r = await call(owner, vault.addr, V.encodeFunctionData('withdraw', [ETH, dead, amt, dl, pk, bytesToHex(bad)]));
ok(errName(r) === 'BadSignature', 'one flipped bit in the signature fails: '+errName(r));
r = await call(owner, vault.addr, V.encodeFunctionData('withdraw', [ETH, dead, amt, dl, pk, '0x1234']));
ok(errName(r) === 'BadSignature', 'malformed short signature fails cleanly: '+errName(r));
NOW += 301n; r = await call(owner, vault.addr, V.encodeFunctionData('withdraw', [ETH, dead, amt, dl, pk, sig]));
ok(errName(r) === 'Expired', 'signature past its deadline fails: '+errName(r));
dl = NOW + 300n; sig = await sign(1, ETH, dead, amt, Z, dl);
r = await call(owner, vault.addr, V.encodeFunctionData('withdraw', [ETH, dead, amt, dl, pk, sig]));
ok(!r.execResult.exceptionError, 'second 0.05 ETH succeeds (total 0.1 = limit)');
sig = await sign(1, ETH, dead, 1n, Z, dl);
r = await call(owner, vault.addr, V.encodeFunctionData('withdraw', [ETH, dead, 1n, dl, pk, sig]));
ok(errName(r) === 'OverLimit', '1 wei over the 24h limit fails: '+errName(r));
ok((await read('remaining', [ETH]))[0] === 0n, 'remaining() shows 0');
NOW += 86400n; dl = NOW + 300n; sig = await sign(1, ETH, dead, 1n, Z, dl);
r = await call(owner, vault.addr, V.encodeFunctionData('withdraw', [ETH, dead, 1n, dl, pk, sig]));
ok(!r.execResult.exceptionError, 'after 24h the limit resets');

console.log('Tokens');
const tok = await deploy(owner, B.TestToken.bytecode); const TA = getAddress(tok.addr.toString());
await call(owner, tok.addr, T.encodeFunctionData('transfer', [VA, 1000n]));
sig = await sign(1, TA, dead, 10n, Z, dl);
r = await call(owner, vault.addr, V.encodeFunctionData('withdraw', [TA, dead, 10n, dl, pk, sig]));
ok(errName(r) === 'OverLimit', 'token with no limit set is blocked: '+errName(r));
sig = await sign(2, TA, ETH, 500n, Z, dl);
r = await call(owner, vault.addr, V.encodeFunctionData('setLimit', [TA, 500n, dl, pk, sig]));
ok(!r.execResult.exceptionError, 'setLimit signed by vault key works');
sig = await sign(1, TA, dead, 10n, Z, dl);
r = await call(owner, vault.addr, V.encodeFunctionData('withdraw', [TA, dead, 10n, dl, pk, sig]));
ok(!r.execResult.exceptionError, 'token withdraw within limit works');
const tb = T.decodeFunctionResult('balanceOf', bytesToHex((await call(owner, tok.addr, T.encodeFunctionData('balanceOf', [dead]))).execResult.returnValue))[0];
ok(tb === 10n, 'burn address got exactly 10 token units');
sig = await sign(2, ETH, ETH, 10n**20n, Z, dl);
r = await call(attacker, vault.addr, V.encodeFunctionData('setLimit', [ETH, 10n**20n, dl, pk, sig]));
ok(errName(r) === 'NotOwner', 'attacker cannot raise the limit: '+errName(r));

console.log('Key rotation');
const pk2 = bytesToHex(k2.publicKey);
sig = await sign(3, ETH, ETH, 0n, keccak256(pk2), dl);
r = await call(owner, vault.addr, V.encodeFunctionData('rotateKey', [keccak256(pk2), dl, pk, sig]));
ok(!r.execResult.exceptionError, 'rotateKey signed by old key works');
sig = await sign(1, ETH, dead, 1n, Z, dl);
r = await call(owner, vault.addr, V.encodeFunctionData('withdraw', [ETH, dead, 1n, dl, pk, sig]));
ok(errName(r) === 'BadKey', 'old key no longer works: '+errName(r));
sig = await sign(1, ETH, dead, 1n, Z, dl, k2);
r = await call(owner, vault.addr, V.encodeFunctionData('withdraw', [ETH, dead, 1n, dl, pk2, sig]));
ok(!r.execResult.exceptionError, 'new key works');
console.log('Same key from 32-byte seed:', bytesToHex(ml_dsa44.keygen(seed).publicKey) === pk);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
