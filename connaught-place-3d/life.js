import { T, D, V, pol, diff, rnd, pick, Batch, mats, instanced } from './kit.js';
import { LANE, inMiddle } from './middle.js';
import { R, roads, blocks } from './data.js';
import { person } from './interiors.js';
import { folk, clips } from './people.js';
import { Fleet, hull } from './vehicles.js';
const LANE_CARTS = [14, 48, 88, 135, 160, 262, 288, 318, 22, 97, 268, 331];
const COLS = { auto: ['#fff'], taxi: ['#f4f4f2'], car: ['#f4f4f2', '#f4f4f2', '#c3c8cc', '#8d949a', '#7b1a22', '#1d2226', '#27476f', '#d9d2c2', '#5c3a25'], bus: ['#2f8a4a', '#2f8a4a', '#b3342a', '#2a6fae'], moto: ['#a81d26', '#1d2226', '#1f4f7a', '#55595c'], scooter: ['#c9ced2', '#f1efe8', '#7a1f2b', '#2d6a78', '#d8a531'] };
let turn = 0; const kin = k => k === 'hatch' && ++turn % 5 < 2 ? 'tall' : k === 'suv' && ++turn % 2 ? 'muv' : k, model = k => k === 'car' ? kin(pick(['sedan', 'hatch', 'hatch', 'suv'])) : k === 'moto' ? pick(['moto', 'scooter']) : k, paint = (k, m) => pick(COLS[m] || COLS[k] || COLS.car);
/** put the people who belong on a vehicle onto it; they follow its matrix */
export function mount(fleet, e, all) {
  const def = fleet.G[e.k]; e.on = []; for (const [x, z, kind, sc, y] of def.rider) { const s = sc || 1, f = folk.add(new T.Matrix4(), kind, pick(e.k === 'auto' ? [0, 1, 3] : [0, 1, 3, 5, 6, 8]), 'city', e); if (e.k === 'auto') f.dye = [...pick([[.30, .22, .12], [.26, .27, .28], [.33, .26, .16]]), 1]; e.on.push([f, new T.Matrix4().makeScale(s, s, s).setPosition(x, y - .62 * s, z)]); }
  if (all) for (const [x, z] of def.seats || []) if (rnd() < .6) e.on.push([folk.add(new T.Matrix4(), pick(['sit', 'chat']), Math.floor(rnd(15)), 'city', e), new T.Matrix4().makeScale(.92, .92, .92).setPosition(x, .3, z)]);
}
export const carry = e => { if (e.on) for (const [p, m] of e.on) p.m.multiplyMatrices(e.m, m); };

