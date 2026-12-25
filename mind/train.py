# Lumen: tiny char-level GPT trained by PRISM. Simple ops only (ReLU, LayerNorm, softmax) so JS can run it exactly.
import torch, torch.nn as nn, torch.nn.functional as F, json, time, math, sys, collections
torch.manual_seed(7); torch.set_num_threads(4)
txt = open('data/valid.txt', encoding='utf-8').read().replace('<|endoftext|>', '\x03')
cnt = collections.Counter(txt); chars = sorted(c for c, n in cnt.items() if n >= 200 or c == '\x03')
txt = ''.join(c for c in txt if c in set(chars)); stoi = {c: i for i, c in enumerate(chars)}
data = torch.tensor([stoi[c] for c in txt], dtype=torch.long); n = int(len(data) * .97); tr, va = data[:n], data[n:]
V, T, D, H, L = len(chars), 64, 88, 4, 3
class Block(nn.Module):
    def __init__(s): super().__init__(); s.l1 = nn.LayerNorm(D); s.qkv = nn.Linear(D, 3 * D); s.o = nn.Linear(D, D); s.l2 = nn.LayerNorm(D); s.f1 = nn.Linear(D, 4 * D); s.f2 = nn.Linear(4 * D, D)
    def forward(s, x):
        B, t, _ = x.shape; q, k, v = s.qkv(s.l1(x)).split(D, 2)
        q, k, v = [z.view(B, t, H, D // H).transpose(1, 2) for z in (q, k, v)]
        a = F.scaled_dot_product_attention(q, k, v, is_causal=True).transpose(1, 2).reshape(B, t, D)
        x = x + s.o(a); return x + s.f2(F.relu(s.f1(s.l2(x))))
class GPT(nn.Module):
    def __init__(s): super().__init__(); s.te = nn.Embedding(V, D); s.pe = nn.Embedding(T, D); s.b = nn.ModuleList([Block() for _ in range(L)]); s.lf = nn.LayerNorm(D); nn.init.normal_(s.te.weight, std=0.02); nn.init.normal_(s.pe.weight, std=0.02)
    def forward(s, i):
        x = s.te(i) + s.pe(torch.arange(i.shape[1]))
        for b in s.b: x = b(x)
        return s.lf(x) @ s.te.weight.T
m = GPT(); print('vocab', V, 'params', sum(p.numel() for p in m.parameters()), flush=True)
opt = torch.optim.AdamW(m.parameters(), lr=3e-3, weight_decay=0.05); STEPS = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
def batch(d, B=64): ix = torch.randint(len(d) - T - 1, (B,)); return torch.stack([d[j:j + T] for j in ix]), torch.stack([d[j + 1:j + T + 1] for j in ix])
t0 = time.time()
for it in range(STEPS + 1):
    lr = 3e-3 * min(1, it / 200) * (0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * it / STEPS)));
    for g in opt.param_groups: g['lr'] = lr
    x, y = batch(tr); loss = F.cross_entropy(m(x).view(-1, V), y.view(-1)); opt.zero_grad(); loss.backward(); torch.nn.utils.clip_grad_norm_(m.parameters(), 1); opt.step()
    if it % 500 == 0:
        with torch.no_grad(): m.eval(); xv, yv = batch(va, 256); vl = F.cross_entropy(m(xv).view(-1, V), yv.view(-1)).item(); m.train()
        print(f'it {it} train {loss.item():.3f} val {vl:.3f} {time.time()-t0:.0f}s', flush=True)
torch.save({'sd': m.state_dict(), 'chars': chars, 'cfg': [V, T, D, H, L]}, 'lumen.pt')
m.eval(); s = 'Once upon a time, a little fox'; i = torch.tensor([[stoi[c] for c in s]])
with torch.no_grad():
    for _ in range(160): nx = m(i[:, -T:])[0, -1].argmax(); i = torch.cat([i, nx.view(1, 1)], 1)
print(repr(''.join(chars[j] for j in i[0].tolist())))
