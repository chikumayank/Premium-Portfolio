import { T, V, mats, lit, sliced } from './kit.js';
// Photo-scanned furniture, trees and surfaces (Poly Haven, CC0), prepared by tools/props.mjs, leaves.py and textures.py.
export const props = {}, photo = {}, cards = [];
const base = new URL('assets/', import.meta.url), loader = new T.TextureLoader();
async function pic(name, { srgb = true, rep = 1, flip = true, wrap = true } = {}) {
  const t = await loader.loadAsync(new URL(name + '.webp', base).href); t.flipY = flip; if (srgb) t.colorSpace = T.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; return t;
}
export async function loadProps() {
  const [meta, bin, at] = await Promise.all([fetch(new URL('props.json', base)).then(r => r.json()), fetch(new URL('props.bin', base)).then(r => r.arrayBuffer()), fetch(new URL('cards.json', base)).then(r => r.json())]);
  cards.push(...at); const maps = {}, get = n => maps[n] ||= pic(n, { flip: false });
  await Promise.all(Object.entries(meta).map(async ([name, p]) => {
    const parts = await Promise.all(p.parts.filter(q => q.i).map(async q => {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(bin, q.pos, q.v * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(bin, q.nor, q.v * 4), 4, true)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(bin, q.uv, q.v * 2), 2)); g.setIndex(new T.BufferAttribute(new Uint16Array(bin, q.idx, q.i), 1));
      const map = q.map ? await get(q.map) : null, k = q.kind, mat = k === 'bulb' ? mats.lamp : lit(new T.MeshStandardMaterial({ map, roughness: /Chandelier/.test(q.map) ? .32 : /mirror/.test(q.map) ? .3 : .7, metalness: /Chandelier/.test(q.map) ? .55 : 0, ...(k === 'leaf' ? { alphaTest: .45, side: T.DoubleSide } : k === 'glass' ? { transparent: true, opacity: .9, depthWrite: false } : {}) }), /tree|shrub|ac_|aircon/.test(q.map) ? .02 : .14);
      return { g, mat };
    })); props[name] = { size: p.size, min: p.min, parts };
  }));
  // surfaces
  const S = async (key, m, name, rep, nrm, amt = 1) => { m.map = await pic('t_' + name, { rep }); if (nrm) { m.normalMap = await pic('n_' + name, { rep, srgb: false }); m.normalScale.set(amt, amt); } m.needsUpdate = true; };
  await Promise.all([S('plaster', mats.plaster, 'plaster', 1, 1, .7), mats.shell.map = await pic('t_terrazzo'), mats.wall.map = await pic('t_plaster'), S('road', mats.asphalt, 'road', 2.6, 1, .9), S('paving', mats.paving, 'paving', .8, 1, .8), S('grass', mats.grass, 'grass', 2.4, 1, 1.2), S('', mats.marble, 'marble', .7), S('', mats.terrazzo, 'terrazzo', 1), S('', mats.wood, 'wood', .8), S('', mats.shutter, 'shutter', 1, 1, 1), S('', mats.stone, 'stone', 1, 1, 1),
    ...[0, 1, 2].map(async i => { mats['leaves' + i].map = await pic('leaves' + i, { wrap: false }); }), ...['day', 'dusk'].map(async n => { const t = photo[n] = await pic('sky_' + n, { wrap: false }); t.wrapS = T.RepeatWrapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter; })]);
}
/** instanced copies: list of matrices, already in the group's own frame */
export function scatter(group, name, list, shadow = true) {
  if (!list.length) return; for (const { g, mat } of props[name].parts) { const m = new T.InstancedMesh(g, mat, list.length); list.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = shadow && !mat.transparent; m.receiveShadow = true; m.userData.shared = 1; m.computeBoundingSphere(); group.add(m); }
}
export const settle = (b, group, city = false) => { for (const k in b.props) if (city) for (const { g, mat } of props[k].parts) group.add(sliced(g, mat, b.props[k], !mat.transparent && k !== 'ac')); else scatter(group, k, b.props[k], false); };
