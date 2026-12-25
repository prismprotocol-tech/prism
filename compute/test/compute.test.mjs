import { createEVM } from '@ethereumjs/evm';
import { Address, hexToBytes, bytesToHex, Account } from '@ethereumjs/util';
import { Interface, AbiCoder } from 'ethers'; import fs from 'node:fs';
const B = JSON.parse(fs.readFileSync(new URL('./build.json', import.meta.url)));
const CR = new Interface(B.PrismCredit.abi), ES = new Interface(B.ComputeEscrow.abi), US = new Interface(B.TestUSD.abi);
const evm = await createEVM({}); const sm = evm.stateManager;
const A = h => new Address(hexToBytes(h));
const owner=A('0x'+'aa'.repeat(20)), user=A('0x'+'bb'.repeat(20)), bad=A('0x'+'cc'.repeat(20)), settler=A('0x'+'dd'.repeat(20)), treas=A('0x'+'ee'.repeat(20));
for (const a of [owner,user,bad,settler]) await sm.putAccount(a, new Account(0n, 10n**21n));
let NOW = 1_800_000_000n;
const run = (from,to,data)=>evm.runCall({caller:from,to,data:hexToBytes(data),gasLimit:30_000_000n,block:{header:{timestamp:NOW,number:1n,getBlobGasPrice(){return 0n},baseFeePerGas:0n}}});
const deploy = async (bc,args='0x')=>{const r=await evm.runCall({caller:owner,data:hexToBytes('0x'+bc+args.slice(2)),gasLimit:30_000_000n,block:{header:{timestamp:NOW,number:1n,getBlobGasPrice(){return 0n},baseFeePerGas:0n}}});if(r.execResult.exceptionError)throw new Error('deploy');return r.createdAddress};
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ✓',m)}else{fail++;console.log('  ✗ FAIL',m)}};
const errOf=(I,r)=>{if(!r.execResult.exceptionError)return 'OK';const d=bytesToHex(r.execResult.returnValue);try{return I.parseError(d)?.name||'revert'}catch{return 'revert'}};
const usd=await deploy(B.TestUSD.bytecode);
const cr=await deploy(B.PrismCredit.bytecode,AbiCoder.defaultAbiCoder().encode(['address','uint8','address'],[usd.toString(),6,treas.toString()]));
const es=await deploy(B.ComputeEscrow.bytecode,AbiCoder.defaultAbiCoder().encode(['address','address'],[cr.toString(),settler.toString()]));
const C=(f,fn,a,at,I)=>run(f,at,I.encodeFunctionData(fn,a));
const c=(f,fn,a=[])=>C(f,fn,a,cr,CR), e=(f,fn,a=[])=>C(f,fn,a,es,ES), u=(f,fn,a=[])=>C(f,fn,a,usd,US);
const rd=async(I,at,fn,a=[])=>I.decodeFunctionResult(fn,bytesToHex((await run(owner,at,I.encodeFunctionData(fn,a))).execResult.returnValue));
const bal=async a=>(await rd(CR,cr,'balanceOf',[a.toString()]))[0], ubal=async a=>(await rd(US,usd,'balanceOf',[a.toString()]))[0];
const job=async id=>await rd(ES,es,'jobs',[id]);
const E18=10n**18n, KEY='ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIExampleKeyForTests test';
const OWN=ES.fragments.filter(f=>f.type==='function'&&!f.constant&&f.stateMutability!=='view').map(f=>f.name);
ok(!CR.fragments.some(f=>f.type==='function'&&/mint|withdraw|owner|sweep|rescue/i.test(f.name)),'credit: no mint, withdraw or owner function');
ok(!OWN.some(n=>/withdraw|sweep|rescue|transferOut|upgrade/i.test(n)),'escrow: no withdraw, sweep or upgrade function');

console.log('Buy credits');
await u(user,'faucet');ok(await ubal(user)===50_000000n,'faucet gives 50 tUSD');
ok(errOf(CR,await c(user,'buy',[10_000000n,user.toString()]))!=='OK','buy without approval fails');
await u(user,'approve',[cr.toString(),10_000000n]);
ok(errOf(CR,await c(user,'buy',[10_000000n,user.toString()]))==='OK','buy 10 tUSD');
ok(await bal(user)===1000n*E18,'10 USD = 1000 credits (1 credit = $0.01)');
ok(await ubal(treas)===10_000000n&&await ubal(cr)===0n,'stablecoin goes straight to the treasury, credit contract holds none');
ok(errOf(CR,await c(user,'buy',[0n,user.toString()]))==='ZeroAmount','buy 0 rejected');

console.log('Listings');
ok(errOf(ES,await e(bad,'setListing',[0n,'RTX 4090',E18,true]))==='NotOwner','only owner sets listings');
await e(owner,'setListing',[0n,'RTX 4090 · 24 GB',E18,true]); // 1 credit per minute = $0.60/h
await e(owner,'setListing',[1n,'Old',E18,false]);
ok(errOf(ES,await e(user,'open',[1n,10n,KEY]))==='BadListing','inactive listing rejected');

