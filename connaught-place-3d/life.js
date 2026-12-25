import { T, D, V, pol, diff, rnd, pick, Batch, mats, instanced } from './kit.js';
import { R, roads } from './data.js';
import { person, skins, cloths } from './interiors.js';
const wheels = (b, xs, zs, r) => { for (const x of xs) for (const z of zs) { b.add(new T.CylinderGeometry(r, r, .2, 14), b.mat(x, r, z, 1, 1, 1, 0, 0, Math.PI / 2), '#17181a'); b.add(new T.CylinderGeometry(r * .5, r * .5, .22, 10), b.mat(x, r, z, 1, 1, 1, 0, 0, Math.PI / 2), '#a9afb3'); } };
const lights = (b, w, y, z0, z1) => { for (const s of [-1, 1]) { b.box(s * w, y, z1, .26, .16, .06, '#fff7d8'); b.box(s * w, y, z0, .22, .16, .06, '#d3202c'); } };
function auto() { const b = new Batch(), G = '#2f8a3b', Y = '#f2c417'; b.box(0, .35, -.35, 1.3, .55, 1.8, G); b.box(0, .35, .85, .95, .75, .7, G); b.box(0, .4, 1.25, .5, .8, .2, G); b.box(0, 1.65, -.2, 1.34, .12, 2.1, Y); b.box(0, 1.55, -1.2, 1.3, .2, .12, Y); b.box(0, .9, -1.22, 1.3, .7, .06, Y); b.box(0, 1.1, .92, 1, .6, .05, '#bcd3d8', 0, -.25); for (const s of [-1, 1]) for (const z of [-1.15, -.1, .78]) b.box(s * .62, .8, z, .06, .9, .06, '#1d1d1d'); b.box(0, .85, -.75, 1.15, .14, .5, '#2a2320'); b.box(0, 1, -1, 1.15, .45, .1, '#2a2320'); person(b, 0, .25, 0, { sit: 1, y: .4, top: '#9a9a7a' }); wheels(b, [-.6, .6], [-.8], .26); wheels(b, [0], [1.15], .26); lights(b, .42, .8, -1.26, 1.24); return b.geo(); }
function car() { const b = new Batch(), W = '#fff', K = '#1b242a'; b.box(0, .38, 0, 1.72, .5, 4, W); b.box(0, .5, 1.6, 1.62, .32, .9, W); b.box(0, .86, -.25, 1.5, .52, 2.15, K); b.box(0, 1.36, -.3, 1.42, .08, 1.75, W); for (const s of [-1, 1]) { for (const z of [-1.2, -.25, .72]) b.box(s * .74, .86, z, .06, .54, .07, W); b.box(s * .95, .92, .68, .18, .12, .1, W); } b.box(0, .3, 0, 1.76, .1, 4.1, '#333'); wheels(b, [-.8, .8], [-1.25, 1.25], .31); lights(b, .62, .66, -2.02, 2.04); return b.geo(); }
function bus() { const b = new Batch(), W = '#fff', K = '#1c2a32'; b.box(0, .4, 0, 2.5, 1.1, 11, W); b.box(0, 1.5, 0, 2.44, 1.05, 10.9, K); b.box(0, 2.55, 0, 2.5, .5, 11, W); for (let z = -5; z < 5.4; z += 1.45) b.box(0, 1.5, z, 2.5, 1.05, .12, W); b.box(0, .95, 0, 2.53, .12, 11.02, '#f5e6b8'); b.box(0, 2.58, 5.5, 1.8, .34, .06, '#ffb938'); wheels(b, [-1.15, 1.15], [-3.4, 3.4], .48); lights(b, .95, .75, -5.52, 5.52); return b.geo(); }
function moto() { const b = new Batch(); b.box(0, .5, 0, .24, .32, 1.1, '#fff'); b.box(0, .8, -.3, .28, .1, .7, '#1a1a1a'); b.box(0, .95, .5, .66, .05, .05, '#333'); wheels(b, [0], [-.62, .66], .3); person(b, 0, -.25, 0, { sit: 1, y: .4 }); b.ball(0, 2.03 - .4, -.25, .17, '#c0392b'); return b.geo(); }

