// Runs the bridge against a local EVM with real ML-DSA-44 signatures (4 validator keys, 3 needed).
import { createEVM } from '@ethereumjs/evm';
import { Address, hexToBytes, bytesToHex, Account } from '@ethereumjs/util';
import { ml_dsa44 } from '@noble/post-quantum/ml-dsa.js';
import { Interface, keccak256, AbiCoder } from 'ethers';
import { randomBytes } from 'node:crypto'; import fs from 'node:fs';
const B = JSON.parse(fs.readFileSync(new URL('./build.json', import.meta.url)));
const BR = new Interface(B.PrismBridge.abi), T = new Interface(B.TestToken.abi);
const evm = await createEVM({}); const sm = evm.stateManager;
const A = h => new Address(hexToBytes(h));
const owner = A('0x'+'aa'.repeat(20)), user = A('0x'+'bb'.repeat(20)), attacker = A('0x'+'cc'.repeat(20));
for (const a of [owner, user, attacker]) await sm.putAccount(a, new Account(0n, 10n**21n));
let NOW = 1_800_000_000n;
const call = (from, to, data) => evm.runCall({ caller: from, to, data: hexToBytes(data), gasLimit: 60_000_000n, block: { header: { timestamp: NOW, number: 1n, getBlobGasPrice(){return 0n}, baseFeePerGas: 0n } } });
const deploy = async (from, bc, args='0x') => { const r = await evm.runCall({ caller: from, data: hexToBytes('0x'+bc+args.slice(2)), gasLimit: 60_000_000n }); if (r.execResult.exceptionError) throw new Error('deploy failed '+bytesToHex(r.execResult.returnValue)); return { addr: r.createdAddress, gas: r.execResult.executionGasUsed }; };
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ✓', m) } else { fail++; console.log('  ✗ FAIL', m) } };
const err = r => { if (!r.execResult.exceptionError) return 'OK'; const d = bytesToHex(r.execResult.returnValue); try { return BR.parseError(d)?.name || d } catch { return 'revert '+d.slice(0,10) } };
const E18 = 10n**18n;

// 4 validator keys + 1 outsider
const V = [0,1,2,3].map(() => ml_dsa44.keygen(randomBytes(32))); const OUT = ml_dsa44.keygen(randomBytes(32));
const pkh = k => bytesToHex(k.publicKey);
const tok = await deploy(user, B.TestToken.bytecode); const TA = tok.addr.toString();
const ctor = (t, keys, minL, lockL, relL) => AbiCoder.defaultAbiCoder().encode(['address','bytes32[4]','uint256','uint256','uint256'], [t, keys, minL, lockL, relL]);
const KH = V.map(k => keccak256(pkh(k)));
const br = await deploy(owner, B.PrismBridge.bytecode, ctor(TA, KH, E18, 1000n*E18, 500n*E18)); const BA = br.addr;
console.log('deploy gas', br.gas, 'runtime bytes', B.PrismBridge.runtimeSize);
const rd = async (fn, args=[], at=BA) => BR.decodeFunctionResult(fn, bytesToHex((await call(owner, at, BR.encodeFunctionData(fn, args))).execResult.returnValue));
const tbal = async a => T.decodeFunctionResult('balanceOf', bytesToHex((await call(owner, tok.addr, T.encodeFunctionData('balanceOf', [a.toString()]))).execResult.returnValue))[0];
const tx = (from, fn, args, at=BA) => call(from, at, BR.encodeFunctionData(fn, args));
const ttx = (from, fn, args) => call(from, tok.addr, T.encodeFunctionData(fn, args));

console.log('Constructor checks');
for (const [m, keys] of [['zero key', [KH[0],KH[1],KH[2],'0x'+'00'.repeat(32)]], ['duplicate key', [KH[0],KH[1],KH[1],KH[3]]]]) {
  let threw = false; try { await deploy(owner, B.PrismBridge.bytecode, ctor(TA, keys, E18, 1n, 1n)); } catch { threw = true; } ok(threw, 'deploy rejects '+m);
}
ok(!BR.fragments.some(f => f.type==='function' && /withdraw|sweep|rescue|transferOut|setKey|upgrade/i.test(f.name)), 'no owner withdraw, key change or upgrade function exists');

