import { T, D, V, pol, diff, rnd, pick, Batch, mats, sliced as instanced, place, plate, board, tex, canvas } from './kit.js';
import { cards, props, settle } from './props.js';
import { buildMiddle } from './middle.js';
import { buildFronts, throwLight, LAMPS } from './fronts.js';
import { R, roads, blocks, shops, gates, carts } from './data.js';

export const FLOOR = .3, INW = 10;
export const units = [];
const gap = { in: 3.1, out: 2, far: 0 }, WALL = { in: R.inWall, out: R.outWall, far: R.farWall };
const nearRoad = (b, half, key) => roads.some(q => (!key || q[key]) && Math.abs(diff(b, q.b)) < half);

for (const [id, ring, a0, a1] of blocks) {
  const g = gap[ring], wall = WALL[ring], n = Math.round((a1 - a0 - 2 * g) * D * wall / INW), step = (a1 - a0 - 2 * g) / n;
  for (let i = 0; i < n; i++) {
    const b = a0 + g + step * (i + .5), o = pol(wall, b), ry = ring === 'out' ? Math.PI - b * D : -b * D;
    units.push({ id: units.length, block: id, ring, b, step, o, ry, w: 2 * wall * Math.tan(step * D / 2), shop: null });
  }
}
for (const [id] of blocks) { const L = units.filter(u => u.block === id); L[0].end = L.at(-1).end = 1; }
for (const s of shops) { // each shop takes the free bay closest to its mapped bearing
  const home = blocks.find(k => k[1] === s.ring && (s.b >= k[2] && s.b < k[3] || s.b + 360 >= k[2] && s.b + 360 < k[3]))[0], u = units.filter(u => u.ring === s.ring && u.block === home && !u.shop).sort((a, b) => Math.abs(diff(a.b, s.b)) - Math.abs(diff(b.b, s.b)))[0];
  if (!u) { console.warn('no free bay for', s.name); continue; }
  if (s.kind === 'closed') { u.was = s; continue; }
  u.shop = s; s.addr ||= (u.block === 'Regal' ? 'Regal Building' : u.block + ' Block') + (s.ring === 'in' ? ', Inner Circle' : ', Outer Circle');
}
export const warp = ring => z => ring === 'out' ? (R.outWall + z) / R.outWall : (WALL[ring] - z) / WALL[ring];
export const toLocal = (u, x, z) => { const dx = x - u.o.x, dz = z - u.o.z, c = Math.cos(u.ry), s = Math.sin(u.ry); return [dx * c - dz * s, dx * s + dz * c]; };
export const toWorld = (u, x, z, y = 0) => V(u.o.x + x * Math.cos(u.ry) + z * Math.sin(u.ry), y, u.o.z - x * Math.sin(u.ry) + z * Math.cos(u.ry));
export function unitAt(x, z) {
  const r = Math.hypot(x, z), ring = r > 161 && r < 184 ? 'in' : r > 277 && r < 299.5 ? 'out' : r > 349 && r < 372 ? 'far' : 0; if (!ring) return null;
  const b = Math.atan2(x, -z) / D;
  return units.find(u => u.ring === ring && Math.abs(diff(b, u.b)) <= u.step / 2 + .001) || null;
}

