// See which machines PRISM Compute rents out and whether a slot is free.
import { PrismCompute } from '../prism.mjs';
const c = new PrismCompute();
const s = await c.status();
for (const [id, l] of Object.entries(s.listings)) console.log(`listing ${id}: ${l.kind === 'desk' ? 'Linux desktop' : [].concat(l.gpu).join(' / ')}`);
console.log(`GPU slots busy: ${s.busy} of ${s.maxRunning}. Health: ${s.health.provider}`);
