import { T, D, V, pol, diff, rnd, pick, Batch, mats, instanced } from './kit.js';
import { R, roads } from './data.js';
import { person, skins, cloths, torso, leg, arm, head } from './interiors.js';
const wheels = (b, xs, zs, r) => { for (const x of xs) for (const z of zs) { b.add(new T.CylinderGeometry(r, r, .2, 14), b.mat(x, r, z, 1, 1, 1, 0, 0, Math.PI / 2), '#17181a'); b.add(new T.CylinderGeometry(r * .5, r * .5, .22, 10), b.mat(x, r, z, 1, 1, 1, 0, 0, Math.PI / 2), '#a9afb3'); } };
const lights = (b, w, y, z0, z1) => { for (const s of [-1, 1]) { b.box(s * w, y, z1, .26, .16, .06, '#fff7d8'); b.box(s * w, y, z0, .22, .16, .06, '#d3202c'); } };
const mir = f => { f(-1); f(1); };
function auto() {
  const b = new Batch(), G = '#1f7a35', Y = '#eebf12', K = '#1b1c1d';
  b.side([[-1.22, .42], [-1.2, 1], [-.4, 1], [-.38, .5], [.3, .46], [.42, .95], [1, 1.02], [1.22, .72], [1.2, .44], [.9, .34], [-.9, .34]], 1.24, G, .1);
  b.side([[-1.26, 1.5], [-1.1, 1.78], [-.2, 1.86], [.62, 1.76], [.8, 1.62], [.6, 1.62], [-.2, 1.7], [-1.05, 1.62]], 1.34, Y, .08); b.side([[-1.26, .96], [-1.24, 1.6], [-1.12, 1.6], [-1.14, .96]], 1.26, Y, .05); b.box(0, 1.16, -1.265, .6, .28, .02, K);
  b.box(0, 1.06, .93, 1.02, .66, .03, '#9fb9bf', 0, -.3); mir(s => { b.box(s * .56, 1, .9, .05, .76, .05, K, 0, -.3); b.box(s * .6, .98, -.42, .045, .75, .045, K); b.box(s * .7, 1.12, .92, .12, .16, .04, K); });
  b.side([[-1.05, .78], [-1.08, 1.3], [-.94, 1.3], [-.88, .92], [-.45, .9], [-.45, .76]], 1.1, '#3a2c26', .05); b.box(0, .66, .12, .5, .12, .36, '#2a2320'); b.box(0, 1.02, .62, .62, .035, .035, K); person(b, 0, .1, 0, { sit: 1, y: .24, top: '#a39a78', reach: 1, fem: false });
  wheels(b, [-.55, .55], [-.82], .27); wheels(b, [0], [1.08], .27); b.side([[.78, .5], [.95, .64], [1.2, .62], [1.38, .5], [1.3, .52], [1.08, .57], [.86, .52]], .3, G, .03); b.ball(0, .82, 1.2, .1, '#fff7d8'); lights(b, .45, .62, -1.23, 1.16); b.box(0, .5, -1.25, .5, .13, .02, '#f2d23c'); return b.geo();
}
function car() {
  const b = new Batch(), W = '#fff', K = '#10171b', arch = (z, r) => [-1, -.7, -.25, .25, .7, 1].map(a => [z - r * Math.sin(a * 1.45), .27 + r * Math.cos(a * 1.45) * .98]);
  b.side([[-1.97, .34], [-1.99, .72], [-1.9, .93], [-1.2, .97], [.7, .95], [1.5, .84], [1.88, .7], [1.96, .5], [1.93, .3], ...arch(1.22, .37), [.6, .24], [-.6, .24], ...arch(-1.22, .37)], 1.74, W, .13);
  b.side([[-1.62, .93], [-1.28, 1.38], [-.4, 1.46], [.35, 1.4], [1.02, .93]], 1.5, K, .12); b.side([[-1.3, 1.385], [-.45, 1.475], [.32, 1.415], [.3, 1.38], [-.45, 1.44], [-1.25, 1.35]], 1.32, W, .05);
  mir(s => { b.box(s * .735, .93, -.32, .05, .5, .09, W, 0, 0, s * .08); b.box(s * .7, .92, .67, .05, .66, .05, W, 0, -.92, s * .1); b.box(s * .7, .92, -1.45, .05, .55, .07, W, 0, .62, s * .1); b.ball(s * .95, 1, .62, .085, W, .8); b.box(s * .87, .8, -.05, .012, .025, .16, '#333'); b.box(s * .87, .8, -.85, .012, .025, .16, '#333'); b.box(s * .62, .6, 1.86, .36, .13, .1, '#f4f6f2', s * -.25); b.box(s * .68, .7, -1.95, .3, .16, .07, '#b01822', s * .15); b.box(s * .872, .34, -.38, .008, .5, .012, '#777'); });
  b.box(0, .5, 1.93, .75, .14, .06, '#1a1c1e'); b.box(0, .3, 1.94, 1.3, .1, .05, '#26292b'); b.box(0, .44, 1.98, .46, .1, .02, '#f4f4ee'); b.box(0, .5, -1.99, .46, .1, .02, '#f4f4ee'); wheels(b, [-.78, .78], [-1.22, 1.22], .31); return b.geo();
}
function bus() {
  const b = new Batch(), W = '#fff', K = '#131b20'; b.side([[-5.5, .42], [-5.55, 2.8], [-5.3, 3.05], [5.1, 3.05], [5.42, 2.8], [5.55, 1.3], [5.5, .42], [4, .42], [3.9, .9], [3.4, 1.05], [2.9, .9], [2.8, .42], [-2.8, .42], [-2.9, .9], [-3.4, 1.05], [-3.9, .9], [-4, .42]], 2.5, W, .12);
  mir(s => { for (let z = -4.9; z < 4.6; z += 1.4) b.box(s * 1.245, 1.45, z, .02, 1.05, 1.28, K); b.box(s * 1.25, 1.05, 0, .012, .1, 10.6, '#f3e6bd'); b.box(s * 1.42, 1.9, 5.5, .2, .4, .08, K); }); b.box(-1.25, .5, 4.75, .02, 2.1, .95, '#26343b'); b.box(0, 1.35, 5.52, 2.2, 1.25, .04, K, 0, -.06); b.box(0, 2.68, 5.43, 1.7, .28, .05, '#ffa51f'); b.box(0, 1.6, -5.56, 1.9, .95, .03, K);
  wheels(b, [-1.12, 1.12], [-3.4, 3.4], .48); lights(b, .95, .75, -5.57, 5.55); return b.geo();
}
function moto() { const b = new Batch(); b.side([[-.2, .62], [.1, .86], [.42, .84], [.5, .7], [.2, .58]], .28, '#fff', .07); b.side([[-.85, .74], [-.8, .84], [-.1, .82], [.05, .72], [-.3, .68]], .25, '#17181a', .05); b.side([[-.9, .72], [-.3, .66], [-.25, .52], [-.6, .56]], .2, '#fff', .04); b.box(0, .3, .05, .26, .3, .4, '#55585b'); b.box(0, 1, .5, .68, .04, .04, '#333'); for (const s of [-1, 1]) b.box(s * .09, .3, .6, .035, .72, .035, '#9aa0a3', 0, -.3); b.ball(0, .9, .62, .09, '#fff7d8'); b.cyl(.16, .32, -.45, .045, .045, .5, '#8b8f92', 8); wheels(b, [0], [-.62, .66], .3); person(b, 0, -.25, 0, { sit: 1, y: .4 }); b.ball(0, 2.03 - .4, -.25, .17, '#c0392b'); return b.geo(); }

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
  const parts = [], both = f => [0, 1].forEach(w => f(w)); // geometry, pivot height, swing, colour key, body type
  both(w => { parts.push([g(b => torso(b, '#fff', 0, !!w)), 0, 0, 'top', w], [g(b => head(b, '#fff', 0, !!w)), 0, 0, 'skin', w]);
    for (const s of [-1, 1]) parts.push([g(b => leg(b, s * .095, '#fff', 0)), .9, s * .46, 'low', w, -.9], [g(b => { b.at(0, 0, 0); arm(b, '#fff', '#c98f6a'); }), 1.37, -s * .36, 'top', w, 0, s]); });
  parts.push([g(b => b.loft([[.98, .13, .07], [1.1, .15, .1], [1.34, .135, .085], [1.42, .07, .04]], '#fff', 0, -.19)), 0, 0, 'bag', 2]);
  for (let i = 0; i < N; i++) { const z = rnd(), r = z < .5 ? (rnd() < .5 ? rnd(160.6, 162) : rnd(164.6, 166.8)) : z < .8 ? (rnd() < .5 ? rnd(294.4, 296.6) : rnd(299.4, 301.5)) : z < .89 ? rnd(105, 106) : rnd(60, 82); P.push({ r, a: rnd(360), v: (rnd() < .5 ? 1 : -1) * rnd(.8, 1.5), ph: rnd(6), s: rnd(.92, 1.06), w: rnd() < .45 ? 1 : 0, b: rnd() < .4, stop: rnd() < .13, top: pick(cloths), low: pick(['#26324a', '#33302d', '#6a5745', '#1c1c1f', '#7b2f3f', '#dcd2be']), skin: pick(skins), bag: pick(['#7b3f22', '#1f3b57', '#c94f3a', '#202020']), none: '#fff' }); if (P[i].stop) P[i].v *= .001; }
  const M = parts.map(([geo, , , key]) => { const m = instanced(geo, mats.plain, P.map(p => ({ m: new T.Matrix4(), c: p[key] }))); m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); S.add(m); return m; });
  const st = new Batch(); vendors.forEach(v => { st.at(v.x, v.y, v.z, 0); const r = Math.hypot(v.x, v.z), b = Math.atan2(v.x, -v.z) / D; person(st, 0, 0, r < 110 || r > 100 ? Math.PI - b * D : -b * D, { reach: 1 }); });
  for (let i = 0; i < 34; i++) { const b = rnd(360), c = pol(rnd(68, 81), b); if (roads.some(q => q.inner && Math.abs(diff(b, q.b)) < 5) || [47, 92, 214, 272].some(q => Math.abs(diff(b, q)) < 7) || Math.abs(diff(b, 348)) < 29) continue; st.at(c.x, -.3, c.z, rnd(6)); person(st, 0, 0, 0, { sit: 1 }); if (rnd() < .6) person(st, .7, .1, -.5, { sit: 1 }); } // on the grass
  for (const [r, b] of [[161, 262], [107, 60], [161, 312], [302, 70], [66, 285]]) { const c = pol(r, b); st.at(c.x, .16, c.z, rnd(6)); const k = pick(['#b98a56', '#3a2a20', '#d8c3a0']); st.box(0, .28, 0, .24, .24, .62, k); st.ball(0, .56, .4, .13, k); st.box(0, .5, .53, .09, .08, .14, k); for (const x of [-.08, .08]) { st.box(x, .64, .38, .05, .1, .03, k); for (const z of [-.22, .22]) st.box(x, 0, z, .06, .3, .06, k); } st.box(0, .5, -.38, .04, .04, .26, k, 0, -.6); }
  city.add(S, st.mesh(mats.plain));
  const none = new T.Matrix4().makeScale(0, 0, 0), mtx = new T.Matrix4(), rx = new T.Matrix4(), sc = new T.Matrix4();
  return { tick(dt, t, px, pz) {
    for (let i = 0; i < N; i++) { const p = P[i], c = pol(p.r, p.a), d = Math.hypot(c.x - px, c.z - pz); if (d > 1.1) p.a += p.v * dt / p.r / D; const y = p.r < 97 ? .16 : p.r > 162.7 && p.r < 169 || p.r > 292 && p.r < 298.3 ? .31 : .16, face = Math.PI / 2 - p.a * D + (p.v < 0 ? Math.PI : 0), sw = d > 1.1 && !p.stop ? Math.sin(t * 5.6 * Math.abs(p.v) + p.ph) : 0; p.y = y;
      sc.makeScale(p.s, p.s, p.s); for (let k = 0; k < parts.length; k++) { const [, h, a, , w, dy = 0, sd = 0] = parts[k]; if (w === 2 ? !p.b : w !== p.w) { M[k].setMatrixAt(i, none); continue; } mtx.makeRotationY(face).setPosition(c.x, y, c.z).multiply(sc); if (h) mtx.multiply(rx.makeRotationX(sw * a).setPosition(sd * .2, h, 0)); if (dy) mtx.multiply(rx.makeTranslation(0, dy, 0)); if (sd) mtx.multiply(rx.makeRotationZ(sd * .09)); M[k].setMatrixAt(i, mtx); } }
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