// One bay of the colonnade, ten metres wide. Every bay in the circle is an instance of this.
export const PIERS = u => u.end ? [-4.5, -3.4, 3.4, 4.5] : [-5, -1.667, 1.667, 5];
const face = (b, x, y, z, w, h, tile) => b.card(V(x, y + h / 2, z), w, new T.Euler(0, 0, 0), '#fff', V(x, y + h / 2, z - 60), h, tile);
// end: the taller corner piece that closes each block, with paired columns and an arched window
function bay(ring, end) {
  const p = new Batch(.22), w = new Batch(), f = new Batch(.5), l = new Batch(), W = '#fffdf8', S = '#ece7dc', E = 1.001, IRON = '#2a2b2d';
  f.box(0, 0, 2.6, 10, FLOOR, 5.4, '#d8cbb5'); f.box(0, FLOOR, 5.1, 10, .02, .35, '#a89880');
  const column = (x, y, h, r, z = 4.65) => {
    p.box(x, y, z, r * 2.75, .14, r * 2.75, W); p.cyl(x, y + .14, z, r * 1.32, r * 1.32, .09, W, 20); p.cyl(x, y + .23, z, r * 1.18, r * 1.04, .08, W, 20);
    p.cyl(x, y + .31, z, r, r * .97, h * .34, W, 20); p.cyl(x, y + .31 + h * .34, z, r * .97, r * .82, h * .66 - .72, W, 20);
    p.cyl(x, y + h - .5, z, r * .92, r * .92, .05, W, 20); p.cyl(x, y + h - .45, z, r * .83, r * .84, .13, W, 20); p.cyl(x, y + h - .32, z, r * .86, r * 1.22, .15, W, 20); p.box(x, y + h - .17, z, r * 2.6, .17, r * 2.6, W);
  };
  p.box(0, 5, 2.4, 10 * E, .35, 4.8, '#f4efe4'); l.cyl(0, 4.72, 2.4, .1, .26, .24, '#fff', 12); // veranda ceiling
  const D2 = end ? .25 : 0;
  p.box(0, 5, 4.65 + D2 / 2, 10 * E, .16, .74 + D2, W); p.box(0, 5.16, 4.65 + D2 / 2, 10 * E, .14, .8 + D2, W); p.box(0, 5.3, 4.6 + D2 / 2, 10 * E, .95, .74 + D2, W); p.box(0, 6.25, 4.66 + D2 / 2, 10 * E, .1, 1.05 + D2, W); p.box(0, 6.35, 4.7 + D2 / 2, 10 * E, .16, 1.4 + D2, W); p.box(0, 6.2, 2.2, 10 * E, .3, 4.6, S);
  p.box(0, 6.51, 4.2, 10 * E, end ? 4.6 : 3.5, .3, W);
  if (!end) {
    for (const x of [-5, -1.667, 1.667]) { if (ring === 'out') for (const s of [-.31, .31]) column(x + s, FLOOR, 4.7, .225); else column(x, FLOOR, 4.7, .33); p.box(x, 6.51, 4.52, .5, 3.42, .42, W); p.box(x, 6.51, 4.56, .62, .2, .5, W); p.box(x, 9.72, 4.56, .62, .18, .5, W); }
    for (const x of [-3.333, 0, 3.333]) { face(w, x, 6.62, 4.39, 2.45, 2.62, 0); p.box(x, 7.2, 4.42, 2.6, .09, .24, W); p.box(x, 9.24, 4.42, 2.7, .07, .22, W); for (const s of [-1, 1]) p.box(x + s * 1.27, 6.55, 4.4, .1, 2.7, .16, W); p.box(x, 9.34, 4.37, 2.5, .48, .06, S); }
    p.box(0, 9.92, 4.45, 10 * E, .34, .74, W); p.box(0, 10.26, 4.55, 10 * E, .14, 1.15, W); p.box(0, 10.4, 4.5, 10 * E, .16, .5, W);
    for (const y of [10.86, 11.42]) p.box(0, y, 4.5, 10 * E, .035, .035, IRON); for (let i = 0; i < 28; i++) p.box(-4.9 + i * .357, 10.56, 4.5, .022, .9, .022, IRON); for (const x of [-5, -1.667, 1.667]) p.box(x, 10.5, 4.5, .06, 1, .06, IRON);
  } else {
    for (const x of [-4.5, -3.4, 3.4, 4.5]) { column(x, FLOOR, 4.7, .36, 4.72); column(x, 7.35, 3.7, .27, 4.78); } for (const s of [-1, 1]) { p.box(s * 3.95, 6.51, 4.72, 1.95, .76, .92, W); p.box(s * 3.95, 7.24, 4.72, 2.06, .11, 1.02, W); p.box(s * 2.45, 6.51, 4.4, .5, 4.5, .25, W); }
    face(w, 0, 6.9, 4.4, 2.9, 3.9, 1); p.add(new T.TorusGeometry(1.52, .12, 6, 26, Math.PI), p.mat(0, 9.35, 4.4, 1, 1, 1), W); for (const s of [-1, 1]) { p.box(s * 1.52, 6.7, 4.42, .24, 2.66, .22, W); p.box(s * 1.52, 9.28, 4.44, .34, .13, .3, W); } p.box(0, 10.74, 4.46, .34, .42, .3, W); p.box(0, 6.72, 4.46, 3.5, .16, .34, W);
    p.box(0, 11.05, 4.7, 10 * E, .22, 1, W); p.box(0, 11.27, 4.6, 10 * E, .4, .9, W); p.box(0, 11.67, 4.7, 10 * E, .1, 1.35, W); p.box(0, 11.77, 4.75, 10 * E, .14, 1.65, W); p.box(0, 11.9, 4.5, 10 * E, .8, .4, W); p.box(0, 12.7, 4.5, 10 * E, .1, .56, W); for (const s of [-1, 1]) { p.box(s * 3.95, 11.9, 4.55, 1.9, 1.05, .7, W); p.box(s * 3.95, 12.95, 4.55, 2.1, .12, .9, W); }
    p.box(0, 10.2, 2.1, 10 * E, 1.75, 4.1, S);
  }
  p.box(0, 10.2, -5.3, 10 * E, .2, 19.4, '#cfc7b6');             // roof
  p.box(0, 0, -14.85, 10 * E, 10.9, .3, '#d9cfba');            // rear wall to Middle Circle
  for (const x of [-5, 5]) p.box(x * .998, 0, -7.4, .05, 6.4, 14.8, '#e8dfcd');
  p.box(0, 5.02, -7.4, 10, .3, 14.8, '#efe9dc');
  const z = warp(ring); return { plaster: p.geo(z), sash: w.geo(z), paving: f.geo(z), lamp: l.geo(z) };
}
// the boards shops stand by their doors: name, and a line or two in chalk colours (invented)
const EATS = ['cafe', 'bakery', 'shake', 'resto', 'south', 'sweets', 'fast', 'bar'], SAY = [[['अंदर आइए', 'पहली मंज़िल भी', 'खुला है'], ['नया माल', 'आ गया है', 'देखकर जाइए'], ['SALE', 'आख़िरी 3 दिन', 'अंदर देखें'], ['आइए', 'AC चालू है', '10:30 से 8:30']], [['आज का ख़ास', 'थाली गरमागरम', 'बैठने की जगह है'], ['चाय · Coffee', 'ताज़ा नाश्ता', 'Family के लिए भी'], ['भूख लगी है?', 'अंदर आइए', 'Pack भी करते हैं']]];
function standees(list) {
  const C = 8, w = 256, h = 400, rows = Math.ceil(list.length / C) || 1, t = tex(canvas(C * w, rows * h, g => list.forEach(([{ shop: s }], i) => { g.save(); g.translate(i % C * w, Math.floor(i / C) * h); g.fillStyle = '#23201d'; g.fillRect(0, 0, w, h); g.fillStyle = s.bg; g.fillRect(12, 12, w - 24, 92); g.textAlign = 'center'; g.textBaseline = 'middle';
    const say = (q, y, z, c, f) => { g.fillStyle = c; do { g.font = `700 ${z}px ${f}, Mukta, sans-serif`; z -= 2; } while (g.measureText(q).width > w - 44 && z > 9); g.fillText(q, w / 2, y); }, L = SAY[EATS.includes(s.kind) ? 1 : 0], q = L[i % L.length]; say(s.name, 60, 46, s.ink, `"${s.font}"`); say(q[0], 172, 50, '#ffd873', 'Khand'); say(q[1], 244, 38, '#f6f1e4', 'Mukta'); say(q[2], 304, 32, '#bfe3d0', 'Mukta'); g.strokeStyle = '#f6f1e488'; g.lineWidth = 3; g.strokeRect(12, 12, w - 24, h - 24); g.restore(); })), false), P = [], N = [], U = [], I = [];
  list.forEach(([, m], i) => { const c = i % C, r = Math.floor(i / C), M = m.clone().multiply(new T.Matrix4().makeRotationX(-.16).setPosition(0, .575, 0)), n = V(0, 0, 1).transformDirection(M), o = i * 4; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const p = V((a - .5) * .64, (b - .5) * 1.06, .036).applyMatrix4(M); P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); U.push((c + a) / C, 1 - (r + 1 - b) / rows); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); });
  const g = new T.BufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(v, n)); g.setIndex(I); return new T.Mesh(g, new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: .12, roughness: .7 }));
}
function shopParts() {
  const gl = new Batch(), sh = new Batch(.5), fl = new Batch(.5), rs = new Batch(.45), cl = new Batch();
  for (const s of [-1, 1]) { gl.box(s * 2.75, .44, -.24, 2.9, 2.94, .03); gl.box(s * 1.24, FLOOR, -.95, .05, 2.6, 1.15); }
  fl.box(0, FLOOR - .02, -7.4, 9.4, .04, 14.4, '#fff'); sh.box(0, 4.82, -7.4, 9.4, .1, 14.4, '#fff'); sh.box(0, FLOOR, -14.55, 9.4, 4.6, .1, '#f0ece6');
  for (const s of [-1, 1]) { sh.box(s * 4.68, FLOOR, -7.4, .1, 4.6, 14.4, '#e6e1d8'); sh.box(s * 4.6, FLOOR, -7.4, .1, .25, 14.4, '#8a7a66'); }
  // shuttered front with an office stair door
  rs.box(-1.2, FLOOR, -.16, 6, 3.55, .1, '#a9b3ae'); cl.box(-1.2, FLOOR, -.12, 6, .1, .08, '#5f6764');
  cl.box(3.1, FLOOR, -.18, 1.7, 2.9, .12, '#5b4030'); cl.box(3.1, 3.2, -.15, 1.7, .5, .12, '#d9d2c0'); cl.box(0, 3.85, -.2, 10, 1.2, .4, '#ddd3bf'); cl.box(-4.6, FLOOR, -.16, .8, 3.7, .4, '#ddd3bf'); cl.box(4.5, FLOOR, -.16, 1, 3.7, .4, '#ddd3bf'); cl.box(2, FLOOR, -.2, .45, 3.7, .4, '#ddd3bf');
  return { gl: gl.geo(), sh: sh.geo(), fl: fl.geo(), rs: rs.geo(), cl: cl.geo() };
}
const floorOf = { cafe: 'wood', bar: 'wood', books: 'wood', shoes: 'wood', khadi: 'wood', art: 'wood', sport: 'wood', bakery: 'terrazzo', shake: 'terrazzo', south: 'terrazzo', fast: 'terrazzo', toys: 'terrazzo', sweets: 'terrazzo', cinema: 'terrazzo' };
const tint = { cafe: '#dcc3a0', bakery: '#f3e2c4', shake: '#eef0ea', resto: '#eadcc0', south: '#f0dcae', sweets: '#fbeed6', fast: '#f4e3cf', bar: '#8a6248', cloth: '#f7f5f0', sport: '#e6e9ec', shoes: '#efe5d6', khadi: '#ecd9b6', watch: '#cdd3d8', jewel: '#ecd8dc', books: '#d8b98a', beauty: '#fbe9ec', tech: '#e3e9ee', toys: '#fdf3d0', art: '#ffffff', cinema: '#5a1c24' };

const petal = new T.IcosahedronGeometry(1, 0);
export const FENCE = 152.45, fenced = b => { b = (b + 360) % 360; const k = b % 15; return k > 2.2 && k < 11 && !nearRoad(b, 6.6, 'inner') && !(b > 184 && b < 243) && !gates.some(q => Math.abs(diff(b, q[1])) < 2.4) && !carts.some(q => q[1] > 150 && q[1] < 160 && Math.abs(diff(b, q[2])) < 1.6); };
export const solids = []; // round obstacles: x, z, radius
export const spots = [];  // things that answer to E: {x,z,r,label,...}
export const potted = (b, x, y, z, s = 1.3) => { b.prop('pot', x, y, z, rnd(6), s); for (let i = 0; i < 3; i++) b.prop('shrub', x + rnd(-.08, .08) * s, y + .24 * s, z + rnd(-.08, .08) * s, rnd(6), s * rnd(1.5, 2.1)); };
const endWalls = []; const solid = (p, r) => solids.push([p.x, p.z, r]);