export function traffic(city) {
  const list = [], sets = [], kinds = { auto: [auto(), 1.4], car: [car(), 2.2], bus: [bus(), 6], moto: [moto(), 1.1] };
  const want = [['auto', 'in', 8], ['car', 'in', 12], ['moto', 'in', 5], ['auto', 'out', 20], ['car', 'out', 34], ['bus', 'out', 9], ['moto', 'out', 12]];
  const cols = { auto: ['#fff'], car: ['#f4f4f2', '#c9ced2', '#7b1f27', '#20262e', '#3a5f8a', '#e8e3d6', '#b08d57'], bus: ['#c0392b', '#2f7d4a', '#2a7ab0'], moto: ['#b5202e', '#20262e', '#2a6f97'] };
  const lanes = { in: [115, 120, 130], out: [311, 317, 327, 334] };
  for (const [k, ring, n] of want) for (let i = 0; i < n; i++) list.push({ k, ring, col: pick(cols[k]), lane: k === 'bus' ? 0 : Math.floor(rnd(lanes[ring].length)), v0: k === 'bus' ? 7 : rnd(6.5, 10.5), v: 7, h: kinds[k][1] });
  for (const ring in lanes) lanes[ring].forEach((r, l) => { const L = list.filter(c => c.ring === ring && c.lane === l); L.forEach((c, i) => { c.r = r; c.a = (i + rnd(.1, .7)) * 360 / L.length; }); });
  for (const k in kinds) { const mine = list.filter(c => c.k === k), m = instanced(kinds[k][0], mats.paint, mine.map(c => ({ m: new T.Matrix4(), c: c.col }))); m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); city.add(m); sets.push([m, mine]); }
  const near = roads.filter(q => q.inner), parked = { car: [], auto: [], moto: [] };
  for (let b = 0; b < 360; b += 1.25) if (!near.some(q => Math.abs(diff(b, q.b)) < 4.5) && rnd() < .8) { const c = pol(145.6, b), k = rnd() < .78 ? 'car' : rnd() < .6 ? 'auto' : 'moto'; parked[k].push({ m: new T.Matrix4().makeRotationY(-b * D + .5).setPosition(c), c: pick(cols[k]), p: c }); }
  for (const k in parked) if (parked[k].length) city.add(instanced(kinds[k][0], mats.paint, parked[k]));
  const mtx = new T.Matrix4();
  return { list, parked: Object.values(parked).flat().map(q => q.p), tick(dt, px, pz) {
    const pr = Math.hypot(px, pz), pb = Math.atan2(px, -pz) / D;
    for (const c of list) {
      let room = 99; for (const o of list) if (o !== c && o.r === c.r) { const g = ((o.a - c.a + 720) % 360) * D * c.r - o.h - c.h; if (g < room) room = g; }
      if (Math.abs(pr - c.r) < 2.4) { const g = ((pb - c.a + 720) % 360) * D * c.r - c.h - 1; if (g < room) room = g; }
      c.v += (Math.min(c.v0, Math.max(0, (room - 1.6) * .9)) - c.v) * Math.min(1, dt * 2.5); c.a = (c.a + c.v * dt / c.r / D) % 360;
    }
    for (const [m, mine] of sets) { mine.forEach((c, i) => { const p = pol(c.r, c.a, .01); m.setMatrixAt(i, mtx.makeRotationY(Math.PI / 2 - c.a * D).setPosition(p)); }); m.instanceMatrix.needsUpdate = true; }
  } };
}

export function crowd(city, vendors) {
  const N = 220, P = [], S = new T.Group(), g = (f) => { const b = new Batch(); f(b); return b.geo(); };
  const parts = [ // geometry, pivot height, swing, side
    [g(b => { b.cyl(0, .85, 0, .16, .21, .57, '#fff', 9); }), 0, 0, 'top'], [g(b => { b.ball(0, 1.6, 0, .12, '#fff', 1.2); b.cyl(0, 1.4, 0, .055, .055, .1, '#fff', 7); }), 0, 0, 'skin'], [g(b => b.ball(0, 1.665, -.025, .127, '#1b1411', 1.05)), 0, 0, 'none'],
    ...[-1, 1].map(s => [g(b => { b.box(s * .09, -.8, 0, .15, .8, .17); b.box(s * .09, -.85, .05, .14, .07, .27, '#333'); }), .86, s * .5, 'low']), ...[-1, 1].map(s => [g(b => b.box(s * .25, -.52, 0, .09, .54, .11, '#fff', 0, 0, s * .06)), 1.4, -s * .4, 'top']), [g(b => { b.box(0, 1, -.2, .27, .4, .15); }), 0, 0, 'bag']
  ];
  for (let i = 0; i < N; i++) { const z = rnd(), r = z < .5 ? (rnd() < .5 ? rnd(160.6, 162) : rnd(164.6, 166.8)) : z < .8 ? (rnd() < .5 ? rnd(294.4, 296.6) : rnd(299.4, 301.5)) : z < .89 ? rnd(105, 106) : rnd(60, 82); P.push({ r, a: rnd(360), v: (rnd() < .5 ? 1 : -1) * rnd(.8, 1.5), ph: rnd(6), s: rnd(.9, 1.06), stop: rnd() < .13, top: pick(cloths), low: pick(['#26324a', '#33302d', '#6a5745', '#1c1c1f', '#7b2f3f', '#dcd2be']), skin: pick(skins), bag: pick(['#7b3f22', '#1f3b57', '#c94f3a', '#202020']), none: '#fff' }); if (P[i].stop) P[i].v *= .001; }
  const M = parts.map(([geo, , , key]) => { const m = instanced(geo, mats.plain, P.map(p => ({ m: new T.Matrix4(), c: p[key] }))); m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); S.add(m); return m; });
  const st = new Batch(); vendors.forEach(v => { st.at(v.x, v.y, v.z, 0); const r = Math.hypot(v.x, v.z), b = Math.atan2(v.x, -v.z) / D; person(st, 0, 0, r < 110 || r > 100 ? Math.PI - b * D : -b * D, { reach: 1 }); });
  for (let i = 0; i < 34; i++) { const b = rnd(360), c = pol(rnd(68, 81), b); if (roads.some(q => q.inner && Math.abs(diff(b, q.b)) < 5) || [47, 92, 214, 272].some(q => Math.abs(diff(b, q)) < 7) || Math.abs(diff(b, 348)) < 29) continue; st.at(c.x, -.3, c.z, rnd(6)); person(st, 0, 0, 0, { sit: 1 }); if (rnd() < .6) person(st, .7, .1, -.5, { sit: 1 }); } // on the grass
  for (const [r, b] of [[161, 262], [107, 60], [161, 312], [302, 70], [66, 285]]) { const c = pol(r, b); st.at(c.x, .16, c.z, rnd(6)); const k = pick(['#b98a56', '#3a2a20', '#d8c3a0']); st.box(0, .28, 0, .24, .24, .62, k); st.ball(0, .56, .4, .13, k); st.box(0, .5, .53, .09, .08, .14, k); for (const x of [-.08, .08]) { st.box(x, .64, .38, .05, .1, .03, k); for (const z of [-.22, .22]) st.box(x, 0, z, .06, .3, .06, k); } st.box(0, .5, -.38, .04, .04, .26, k, 0, -.6); }
  city.add(S, st.mesh(mats.plain));
  const mtx = new T.Matrix4(), rx = new T.Matrix4(), sc = new T.Matrix4();
  return { tick(dt, t, px, pz) {
    for (let i = 0; i < N; i++) { const p = P[i], c = pol(p.r, p.a), d = Math.hypot(c.x - px, c.z - pz); if (d > 1.1) p.a += p.v * dt / p.r / D; const y = p.r < 97 ? .16 : p.r > 162.7 && p.r < 169 || p.r > 292 && p.r < 298.3 ? .31 : .16, face = Math.PI / 2 - p.a * D + (p.v < 0 ? Math.PI : 0), sw = d > 1.1 && !p.stop ? Math.sin(t * 5.6 * Math.abs(p.v) + p.ph) : 0; p.y = y;
      sc.makeScale(p.s, p.s, p.s); for (let k = 0; k < parts.length; k++) { const [, h, a] = parts[k]; mtx.makeRotationY(face).setPosition(c.x, y, c.z).multiply(sc); if (h) mtx.multiply(rx.makeRotationX(sw * a).setPosition(0, h, 0)); M[k].setMatrixAt(i, mtx); } }
    for (const m of M) m.instanceMatrix.needsUpdate = true;
  } };
}