export function traffic(city, touch) {
  const fleet = new Fleet(city, touch), list = [], half = k => k === 'bus' ? 6.1 : k === 'auto' ? 1.6 : k === 'moto' || k === 'scooter' ? 1.2 : 2.3;
  const want = [['auto', 'in', 8], ['car', 'in', 9], ['taxi', 'in', 3], ['moto', 'in', 6], ['auto', 'out', 19], ['car', 'out', 28], ['taxi', 'out', 6], ['bus', 'out', 8], ['moto', 'out', 14], ['moto', 'mid', 7], ['auto', 'mid', 3], ['car', 'mid', 4]];
  const lanes = { in: [115, 120, 130], out: [311, 317, 327, 334], mid: [235] };
  for (const [k, ring, n] of want) for (let i = 0; i < n; i++) { const m = model(k), e = fleet.add(m, paint(k, m), new T.Matrix4()); mount(fleet, e, 1); e.run = 1; list.push({ e, ring, lane: k === 'bus' ? 0 : Math.floor(rnd(lanes[ring].length)), v0: k === 'bus' ? 7 : ring === 'mid' ? rnd(3.4, 5.6) : rnd(6.5, 10.5), v: ring === 'mid' ? 4 : 7, h: half(m), sway: rnd(6) }); }
  for (const ring in lanes) lanes[ring].forEach((r, l) => { const L = list.filter(c => c.ring === ring && c.lane === l); L.forEach((c, i) => { c.r = r; c.a = (i + rnd(.1, .7)) * 360 / L.length; }); });
  const near = roads.filter(q => q.inner), parked = [];
  for (let b = 0; b < 360; b += 1.25) if (!near.some(q => Math.abs(diff(b, q.b)) < 4.5) && rnd() < .8) { const c = pol(145.6, b), k = rnd() < .72 ? 'car' : rnd() < .5 ? 'auto' : rnd() < .4 ? 'taxi' : 'moto', m = model(k), e = fleet.add(m, paint(k, m), new T.Matrix4().makeRotationY(-b * D + .5 + (rnd() < .3 ? Math.PI : 0)).setPosition(c)); parked.push(e); }
  // Middle Circle: scooters in rows, cars along the kerb, wherever no hawker or crossing is
  for (const [r, s] of [[226.3, 0], [243.8, 1]]) for (let b = s * .6; b < 360;) { const two = rnd() < .5, n = two ? 3 + Math.floor(rnd(4)) : 1, slant = !two && rnd() < .8, w = two ? n * .22 + .3 : slant ? .82 : 1.45; if (rnd() < .82 && inMiddle(b + w / 2, 5) && !LANE.some(q => Math.abs(q[1] - r) < 4 && Math.abs(diff(b + w / 2, q[2])) < 1 + w / 2) && !LANE_CARTS.some(q => Math.abs(diff(b + w / 2, q)) < 1 + w / 2)) for (let i = 0; i < n; i++) { const e = b + (two ? .25 + i * .22 : w / 2), k = two ? 'moto' : rnd() < .8 ? 'car' : 'auto', m = model(k); parked.push(fleet.add(m, paint(k, m), new T.Matrix4().makeRotationY(-e * D + (two ? (s ? 0 : Math.PI) + rnd(-.12, .12) : slant ? (s ? .62 : Math.PI + .62) + rnd(-.05, .05) : Math.PI / 2 + (rnd() < .5 ? Math.PI : 0) + rnd(-.03, .03))).setPosition(pol(two ? r + (s ? .3 : -.3) : slant ? r + (s ? -.5 : .5) : r, e)))); } b += w + (rnd() < .3 ? rnd(.6, 2) : .15); }
  return { fleet, list, parked, honks: [], tick(dt, px, pz, me = 0, cross = []) {
    const pr = Math.hypot(px, pz), pb = Math.atan2(px, -pz) / D; let horn = 0; this.honks.length = 0;
    for (const c of list) {
      let room = 99; for (const o of list) if (o !== c && o.r === c.r) { const g = ((o.a - c.a + 720) % 360) * D * c.r - o.h - c.h; if (g < room) room = g; }
      if (Math.abs(pr - c.r) < 2.4 + me * .4) { const g = ((pb - c.a + 720) % 360) * D * c.r - c.h - 1 - me; if (g < room) { room = g; if (g < 5 && g > -2 && c.v < 1.5) horn = c.r; } }
      if (c.ring === 'in') for (const q of cross) { const g0 = (c.r - q.r) * q.dir; if (g0 > -1.3 && g0 < 3.8) { const g = ((q.a - c.a + 720) % 360) * D * c.r - c.h - 1.2; if (g < room) room = g; } } // people on the crossing go first
      if (c.v < .7) { c.held = (c.held || 0) + dt; if (c.held > 2.2 && Math.random() < dt * .1) { const q = c.e.m.elements; this.honks.push({ k: c.e.k, x: q[12], z: q[14] }); } } else c.held = 0;
      const v = c.v; c.v += (Math.min(c.v0, Math.max(0, (room - 1.6) * .9)) - c.v) * Math.min(1, dt * 2.5); c.a = (c.a + c.v * dt / c.r / D) % 360;
      const e = c.e, two = e.k === 'moto' || e.k === 'scooter', acc = (c.v - v) / Math.max(dt, .001), p = pol(c.r, c.a, .01); e.spin += c.v * dt; e.steer = (fleet.G[e.k].L || 4) * .6 / c.r;
      e.m.makeRotationFromEuler(new T.Euler(-Math.max(-.02, Math.min(.02, acc * .004)), Math.PI / 2 - c.a * D, two ? Math.sin(performance.now() / 900 + c.sway) * .025 : 0, 'YXZ')).setPosition(p); carry(e);
    } return horn;
  } };
}