export function buildCity(scene) {
  const city = new T.Group(); scene.add(city); const out = { city };
  for (const ring of ['in', 'out', 'far']) {
    for (const end of [0, 1]) { const g = bay(ring, end), W = u => place(u.o, u.ry, V(u.w / INW, 1, 1));
    for (const b of blocks.filter(q => q[1] === ring)) { const L = units.filter(u => u.block === b[0] && !!u.end === !!end).map(u => ({ m: W(u), c: new T.Color().setHSL(rnd(.09, .13), rnd(0, .1), rnd(.93, 1)) })); for (const k in g) city.add(instanced(g[k], mats[k], k === 'plaster' ? L : k === 'sash' ? L.map(q => ({ m: q.m, c: rnd() < .62 ? '#ffffff' : '#dfe3e6' })) : L.map(q => q.m), k !== 'sash' && k !== 'lamp')); } }
  }
  const s = shopParts(), open = units.filter(u => u.shop), shut = units.filter(u => !u.shop), at = u => place(u.o, u.ry, V(u.w / INW, 1, 1));
  out.fronts = buildFronts(city, open, shut, at, tint); city.add(instanced(s.sh, mats.wall, open.map(u => ({ m: at(u), c: tint[u.shop.kind] })), false), instanced(s.cl, mats.front, shut.map(u => ({ m: at(u), c: pick(['#ffffff', '#f0e6d2', '#dfe6e0', '#e8d4c4', '#d6dce0']) }))), instanced(s.rs, mats.shutter, shut.map(u => ({ m: at(u), c: pick(['#ffffff', '#cfd8d4', '#b7c6cf', '#d8cdb8', '#c9d4c0']) }))));
  for (const f of ['marble', 'terrazzo', 'wood']) city.add(instanced(s.fl, mats[f], open.filter(u => (floorOf[u.shop.kind] || 'marble') === f).map(u => ({ m: at(u) })), false));
  const gl = instanced(s.gl, mats.glass, open.map(at), false); gl.renderOrder = 3; city.add(gl);

  // ground
  const road = new Batch(.12), pave = new Batch(.4), grass = new Batch(.12), paint = new Batch();
  road.ring(0, R.world + 60, 0, 360, 0, '#77767a');
  grass.ring(R.edge, R.world + 60, 0, 360, .02, '#939268');
  for (const q of roads.filter(q => q.out)) { // radial roads run out through the green edge
    const L = R.world - R.edge + 60, m = pol(R.edge + L / 2, q.b); road.at(m.x, 0, m.z, -q.b * D).box(0, 0, 0, 17, .05, L, '#77767a');
    for (const x of [-10, 10]) pave.at(m.x, 0, m.z, -q.b * D).box(x, 0, 0, 3.4, .16, L, '#cdbfa8');
    for (let r = R.outRoad + 6; r < R.world; r += 9) { const c = pol(r, q.b); paint.at(c.x, 0, c.z, -q.b * D).box(0, .05, 0, .16, .012, 4, '#f2efe4'); }
  }
  road.at(0, 0, 0); pave.at(0, 0, 0); paint.at(0, 0, 0);
  pave.ring(R.lawn, R.parkEdge, 0, 360, .15, '#d2c5af', .15);
  for (const b of blocks) {
    if (b[1] === 'far') { pave.ring(R.outRoad + 2, R.farWall - 5, b[2], b[3], .15, '#c9b9a0', .15); continue; }
    const [r0, r1, r2, r3] = b[1] === 'in' ? [R.inRoad + 3, R.inCol + .2, R.inRear - .3, R.inRear + 1.6] : [R.outCol - .2, R.outKerb, R.outRear - 1.6, R.outRear + .3], g = gap[b[1]];
    pave.ring(r0, r1, b[2] + g, b[3] - g, .15, '#c9b9a0', .15); pave.ring(r2, r3, b[2] + g, b[3] - g, .15, '#b5a993', .15);
  }
  for (let i = 0; i < roads.length; i++) { if (!roads[i].out) continue; const a = roads[i].b, n = roads.filter(q => q.out).map(q => q.b).sort((x, y) => x - y), k = n.indexOf(a), z = k === n.length - 1 ? n[0] + 360 : n[k + 1]; pave.ring(R.outRoad, R.outRoad + 6, a + 1.8, z - 1.8, .15, '#c9b9a0', .15); }
  pave.ring(R.inRoad + 3, R.outKerb, 187.1, 239.4, .15, '#cbbda5', .15); grass.ring(172, 296, 190, 200, .24, '#6f9448', .1); grass.ring(172, 296, 212, 236, .24, '#6f9448', .1);
  for (const [r, n] of [[126.5, 72], [322, 180]]) for (let i = 0; i < n; i++) paint.ring(r - .08, r + .08, i * 360 / n, i * 360 / n + 180 / n, .015, '#f2efe4');
  for (const q of roads) for (const r of [...(q.inner ? [R.parkEdge + 1.5, R.outKerb + 1] : []), ...(q.out ? [R.outRoad - 5] : [])]) for (let i = -5; i <= 5; i++) { const c = pol(r + 1.4, q.b + (i * 1.15 / r) / D); paint.at(c.x, 0, c.z, -q.b * D).box(0, .012, 0, .55, .012, 3.4, '#f4f1e8'); }
  for (const q of roads.filter(q => q.inner)) for (let r = R.parkEdge + 1.4; r < R.inRoad - .8; r += 1.25) { const c = pol(r, q.b + 5); paint.at(c.x, 0, c.z, -(q.b + 5) * D).box(0, .013, 0, 5.2, .012, .58, '#f4f1e8'); } // zebra crossings from the arcade to the park
  paint.at(0, 0, 0);

  // Central Park
  grass.ring(0, R.lawn, 0, 360, .1, '#7fa052');
  for (const [a, b] of [[24, 28], [52, 57], [90, 97]]) pave.ring(a, b, 0, 360, .16, '#cc9f7c', .1);
  for (const q of roads.filter(q => q.inner)) { const m = pol(65.5, q.b); pave.at(m.x, 0, m.z, -q.b * D).box(0, 0, 0, 5, .165, 79, '#d8b394'); } pave.at(0, 0, 0);
  pave.ring(0, 24, 0, 360, .17, '#d9b79a', .1);
  const out_leaf = new Batch(), p = new Batch(.3), water = new Batch(), lamp = new Batch(), leaf = new Batch(), wood = new Batch(), metal = new Batch();
  for (let i = 0; i < 5; i++) p.ring(60 + i * 3.2, 63.3 + i * 3.2, 322, 374, .35 + i * .38, ['#d6c3a5', '#c9a88a'][i % 2], .5); // open-air seating
  out.amph = b => Math.abs(diff(b, 348)) < 28;
  p.ring(28, 48, 327, 369, .5, '#b98a6a', .5); // stage
  p.ring(9, 10, 0, 360, .75, '#efe6d4', .6); water.ring(0, 9.1, 0, 360, .55); p.cyl(0, .1, 0, 1.6, 1.1, 1.1, '#efe6d4'); p.cyl(0, 1.2, 0, .5, 2.4, .5, '#efe6d4', 20); p.cyl(0, 1.7, 0, .3, .2, 1, '#efe6d4'); solids.push([0, 0, 10.4]);
  for (const b of [47, 92, 214, 272]) { const c = pol(74, b); p.at(c.x, 0, c.z); p.ring(5, 5.6, 0, 360, .5, '#efe6d4', .5); water.at(c.x, 0, c.z).ring(0, 5.05, 0, 360, .36); solid(c, 6); } p.at(0, 0, 0); water.at(0, 0, 0);
  const F = pol(38, 184); metal.cyl(F.x, 0, F.z, .5, .22, 63, '#d9dde0', 14); metal.ball(F.x, 63.3, F.z, .5, '#d9b14a'); p.cyl(F.x, 0, F.z, 4.5, 4.2, .5, '#a8412b', 28); p.cyl(F.x, .5, F.z, 2.6, 2.4, .6, '#e9dcc2', 28); solid(F, 4.8); out.pole = F;

  // trees, hedges, benches, lamps
  const spotsFor = [[], [], [], []];
  const tree = (c, h = 1, kind = 0) => { const v = kind ? 3 : Math.floor(rnd(3)); spotsFor[v].push({ m: place(V(c.x, 0, c.z), rnd(6.28), V(h * rnd(1.3, 1.65), h * rnd(1.25, 1.65), h * rnd(1.3, 1.65))), c: new T.Color().setHSL(rnd(.95, 1), 0, rnd(.8, 1)), r: Math.hypot(c.x, c.z) }); solid(c, .4); };
  for (let i = 0; i < 72; i++) { const b = i * 5 + 2; if (!nearRoad(b, 3.5, 'inner')) tree(pol(i % 2 ? rnd(91, 95) : rnd(85, 88), b), rnd(.75, 1.1)); }
  for (let i = 0; i < 20; i++) { const b = i * 18 + 9; if (!nearRoad(b, 6, 'inner') && !out.amph(b)) tree(pol(46, b), 1, 1); }
  for (let b = 0; b < 360; b += 3) if (!nearRoad(b, 2.4) && !(b > 212 && b < 273)) tree(pol(343.8, b), rnd(.9, 1.3));
  for (let b = 191; b < 236; b += 4.5) if (Math.abs(diff(b, 205)) > 7) for (const r of [180, 205, 232, 262, 288]) tree(pol(r, b), rnd(.8, 1.1));
  for (let i = 0; i < 260; i++) { const b = rnd(360); if (!nearRoad(b, 3) && !(b > 214 && b < 253)) tree(pol(rnd(455, 595), b), rnd(1, 1.7)); }
  const busy = (b, k) => gates.some(q => Math.abs(diff(b, q[1])) < k) || carts.some(q => q[1] > 150 && q[1] < 160 && Math.abs(diff(b, q[2])) < k) || [240, 66, 181, 122].some(q => Math.abs(diff(b, q)) < k);
  for (let i = 0; i < 40; i++) { const b = i * 9 + 6.5; if (!nearRoad(b, 5, 'inner') && !(b > 184 && b < 243) && !busy(b, 2.4)) tree(pol(153.7, b), rnd(.72, .95)); }
  for (let i = 0; i < 60; i++) { const b = i * 6 + 5; if (i % 2 && !nearRoad(b, 3.6, 'inner') && !(b > 184 && b < 243)) tree(pol(304.3, b), rnd(.72, .95)); }
  for (const q of roads.filter(q => q.out)) for (let r = q.n === 'Janpath' ? 420 : 362; r < 590; r += 17) for (const s of [-1, 1]) { const c = pol(r, q.b), k = 14 * s; tree(V(c.x + k * Math.cos(q.b * D), 0, c.z + k * Math.sin(q.b * D)), rnd(.9, 1.3)); }
  for (let b = 0; b < 360; b += 2) if (!nearRoad(b, 3, 'inner')) { leaf.ring(R.lawn - 1.25, R.lawn - .55, b, b + 2, .8, '#3c5a28', .7); for (let k = 0; k < 26; k++) { const c = pol(R.lawn - .9 + rnd(-.4, .4), b + rnd(2), rnd(.3, .95)); out_leaf.card(c, .75, new T.Euler(rnd(6), rnd(6), rnd(6)), pick(['#ffffff', '#e6efd0', '#cfdcb4']), pol(R.lawn - .9, b + 1, 0)); } }
  for (let b = 6; b < 360; b += 12) for (const r of [55.8, 98]) if (!nearRoad(b, 4, 'inner') && !(out.amph(b) && r < 80)) {
    const c = pol(r, b); wood.at(c.x, .16, c.z, -b * D); for (const z of [-.18, 0, .18]) wood.box(0, .45, z, 1.9, .06, .14, '#8a5a35'); wood.box(0, .65, .26, 1.9, .3, .05, '#8a5a35'); for (const x of [-.8, .8]) wood.box(x, 0, 0, .08, .46, .5, '#2d2d2d'); solid(c, .7);
  } wood.at(0, 0, 0);
  // flower beds beside the middle walk: earth, foliage, winter flowers (marigold, petunia, salvia, chrysanthemum)
  for (let b = 3; b < 360; b += 7.5) for (const r of [59.4, 88.6]) { if (nearRoad(b, r < 70 ? 6.5 : 5, 'inner') || out.amph(b) && r < 80 || [47, 92, 214, 272].some(q => Math.abs(diff(b, q)) < 6) || Math.abs(diff(b, 184)) < 8) continue; const w = r < 70 ? 2.5 : 1.8, kind = pick([['#f08a12', '#f4b21a'], ['#c2185b', '#e86aa6'], ['#c4161c', '#e23b2a'], ['#f3efe2', '#f0d23c'], ['#7b3fa0', '#b78ad0']]);
    pave.ring(r - .62, r + .62, b - w, b + w, .125, '#5b4330'); for (let k = 0; k < 34; k++) { const a = b + rnd(-w, w) * .96, q = r + rnd(-.5, .5), c = pol(q, a, .24); out_leaf.card(c, rnd(.3, .46), new T.Euler(rnd(-.5, .5), rnd(6), rnd(-.4, .4)), pick(['#ffffff', '#e6efd0', '#cfdcb4']), pol(r, b, -1)); }
    for (let k = 0; k < 70; k++) { const c = pol(r + rnd(-.52, .52), b + rnd(-w, w) * .96, rnd(.26, .42)), s = rnd(.028, .05); leaf.add(petal, leaf.mat(c.x, c.y, c.z, s, s * .55, s, rnd(-.4, .4), rnd(6), 0), pick(kind)); } }
  const post = (c, b) => { p.at(0, 0, 0).prop('post', c.x, .1, c.z, -b * D, 1.35); lamp.ball(c.x, 4.72, c.z, .1); solid(c, .25); };
  out.lamps = [];
  const hasLamp = (r, b) => !nearRoad(b, r < 110 ? 2.5 : 3.4, 'inner') && !(out.amph(b) && r < 60); throwLight(open, hasLamp);
  for (const [r, n] of LAMPS) for (let i = 0; i < n; i++) { const b = i * 360 / n + 2, c = pol(r, b); if (hasLamp(r, b)) { post(c, b); out.lamps.push(V(c.x, 4.6, c.z)); } }

  for (const u of units) out.lamps.push(toWorld(u, 0, 2.6, 4.3));

  // places that have shut: the old name over a shutter, and a notice
  for (const u of units) if (u.was) { const s = u.was, a = plate(board(s.name, s.bg, s.ink, s.font, 768, 110), 8.4, .95, .02), n = plate(canvas(256, 340, g => { g.fillStyle = '#f1ecdc'; g.fillRect(0, 0, 256, 340); g.fillStyle = '#a3122a'; g.textAlign = 'center'; g.font = '700 54px Mukta'; g.fillText('सूचना', 128, 70); g.fillStyle = '#2a2a2a'; g.font = '600 34px Mukta'; ['यह प्रतिष्ठान', 'बंद है', 'CLOSED'].forEach((t, i) => g.fillText(t, 128, 140 + i * 58)); }), .6, .8, .02); for (const [m, x, y, z] of [[a, 0, 4.3, .07], [n, -1.2, 2, -.09]]) { m.position.copy(toWorld(u, x, z, y)); m.rotation.y = u.ry; city.add(m); } }
  // closed ends of every block, with windows and a painted panel
  for (const [id] of blocks) { const L = units.filter(u => u.block === id); for (const [u, dir] of [[L[0], -1], [L.at(-1), 1]]) endWalls.push([u, dir * (u.ring === 'out' ? -1 : 1), u.b + dir * u.step / 2]); }
  const win = new Batch();
  for (const [u, s, eb] of endWalls) { const x = s * .05, c = pol(WALL[u.ring], eb), ry = u.ring === 'out' ? Math.PI - eb * D : -eb * D; for (const q of [p, win]) q.at(c.x, 0, c.z, ry); const w = '#f1ebde'; p.box(x, 0, -7.4, .34, 10.9, 15, w); p.box(x, 5, 2.5, .34, 6.9, 4.9, w); p.box(x, 11.67, 2.6, .9, .24, 5.6, '#fffdf6');
    { const a = new T.Shape(); a.moveTo(.1, 0); a.lineTo(.1, 5); a.lineTo(4.95, 5); a.lineTo(4.95, 0); a.lineTo(3.95, 0); a.lineTo(3.95, 2.7); a.absarc(2.35, 2.7, 1.6, 0, Math.PI, false); a.lineTo(.75, 0); a.closePath(); const g = new T.ExtrudeGeometry(a, { depth: .5, bevelEnabled: false, curveSegments: 16 }); g.rotateY(-Math.PI / 2); g.translate(x + .25, 0, 0); p.add(g, new T.Matrix4(), '#f8f4ea');
      for (let i = 0; i < 8; i++) for (const [z, d] of [[.44, .6], [4.45, .98]]) p.box(x, .32 + i * .43, z, .6, .39, d, '#fffdf8'); for (let i = 0; i < 11; i++) { const q = (i + .5) / 11 * Math.PI; p.add(new T.BoxGeometry(.6, .5, .4), p.mat(x, 2.7 + Math.sin(q) * 1.84, 2.35 + Math.cos(q) * 1.84, 1, 1, 1, Math.PI / 2 - q), '#fffdf8'); }
      for (const z of [.3, 4.5]) { const o = V(x, 0, z).applyMatrix4(p.m); solids.push([o.x, o.z, .42]); } } p.box(x + s * .12, 0, -7.4, .2, .7, 15, '#cbbfa8'); p.box(x + s * .1, 6.2, -5, .5, .3, 20, '#fffdf6');
    for (const z of [2.4, -2, -5.2, -8.4, -11.6]) for (const y of z > 0 ? [7.1] : [2, 7.1]) { win.box(x + s * .14, y, z, .16, 1.9, 1.25); p.box(x + s * .2, y - .12, z, .3, .12, 1.6, '#fffdf6'); p.box(x + s * .2, y + 1.9, z, .34, .18, 1.7, '#fffdf6'); p.box(x + s * .23, y, z, .05, 1.9, .06, '#fffdf6'); } }
  p.at(0, 0, 0); city.add(win.mesh(mats.window, false));

  // three scanned trees and a palm, repeated with their own size, turn and shade; distant ones carry fewer, larger leaf cards
  for (let v = 0; v < 3; v++) {
    const { at, size, mid } = cards[v], K = [1.5, 1.4, 1.95][v], up = V(mid[0], mid[1] - 1, mid[2]), S = new T.Matrix4().makeScale(K, K, K), crown = (step, big) => { const f = new Batch(); f.m = S.clone(); at.forEach((c, i) => { if (i % step) return; const q = V(...c), out = q.clone().sub(up).normalize(), y = Math.atan2(out.x, out.z), g = rnd(.78, 1.12); f.card(q, size * big * rnd(.9, 1.25), new T.Euler(rnd(-.7, .5), y + rnd(-1.2, 1.2), rnd(-.6, .6), 'YXZ'), new T.Color(g, g * rnd(.94, 1.04), g * rnd(.85, 1)), up.clone().multiplyScalar(K), undefined, i % 4); }); return f.geo(); };
    const near = spotsFor[v].filter(q => q.r < 420), far = spotsFor[v].filter(q => q.r >= 420), name = 'tree' + (v + 1); { const M = near.map(q => q.m.clone().multiply(S)); props[name].parts.forEach(({ g, mat }, k) => { const o = instanced(g, mat, M, !k); o.userData.noShade = 1; city.add(o); }); }
    for (const o of [instanced(crown(1, 1.15), mats['leaves' + v], near), instanced(crown(3, 1.9), mats['leaves' + v], far, false)]) { o.userData.noShade = 1; city.add(o); } const tr = props[name].parts[0], T2 = instanced(tr.g, tr.mat, far.map(q => q.m.clone().multiply(S)), false); T2.userData.noShade = 1; city.add(T2);
  }
  { const t = new Batch(.6), f = new Batch(), H = 7.4; t.loft([[0, .36, .36], [.25, .27, .27], [1.2, .2, .2, .01], [H * .5, .245, .245, .05], [H * .72, .19, .19, .1], [H * .84, .15, .15, .14]], '#a39a8b', 0, 0, 14); t.loft([[H * .82, .16, .16, .135], [H * .87, .185, .185, .15], [H * .96, .12, .12, .19], [H * 1.01, .07, .07, .22]], '#6f8a45', 0, 0, 12); for (let i = 0; i < 21; i++) { const y = .45 + i * .275, k = y / H, r = k < .5 ? .2 + .045 * Math.sin(k * Math.PI) : .245 - (k - .5) * .26; t.cyl(0, y, .1 * k, r + .008, r + .004, .035, i % 3 ? '#8d8475' : '#7b7264', 12); }
    for (let i = 0; i < 21; i++) { const a = i * 2.4, e = 1.25 - i / 21 * 1.35 + rnd(-.1, .1); let q = V(0, H, .22); for (let k = 0; k < 5; k++) { const pitch = e - k * .1 - k * k * .075, d = V(Math.sin(a) * Math.cos(pitch), Math.sin(pitch), Math.cos(a) * Math.cos(pitch)), L = .66, c = q.clone().addScaledVector(d, L / 2); const b0 = f.p.length; f.card(V(0, 0, 0), L * 3, new T.Euler(0, 0, 0), i > 18 ? '#a8935a' : pick(['#84a04c', '#97ad58', '#6f8e42']), V(0, -4, 0), 1.7);
      const side = V(Math.cos(a), 0, -Math.sin(a)); for (let n = 0; n < 4; n++) { const X = [-1, 1, 1, -1][n], Y = [-1, -1, 1, 1][n], z = c.clone().addScaledVector(d, X * L / 2).addScaledVector(side, Y * .52); z.y -= .16 + (k + (X + 1) / 2) * .02; f.p.splice(b0 + n * 3, 3, z.x, z.y, z.z); f.n.splice(b0 + n * 3, 3, d.x * .3, .95, d.z * .3); f.u.splice(b0 / 3 * 2 + n * 2, 2, (k + (X + 1) / 2) / 5, (Y + 1) / 2); } q.addScaledVector(d, L); } }
    city.add(instanced(t.geo(), mats.plain, spotsFor[3]), instanced(f.geo(), mats.frond, spotsFor[3])); }

  // lived-in clutter: air conditioners, water tanks, plants, cables, standees
  const stands = [];
  for (const u of units) {
    const on = (x, z) => toWorld(u, x, z);
    if (rnd() < .6) { const c = on(pick([-3.33, 0, 3.33]) * u.w / 10 + rnd(-.5, .5), 4.72); if (!u.end) { p.at(c.x, 0, c.z, u.ry); p.prop('ac', 0, 7.3, 0, 0, 1.05); } }
    if (rnd() < .4) { const c = on(rnd(-3, 3), rnd(-11, -4)); p.at(c.x, 0, c.z, u.ry); p.cyl(0, 10.4, 0, .75, .72, 1.5, '#1f2224', 16); p.cyl(0, 11.9, 0, .7, .3, .25, '#1f2224', 16); }
    if (rnd() < .3) { const c = on(rnd(-3, 3), rnd(-12, -3)); p.at(c.x, 0, c.z, u.ry + rnd(1)); p.box(0, 10.4, 0, rnd(1.6, 3), rnd(1.6, 2.4), 2.2, pick(['#cfc3ae', '#b9ae9b', '#d9cfbd'])); }
    if (!u.end && rnd() < .35) { u.pot = pick([-1, 1]); const c = on(u.pot * 3.1, 4.55); p.at(c.x, .3, c.z); potted(p, 0, 0, 0, 1.5); for (let k = 0; k < 5; k++) out_leaf.card(V(c.x + rnd(-.3, .3), 1 + rnd(.8), c.z + rnd(-.3, .3)), .6, new T.Euler(rnd(6), rnd(6), rnd(6)), '#fff', V(c.x, .6, c.z)); }
    if (u.shop && rnd() < .3) { const c = on(2.9, .75); p.at(c.x, .3, c.z, u.ry + rnd(-.2, .2)); p.box(0, 0, 0, .7, 1.15, .06, '#2b2622', 0, -.16); stands.push([u, p.m.clone()]); solid(c, .3); }
  }
  p.at(0, 0, 0); metal.at(0, 0, 0); { const o = out_leaf.mesh(mats.leaves0); o.userData.noShade = 1; city.add(o); }
  city.add(standees(stands));
  out.middle = buildMiddle(city, gap, out);

  // green railing beside the inner road, and the striped kerb
  for (let b = 0; b < 360; b += .75) if (fenced(b + .375)) { const c = pol(FENCE, b + .375); metal.at(c.x, .15, c.z, -(b + .375) * D); for (const y of [.12, .92]) metal.box(0, y, 0, 2, .04, .03, '#1f5a40'); for (let k = 0; k < 11; k++) metal.box(-.91 + k * .182, .02, 0, .022, 1.02, .022, '#246647'); metal.box(-1, 0, 0, .07, 1.12, .07, '#1b4d37'); } metal.at(0, 0, 0);
  for (let i = 0, n = 720; i < n; i++) { const b = i * .5; if (nearRoad(b, 3.3, 'inner')) continue; for (const [r0, r1] of [[151.86, 152.12], [305.9, 306.16]]) if (!(b > 187 && b < 239.4 && r0 > 200)) paint.ring(r0, r1, b, b + .5, .175, i % 2 ? '#e2b21c' : '#1c1c1c', .175); }

  // road name boards, bollards, bins
  const plates = [];
  for (const q of roads) for (const r of [...(q.out ? [R.outRoad + 3.4] : []), ...(q.inner ? [153.6] : [])]) {
    const c = pol(r, q.b + (r > 200 ? 2.1 : 3.8)); metal.box(c.x, 0, c.z, .1, 2.6, .1, '#39433f'); const m = plate(board(q.hi, '#17613f', '#ffffff', 'Mukta', 512, 160, q.n), 2.4, .75, .25);
    m.position.set(c.x, 2.5, c.z); m.rotation.y = -q.b * D; m.material.side = T.DoubleSide; const back = m.clone(); m.material.side = T.FrontSide; back.rotation.y += Math.PI; back.position.add(V(Math.sin(back.rotation.y) * .04, 0, Math.cos(back.rotation.y) * .04)); plates.push(m, back);
  }
  for (const u of units) if (u.end) { const m = plate(board(u.block === 'Regal' ? 'Regal Building' : `${u.block} ब्लॉक`, '#f4f0e6', '#2b2b2b', 'Mukta', 320, 96), 2.2, .62, .12); m.position.copy(toWorld(u, 0, 4.72, 12.3)); m.rotation.y = u.ry; plates.push(m); }
  city.add(...plates);
  for (let b = 0; b < 360; b += 1.6) if (nearRoad(b, 4, 'inner') && !nearRoad(b, .6, 'inner')) { const c = pol(110.5, b); p.cyl(c.x, .1, c.z, .13, .13, .75, '#c9bba2', 8); solid(c, .2); }
  for (let b = 10; b < 360; b += 24) for (const r of [153.4, 304.6]) if (!nearRoad(b, 4, 'inner')) { const c = pol(r, b); p.cyl(c.x, .15, c.z, .28, .32, .9, '#2f6b4c', 10); p.cyl(c.x + .7, .15, c.z, .28, .32, .9, '#2b5a93', 10); solid(c, .5); }

  // metro gates
  for (const [n, b, to] of gates) {
    const c = pol(156.6, b), ry = Math.PI - b * D; p.at(c.x, .15, c.z, ry); p.box(-1.9, 0, 0, .3, 1.1, 5, '#b9a58a'); p.box(1.9, 0, 0, .3, 1.1, 5, '#b9a58a'); p.box(0, 0, -2.4, 4, 2.8, .3, '#b9a58a'); for (let i = 0; i < 9; i++) p.box(0, 0, 2 - i * .48, 3.5, .03, .4, i % 2 ? '#2a2a2a' : '#4b4b4b');
    p.box(0, .01, -1.6, 3.5, .8, 1.4, '#101010');
    metal.at(c.x, .15, c.z, ry); for (const x of [-1.9, 1.9]) for (const z of [-2.3, 2.3]) metal.box(x, 1.1, z, .1, 1.9, .1, '#c7ced2'); metal.box(0, 3, 0, 4.6, .14, 5.6, '#c7ced2');
    const m = plate(board(`मेट्रो  राजीव चौक  ·  गेट ${n}`, '#12356b', '#ffffff', 'Mukta', 512, 96, to), 4.4, .82, .6); m.position.set(c.x + Math.sin(ry) * 2.86, 2.65, c.z + Math.cos(ry) * 2.86); m.rotation.y = ry; city.add(m);
    const f = pol(160, b); spots.push({ x: f.x, z: f.z, r: 3, type: 'metro', label: `मेट्रो गेट ${n} से नीचे जाएँ`, n }); for (const k of [-1.5, 0, 1.5]) solids.push([c.x + Math.cos(ry) * k, c.z - Math.sin(ry) * k, 1.4]);
  } p.at(0, 0, 0); metal.at(0, 0, 0);

  // Palika Bazaar entrance pavilion
  { const c = pol(203, 205), ry = -205 * D; p.at(c.x, .15, c.z, ry); p.box(0, 0, -3, 14, 4.4, .5, '#e4d9c2'); for (const x of [-7, 7]) p.box(x, 0, 0, .5, 4.4, 6, '#e4d9c2'); p.box(0, 4.4, 0, 16, .5, 8, '#c9523a'); for (let i = 0; i < 10; i++) p.box(0, .01, 2.5 - i * .5, 13, .03, .42, i % 2 ? '#2e2a26' : '#57504a'); p.box(0, 0, -2.4, 13.4, 2.6, .7, '#141210'); p.at(0, 0, 0);
    const m = plate(board('पालिका बाज़ार', '#8a1c22', '#ffe9b0', 'Mukta', 1024, 160, 'Palika Bazaar'), 11, 1.4, .6); m.position.copy(pol(198.9, 205, 4.1)); m.rotation.y = ry; city.add(m);
    const f = pol(197, 205); spots.push({ x: f.x, z: f.z, r: 6, type: 'palika', label: 'पालिका बाज़ार में नीचे जाएँ' }); for (let k = -7; k <= 7; k += 1.4) solids.push([c.x + Math.cos(ry) * k, c.z - Math.sin(ry) * k, 2.6]); }

  // carts
  for (const [name, r, b, col, items] of carts) {
    const c = pol(r, b), ry = r < 110 ? Math.PI - b * D : r < 160 ? Math.PI - b * D : Math.PI - b * D; p.at(c.x, .15, c.z, ry); p.box(0, .7, 0, 1.9, .3, 1, col); p.box(0, 1, 0, 2, .05, 1.1, '#d9d4c8'); for (const x of [-.95, .95]) p.box(x, 1, 0, .06, 1.4, .06, '#6b5a45'); p.box(0, 2.35, 0, 2.5, .08, 1.7, col); for (let i = 0; i < 9; i++) p.ball(rnd(-.8, .8), 1.13, rnd(-.35, .35), .1, pick(['#e4a63a', '#d1552f', '#7fa03f', '#f0e3c0']));
    p.box(0, .1, 0, 1.6, .6, .8, '#5b4a3a'); metal.at(c.x, .15, c.z, ry); for (const x of [-1, 1]) metal.cyl(x, 0, .2, .36, .36, .06, '#222', 14);
    const m = plate(board(name, '#fff3d6', '#7a1d12', 'Mukta', 256, 72), 1.9, .5, .3); m.position.copy(V(c.x + Math.sin(ry) * .56, 1.08, c.z + Math.cos(ry) * .56)); m.rotation.y = ry; m.rotation.order = 'YXZ'; city.add(m); solid(c, 1); out.vendors ||= []; out.vendors.push(V(c.x - Math.sin(ry) * .95, .15, c.z - Math.cos(ry) * .95));
    spots.push({ x: c.x, z: c.z, r: 2.6, type: 'cart', name, items, label: `${name}: ठेले से कुछ लें` });
  } p.at(0, 0, 0); metal.at(0, 0, 0);

  const jm = new Batch(.4); landmarks(p, water, leaf, city, metal, jm); settle(p, city, true); city.add(jm.mesh(mats.stone));
  city.add(road.mesh(mats.asphalt), pave.mesh(mats.paving), grass.mesh(mats.grass), paint.mesh(mats.marking, false), p.mesh(mats.plaster), out.water = water.mesh(mats.water, false), lamp.mesh(mats.lamp, false), leaf.mesh(mats.leaf), wood.mesh(mats.plain), metal.mesh(mats.metal));
  return out;
}