export function pigeons(city) { // a flock that scatters when you walk in
  const n = 46, b = new Batch(); b.ball(0, .12, 0, .09, '#7d838c', .8); b.box(0, .12, -.13, .08, .03, .14, '#5d636c'); b.ball(0, .24, .08, .045, '#4b5560'); const w = new Batch(); w.box(.13, 0, 0, .24, .015, .14, '#8e949c');
  const m = instanced(b.geo(), mats.plain, Array(n).fill(new T.Matrix4())), L = instanced(w.geo(), mats.plain, Array(n).fill(new T.Matrix4())), Q = instanced(w.geo(), mats.plain, Array(n).fill(new T.Matrix4())); city.add(m, L, Q); for (const q of [m, L, Q]) q.frustumCulled = false;
  const B = [...Array(n)].map(() => { const c = pol(rnd(13, 21), rnd(130, 230)); return { x: c.x, z: c.z, a: rnd(6), ph: rnd(6), sp: rnd(.7, 1.3) }; }); let up = 0; const A = new T.Matrix4(), W = new T.Matrix4();
  return { tick(dt, t, px, pz) { const c = pol(17, 184); if (Math.hypot(px - c.x, pz - c.z) < 9) up = 9; up = Math.max(0, up - dt); const lift = Math.min(1, up / 2.5) * Math.min(1, 1); this.h = (this.h || 0) + (lift - (this.h || 0)) * Math.min(1, dt * 1.6); const h = this.h;
    B.forEach((q, i) => { const o = t * .7 * q.sp + q.ph, R0 = 16 * h, x = q.x + Math.sin(o) * R0 + Math.sin(t * .4 + q.ph) * .3, z = q.z + Math.cos(o) * R0, y = .17 + h * (9 + 3 * Math.sin(o * 1.3)); A.makeRotationY(h > .1 ? o + Math.PI / 2 : q.a + Math.sin(t * .5 + q.ph)).setPosition(x, y + (h < .1 ? Math.abs(Math.sin(t * 5 + q.ph)) * .02 : 0), z); m.setMatrixAt(i, A); const f = h > .05 ? Math.sin(t * 22 + q.ph) * .9 : -1.35; for (const [k, s] of [[L, 1], [Q, -1]]) k.setMatrixAt(i, A.clone().multiply(W.makeRotationZ(s * f).setPosition(0, .15, 0)).multiply(new T.Matrix4().makeScale(s, 1, 1))); }); for (const q of [m, L, Q]) q.instanceMatrix.needsUpdate = true; } };
}
