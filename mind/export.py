# Pack Lumen into one byte string ("lumen-gpt-int8-v1") and split it into pieces for the chain.
import torch, struct, json, numpy as np, sys
ck = torch.load('lumen.pt'); sd = {k: v.numpy().astype(np.float32) for k, v in ck['sd'].items()}; V, T, D, H, L = ck['cfg']; chars = ck['chars']
out = bytearray(b'LUMN'); out += struct.pack('<B5H', 1, V, T, D, H, L)
cb = ''.join(chars).encode('utf-8'); out += struct.pack('<H', len(cb)) + cb
def mat(w):  # int8 per row + float32 scale per row
    global out; s = np.abs(w).max(1) / 127; s[s == 0] = 1; s = s.astype(np.float32); q = np.clip(np.round(w / s[:, None]), -127, 127).astype(np.int8)
    out += s.tobytes() + q.tobytes()
def vec(v): global out; out += v.astype(np.float32).tobytes()
mat(sd['te.weight']); mat(sd['pe.weight'])
for i in range(L):
    p = f'b.{i}.'
    vec(sd[p+'l1.weight']); vec(sd[p+'l1.bias']); mat(sd[p+'qkv.weight']); vec(sd[p+'qkv.bias']); mat(sd[p+'o.weight']); vec(sd[p+'o.bias'])
    vec(sd[p+'l2.weight']); vec(sd[p+'l2.bias']); mat(sd[p+'f1.weight']); vec(sd[p+'f1.bias']); mat(sd[p+'f2.weight']); vec(sd[p+'f2.bias'])
vec(sd['lf.weight']); vec(sd['lf.bias'])
open('lumen.bin', 'wb').write(out); print('bytes', len(out))