const LINES = ['नमस्ते! CP पहली बार आए हैं?', "Wenger's के patties ज़रूर खाइए, सामने ही है।", 'आज traffic बहुत है भाई, पैदल ही ठीक है।', 'Palika में मोल-भाव करना मत भूलना।', 'मेट्रो से आइए, parking नहीं मिलेगी।', 'शाम को Central Park में बैठिए, मज़ा आ जाएगा।', 'गरमी बहुत है, Keventers चलते हैं।', 'माफ़ कीजिए, थोड़ी जल्दी में हूँ।', 'Janpath market? सीधे जाकर बाएँ।', 'यहाँ की filter coffee मस्त है।', 'भाई, एक photo खींच दोगे?', 'Odeon में शाम का show है, चलोगे?', 'दिल्ली की सर्दी में CP घूमने का अलग ही मज़ा है।', 'Outer Circle से bus मिल जाएगी।'];
const SEAT = ['बैठिए, यहाँ जगह है।', 'यहाँ का खाना बहुत अच्छा है।', 'हम तो हर रविवार यहीं आते हैं।', 'थोड़ा आराम कर रहे हैं बस।'], WORK = ['जी बताइए, क्या दूँ?', 'बस दो मिनट, अभी लाया।', 'आइए आइए, अंदर देखिए।', 'आज सब ताज़ा है जी।'];
// a stranger's question or answer, with what can be said back
export const CHAT = [
  { say: 'भाई, एक photo खींच दोगे?', kind: 'photo' }, { say: 'नमस्ते! CP पहली बार आए हैं?', kind: 'ask' }, { say: 'कुछ ढूँढ रहे हैं? मैं यहीं का हूँ।', kind: 'ask' }, { say: 'भूख लगी है क्या? यहाँ खाने की कमी नहीं।', kind: 'eat' }, { say: 'शाम को यहाँ का मज़ा ही अलग है।', kind: 'ask' }, { say: 'रुकिए ज़रा, हमारी photo ले लीजिए न!', kind: 'photo' }
];
export const lineFor = e => pick(['sit', 'eat', 'chat', 'grass'].includes(e.kind) ? SEAT : ['serve', 'cook', 'till', 'fold', 'wipe'].includes(e.kind) ? WORK : LINES);

