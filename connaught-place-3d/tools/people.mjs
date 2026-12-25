// node people.mjs <work dir> <out dir> <path to meshoptimizer/index.js>: simplify to two detail levels and pack
import fs from 'fs'; import { pathToFileURL } from 'url';
const [W, O, MO] = process.argv.slice(2), { MeshoptSimplifier: S } = await import(pathToFileURL(MO)); await S.ready;
const meta = JSON.parse(fs.readFileSync(`${W}/meta.json`)), chunks = [], out = []; let off = 0;
const push = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - b.length % 4) % 4, at = off; chunks.push(b, Buffer.alloc(pad)); off += b.length + pad; return at; };
const half = v => { const f = new Float32Array([v]), x = new Uint32Array(f.buffer)[0], s = x >> 16 & 0x8000, e = (x >> 23 & 255) - 112, m = x & 0x7fffff; return e <= 0 ? s : s | e << 10 | m >> 13; };
const BUDGET = [[3000, 2700, 2600, 340, 172, 400, 900], [300, 420, 330, 60, 0, 0, 130]];
meta.forEach((m, n) => {
  const f = fs.readFileSync(`${W}/${n}.raw`), ab = f.buffer.slice(f.byteOffset, f.byteOffset + f.length), v = m.verts; let o = 0; const F = (T, l) => { const a = new T(ab, o, l); o += l * 4; return a; };
  const pos = F(Float32Array, v * 3), nor = F(Float32Array, v * 3), uv = F(Float32Array, v * 2), ji = F(Uint32Array, v * 4), jw = F(Float32Array, v * 4), idx = F(Uint32Array, m.index);
  const attr = new Float32Array(v * 5); for (let i = 0; i < v; i++) { attr.set(nor.subarray(i * 3, i * 3 + 3), i * 5); attr.set(uv.subarray(i * 2, i * 2 + 2), i * 5 + 3); }
  const lods = BUDGET.map((bud, L) => {
    let at = 0; const I = [];
    m.parts.forEach((len, k) => { const part = idx.slice(at, at + len); at += len; const want = Math.min(len, bud[k] * 3); if (!want) return;
      let [r] = S.simplifyWithAttributes(part, pos, 3, attr, 5, [.4, .4, .4, 1.5, 1.5], null, want, 1, L ? ['Permissive'] : []); if (r.length > want * 1.3) { const q = S.simplifySloppy ? S.simplifySloppy(r, pos, 3, null, want, 1)[0] : r; if (L && q.length > 30) r = q; } I.push(...r); });
    const map = new Map(), ix = new Uint16Array(I.length); I.forEach((q, i) => { if (!map.has(q)) map.set(q, map.size); ix[i] = map.get(q); });
    const N = map.size, p = new Int16Array(N * 4), nn = new Int8Array(N * 4), u = new Uint16Array(N * 2), b = new Uint8Array(N * 4), w = new Uint8Array(N * 4);
    for (const [q, i] of map) { for (let k = 0; k < 3; k++) { p[i * 4 + k] = Math.round(pos[q * 3 + k] / 2.5 * 32767); nn[i * 4 + k] = Math.round(nor[q * 3 + k] * 127); } for (let k = 0; k < 2; k++) u[i * 2 + k] = Math.round(Math.min(1, Math.max(0, uv[q * 2 + k])) * 65535); let s = 0; for (let k = 0; k < 4; k++) { b[i * 4 + k] = ji[q * 4 + k]; w[i * 4 + k] = Math.round(jw[q * 4 + k] * 255); s += w[i * 4 + k]; } w[i * 4] += 255 - s; }
    return { v: N, i: ix.length, pos: push(p), nor: push(nn), uv: push(u), bone: push(b), wt: push(w), idx: push(ix) };
  });
  const pf = fs.readFileSync(`${W}/${n}.pose`), pa = new Float32Array(pf.buffer.slice(pf.byteOffset, pf.byteOffset + pf.length)), h = new Uint16Array(pa.length); pa.forEach((x, i) => h[i] = half(x));
  out.push({ sex: m.sex, height: m.height, pose: push(h), lods }); fs.copyFileSync(`${W}/${n}.webp`, `${O}/${n}.webp`); console.log(n, lods.map(l => l.v + 'v ' + l.i / 3 + 't').join(' | '), (fs.statSync(`${O}/${n}.webp`).size / 1024 | 0) + 'KB');
});
fs.writeFileSync(`${O}/people.bin.json`, JSON.stringify(Buffer.concat(chunks).toString('base64'))); fs.writeFileSync(`${O}/people.json`, JSON.stringify({ bones: meta[0].bones, frames: meta[0].frames, people: out })); console.log('bin KB', off / 1024 | 0);