console.log('Lock (in)');
const prismTo = '0x'+'12'.repeat(20);
let r = await tx(user, 'lock', [10n*E18, prismTo]); ok(err(r) !== 'OK', 'lock without approval fails ('+err(r)+')');
await ttx(user, 'approve', [BA.toString(), 10n*E18]);
r = await tx(user, 'lock', [10n*E18, prismTo]); ok(err(r) === 'OK', 'lock 10 with exact approval works (gas '+r.execResult.executionGasUsed+')');
const lg = r.execResult.logs.map(l => { try { return BR.parseLog({ topics: l[1].map(bytesToHex), data: bytesToHex(l[2]) }) } catch { return null } }).find(Boolean);
ok(lg?.name==='Locked' && lg.args.id===0n && lg.args.prismTo.toLowerCase()===prismTo && lg.args.amount===10n*E18 && lg.args.from.toLowerCase()===user.toString(), 'Locked event: id 0, sender, PRISM address, amount');
ok(await tbal(BA) === 10n*E18, 'bridge holds 10');
ok((await ttx(user,'allowance',[user.toString(),BA.toString()])) && (T.decodeFunctionResult('allowance', bytesToHex((await ttx(user,'allowance',[user.toString(),BA.toString()])).execResult.returnValue))[0]===0n), 'approval used up exactly (0 left)');
await ttx(user, 'approve', [BA.toString(), 5000n*E18]);
r = await tx(user, 'lock', [E18/2n, prismTo]); ok(err(r)==='TooSmall', 'lock below minimum fails');
r = await tx(user, 'lock', [2n*E18, '0x'+'00'.repeat(20)]); ok(err(r)==='ZeroAddress', 'lock to zero PRISM address fails');
r = await tx(user, 'lock', [991n*E18, prismTo]); ok(err(r)==='OverLimit', 'lock over 24h in-limit fails');
r = await tx(user, 'lock', [990n*E18, prismTo]); ok(err(r)==='OK', 'lock up to the limit works');
ok((await rd('lockCount'))[0]===2n, 'lock ids count up (2)');