export function crowd(city, vendors, touch) {
  const N = touch ? 230 : 330, P = [], sc = new T.Matrix4(), high = r => r < 97 ? .16 : r > 162.7 && r < 169 || r > 292 && r < 298.3 ? .31 : r > 223.7 && r < 246.3 ? .02 : .16;
  // pavements stop where a radial road passes between two blocks: people step down to the road there
  const lift = (r, a) => { const ring = r > 150 && r < 170 ? 'in' : r > 291 && r < 307 ? 'out' : 0, h = high(r); if (!ring) return h; a = (a % 360 + 360) % 360; const g = ring === 'in' ? 3.1 : 2; let k = 0; for (const q of blocks) if (q[1] === ring) for (const o of [0, 360]) { const e = Math.min(a + o - q[2] - g, q[3] - g - a - o) * D * r; if (e > -.2) k = Math.max(k, Math.min(1, (e + .2) / .4)); } const low = a > 187.1 && a < 239.4 ? .16 : .01; return low + (h - low) * k; };
  const walker = (r, a, dir, kind = 'walk', who = Math.floor(rnd(15))) => { const e = folk.add(new T.Matrix4(), kind, who, 'city'), c = clips[e.c], p = { r, r0: r, a, dir, e, s: rnd(.95, 1.04), f: rnd(.9, 1.08), rest: 0, face: 0, gait: kind }; e.led = 1; e.walker = p; if (kind === 'walk' && rnd() < .42) { e.holds = e.i > 8 && e.i < 14 && rnd() < .6 ? 'purse' : 'bag'; e.tone = pick(['#efe4cb', '#c8452f', '#f4f2ec', '#2f6f8f', '#c4161c', '#e0a030', '#1d1d1d', '#3f7d58']); } p.v = e.stride / c.sec; P.push(p); return p; };
  for (let i = 0; i < N; i++) { const z = rnd(), r = z < .5 ? (rnd() < .5 ? rnd(160.6, 162) : rnd(165.1, 166.9)) : z < .8 ? (rnd() < .5 ? rnd(294.3, 296) : rnd(299.4, 301.5)) : z < .89 ? rnd(105, 106) : rnd(60, 82), a = rnd(360), dir = rnd() < .5 ? 1 : -1; walker(r, a, dir); if (rnd() < .28) { const q = walker(r + (r > 160 && r < 167 ? .75 : .8), a + .1 * 160 / r, dir), o = P.at(-2); q.v = o.v; q.f = o.f; } } // some walk in twos
  for (let i = 0; i < 64; i++) walker(pick([rnd(222.7, 223.4), rnd(230.2, 231.6), rnd(238.4, 239.9), rnd(246.6, 247.3)]), rnd(360), rnd() < .5 ? 1 : -1);
  for (let i = 0; i < 5; i++) walker(rnd(84, 90), rnd(360), 1, 'run', pick([1, 3, 6, 9, 10]));
  // small groups standing and talking, people on the phone, people waiting
  const stand = (r, a, ry, kind) => { const c = pol(r, a, lift(r, a)); return folk.add(new T.Matrix4().makeRotationY(ry).setPosition(c), kind, Math.floor(rnd(15)), 'city'); };
  for (let i = 0; i < 26; i++) { const r = pick([160.9, 165.6, 295.4, 300.6, 105.6, 74]), a = rnd(360), c = pol(r, a, lift(r, a)), n = pick([2, 2, 3]), t0 = rnd(6.28); if (r < 110 && roads.some(q => q.inner && Math.abs(diff(a, q.b)) < 6)) continue; for (let k = 0; k < n; k++) { const t = t0 + k / n * 6.283, d = n === 2 ? .5 : .62; folk.add(new T.Matrix4().makeRotationY(t + Math.PI).setPosition(c.x + Math.sin(t) * d, c.y, c.z + Math.cos(t) * d), k === 0 || rnd() < .4 ? 'talk' : pick(['wait', 'wait', 'bite']), Math.floor(rnd(15)), 'city'); } }
  for (let i = 0; i < 34; i++) stand(pick([162.2, 166.9, 294, 299.2]), rnd(360), rnd(6.28), pick(['phone', 'phone', 'wait', 'bite', 'snap']));
  const st = new Batch(); vendors.forEach((v, i) => { st.at(v.x, v.y, v.z, 0); const b = Math.atan2(v.x, -v.z) / D, ry = Math.PI - b * D; person(st, 0, 0, ry, { staff: 1, do: pick(['cook', 'serve', 'cook']) }); const d = 2.15; for (const s of i % 2 ? [-.4, .45] : [.1]) person(st, Math.sin(ry) * d + Math.cos(ry) * s, Math.cos(ry) * d - Math.sin(ry) * s, ry + Math.PI, { do: pick(['wait', 'talk', 'phone']) }); });
  for (let i = 0; i < 74; i++) { const b = rnd(360), c = pol(i % 3 ? rnd(63, 85) : rnd(31, 48), b); if (roads.some(q => q.inner && Math.abs(diff(b, q.b)) < 5) || [47, 92, 214, 272].some(q => Math.abs(diff(b, q)) < 7) || Math.abs(diff(b, 348)) < 29 || Math.abs(diff(b, 184)) < 9 && i % 3 === 0) continue; st.at(c.x, .1, c.z, rnd(6)); person(st, 0, 0, 0, { grass: 1 }); if (rnd() < .45) { const k = pick(['#8f2f2a', '#2f5a7a', '#c98a2e', '#5a6b3a', '#6a3f6a']); st.box(.35, .005, .3, 1.9, .012, 1.6, k); for (let q = -3; q <= 3; q++) st.box(.35, .012, .3 + q * .24, 1.9, .008, .05, '#eadfc6'); st.box(.5, .02, .35, .22, .1, .16, '#f4ead4'); st.cyl(.15, .02, .45, .035, .03, .22, '#3f8a9a', 8); } if (rnd() < .6) person(st, .95, .5, -.9, { grass: 1 }); } // on the grass
  for (const [r, b] of [[161, 262], [107, 60], [161, 312], [302, 70], [66, 285]]) { const c = pol(r, b); st.at(c.x, .16, c.z, rnd(6)); const k = pick(['#a77a4a', '#3a2a20', '#cdb48c']); // street dogs
    hull(st, [[-.36, .07, .42, .56, .9], [-.28, .12, .35, .59, .9], [-.05, .12, .32, .57, .9], [.16, .14, .3, .6, .9], [.27, .11, .38, .66, .9], [.38, .075, .56, .76, 1], [.44, .08, .62, .82, 1], [.52, .075, .64, .82, 1], [.58, .045, .64, .75, 1], [.69, .035, .645, .72, 1], [.72, .012, .665, .7, 1]], k, 14); for (const s of [-1, 1]) { st.loft([[.8, .03, .02, .46], [.86, .025, .012, .465], [.9, .004, .004, .47]], k, s * .055, 0, 8); st.ball(s * .035, .745, .585, .011, '#0c0a09'); for (const z of [-.25, .2]) st.loft([[0, .032, .045, .012], [.04, .026, .03], [.22, .024, .028, z < 0 ? -.03 : 0], [.42, .05, .07]], k, s * .075, z, 8); } st.ball(0, .69, .715, .018, '#0c0a09'); st.loft([[.5, .025, .025, -.35], [.6, .02, .02, -.45], [.72, .016, .016, -.48], [.8, .005, .005, -.44]], k, 0, 0, 7); }
  for (const s of [-1, 1]) { const c = pol(38, 184); st.at(0, 0, 0); st.at(c.x + s * 5.3, .16, c.z + 1.2, s * .5); person(st, 0, 0, 0, { who: 0, do: 'stand' }); st.people.at(-1).uniform = 1; } // guards at the flag
  // early morning: yoga on the lawn, a teacher in front
  const yoga = [], Y0 = pol(72, 112); for (let i = 0; i < 25; i++) { const lead = i === 24, x = Y0.x + (lead ? 0 : (i % 6 - 2.5) * 2.1), z = Y0.z + (lead ? 4.2 : -Math.floor(i / 6) * 2.3); const e = folk.add(new T.Matrix4().makeRotationY(lead ? Math.PI : 0).setPosition(x, .11, z), 'grass', [9, 1, 10, 4, 11, 7, 2, 12, 5, 13][i % 10], 'city'); e.t = .3; e.hide = 1; yoga.push(e); }
  city.add(st.mesh(mats.plain)); for (const q of st.people) { const e = folk.add(q.m, q.kind, q.i, 'city'); if (q.uniform) e.dye = [.27, .20, .11, 1]; }
  return { P, yoga, busy: 1, tick(dt, t, px, pz) {
    for (let i = 0; i < P.length; i++) { const p = P[i];
      const e = p.e, c = pol(p.r, p.a), dx = c.x - px, dz = c.z - pz, d = Math.hypot(dx, dz), tx = Math.cos(p.a * D) * p.dir, tz = Math.sin(p.a * D) * p.dir, ahead = -(dx * tx + dz * tz); let side = 0, go = p.rest <= 0; if (d > 45 || !e.hide === (i * .618 % 1 > this.busy) && d > 28) e.hide = i * .618 % 1 > this.busy ? 1 : 0; if (e.hide && d > 60) continue;
      if (p.rest > 0) p.rest -= dt; else if (d < 3.4 && ahead > -.3) { const pr = Math.hypot(px, pz); side = pr > p.r ? -1 : 1; if (d < .75) go = false; } // step round whoever is in the way
      const want = p.r0 + side * .95; p.r += Math.max(-.9 * dt, Math.min(.9 * dt, want - p.r));
      if (go) { if (e.kind !== p.gait) e.play(p.gait); const v = p.v * p.f; p.a += p.dir * v * dt / p.r / D; e.t = (e.t + v * dt / (e.stride * p.s)) % 1; e.led = 1; p.face = Math.PI / 2 - p.a * D + (p.dir < 0 ? Math.PI : 0) + side * -.0; }
      else { if (e.kind === 'walk' || e.kind === 'run') e.play('wait'); e.led = 0; if (p.to !== undefined && p.rest > 0) { const w = ((p.to - p.face + 9.42478) % 6.28319 + 6.28319) % 6.28319 - Math.PI; p.face += w * Math.min(1, dt * 6); } }
      e.m.makeRotationY(p.face).setPosition(c.x, lift(p.r, p.a), c.z).multiply(sc.makeScale(p.s, p.s, p.s));
    }
  } };
}

