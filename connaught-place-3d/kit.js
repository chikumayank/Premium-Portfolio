import * as T from './vendor/three.module.min.js';
export { T };
export const D = Math.PI / 180, V = (x, y, z) => new T.Vector3(x, y, z);
export const pol = (r, deg, y = 0) => V(r * Math.sin(deg * D), y, -r * Math.cos(deg * D));
export const bearing = (x, z) => ((Math.atan2(x, -z) / D) + 360) % 360;
export const diff = (a, b) => ((a - b + 540) % 360) - 180;
let seed = 7; export const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const u = seed / 2147483647; return b === undefined ? u * a : a + u * (b - a); };
export const pick = a => a[Math.floor(rnd(a.length))];

// Collects many small shapes into one vertex-coloured geometry.
const cache = {};
const cyl = (rt, rb, s) => cache[[rt, rb, s]] ||= new T.CylinderGeometry(rt, rb, 1, s);
const cube = new T.BoxGeometry(1, 1, 1), ball = new T.SphereGeometry(1, 10, 7), blob = new T.IcosahedronGeometry(1, 1);
export class Batch {
  constructor(uv = .25) { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.k = uv; this.m = new T.Matrix4(); }
  at(x, y, z, ry = 0) { this.m = new T.Matrix4().makeRotationY(ry).setPosition(x, y, z); return this; }
  add(g, m, col, warp) {
    const M = this.m.clone().multiply(m), N = new T.Matrix3().getNormalMatrix(M), c = new T.Color(col), base = this.p.length / 3;
    const P = g.attributes.position, G = g.attributes.normal, v = V(), n = V();
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(M); n.fromBufferAttribute(G, i).applyMatrix3(N).normalize();
      this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.c.push(c.r, c.g, c.b);
      const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z), k = this.k;
      ay > ax && ay > az ? this.u.push(v.x * k, v.z * k) : ax > az ? this.u.push(v.z * k, v.y * k) : this.u.push(v.x * k, v.y * k);
    }
    if (g.index) for (const q of g.index.array) this.i.push(base + q); else for (let q = 0; q < P.count; q++) this.i.push(base + q);
    return this;
  }
  mat(x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) { return new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy, sz)); }
  // y is always the bottom of the shape
  box(x, y, z, w, h, d, col = '#fff', ry = 0, rx = 0, rz = 0) { return this.add(cube, this.mat(x, y + h / 2, z, w, h, d, rx, ry, rz), col); }
  cyl(x, y, z, rb, rt, h, col = '#fff', s = 12) { return this.add(cyl(rt, rb, s), this.mat(x, y + h / 2, z, 1, h, 1), col); }
  ball(x, y, z, r, col = '#fff', sy = 1) { return this.add(ball, this.mat(x, y, z, r, r * sy, r), col); }
  blob(x, y, z, r, col, sy = 1) { return this.add(blob, this.mat(x, y, z, r, r * sy, r, 0, rnd(6)), col); }
  // flat ring sector between two radii and two bearings
  ring(r0, r1, a0, a1, y, col = '#fff', wall = 0) {
    const n = Math.max(2, Math.ceil((a1 - a0) / 3)), g = new T.BufferGeometry(), p = [], N = [], ix = [];
    const strip = (f0, f1, nf) => { const b = p.length / 3; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, u = f0(a), w = f1(a), q = nf(a); p.push(u.x, u.y, u.z, w.x, w.y, w.z); N.push(q.x, q.y, q.z, q.x, q.y, q.z); if (i < n) { const j = b + i * 2; ix.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } } };
    strip(a => pol(r1, a, y), a => pol(r0, a, y), () => V(0, 1, 0));
    if (wall) { strip(a => pol(r0, a, y), a => pol(r0, a, y - wall), a => pol(-1, a)); strip(a => pol(r1, a, y - wall), a => pol(r1, a, y), a => pol(1, a)); }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(ix);
    return this.add(g, new T.Matrix4(), col);
  }
  geo(warp) {
    const g = new T.BufferGeometry(), p = this.p;
    if (warp) for (let i = 0; i < p.length; i += 3) p[i] *= warp(p[i + 2]);
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i);
    return g;
  }
  mesh(mat, shadow = true) { const m = new T.Mesh(this.geo(), mat); m.castShadow = m.receiveShadow = shadow; return m; }
}
export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
export function tex(c, rep = true) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; }
const speck = (base, amp, n = 9000, big = 0) => tex(canvas(256, 256, (g, w) => {
  g.fillStyle = base; g.fillRect(0, 0, w, w);
  for (let i = 0; i < big; i++) { const x = rnd(w), y = rnd(w), r = rnd(15, 50), d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, `rgba(70,55,40,${rnd(.09)})`); d.addColorStop(1, 'rgba(70,55,40,0)'); g.fillStyle = d; g.fillRect(0, 0, w, w); }
  for (let i = 0; i < n; i++) { g.fillStyle = rnd() < .5 ? `rgba(0,0,0,${rnd(amp)})` : `rgba(255,255,255,${rnd(amp)})`; g.fillRect(rnd(w), rnd(w), 1.6, 1.6); }
}));
const tiles = (base, line, n, amp = 9) => tex(canvas(256, 256, (g, w) => {
  const s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = rnd(-amp, amp); g.fillStyle = base; g.fillRect(i * s, j * s, s, s); g.fillStyle = v > 0 ? `rgba(255,255,255,${v / 90})` : `rgba(0,0,0,${-v / 90})`; g.fillRect(i * s, j * s, s, s); g.strokeStyle = line; g.lineWidth = 1.5; g.strokeRect(i * s, j * s, s, s); }
}));
// Interiors glow a little with their own colour so rooms read as lit even at night.
const lit = (m, k) => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * ${k.toFixed(2)};`); }; m.customProgramCacheKey = () => 'lit' + k; return m; };
const std = o => new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, ...o });
export const mats = {
  plaster: std({ map: speck('#fffdf8', .04, 6000, 14) }), asphalt: std({ map: speck('#8c8b89', .22, 16000, 8), roughness: .95 }),
  paving: std({ map: tiles('#e8e2d6', 'rgba(90,75,60,.45)', 4), roughness: .8 }), grass: std({ map: speck('#dfe6d2', .3, 20000, 10), roughness: 1 }),
  plain: std({}), shell: lit(std({ map: tiles('#ffffff', 'rgba(90,75,60,.10)', 4, 2) }), .5), room: lit(std({ roughness: .6 }), .32),
  front: lit(std({ roughness: .5 }), .06), leaf: std({ roughness: 1, flatShading: true }),
  metal: std({ roughness: .3, metalness: .75 }), gold: std({ roughness: .25, metalness: .9 }),
  paint: std({ roughness: .28, metalness: .25 }),
  glass: new T.MeshStandardMaterial({ color: '#cfe3e6', roughness: .05, metalness: .3, transparent: true, opacity: .2, depthWrite: false }),
  window: new T.MeshStandardMaterial({ color: '#26343b', roughness: .12, metalness: .55, emissive: '#ffc477', emissiveIntensity: 0 }),
  lamp: new T.MeshStandardMaterial({ color: '#fff6df', emissive: '#ffdf9e', emissiveIntensity: .15 }),
  water: new T.MeshStandardMaterial({ color: '#4d8a97', roughness: .06, metalness: .5 })
};
export function instanced(geo, mat, list, shadow = true) {
  const m = new T.InstancedMesh(geo, mat, list.length); list.forEach((x, i) => { m.setMatrixAt(i, x.m || x); if (x.c) m.setColorAt(i, new T.Color(x.c)); });
  m.castShadow = m.receiveShadow = shadow; m.computeBoundingSphere(); return m;
}
export const place = (p, ry = 0, s = 1) => new T.Matrix4().compose(p, new T.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), typeof s === 'number' ? V(s, s, s) : s);
// Lettered board as a texture. Names are set in ordinary typefaces, not brand artwork.
export function board(text, bg, ink, font, w = 512, h = 96, sub) {
  return canvas(w, h, g => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.globalAlpha = .45; g.lineWidth = 2; g.strokeRect(6, 6, w - 12, h - 12); g.globalAlpha = 1;
    let s = h * (sub ? .5 : .62); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink;
    do { g.font = `700 ${s}px "${font}", Mukta, sans-serif`; s -= 2; } while (g.measureText(text).width > w - 44 && s > 10);
    g.fillText(text, w / 2, sub ? h * .4 : h * .54);
    if (sub) { g.font = `600 ${h * .2}px Mukta, sans-serif`; g.fillText(sub, w / 2, h * .8); }
  });
}
export const plate = (c, w, h, glow = .35) => { const t = tex(c, false); return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: glow, roughness: .6 })); };