function landmarks(p, water, leaf, city, metal, j) {
  const w = new Batch(), gold = new Batch(), frame = (r, b, x = 0) => { const c = pol(r, b), ry = -b * D, q = V(c.x + Math.cos(ry) * x, 0, c.z - Math.sin(ry) * x); for (const k of [p, w, gold, metal, leaf, j]) k.at(q.x, 0, q.z, ry); return q; };
  const label = (hi, en, y, z, wd = 9) => { const q = frame.c, ry = frame.ry, m = plate(board(hi, '#fbf5e6', '#5a1a12', 'Mukta', 768, 150, en), wd, wd * .195, .35); m.position.set(q.x + Math.sin(ry) * z, y, q.z + Math.cos(ry) * z); m.rotation.y = ry; city.add(m); };
  const at = (r, b, x) => { frame.c = frame(r, b, x); frame.ry = -b * D; solids.push([frame.c.x, frame.c.z, 0]); return frame.c; };
  const block = (r = 0) => { solids[solids.length - 1][2] = r; };
  const office = (r, b, wd, h, dp, col) => { at(r, b); block(Math.max(wd, dp) * .55); p.box(0, 0, 0, wd, h, dp, col); for (let y = 4; y < h - 2; y += 3.6) { w.box(0, y, 0, wd * .94, 1.9, dp + .12); w.box(0, y, 0, wd + .12, 1.9, dp * .92); } for (let x = -wd / 2 + 2; x < wd / 2; x += 3.4) p.box(x, 0, dp / 2 + .15, .35, h, .3, col); p.box(0, h, 0, wd + .8, .9, dp + .8, col); p.box(wd * .2, h, 0, 4, 3, 4, '#c5bcab'); for (let i = 0; i < 4; i++) { const x = -wd * .38 + i * 2.1; p.cyl(x, h + 1.9, -dp * .2, .8, .78, 1.5, '#1d2022', 14); p.box(x, h + .8, -dp * .2, 1.3, 1.1, 1.3, '#8f8a80'); } for (let i = 0; i < 5; i++) p.box(rnd(-.4, .4) * wd, h + .9, dp * .28, 1.5, 1.2, 1.1, '#c9ccca'); metal.cyl(wd * .2, h + 3, 0, .07, .03, 7, '#a33a2c', 6); for (let i = 0; i < 26; i++) { const x = (Math.floor(rnd(wd / 3.4)) + .5) * 3.4 - wd / 2 + rnd(-.5, .5), y = 3.2 + Math.floor(rnd((h - 6) / 3.6)) * 3.6; p.box(x, y, dp / 2 + .32, .95, .66, .4, '#d6d6d0'); p.box(x, y - 1.2, dp / 2 + .1, .05, 1.2, .05, '#8a8a84'); } p.box(0, h * .42, dp / 2 + .1, .5, h * .5, .06, new T.Color(col).multiplyScalar(.72)); };
  for (const [r, b, wd, h, dp, c] of [[385, 12, 28, 36, 18, '#d8cbb4'], [382, 22, 26, 28, 18, '#c9b8a0'], [388, 44, 26, 52, 20, '#bfb5a6'], [385, 56, 30, 34, 18, '#d9c6aa'], [390, 70, 28, 62, 20, '#c7a98a'], [388, 82, 30, 46, 20, '#d5cdbf'], [392, 95, 28, 74, 20, '#cdbda6'], [386, 104, 24, 40, 18, '#d8c9b0'], [388, 132, 28, 66, 20, '#d3c4aa'], [386, 143, 26, 48, 18, '#c8bda9'], [390, 163, 28, 58, 20, '#bcae98'], [386, 174, 26, 36, 18, '#d6cab5'], [385, 285, 28, 34, 18, '#d3c4aa'], [385, 318, 28, 30, 18, '#c8bda9'], [388, 350, 28, 38, 18, '#d6cab5'], [450, 88, 32, 88, 22, '#b9a78e'], [455, 108, 28, 96, 22, '#c6b8a4'], [450, 138, 30, 80, 22, '#c2a88b']]) office(r, b, wd, h, dp, c);
  // Jeevan Bharati: two stone-and-glass wings under one great frame
  at(395, 197); block(0); for (const s of [-1, 1]) { p.box(s * 30, 0, 0, 36, 38, 22, '#a3543c'); for (let y = 3; y < 36; y += 3.6) w.box(s * 30, y, 0, 33, 2.4, 22.3); w.box(s * 13.4, 1, 0, 4, 40, 18); for (let k = -24; k <= 24; k += 9) { const q = V(frame.c.x + Math.cos(frame.ry) * (s * 30 + k * .6), 0, frame.c.z - Math.sin(frame.ry) * (s * 30 + k * .6)); solids.push([q.x, q.z, 11.5]); } }
  for (const z of [-9, 9]) { metal.box(0, 46, z, 100, .9, .9, '#b9bfc4'); metal.box(0, 50, z, 100, .9, .9, '#b9bfc4'); for (let x = -48; x < 50; x += 8) { metal.box(x, 46, z, .5, 4.6, .5, '#b9bfc4'); metal.box(x + 4, 46, z, .35, 5.6, .35, '#b9bfc4', 0, 0, .95); } } for (let x = -48; x < 50; x += 8) metal.box(x, 50, 0, .5, .5, 18, '#b9bfc4'); for (const x of [-46, 46, -16, 16]) metal.box(x, 38, 0, 1.4, 12, 1.4, '#b9bfc4'); label('जीवन भारती', 'Jeevan Bharati, LIC', 6, 11.8, 14);
  // Statesman House
  at(400, 114); block(15); p.cyl(0, 0, 0, 14, 14, 62, '#c98f6b', 32); for (let y = 4; y < 60; y += 3.6) w.cyl(0, y, 0, 14.15, 14.15, 2, '#fff', 32); p.cyl(0, 62, 0, 14.8, 14.8, 1.4, '#c98f6b', 32); p.box(0, 0, 12, 26, 7, 14, '#c98f6b'); label('Statesman House', 'Barakhamba Road', 5.4, 19.2, 12);
  // Parikrama
  at(440, 148); block(9); p.cyl(0, 0, 0, 6, 5.4, 74, '#d8d2c6', 24); p.cyl(0, 74, 0, 8, 13, 3, '#c9c1b2', 32); w.cyl(0, 77, 0, 13, 13, 3.2, '#fff', 32); p.cyl(0, 80.2, 0, 13.6, 12, 1.6, '#c9c1b2', 32); metal.cyl(0, 81, 0, .4, .1, 14, '#c9cfd2', 8); label('Parikrama', 'Revolving restaurant', 5, 6.6, 8);
  // Hanuman Mandir
  at(442, 249); block(11); p.box(0, 0, 0, 20, 1, 18, '#e9d9c2'); p.box(0, 1, 0, 16, 6, 13, '#f0a35e'); for (const x of [-6, -2, 2, 6]) p.cyl(x, 1, 7.4, .4, .35, 5, '#fff2dc'); p.box(0, 6, 6.6, 17, 1, 4, '#c94f2a'); for (const [x, s] of [[0, 1.5], [-5.5, 1], [5.5, 1]]) { p.cyl(x, 7, 0, 2.6 * s, 1.9 * s, 4 * s, '#f3b06f', 12); p.cyl(x, 7 + 4 * s, 0, 1.9 * s, .5 * s, 4 * s, '#e8823c', 12); gold.ball(x, 7 + 8.3 * s, 0, .5 * s, '#e3b23c'); gold.cyl(x, 7 + 8.6 * s, 0, .12, .02, 1.6, '#e3b23c', 6); } leaf.box(7.5, 9, 3, 2.2, 1.2, .06, '#e8641e'); label('हनुमान मंदिर', 'Hanuman Mandir', 7.1, 8.8, 8);
  // Bangla Sahib
  at(548, 247); block(20); p.box(0, 0, 0, 40, 1.6, 32, '#f2efe8'); p.box(0, 1.6, 0, 28, 13, 22, '#fbf9f4'); for (let x = -12; x <= 12; x += 4) { w.box(x, 3, 11, 2.2, 4, .3); w.box(x, 9, 11, 2.2, 3, .3); } gold.ball(0, 18.5, 0, 7, '#e8b53a', .85); gold.cyl(0, 23, 0, .7, .05, 5, '#e8b53a', 8); for (const x of [-12, 12]) for (const z of [-9, 9]) { p.cyl(x, 14.6, z, 1.7, 1.7, 2.4, '#fbf9f4', 10); gold.ball(x, 17.4, z, 1.9, '#e8b53a'); } metal.cyl(19, 0, 14, .3, .2, 34, '#e8902c', 8); label('गुरुद्वारा बंगला साहिब', 'Gurudwara Bangla Sahib', 8, 11.4, 14);
  // Jantar Mantar
  const red = '#c98f78'; at(480, 218); block(0); const S = (x, z, r) => solids.push([frame.c.x + Math.cos(frame.ry) * x + Math.sin(frame.ry) * z, frame.c.z - Math.sin(frame.ry) * x + Math.cos(frame.ry) * z, r]);
  for (let i = 0; i < 26; i++) j.box(0, 0, -12 + i, 3.4, .5 + i * .78, 1, red); for (const s of [-1, 1]) { for (let k = 0; k <= 10; k++) { const a = k / 10 * 1.35; j.box(s * (2 + 11 * Math.sin(a)), 0, 1, 1.5, .8 + 11 * (1 - Math.cos(a)), 2.4, red); } } j.cyl(0, 20.5, 13, 1.2, 1.2, 1.6, red, 10); S(0, 0, 4); S(0, 9, 5); S(9, 1, 4.5); S(-9, 1, 4.5);
  for (const x of [-26, -44]) { for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; j.box(x + 7.5 * Math.cos(a), 0, 4 + 7.5 * Math.sin(a), 1.1, 7, 1.1, red, -a); } j.cyl(x, 0, 4, .5, .5, 7, red, 12); S(x, 4, 8.4); } for (const s of [-1, 1]) { for (let k = 0; k <= 48; k++) { const a = k / 48 * Math.PI; j.box(28 + s * 6 + 5 * Math.cos(a), 1 + 5.4 * Math.sin(a) - .4, 4, 1.3, 1.3, 1.6, red); } for (const q of [-5, 5]) j.box(28 + s * 6 + q, 0, 4, 1.3, 1.2, 1.6, red); } S(28, 4, 10); label('जंतर मंतर', 'Jantar Mantar', 3.4, 20, 8);
  // Janpath market
  for (let r = 362; r < 415; r += 4.4) for (const s of [-1, 1]) { const c = pol(r, 184), A = 184 * D, x = c.x + s * 13.8 * Math.cos(A), z = c.z + s * 13.8 * Math.sin(A); for (const k of [p, leaf]) k.at(x, .16, z, -A - s * Math.PI / 2); const col = pick(['#c8452f', '#2f6f8f', '#d89a2b', '#5b8a4a', '#8a3a6a']); p.box(0, 2.6, .4, 4.2, .1, 3.2, col, 0, .12); for (const q of [-2, 2]) p.box(q, 0, 1.6, .07, 2.5, .07, '#7b6a55'); p.box(0, 0, -1.1, 4.2, 2.6, .1, '#e8dcc6'); p.box(0, 0, .2, 3.4, .75, 1, '#8b6a48'); for (let i = 0; i < 9; i++) p.box(-1.8 + i * .45, 1.1, -.9, .34, 1.1, .12, pick(['#d1495b', '#edae49', '#00798c', '#f3e9d2', '#7b2d57', '#30638e', '#66a182'])); for (let i = 0; i < 8; i++) p.box(-1.4 + i * .4, .75, .2 + rnd(-.3, .3), .26, .12, .3, pick(['#d9a441', '#c0392b', '#1f7a8c', '#f2e2c4'])); solids.push([x, z, 1.9]); spots.push({ x: x - s * 2.2 * Math.cos(A), z: z - s * 2.2 * Math.sin(A), r: 2.1, type: 'cart', name: 'जनपथ मार्केट', items: ['ऑक्सीडाइज़्ड झुमके', 'कॉटन कुर्ती', 'Tote bag', 'कढ़ाई वाली जूती'], label: 'जनपथ मार्केट: मोल-भाव करें' }); }
  for (const k of [p, metal, leaf]) k.at(0, 0, 0);
  city.add(w.mesh(mats.window, false), gold.mesh(mats.gold));
}