console.log('Release (out)');
const exit1 = keccak256('0x01'), to = '0x000000000000000000000000000000000000dEaD';
const dig = async (t, a, e, at=BA) => (await rd('digest', [t, a, e], at))[0];
const sg = (k, d) => bytesToHex(ml_dsa44.sign(hexToBytes(d), k.secretKey));
let d = await dig(to, 100n*E18, exit1);
const S = V.map(k => sg(k, d)), P = V.map(pkh);
r = await tx(attacker, 'release', [to, 100n*E18, exit1, [0,1], [P[0],P[1]], [S[0],S[1]]]); ok(err(r)==='BadSigners', 'only 2 signatures fails');
r = await tx(attacker, 'release', [to, 100n*E18, exit1, [0,0,1], [P[0],P[0],P[1]], [S[0],S[0],S[1]]]); ok(err(r)==='BadSigners', 'same validator twice fails');
r = await tx(attacker, 'release', [to, 100n*E18, exit1, [1,0,2], [P[1],P[0],P[2]], [S[1],S[0],S[2]]]); ok(err(r)==='BadSigners', 'unsorted indexes fail');
r = await tx(attacker, 'release', [to, 100n*E18, exit1, [0,1,4], [P[0],P[1],P[2]], [S[0],S[1],S[2]]]); ok(err(r)==='BadSigners', 'index 4 fails');
const so = sg(OUT, d);
r = await tx(attacker, 'release', [to, 100n*E18, exit1, [0,1,2], [P[0],P[1],pkh(OUT)], [S[0],S[1],so]]); ok(err(r)==='BadKey', 'outsider key in place of validator 2 fails');
r = await tx(attacker, 'release', [to, 100n*E18, exit1, [0,1,2], [P[0],P[1],P[3]], [S[0],S[1],S[3]]]); ok(err(r)==='BadKey', 'validator 3 key claimed as index 2 fails');
r = await tx(attacker, 'release', [to, 101n*E18, exit1, [0,1,2], [P[0],P[1],P[2]], [S[0],S[1],S[2]]]); ok(err(r)==='BadSignature', 'changed amount fails');
r = await tx(attacker, 'release', [attacker.toString(), 100n*E18, exit1, [0,1,2], [P[0],P[1],P[2]], [S[0],S[1],S[2]]]); ok(err(r)==='BadSignature', 'changed recipient fails');
r = await tx(attacker, 'release', [to, 100n*E18, keccak256('0x02'), [0,1,2], [P[0],P[1],P[2]], [S[0],S[1],S[2]]]); ok(err(r)==='BadSignature', 'changed exit id fails');
const flip = S[2].slice(0,100) + (S[2][100]==='0'?'1':'0') + S[2].slice(101);
r = await tx(attacker, 'release', [to, 100n*E18, exit1, [0,1,2], [P[0],P[1],P[2]], [S[0],S[1],flip]]); ok(err(r)==='BadSignature', 'one flipped bit fails');
r = await tx(attacker, 'release', [to, 100n*E18, exit1, [0,1,2], [P[0],P[1],P[2]], [S[0],S[1],S[3]]]); ok(err(r)==='BadSignature', 'signature from another validator fails');
const before = await tbal(A(to));
r = await tx(attacker, 'release', [to, 100n*E18, exit1, [0,1,3], [P[0],P[1],P[3]], [S[0],S[1],S[3]]]); ok(err(r)==='OK', '3 of 4 valid signatures release 100 (gas '+r.execResult.executionGasUsed+')');
ok(await tbal(A(to)) - before === 100n*E18, 'recipient got exactly 100');
r = await tx(attacker, 'release', [to, 100n*E18, exit1, [1,2,3], [P[1],P[2],P[3]], [S[1],S[2],S[3]]]); ok(err(r)==='AlreadyReleased', 'same exit twice fails (replay)');
// signatures bound to this contract and chain
const br2 = await deploy(owner, B.PrismBridge.bytecode, ctor(TA, KH, E18, 1000n*E18, 500n*E18));
await ttx(user, 'transfer', [br2.addr.toString(), 200n*E18]);
const e2 = keccak256('0x03'); d = await dig(to, 50n*E18, e2); const S2 = V.map(k => sg(k, d));
r = await tx(attacker, 'release', [to, 50n*E18, e2, [0,1,2], [P[0],P[1],P[2]], [S2[0],S2[1],S2[2]]], br2.addr); ok(err(r)==='BadSignature', 'signatures for one bridge do not work on another');

console.log('Limits and pause');
const relx = async (amt, e) => { const dd = await dig(to, amt, e); const s = V.map(k => sg(k, dd)); return tx(attacker, 'release', [to, amt, e, [0,1,2], [P[0],P[1],P[2]], [s[0],s[1],s[2]]]); };
r = await relx(401n*E18, keccak256('0x04')); ok(err(r)==='OverLimit', 'release over 24h out-limit fails (100 used, 401 more)');
r = await relx(400n*E18, keccak256('0x05')); ok(err(r)==='OK', 'release up to the limit works');
ok((await rd('remaining'))[1]===0n, 'remaining out = 0');
NOW += 86400n; r = await relx(100n*E18, keccak256('0x04')); ok(err(r)==='OK', 'after 24 hours the limit resets');
r = await tx(attacker, 'setPaused', [true]); ok(err(r)==='NotOwner', 'stranger cannot pause');
r = await tx(attacker, 'setLimits', [1n, 10n**30n]); ok(err(r)==='NotOwner', 'stranger cannot change limits');
r = await tx(owner, 'setPaused', [true]); ok(err(r)==='OK', 'owner pauses');
r = await relx(E18, keccak256('0x06')); ok(err(r)==='IsPaused', 'release while paused fails');
r = await tx(user, 'lock', [2n*E18, prismTo]); ok(err(r)==='IsPaused', 'lock while paused fails');
r = await tx(owner, 'setPaused', [false]); r = await relx(E18, keccak256('0x06')); ok(err(r)==='OK', 'after unpause release works');
r = await tx(attacker, 'release', [ '0x'+'00'.repeat(20), E18, keccak256('0x07'), [0,1,2], [P[0],P[1],P[2]], [S[0],S[1],S[2]]]); ok(err(r)==='ZeroAddress', 'release to zero address fails');
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
