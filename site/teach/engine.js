/* PRISM Teach the AI engine (copy of the Lumen Lab engine, plus 'retext' to keep training on new lessons). Lumen Lab engine: a small character model trained in your browser.
   One embedding table, one hidden layer, softmax output. Forward, backward and Adam written by hand. */
(function(){
const S={};let M=null,running=false,timer=null;
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}}
function build(text,cfg){
  const chars=Array.from(new Set(text)).sort();const V=chars.length;const idx=new Map(chars.map((c,i)=>[c,i]));
  const data=new Uint16Array(text.length);for(let i=0;i<text.length;i++)data[i]=idx.get(text[i]);
  const cut=cfg.allTrain?data.length:Math.floor(data.length*0.9);
  const C=cfg.ctx,E=cfg.emb,Hd=cfg.hid,CE=C*E;const R=rng(cfg.seed||7);
  const g=(n,sc)=>{const a=new Float32Array(n);for(let i=0;i<n;i++){const u=R()||1e-9,v=R();a[i]=Math.sqrt(-2*Math.log(u))*Math.cos(6.283185*v)*sc}return a};
  const P={emb:g(V*E,0.3),W1:g(Hd*CE,1/Math.sqrt(CE)),b1:new Float32Array(Hd),W2:g(V*Hd,0.5/Math.sqrt(Hd)),b2:new Float32Array(V)};
  const G={},Mo={},Ve={};for(const k in P){G[k]=new Float32Array(P[k].length);Mo[k]=new Float32Array(P[k].length);Ve[k]=new Float32Array(P[k].length)}
  let n=0;for(const k in P)n+=P[k].length;
  M={chars,idx,V,data,cut,C,E,Hd,CE,P,G,Mo,Ve,R,step:0,cfg,params:n,x:new Float32Array(CE),h:new Float32Array(Hd),lg:new Float32Array(V),dh:new Float32Array(Hd),dx:new Float32Array(CE),hist:[]};
  return M}
function ctxAt(pos,out){const {C,data}=M;for(let c=0;c<C;c++){const p=pos-C+c;out[c]=p>=0?data[p]:0}}
const cbuf=new Int32Array(256);
function forward(ctx){const {E,Hd,CE,V,P,x,h,lg}=M;
  for(let c=0;c<M.C;c++){const o=ctx[c]*E,b=c*E;for(let e=0;e<E;e++)x[b+e]=P.emb[o+e]}
  for(let j=0;j<Hd;j++){let s=P.b1[j];const r=j*CE;for(let k=0;k<CE;k++)s+=P.W1[r+k]*x[k];h[j]=Math.tanh(s)}
  let mx=-1e9;for(let v=0;v<V;v++){let s=P.b2[v];const r=v*Hd;for(let j=0;j<Hd;j++)s+=P.W2[r+j]*h[j];lg[v]=s;if(s>mx)mx=s}
  let z=0;for(let v=0;v<V;v++){lg[v]=Math.exp(lg[v]-mx);z+=lg[v]}for(let v=0;v<V;v++)lg[v]/=z;return lg}
function trainStep(B){const {E,Hd,CE,V,P,G,x,h,lg,dh,dx,data,cut}=M;
  for(const k in G)G[k].fill(0);let loss=0;
  for(let b=0;b<B;b++){const pos=M.C+Math.floor(M.R()*(cut-M.C-1));ctxAt(pos,cbuf);forward(cbuf);const y=data[pos];loss-=Math.log(lg[y]+1e-12);
    lg[y]-=1;dh.fill(0);
    for(let v=0;v<V;v++){const d=lg[v]/B;if(d===0)continue;G.b2[v]+=d;const r=v*Hd;for(let j=0;j<Hd;j++){G.W2[r+j]+=d*h[j];dh[j]+=P.W2[r+j]*d}}
    dx.fill(0);
    for(let j=0;j<Hd;j++){const d=dh[j]*(1-h[j]*h[j]);G.b1[j]+=d;const r=j*CE;for(let k=0;k<CE;k++){G.W1[r+k]+=d*x[k];dx[k]+=P.W1[r+k]*d}}
    for(let c=0;c<M.C;c++){const o=cbuf[c]*E,bb=c*E;for(let e=0;e<E;e++)G.emb[o+e]+=dx[bb+e]}}
  M.step++;const t=M.step,lr=M.cfg.lr*(t<100?t/100:Math.max(0.15,1-t/(M.cfg.steps*1.15))),b1=0.9,b2=0.999,c1=1-Math.pow(b1,t),c2=1-Math.pow(b2,t);
  const wd=M.cfg.wd||0;let gn=0;for(const k in G){const a=G[k];for(let i=0;i<a.length;i++)gn+=a[i]*a[i]}gn=Math.sqrt(gn);const sc=gn>1?1/gn:1;
  for(const k in P){const p=P[k],g=G[k],m=M.Mo[k],v=M.Ve[k];for(let i=0;i<p.length;i++){const gi=g[i]*sc;m[i]=b1*m[i]+(1-b1)*gi;v[i]=b2*v[i]+(1-b2)*gi*gi;p[i]-=lr*((m[i]/c1)/(Math.sqrt(v[i]/c2)+1e-8)+(k==='W1'||k==='W2'?wd*p[i]:0))}}
  return loss/B}
