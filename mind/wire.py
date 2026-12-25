s=open('index.html').read()
a=s[s.index('<div class="talk">'):s.index('</div>\n<svg class="art"')]
s=s.replace(a,'''<div class="talk"><form class="row" id="f"><input id="q" value="Once upon a time, a little fox" maxlength="120" autocomplete="off" aria-label="Start a story"><button id="go">Ask Lumen</button></form>
<div class="out" id="o"><span id="op"></span><b id="oa"></b></div>
<div class="meta" id="om">Lumen reads its pieces from PRISM Chain, then your browser runs it.</div></div>
''')
s=s.replace('<span class="tag">TESTNET · PREVIEW</span>','<span class="tag" id="ntag">TESTNET</span>')
s=s.replace('<h2>Pieces on chain <span class="ex">EXAMPLE DATA</span></h2><p>Live view of each stored piece, read straight from PRISM Chain testnet.</p>','<h2>Pieces on chain</h2><p>Live view of each stored piece, read straight from PRISM Chain. Click a piece to see its raw code.</p>')
s=s.replace('<div><b id="st">9 / 15</b>pieces stored</div><div><b>≈ 300 KB</b>whole model</div>','<div><b id="st">–</b>pieces stored</div><div><b id="sz">–</b>whole model</div><div><b id="fpv">–</b>fingerprint</div>')
s=s.replace('''<div class="grid3"><div class="c"><span class="n">STEP 1</span>''','''<div class="act"><button id="ck">Check the fingerprint</button><button id="rr" class="s2">Run it again</button><span id="ckm" class="mut2"></span></div>
<div class="grid3"><div class="c"><span class="n">STEP 1</span>''')
s=s.replace('''<pre><span class="c2">// read Lumen's pieces from PRISM Chain (planned API)</span>
const model = await PrismConnect.read({ to: LUMEN, data: PrismConnect.fn('pieces()') });
<span class="c2">// each piece is the code of a contract: GET /code/:address</span></pre>''','''<pre><span class="c2">// Lumen's contract on PRISM Chain testnet</span>
const LUMEN = '<span id="la">…</span>';
<span class="c2">// 1. list the pieces (free read, no wallet)</span>
const ret = await PrismConnect.read({ to: LUMEN, data: PrismConnect.fn('pieces()'), network: 'testnet' });
<span class="c2">// 2. every piece is the code of its own contract: drop the first byte (0x00)</span>
const piece = await fetch('https://rpc-testnet.prismprotocol.tech/code/' + address).then(r =&gt; r.json());
<span class="c2">// 3. join the pieces, check keccak-256 against fingerprint(), run it with lumen.js</span></pre>''')
s=s.replace('<div class="rd on"><span class="s">NOW</span><h3>Train Lumen</h3><p>A tiny story model, trained by PRISM.</p></div><div class="rd"><span class="s">PLANNED</span><h3>Testnet</h3><p>Pieces stored on PRISM Chain testnet.</p></div>','<div class="rd on"><span class="s">DONE</span><h3>Train Lumen</h3><p>A tiny story model, trained by PRISM.</p></div><div class="rd on"><span class="s">TESTNET</span><h3>On chain</h3><p>Every piece stored on PRISM Chain testnet.</p></div>')
s=s.replace('Lumen · a small mind on PRISM Chain · Preview. Numbers marked example data are not live yet.','Lumen · a small mind on PRISM Chain · Trained by PRISM on public children’s stories. It is very small: expect simple, sometimes odd sentences.')
s=s.replace('<text x="260" y="400" text-anchor="middle" font-family="JetBrains Mono" font-size="15" fill="#5c6270">15 pieces · one fingerprint</text>','<text id="artt" x="260" y="400" text-anchor="middle" font-family="JetBrains Mono" font-size="15" fill="#5c6270">reading PRISM Chain…</text>')
s=s.replace('footer{','.act{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:18px}.act button{font:600 15px Inter;padding:12px 20px;border-radius:999px;border:1px solid var(--ink);background:var(--ink);color:#f6f2e9;cursor:pointer}.act .s2{background:transparent;color:var(--ink);border-color:var(--ln2)}.act button:disabled{opacity:.5}.mut2{font:14px JetBrains Mono;color:var(--soft)}.pc{text-decoration:none}.ok{color:var(--mint)}.bad{color:var(--red)}\nfooter{',1)
s=s[:s.index('<script>')]+open('/tmp/claude-0/s/116703856019/scratchpad/mind/page.js').read()
open('index.html','w').write(s)
