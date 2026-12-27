/* PRISM shared motion: glass background, moving headings, living card art */
(function(){
if(window.__prismfx)return;window.__prismfx=1;
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const css=`
html{background:#121417}
@media(min-width:1300px){.w,.wrap{max-width:min(1560px,100%)!important}}
body.fxbg{background:transparent!important}
.fx-space{position:fixed;inset:0;z-index:-2;overflow:hidden;pointer-events:none;background:radial-gradient(120% 80% at 70% 0%,#161524 0%,transparent 55%),radial-gradient(90% 70% at 0% 100%,#121c24 0%,transparent 60%),#121417;perspective:1100px}
.fx-floor{position:absolute;left:-50%;right:-50%;bottom:-38vh;height:90vh;transform:rotateX(76deg);transform-origin:50% 100%;background-image:linear-gradient(rgba(124,140,255,.14) 1px,transparent 1px),linear-gradient(90deg,rgba(124,140,255,.14) 1px,transparent 1px);background-size:70px 70px;-webkit-mask:linear-gradient(transparent,#121417 45%);mask:linear-gradient(transparent,#121417 45%);animation:fxfl 6s linear infinite}
@keyframes fxfl{to{background-position:0 70px}}
.fx-slab{position:absolute;border:1px solid rgba(255,255,255,.09);border-radius:28px;background:linear-gradient(140deg,rgba(255,255,255,.06),rgba(255,255,255,.01) 60%);box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 30px 60px rgba(18,20,23,.35);will-change:transform}
.fx-slab::before{content:"";position:absolute;inset:18px;border-radius:18px;background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:34px 34px}
.fx-s1{width:46vw;height:62vh;right:-12vw;top:8vh}.fx-s2{width:30vw;height:40vh;left:-10vw;top:46vh}.fx-s3{width:22vw;height:26vh;right:20vw;top:70vh;opacity:.7}
#fxbg{position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}
@media(max-width:900px){.fx-s1{width:80vw;height:40vh;right:-30vw}.fx-s2{width:60vw;height:30vh;left:-25vw}.fx-s3{display:none}}
.fxw{display:inline-block;white-space:nowrap}
.fxl{display:inline-block;opacity:0;transform:translateY(.45em) rotateX(60deg);filter:blur(6px);transition:opacity .6s,transform .7s cubic-bezier(.2,.8,.2,1),filter .6s;transition-delay:calc(var(--i)*22ms)}
.fxin .fxl{opacity:1;transform:none;filter:none}
span.fxwhole,em.fxwhole{display:inline-block}
.fxl.fxin{opacity:1;transform:none;filter:none}
.fxin .fxwhole{animation:fxglow 4s ease-in-out infinite 1.2s}
@keyframes fxglow{0%,100%{filter:none}50%{filter:brightness(1.25) drop-shadow(0 0 14px rgba(124,140,255,.35))}}
.fxin .fxl.fxwave{animation:fxwave 5s ease-in-out infinite;animation-delay:calc(var(--i)*70ms + 1s)}
@keyframes fxwave{0%,88%,100%{transform:none}93%{transform:translateY(-.08em)}}
.fxshine{background:linear-gradient(100deg,currentColor 40%,#7c8cff 48%,#a28bff 52%,currentColor 60%) 0 0/250% 100% no-repeat;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:fxsh 6s linear infinite}
@keyframes fxsh{0%{background-position:150% 0}60%,100%{background-position:-60% 0}}
.fxcard{position:relative;overflow:hidden}
.fxcard::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;background:radial-gradient(260px circle at var(--mx,50%) var(--my,-30%),rgba(124,140,255,.10),transparent 60%);opacity:.6;transition:opacity .3s}
.fxcard:hover::after{opacity:1}
.fxcard::before{content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;background-image:radial-gradient(rgba(255,255,255,.07) 1px,transparent 1.2px);background-size:16px 16px;-webkit-mask:linear-gradient(180deg,#121417,transparent 70%);mask:linear-gradient(180deg,#121417,transparent 70%);animation:fxdots 14s linear infinite}
@keyframes fxdots{to{background-position:16px 16px}}
.fxcard>*{position:relative;z-index:1}
.fxart{animation:fxfloat 5s ease-in-out infinite;transform-origin:50% 50%}
@keyframes fxfloat{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-6px) rotate(-.6deg)}}
.fxart rect,.fxart circle{animation:fxtw 2.6s ease-in-out infinite;animation-delay:calc(var(--k)*-0.23s);transform-box:fill-box;transform-origin:center}
@keyframes fxtw{0%,100%{opacity:1}50%{opacity:.45}}
.fxart circle{animation-name:fxpop}
@keyframes fxpop{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.35);opacity:.6}}
.fxart path[stroke-dasharray]{animation:fxdash 1.2s linear infinite}
@keyframes fxdash{to{stroke-dashoffset:-22}}
.fxart path.fxflow{stroke-dasharray:6 7;animation:fxdash 1.4s linear infinite}
.fxcard:hover .fxart{animation-duration:2.2s}
@media(prefers-reduced-motion:reduce){.fxl{opacity:1;transform:none;filter:none;transition:none}.fxart,.fxart *,.fx-floor,.fxshine,.fxcard::before{animation:none!important}}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

function bg(){
 if(document.getElementById("space")||document.querySelector(".fx-space"))return; /* page already has it */
 document.body.classList.add("fxbg");
 const sp=document.createElement("div");sp.className="fx-space";
 sp.innerHTML='<div class="fx-slab fx-s1" data-z="1"></div><div class="fx-slab fx-s2" data-z="-1"></div><div class="fx-slab fx-s3" data-z=".6"></div><div class="fx-floor"></div>';
 const cv=document.createElement("canvas");cv.id="fxbg";
 document.body.prepend(cv);document.body.prepend(sp);
 const x=cv.getContext("2d"),D=Math.min(devicePixelRatio||1,2);let W,H;
 function rz(){W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;x.setTransform(D,0,0,D,0,0)}rz();addEventListener("resize",rz);
 const N=innerWidth<700?25:50,ps=[];
 for(let i=0;i<N;i++)ps.push({x:Math.random()*W,y:Math.random()*H,v:.1+Math.random()*.35,r:Math.random()*1.4+.3,h:Math.random()<.5?"127,231,255":Math.random()<.5?"157,140,255":"125,255,196",p:Math.random()*6});
 let sh=null,bl=0;
 (function f(t){if(t-bl<33){requestAnimationFrame(f);return}bl=t;x.clearRect(0,0,W,H);const sy=scrollY*.15;
  for(const p of ps){p.y-=p.v;if(p.y<-10){p.y=H+10;p.x=Math.random()*W}const a=.25+.35*Math.sin(t*.002+p.p);x.fillStyle=`rgba(${p.h},${a})`;x.beginPath();x.arc(p.x,(p.y+sy)%(H+20),p.r,0,7);x.fill()}
  if(!sh&&Math.random()<.006)sh={x:Math.random()*W*.8,y:Math.random()*H*.5,l:0};
  if(sh){sh.l+=14;const g=x.createLinearGradient(sh.x+sh.l-160,sh.y+(sh.l-160)*.35,sh.x+sh.l,sh.y+sh.l*.35);g.addColorStop(0,"rgba(124,140,255,0)");g.addColorStop(1,"rgba(124,140,255,.8)");x.strokeStyle=g;x.lineWidth=1.2;x.beginPath();x.moveTo(sh.x+sh.l-160,sh.y+(sh.l-160)*.35);x.lineTo(sh.x+sh.l,sh.y+sh.l*.35);x.stroke();if(sh.l>W*.5)sh=null}
  if(!RM)requestAnimationFrame(f)})(40);
 const sl=[...sp.querySelectorAll(".fx-slab")],base=[[-18,-24,6],[14,32,-8],[24,-18,10]];let smx=0,smy=0,tx=0,ty=0;
 addEventListener("pointermove",e=>{tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5});
 (function p(t){const dx=RM?0:Math.sin((t||0)/3000)*.08;smx+=(tx+dx-smx)*.04;smy+=(ty-smy)*.04;const s=scrollY;
  sl.forEach((el,i)=>{const z=+el.dataset.z,b=base[i];el.style.transform=`translate3d(${smx*40*z}px,${-s*.12*z+smy*30*z}px,0) rotateX(${b[0]+smy*8+s*.01*z}deg) rotateY(${b[1]+smx*10}deg) rotateZ(${b[2]}deg)`});
  if(!RM)requestAnimationFrame(p)})();
}

/* split headings into letters; keep child elements (em etc.) */
function splitEl(el){
 let i=0;
 (function walk(n){[...n.childNodes].forEach(c=>{
  if(c.nodeType===3){const fr=document.createDocumentFragment();
   c.textContent.split(/(\s+)/).forEach(w=>{if(!w)return;if(/^\s+$/.test(w)){fr.appendChild(document.createTextNode(w));return}
    const ws=document.createElement("span");ws.className="fxw";
    for(const ch of w){const s=document.createElement("span");s.className="fxl fxwave";s.style.setProperty("--i",i++);s.textContent=ch;ws.appendChild(s)}
    fr.appendChild(ws)});
   c.replaceWith(fr)}
  else if(c.nodeType===1&&!/^(SVG|BR|IMG|CANVAS|INPUT|BUTTON|SELECT|TEXTAREA)$/i.test(c.tagName)){
   const cs=getComputedStyle(c);
   if(cs.webkitBackgroundClip==="text"||cs.backgroundClip==="text"||cs.webkitTextFillColor==="rgba(18,20,23, 0)"||cs.webkitTextFillColor==="transparent"){
    c.classList.add("fxl","fxwhole");c.style.setProperty("--i",i);i+=6}
   else walk(c)}})})(el);
 el.setAttribute("aria-label",el.textContent);
}
function text(){
 const hs=[...document.querySelectorAll("h1,h2,h3")].filter(h=>!h.closest("nav,.fxdone,[contenteditable]")&&!h.querySelector("input,button,select,textarea")&&h.textContent.trim().length&&h.textContent.length<90);
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("fxin");io.unobserve(e.target)}}),{rootMargin:"0px 0px -8% 0px"});
 hs.forEach(h=>{h.classList.add("fxdone");if(/flex|grid/.test(getComputedStyle(h).display)){h.classList.add("fxl","fxwhole");h.style.setProperty("--i",0)}else splitEl(h);io.observe(h)});
}

/* living cards + animated art */
function cards(root){
 (root||document).querySelectorAll(".card,.tile,.pcard,.mcard,.box,.panel,.stp,.feat,.item").forEach(c=>{
  if(c.classList.contains("fxcard")||c.closest(".fxcard")&&c!==c.closest(".fxcard"))return;
  if(c.offsetWidth<120)return;
  c.classList.add("fxcard");
  c.addEventListener("pointermove",e=>{const r=c.getBoundingClientRect();c.style.setProperty("--mx",(e.clientX-r.left)+"px");c.style.setProperty("--my",(e.clientY-r.top)+"px")});
  c.querySelectorAll("svg").forEach(s=>{if(s.classList.contains("fxart")||s.closest("button")||s.getBoundingClientRect().width<60)return;s.classList.add("fxart");
   [...s.querySelectorAll("rect,circle")].forEach((n,k)=>n.style.setProperty("--k",k));
   s.querySelectorAll("path").forEach((p,k)=>{if(!p.getAttribute("stroke-dasharray")&&p.getAttribute("fill")==="none"&&k%2===0)p.classList.add("fxflow")})});
 });
}
function go(){bg();text();cards();
 new MutationObserver(()=>{clearTimeout(go.t);go.t=setTimeout(()=>{cards();text()},120)}).observe(document.body,{childList:true,subtree:true});}
document.readyState==="loading"?document.addEventListener("DOMContentLoaded",go):go();
})();
