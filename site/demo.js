/* PRISM "one prompt" demos. Example data only. Usage: <div class="pdemo" data-demo="chain"></div> */
(()=>{
const css=`.pdemo{--ln:#2c3038;--ln2:#3a3f48;--ink:#ffffff;--mut:#9aa1ad;--soft:#d3d6dc;--ice:#7c8cff;--mint:#3ddc97;margin:10px 0 34px;color:var(--ink);text-align:left}
.pdemo *{box-sizing:border-box}.pdemo,.pdemo .pd-term,.pdemo .pd-hd{opacity:1!important;transform:none!important;visibility:visible!important}
.pdemo .pd-clients{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:4px 0 22px}
.pdemo .pd-clients span{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--ln2);border-radius:999px;padding:8px 14px;font:500 13.5px 'JetBrains Mono',ui-monospace,monospace;color:var(--soft);background:rgba(255,255,255,.02)}
.pdemo .pd-clients span i{width:8px;height:8px;border-radius:50%;background:var(--mint);display:inline-block}
.pdemo .pd-clients small{flex-basis:100%;text-align:center;color:var(--mut);font:12.5px Inter,system-ui,sans-serif}
.pdemo .pd-hd{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:12px}
.pdemo .pd-hd .pd-h2{font:600 26px Inter Tight,system-ui,sans-serif;margin:0;color:var(--ink);letter-spacing:-.01em}.pdemo .pd-hd .pd-h2 em{font-style:normal;color:var(--ice)}
.pdemo .pd-hd span{font:12px 'JetBrains Mono',ui-monospace,monospace;color:var(--mut)}
.pdemo .pd-term{border:1px solid var(--ln2);border-radius:16px;overflow:hidden;background:#141821;box-shadow:0 30px 80px rgba(18,20,23,.5)}
.pdemo .pd-tb{display:flex;align-items:center;gap:7px;padding:11px 14px;border-bottom:1px solid var(--ln);font:500 12px 'JetBrains Mono',monospace;color:var(--mut)}
.pdemo .pd-tb b{width:11px;height:11px;border-radius:50%;display:inline-block}.pdemo .pd-tb span{margin:0 auto}
.pdemo .pd-body{display:grid;grid-template-columns:1.05fr .95fr;min-height:340px}.pdemo .pd-body>*{min-width:0}
.pdemo .pd-chat{padding:22px;font:14px/1.6 'JetBrains Mono',ui-monospace,monospace;color:var(--soft);border-right:1px solid var(--ln);overflow:hidden}
.pdemo .pd-you{border-left:3px solid var(--ice);background:rgba(124,140,255,.05);padding:12px 14px;border-radius:0 10px 10px 0;color:var(--ink);min-height:74px;white-space:pre-wrap;overflow-wrap:anywhere}
.pdemo .pd-cur{display:inline-block;width:8px;height:16px;background:var(--ink);vertical-align:-3px;animation:pdb 1s steps(1) infinite}@keyframes pdb{50%{opacity:0}}
.pdemo .pd-steps{margin-top:14px;display:grid;gap:6px}.pdemo .pd-steps div{opacity:0;transform:translateY(4px);transition:.35s;overflow-wrap:anywhere}.pdemo .pd-steps div.on{opacity:1;transform:none}
.pdemo .pd-steps b{color:var(--mint);font-weight:600}.pdemo .pd-steps u{text-decoration:none;color:var(--mut)}.pdemo .pd-steps .pd-ok{color:var(--ink)}
.pdemo .pd-scr{position:relative;background:#141921;display:flex;align-items:center;justify-content:center;padding:22px 18px 34px}
.pdemo .pd-win{width:100%;max-width:430px;opacity:0;transform:scale(.96);transition:.45s}.pdemo .pd-win.on{opacity:1;transform:none}
.pdemo .pd-tag2{position:absolute;left:12px;bottom:10px;font:11px 'JetBrains Mono',monospace;color:#718eae}
.pdemo .pd-ft{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 14px;border-top:1px solid var(--ln);font:12px 'JetBrains Mono',monospace;color:var(--mut)}
.pdemo .pd-pc{border-radius:14px;background:#121417;border:1px solid var(--ln2);padding:18px;font:13px/1.5 'JetBrains Mono',monospace;color:var(--soft);box-shadow:0 14px 40px rgba(18,20,23,.45)}
.pdemo .pd-pc h5{margin:0 0 12px;font:600 16px Inter,system-ui,sans-serif;color:var(--ink)}
.pdemo .pd-pc .pd-r{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-top:1px solid rgba(255,255,255,.06)}
.pdemo .pd-pc .pd-r:first-of-type{border-top:0}.pdemo .pd-pc .pd-g{color:var(--mint)}.pdemo .pd-pc .pd-y{color:#f1c155}.pdemo .pd-pc .pd-rd{color:#f15569}
.pdemo .pd-pc .pd-dots{display:flex;gap:8px;margin-top:12px}.pdemo .pd-pc .pd-dots i{flex:1;height:8px;border-radius:4px;background:var(--mint)}.pdemo .pd-pc .pd-dots i.pd-n{background:#1b2026}
.pdemo .pd-pc pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:12.5px/1.55 'JetBrains Mono',monospace;color:var(--soft)}
.pdemo .pd-bub{border-radius:14px;padding:12px 14px;font:14px/1.5 Inter,system-ui,sans-serif;margin-top:10px}
.pdemo .pd-bub.pd-q{background:#161b23;color:var(--ink);margin-left:40px}.pdemo .pd-bub.pd-a{background:#121417;border:1px solid var(--ln2);color:var(--soft);margin-right:30px}
.pdemo .pd-bub small{display:block;margin-top:6px;font:11px 'JetBrains Mono',monospace;color:var(--mut)}
@media(max-width:820px){.pdemo .pd-body{grid-template-columns:1fr}.pdemo .pd-chat{border-right:0;border-bottom:1px solid var(--ln)}.pdemo .pd-scr{min-height:260px}}
@media(prefers-reduced-motion:reduce){.pdemo .pd-steps div,.pdemo .pd-win{transition:none}.pdemo .pd-cur{animation:none}}`;
const R=(a,b,c='')=>`<div class="pd-r"><span>${a}</span><span class="${c?'pd-'+c:''}">${b}</span></div>`;
const D={
chain:{h:['one','transfer'],who:'your wallet × PRISM Chain',
 p:'Send 5 PRISM to my friend on PRISM Chain.',
 s:[['sign','ML-DSA-44 · quantum-resistant'],['broadcast','to 4 validators'],['propose','validator 2 builds the block'],['finalize','3 of 4 signatures']],
 ok:'Final in about 5 seconds.',show:2,
 w:`<div class="pd-pc"><h5>Block · final</h5>${R('payments','1')}${R('amount','5 PRISM')}${R('signature','ML-DSA-44','g')}${R('status','Final','g')}<div class="pd-dots"><i></i><i></i><i></i><i class="pd-n"></i></div></div>`,
 f:['every block signed','final at 3 of 4']},
compute:{h:['one','rental'],who:'your wallet × GPU Compute',
 p:'Rent an RTX 3090 for 1 hour and give me SSH access.',
 s:[['buy','1 USDG → 100 credits'],['approve','exactly 45 credits'],['open','escrow job · 60 min'],['start','machine ready in a few minutes'],['ssh','your key only']],
 ok:'Unused minutes come back when you stop.',show:3,
 w:`<div class="pd-pc"><h5>Job · running</h5>${R('GPU','RTX 3090 · 24 GB')}${R('price','0.75 credits/min')}${R('locked','45 credits')}${R('status','running','g')}${R('stop early','refund the rest','y')}</div>`,
 f:['escrow on chain','billed per started minute']},
products:{h:['one','swap'],who:'you × PRISM app',
 p:'Swap 0.01 ETH to PRISM, but show me what happens first.',
 s:[['simulate','on Robinhood Chain'],['check','approvals: none needed'],['check','receiver matches the pool'],['show','you get ≈ the quoted amount'],['wait','for your signature']],
 ok:'Nothing is sent until you sign.',show:1,
 w:`<div class="pd-pc"><h5>Simulation · passed</h5>${R('you pay','0.01 ETH')}${R('you get','PRISM (quote)')}${R('approvals','none','g')}${R('look-alike check','clear','g')}${R('status','ready to sign','y')}</div>`,
 f:['simulated first','you sign last']},
console:{h:['one','request'],who:'your code × PRISM Console',
 p:'curl $PRISM_API/v1/chat/completions -H "Authorization: Bearer prism_…" -d \'{"model":"<pick one>","messages":[{"role":"user","content":"hi"}]}\'',
 s:[['auth','your prism_ API key'],['route','to the model you picked'],['count','1 request · free plan: 50 a day'],['return','OpenAI-compatible JSON']],
 ok:'Usage shows up in your Console.',show:2,
 w:`<div class="pd-pc"><h5>Response</h5><pre>{
  "object": "chat.completion",
  "choices": [{
    "message": {
      "role": "assistant",
      "content": "Hi! How can I help?"
    }
  }]
}</pre></div>`,
 f:['sign in with your wallet','limits reset at 00:00 UTC']},
models:{h:['one','pick'],who:'you × PRISM Models',
 p:'Find the cheapest model that works with my API key and give me its id.',
 s:[['fetch','/v1/models'],['filter','works with API key'],['sort','output price per 1M tokens'],['copy','model id for your code']],
 ok:'Paste the id into your request.',show:2,
 w:`<div class="pd-pc"><h5>Models · by price</h5>${R('filter','works with API key','g')}${R('sort','cheapest first')}${R('price','USD per 1M tokens')}${R('next','copy id → Console','y')}</div>`,
 f:['prices per 1M tokens','example']},
lab:{h:['one','trap'],who:'you × PRISM Lab',
 p:'Someone asks me to approve unlimited tokens. Is it safe?',
 s:[['simulate','the approval'],['read','spender is not the app'],['flag','unlimited amount'],['suggest','approve the exact amount instead']],
 ok:'Made-up data. No money moves.',show:2,
 w:`<div class="pd-pc"><h5>Approval check</h5>${R('amount','unlimited','rd')}${R('spender','unknown contract','rd')}${R('verdict','do not sign','rd')}${R('safer','exact amount only','g')}</div>`,
 f:['learn the trap here','not on mainnet']},
ai:{h:['one','question'],who:'you × PRISM AI desk',
 p:'Explain what an ML-DSA-44 signature is, in two sentences.',
 s:[['pick','any of 38 models'],['send','one question'],['time','reply time shown'],['store','not stored by PRISM']],
 ok:'Compare models on your own question.',show:1,
 w:`<div class="pd-pc" style="padding:14px"><div class="pd-bub pd-q">Explain ML-DSA-44 in two sentences.</div><div class="pd-bub pd-a">ML-DSA-44 is a digital signature scheme designed to stay secure against quantum computers. PRISM Chain uses it to sign every payment and every block.<small>reply time shown live</small></div></div>`,
 f:['38 models, one chat','hourly limit per visitor']}
};
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const init=()=>document.querySelectorAll('.pdemo[data-demo]:not([data-on])').forEach(el=>{const d=D[el.dataset.demo];if(!d)return;el.dataset.on='1';
 el.setAttribute('aria-label','Example: '+d.p);
 el.innerHTML=(d.c?`<div class="pd-clients">${d.c}</div>`:'')+`<div class="pd-hd"><div class="pd-h2">${d.h[0]} <em>${d.h[1]}</em></div><span>example</span></div>
<div class="pd-term"><div class="pd-tb"><b style="background:#ff5a6e"></b><b style="background:#f1c155"></b><b style="background:#3ddc97"></b><span>${esc(d.who)}</span></div>
<div class="pd-body"><div class="pd-chat"><div class="pd-you"></div><div class="pd-steps">${d.s.map(([a,b])=>`<div>→ <b>${esc(a)}</b> <u>${esc(b)}</u></div>`).join('')}<div class="pd-ok">✓ ${esc(d.ok)}</div></div></div>
<div class="pd-scr"><div class="pd-win">${d.w}</div><span class="pd-tag2">example data</span></div></div>
<div class="pd-ft"><span>${esc(d.f[0])}</span><span>${esc(d.f[1])}</span></div></div>`;
 const t=el.querySelector('.pd-you'),S=[...el.querySelectorAll('.pd-steps div')],W=el.querySelector('.pd-win'),T=d.p;
 const done=()=>{t.textContent=T;S.forEach(x=>x.classList.add('on'));W.classList.add('on')};
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){done();return}
 let run=false,vis=false;
 const go=()=>{if(run||!vis)return;run=true;let i=0;
  const ty=setInterval(()=>{i+=T.length>90?3:1;t.textContent=T.slice(0,i);const c=document.createElement('span');c.className='pd-cur';t.append(c);
   if(i>=T.length){clearInterval(ty);t.textContent=T;S.forEach((x,k)=>setTimeout(()=>{x.classList.add('on');if(k===d.show)W.classList.add('on')},500+k*650));
    setTimeout(()=>{S.forEach(x=>x.classList.remove('on'));W.classList.remove('on');run=false;go()},500+S.length*650+5000)}},28)};
 try{new IntersectionObserver(e=>{vis=e[0].isIntersecting;if(vis)go()}).observe(el)}catch{done()}
});
init();try{new MutationObserver(()=>{if(document.querySelector('.pdemo[data-demo]:not([data-on])'))init()}).observe(document.body,{childList:true,subtree:true})}catch{}
})();