console.log('Job 0: open, start, settle, stop, close');
await c(user,'approve',[es.toString(),120n*E18]);
ok(errOf(ES,await e(user,'open',[0n,120n,'short']))==='BadKey','too-short SSH key rejected');
ok(errOf(ES,await e(user,'open',[0n,120n,KEY]))==='OK','open 120 minutes');
ok(await bal(user)===880n*E18&&await bal(es)===120n*E18,'120 credits locked in escrow');
ok(errOf(ES,await e(bad,'start',[0n]))==='NotSettler','only settler starts');
ok(errOf(ES,await e(settler,'settle',[0n,1n]))==='BadState','cannot settle before start');
await e(settler,'start',[0n]);
NOW+=10n*60n+5n; // 10 min 5 s
ok(errOf(ES,await e(settler,'settle',[0n,12n]))==='OverTime','cannot bill more minutes than have passed');
ok(errOf(ES,await e(settler,'settle',[0n,11n]))==='OK','bill 11 started minutes');
ok((await job(0n)).used===11n*E18,'11 credits burned');
ok(errOf(ES,await e(settler,'settle',[0n,5n]))==='BadMinutes','running total cannot go down');
NOW+=60n*20n;
await e(user,'stop',[0n]);
NOW+=60n*60n; // settler late: clock must have stopped at stop()
ok(errOf(ES,await e(settler,'close',[0n,60n]))==='OverTime','after stop, cannot bill time past the stop');
ok(errOf(ES,await e(settler,'close',[0n,31n]))==='OK','close with 31 started minutes (30 min 5 s)');
ok(await bal(user)===880n*E18+89n*E18,'89 unused credits refunded');
ok(await bal(es)===0n,'escrow is empty');
ok(errOf(ES,await e(settler,'close',[0n,31n]))==='BadState','cannot close twice');

console.log('Job 1: never started -> renter cancels after 15 min');
await c(user,'approve',[es.toString(),60n*E18]);await e(user,'open',[0n,60n,KEY]);
ok(errOf(ES,await e(user,'cancelUnstarted',[1n]))==='TooEarly','cannot cancel before 15 minutes');
ok(errOf(ES,await e(bad,'cancelUnstarted',[1n]))==='NotRenter','others cannot cancel');
NOW+=15n*60n;const b1=await bal(user);
ok(errOf(ES,await e(user,'cancelUnstarted',[1n]))==='OK'&&await bal(user)===b1+60n*E18,'full refund');

console.log('Job 2: platform silent -> force close');
await c(user,'approve',[es.toString(),100n*E18]);await e(user,'open',[0n,100n,KEY]);await e(settler,'start',[2n]);
NOW+=600n;await e(settler,'settle',[2n,10n]);
await e(owner,'setPaused',[true]);
ok(errOf(ES,await e(user,'forceClose',[2n]))==='TooEarly','force close needs requestClose first');
await e(user,'requestClose',[2n]);NOW+=29n*60n;
ok(errOf(ES,await e(user,'forceClose',[2n]))==='TooEarly','not before 30 minutes');
NOW+=60n;const b2=await bal(user);
ok(errOf(ES,await e(user,'forceClose',[2n]))==='OK','force close works while paused');
ok(await bal(user)===b2+90n*E18,'everything not settled (90) comes back');
await e(owner,'setPaused',[false]);

console.log('Job 3: extend, settler cancels, pending stop');
await c(user,'approve',[es.toString(),30n*E18]);await e(user,'open',[0n,10n,KEY]);await e(user,'extend',[3n,20n]);
ok((await job(3n)).locked===30n*E18,'extend adds 20 minutes');
const b3=await bal(user);ok(errOf(ES,await e(settler,'close',[3n,1n]))==='OverTime','cannot bill a job that never started');
await e(settler,'close',[3n,0n]);ok(await bal(user)===b3+30n*E18,'platform cancel refunds everything');
await c(user,'approve',[es.toString(),5n*E18]);await e(user,'open',[0n,5n,KEY]);const b4=await bal(user);
await e(user,'stop',[4n]);ok(await bal(user)===b4+5n*E18,'stop before start refunds everything');

console.log('Job 5: credits run out');
await c(user,'approve',[es.toString(),5n*E18]);await e(user,'open',[0n,5n,KEY]);await e(settler,'start',[5n]);NOW+=3600n;
ok(errOf(ES,await e(settler,'settle',[5n,6n]))==='OverTime','cannot burn more than locked');
await e(settler,'close',[5n,5n]);ok((await job(5n)).used===5n*E18&&await bal(es)===0n,'all 5 minutes used, escrow empty');
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
