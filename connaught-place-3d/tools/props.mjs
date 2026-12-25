// node props.mjs <models dir> <out dir> <meshoptimizer index.js>: Poly Haven glTF (CC0) -> small merged meshes in props.bin.json / props.json
import fs from 'fs'; import { pathToFileURL } from 'url'; import { execFileSync } from 'child_process';
const [M, O, MO] = process.argv.slice(2), { MeshoptSimplifier: S } = await import(pathToFileURL(MO)); await S.ready;
// name: [model, {material index: triangles}, options]
const LIST = {
  chair2: ['dining_chair_02', { 0: 900 }], plastic: ['plastic_monobloc_chair_01', { 0: 700 }], stool: ['bar_chair_round_01', { 0: 700 }], table: ['round_wooden_table_01', { 0: 1300 }, { nodes: [0] }],
  chandelier: ['Chandelier_03', { 0: 4500, 1: 1800 }], lamp: ['hanging_industrial_lamp', { 0: 1800, 1: 200 }], fan: ['ceiling_fan', { 0: 1500 }], mirror: ['ornate_mirror_01', { 0: 900 }], till: ['CashRegister_01', { 0: 900 }],
  croissant: ['croissant', { 0: 260 }], cake: ['strawberry_chocolate_cake', { 0: 900 }], cake2: ['carrot_cake', { 0: 360 }], bun: ['hamburger_buns', { 0: 300 }, { nodes: [0] }], ac: ['exterior_aircon_unit', { 0: 380, 1: 24 }, { nodes: [0] }],
  post: ['street_lamp_01', { 0: 1000, 1: 200, 2: 60 }], pot: ['potted_plant_02', { 0: 400 }, { nodes: [0] }], shrub: ['shrub_03', { 0: 560 }, { nodes: [1], alpha: [0] }],
  tree1: ['tree_small_02', { 2: 700, 0: 900 }, { tree: 1 }], tree2: ['island_tree_01', { 0: 700, 2: 900 }, { tree: 1 }], tree3: ['island_tree_02', { 0: 700, 2: 900 }, { tree: 1 }]
};
const SZ = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, TY = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const chunks = [], out = {}, jobs = []; let off = 0; const push = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - b.length % 4) % 4, at = off; chunks.push(b, Buffer.alloc(pad)); off += b.length + pad; return at; };
const rot = (q, v) => { const [x, y, z, w] = q, [a, b, c] = v, tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
for (const [name, [model, bud, opt = {}]] of Object.entries(LIST)) {
  const g = JSON.parse(fs.readFileSync(`${M}/${model}/${model}.gltf`)), bufs = g.buffers.map(b => fs.readFileSync(`${M}/${model}/${decodeURIComponent(b.uri)}`));
  const acc = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], T = TY[a.componentType], n = N[a.type], st = v.byteStride || n * SZ[a.componentType], r = new T(a.count * n), b = bufs[v.buffer], o = (v.byteOffset || 0) + (a.byteOffset || 0); if (st === n * SZ[a.componentType]) { r.set(new T(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + r.byteLength))); return r; } for (let k = 0; k < a.count; k++) r.set(new T(b.buffer.slice(b.byteOffset + o + k * st, b.byteOffset + o + k * st + n * SZ[a.componentType])), k * n); return r; };
  const parts = []; let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const [mi, tris] of Object.entries(bud)) {
    const P = [], Nn = [], U = [], I = []; let base = 0;
    g.nodes.forEach((nd, ni) => { if (nd.mesh === undefined || opt.nodes && !opt.nodes.includes(ni)) return; const t = opt.nodes?.length === 1 ? [0, nd.translation?.[1] || 0, 0] : nd.translation || [0, 0, 0], q = nd.rotation || [0, 0, 0, 1], s = nd.scale || [1, 1, 1];
      for (const p of g.meshes[nd.mesh].primitives) if (p.material === +mi) { const a = acc(p.attributes.POSITION), n = acc(p.attributes.NORMAL), u = acc(p.attributes.TEXCOORD_0); for (let i = 0; i < a.length; i += 3) { const v = rot(q, [a[i] * s[0], a[i + 1] * s[1], a[i + 2] * s[2]]), m = rot(q, [n[i], n[i + 1], n[i + 2]]); P.push(v[0] + t[0], v[1] + t[1], v[2] + t[2]); Nn.push(...m); } for (const x of u) U.push(x); for (const x of acc(p.indices)) I.push(x + base); base += a.length / 3; } });
    const pos = new Float32Array(P), at = new Float32Array(base * 5); for (let i = 0; i < base; i++) at.set([Nn[i * 3], Nn[i * 3 + 1], Nn[i * 3 + 2], U[i * 2], U[i * 2 + 1]], i * 5);
    let idx = new Uint32Array(I); const want = Math.min(idx.length, tris * 3); idx = S.simplifyWithAttributes(idx, pos, 3, at, 5, [.3, .3, .3, 1, 1], null, want, 1, opt.tree ? ['Prune'] : [])[0]; if (idx.length > want * 1.25) idx = S.simplifyWithAttributes(idx, pos, 3, at, 5, [.1, .1, .1, .2, .2], null, want, 1, ['Permissive', 'Prune'])[0]; if (idx.length > want * 1.6) idx = S.simplifySloppy(idx, pos, 3, null, want, 1)[0];
    const map = new Map(), ix = []; for (const q of idx) { if (!map.has(q)) map.set(q, map.size); ix.push(map.get(q)); }
    const n = map.size, p2 = new Float32Array(n * 3), n2 = new Int8Array(n * 4), u2 = new Float32Array(n * 2); for (const [q, i] of map) { for (let k = 0; k < 3; k++) { p2[i * 3 + k] = pos[q * 3 + k]; n2[i * 4 + k] = Math.round(Nn[q * 3 + k] * 127); lo[k] = Math.min(lo[k], pos[q * 3 + k]); hi[k] = Math.max(hi[k], pos[q * 3 + k]); } u2[i * 2] = U[q * 2]; u2[i * 2 + 1] = U[q * 2 + 1]; }
    const mat = g.materials[mi], ti = mat.pbrMetallicRoughness?.baseColorTexture?.index, uri = ti === undefined ? null : g.images[g.textures[ti].source].uri, blend = mat.alphaMode === 'BLEND' && !opt.alpha; let map1 = null;
    if (uri) { map1 = uri.split('/').pop().replace(/_diff_1k|_1k/, '').replace(/\.\w+$/, '') + (opt.alpha?.includes(+mi) ? '_a' : ''); jobs.push([`${M}/${model}/${uri}`, opt.alpha?.includes(+mi) ? `${M}/${model}/alpha.jpg` : '', `${O}/${map1}.webp`]); }
    parts.push({ v: n, i: ix.length, pos: push(p2), nor: push(n2), uv: push(u2), idx: push(new Uint16Array(ix)), map: map1, kind: opt.alpha?.includes(+mi) ? 'leaf' : blend ? 'glass' : map1 ? 'solid' : 'bulb' });
  }
  out[name] = { size: hi.map((h, k) => +(h - lo[k]).toFixed(3)), min: lo.map(x => +x.toFixed(3)), parts }; console.log(name, JSON.stringify(out[name].size), JSON.stringify(out[name].min), parts.map(p => p.i / 3 + 't').join(' '));
}
fs.writeFileSync(`${O}/props.bin.json`, JSON.stringify(Buffer.concat(chunks).toString('base64'))); fs.writeFileSync(`${O}/props.json`, JSON.stringify(out)); fs.writeFileSync('/dev/stdout', 'bin KB ' + (off / 1024 | 0) + '\n');
execFileSync('python3', ['-c', `
import sys,json
from PIL import Image
for a,b,o in json.loads(sys.stdin.read()):
    im=Image.open(a).convert('RGB').resize((512,512),Image.LANCZOS)
    if b: im.putalpha(Image.open(b).convert('L').resize((512,512),Image.LANCZOS))
    im.save(o,quality=80,method=6,exact=True)`], { input: JSON.stringify(jobs) });