function evalLoss(n){const {data,cut}=M;let l=0;const hi=data.length-1;if(hi-cut<4)return null;for(let i=0;i<n;i++){const pos=cut+Math.floor(M.R()*(hi-cut));ctxAt(pos,cbuf);forward(cbuf);l-=Math.log(M.lg[data[pos]]+1e-12)}return l/n}
function generate(prompt,len,temp){const {C,idx,chars,V}=M;const ctx=new Int32Array(C);const pr=Array.from(prompt).map(c=>idx.has(c)?idx.get(c):(idx.has(' ')?idx.get(' '):0));
  for(let c=0;c<C;c++){const p=pr.length-C+c;ctx[c]=p>=0?pr[p]:0}let out='';
  for(let i=0;i<len;i++){const pr2=forward(ctx);let r=M.R(),acc=0,pick=V-1;
    if(temp<=0.05){let b=0;for(let v=1;v<V;v++)if(pr2[v]>pr2[b])b=v;pick=b}else{let z=0;const w=new Float64Array(V);for(let v=0;v<V;v++){w[v]=Math.pow(pr2[v],1/temp);z+=w[v]}r*=z;for(let v=0;v<V;v++){acc+=w[v];if(acc>=r){pick=v;break}}}
    out+=chars[pick];for(let c=0;c<C-1;c++)ctx[c]=ctx[c+1];ctx[C-1]=pick}return out}
function loop(){if(!running)return;const t0=performance.now();let l=0,k=0;
  while(performance.now()-t0<120&&M.step<M.cfg.steps){l+=trainStep(M.cfg.batch);k++}
  const dt=performance.now()-t0;const msg={type:'tick',step:M.step,loss:k?l/k:null,sps:k/(dt/1000),total:M.cfg.steps};
  if(M.step%50<k||M.step>=M.cfg.steps){const R0=M.R;M.R=rng(99);msg.val=evalLoss(400);M.R=R0;if(msg.val!==null&&(M.best==null||msg.val<M.best)){M.best=msg.val;M.bestStep=M.step;M.bestP={};for(const kk in M.P)M.bestP[kk]=M.P[kk].slice()}msg.best=M.best;msg.bestStep=M.bestStep}
  if(M.cfg.seedText!==null&&(M.step%250<k||M.step>=M.cfg.steps)){{let keep=null;if(M.bestP){keep=M.P;M.P=M.bestP}msg.sample=generate(M.cfg.seedText||'',160,0.7);if(keep)M.P=keep}}
  S.post(msg);if(M.step>=M.cfg.steps){running=false;S.post({type:'done',step:M.step});return}
  timer=setTimeout(loop,0)}
S.handle=function(d){
  if(d.type==='init'){build(d.text,d.cfg);running=false;S.post({type:'ready',V:M.V,params:M.params,chars:M.data.length,train:M.cut,held:M.data.length-M.cut,base:Math.log(M.V)})}
  else if(d.type==='start'){if(!M)return;if(M.step>=M.cfg.steps)M.cfg.steps+=d.more||1000;running=true;loop()}
  else if(d.type==='pause'){running=false;clearTimeout(timer)}
  else if(d.type==='gen'){if(!M)return;let keep=null;if(d.best&&M.bestP){keep=M.P;M.P=M.bestP}const out=generate(d.prompt,d.len||200,d.temp);if(keep)M.P=keep;S.post({type:'gen',text:out,id:d.id})}
  else if(d.type==='retext'){if(!M)return;running=false;clearTimeout(timer);const ok=Array.from(new Set(d.text)).every(c=>M.idx.has(c));
    if(!ok){build(d.text,Object.assign({},M.cfg,{steps:Math.max(d.steps,160)}));S.post({type:'ready',V:M.V,params:M.params,rebuilt:true});return}
    const data=new Uint16Array(d.text.length);for(let i=0;i<d.text.length;i++)data[i]=M.idx.get(d.text[i]);M.data=data;M.cut=M.cfg.allTrain?data.length:Math.floor(data.length*0.9);M.cfg.steps=M.step+d.steps;S.post({type:'ready',V:M.V,params:M.params,rebuilt:false})}
  else if(d.type==='ask'){if(!M)return;const out=d.qs.map(q=>{const t=generate(q,d.len||60,0);const i=t.indexOf('\n');return i<0?t:t.slice(0,i)});S.post({type:'answers',id:d.id,out})}
  else if(d.type==='bench'){/* test hook */}
};
if(typeof self!=='undefined'&&typeof importScripts==='function'){S.post=m=>self.postMessage(m);self.onmessage=e=>S.handle(e.data)}
else{module.exports={S,rng,get M(){return M},trainStep:b=>trainStep(b),evalLoss,generate,build}}
})();