export function pigeons(city) { // a flock that scatters when you walk in
  const n = 46, b = new Batch(); b.ball(0, .12, 0, .09, '#7d838c', .8); b.box(0, .12, -.13, .08, .03, .14, '#5d636c'); b.ball(0, .24, .08, .045, '#4b5560'); const w = new Batch(); w.box(.13, 0, 0, .24, .015, .14, '#8e949c');
  const m = instanced(b.geo(), mats.plain, Array(n).fill(new T.Matrix4())), L = instanced(w.geo(), mats.plain, Array(n).fill(new T.Matrix4())), Q = instanced(w.geo(), mats.plain, Array(n).fill(new T.Matrix4())); city.add(m, L, Q); for (const q of [m, L, Q]) q.frustumCulled = false;
  const B = [...Array(n)].map(() => { const c = pol(rnd(13, 21), rnd(130, 230)); return { x: c.x, z: c.z, a: rnd(6), ph: rnd(6), sp: rnd(.7, 1.3) }; }); let up = 0; const A = new T.Matrix4(), W = new T.Matrix4();
  return { tick(dt, t, px, pz) { const c = pol(17, 184); if (Math.hypot(px - c.x, pz - c.z) < 9) up = 9; up = Math.max(0, up - dt); const lift = Math.min(1, up / 2.5) * Math.min(1, 1); this.h = (this.h || 0) + (lift - (this.h || 0)) * Math.min(1, dt * 1.6); const h = this.h;
    B.forEach((q, i) => { const o = t * .7 * q.sp + q.ph, R0 = 16 * h, x = q.x + Math.sin(o) * R0 + Math.sin(t * .4 + q.ph) * .3, z = q.z + Math.cos(o) * R0, y = .17 + h * (9 + 3 * Math.sin(o * 1.3)); A.makeRotationY(h > .1 ? o + Math.PI / 2 : q.a + Math.sin(t * .5 + q.ph)).setPosition(x, y + (h < .1 ? Math.abs(Math.sin(t * 5 + q.ph)) * .02 : 0), z); m.setMatrixAt(i, A); const f = h > .05 ? Math.sin(t * 22 + q.ph) * .9 : -1.35; for (const [k, s] of [[L, 1], [Q, -1]]) k.setMatrixAt(i, A.clone().multiply(W.makeRotationZ(s * f).setPosition(0, .15, 0)).multiply(new T.Matrix4().makeScale(s, 1, 1))); }); for (const q of [m, L, Q]) q.instanceMatrix.needsUpdate = true; } };
}