// Indian flag, drawn from its published construction and waved in the vertex shader
export function flag(pole) {
  const c = canvas(900, 600, g => { ['#ff8f1f', '#ffffff', '#0b7a2b'].forEach((k, i) => { g.fillStyle = k; g.fillRect(0, i * 200, 900, 200); }); g.strokeStyle = g.fillStyle = '#06038d'; g.lineWidth = 9; g.beginPath(); g.arc(450, 300, 84, 0, 7); g.stroke(); g.beginPath(); g.arc(450, 300, 16, 0, 7); g.fill(); g.lineWidth = 3.5; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; g.beginPath(); g.moveTo(450, 300); g.lineTo(450 + 82 * Math.cos(a), 300 + 82 * Math.sin(a)); g.stroke(); g.beginPath(); g.arc(450 + 78 * Math.cos(a + .13), 300 + 78 * Math.sin(a + .13), 3.6, 0, 7); g.fill(); } });
  const g = new T.PlaneGeometry(27, 18, 48, 16); g.translate(13.7, 0, 0); const time = { value: 0 }, m = new T.MeshStandardMaterial({ map: tex(c, false), side: T.DoubleSide, roughness: .8 });
  m.onBeforeCompile = s => { s.uniforms.uT = time; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position; float k=position.x/27.; float a=position.x*.42-uT*3.1; transformed.z+=sin(a+position.y*.12)*1.5*k; transformed.y+=sin(a*.6)*.7*k-k*k*1.6;`).replace('#include <beginnormal_vertex>', `vec3 objectNormal=normalize(vec3(-cos(position.x*.42-uT*3.1+position.y*.12)*.6*(position.x/27.),0.,1.));`); };
  m.emissiveMap = m.map; m.emissive.set('#fff'); m.emissiveIntensity = 0; const f = new T.Mesh(g, m); f.position.set(pole.x, 52.5, pole.z); f.castShadow = true; f.frustumCulled = false; const pm = new T.MeshStandardMaterial({ color: '#d9dde0', roughness: .4, metalness: .5, emissive: '#fff1d8', emissiveIntensity: 0 }), rod = new T.Mesh(new T.CylinderGeometry(.235, .515, 63, 14), pm); rod.position.set(0, 31.5 - 52.5, 0); f.add(rod); return { mesh: f, time, lights(k) { m.emissiveIntensity = k * .42; pm.emissiveIntensity = k * .3; } }; // floodlit after dark
}
