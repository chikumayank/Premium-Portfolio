// People with somewhere to go: out of a shop, along the arcade, into the next one; up from the metro; across the road to the park and back.
// There are only a few dozen of them. Whoever ends up far from the player starts again somewhere near, so the place around you is always busy.
import { halt } from './flow.js';
import { T, D, rnd, pick, pol, diff } from './kit.js';
import { R, roads, gates, food } from './data.js';
import { units, toWorld, FLOOR } from './world.js';
import { folk, clips } from './people.js';

export const ZEBRA = roads.filter(q => q.inner).map(q => q.b + 5); // where people cross the inner road
const PAVE = .16, KERB = 151, PARK = 108.6;
export function goers(n) {
  const L = [], M = new T.Matrix4(), S = new T.Matrix4(), shops = units.filter(u => u.shop && u.ring !== 'far' && u.shop.kind !== 'cinema');
  const places = [...shops.map(u => ({ u, ring: u.ring, block: u.block, b: u.b, x: u.o.x, z: u.o.z })), ...gates.map(([, b]) => { const near = units.filter(u => u.ring === 'in').sort((a, c) => Math.abs(diff(a.b, b)) - Math.abs(diff(c.b, b)))[0], c = pol(160, b); return { gate: b, ring: 'in', block: near.block, b, x: c.x, z: c.z }; }), ...ZEBRA.map(b => { const near = units.filter(u => u.ring === 'in').sort((a, c) => Math.abs(diff(a.b, b)) - Math.abs(diff(c.b, b)))[0], c = pol(KERB, b); return { zebra: b, ring: 'in', block: near.block, b, x: c.x, z: c.z }; })];
  const row = (block, ring) => units.filter(u => u.block === block && u.ring === ring), rows = {}; for (const q of places) q.row = rows[q.block + q.ring] ||= row(q.block, q.ring);
  /** the arcade between two bearings, walked at lane z in front of the shop walls */
  const along = (row, a, b, lane) => { const s = Math.sign(diff(b, a)) || 1, P = []; for (const u of s > 0 ? row : [...row].reverse()) if (diff(u.b, a) * s > .6 && diff(b, u.b) * s > .6) P.push(toWorld(u, 0, lane, FLOOR)); return P; };
  const nearest = (row, b) => row.reduce((m, u) => Math.abs(diff(u.b, b)) < Math.abs(diff(m.b, b)) ? u : m);
  // from the arcade out between the columns to the open pavement and along it, clear of carts
  const pave = (a, b, r) => { const d = diff(b, a), k = Math.max(1, Math.round(Math.abs(d) / 2)), P = []; for (let i = 1; i <= k; i++) P.push(pol(r, a + d * i / k, PAVE)); return P; };
  const inside = (q, p) => { const u = q.u, deep = u.room && u.serve < -3 ? Math.max(u.serve + 1.75, -9) : -2.6; return [toWorld(u, p.off * .5, -.4, FLOOR), toWorld(u, p.off * .5, deep, FLOOR)]; };
  const down = q => [pol(159.4, q.gate, PAVE), pol(157.2, q.gate, -.55), pol(155.6, q.gate, -2.1)];
  const enterVia = (p, q) => q.u ? [toWorld(q.u, p.off * .5, p.lane, FLOOR), ...inside(q, p)] : q.gate !== undefined ? down(q) : [pol(KERB + .5, q.zebra + p.off, PAVE)];
  /** the way from place a to place b */
  const way = (p, a, b) => { const P = a.u ? inside(a, p).reverse() : a.gate !== undefined ? down(a).reverse().slice(1) : []; if (a.u) P.push(toWorld(a.u, p.off * .5, p.lane, FLOOR));
    if (a.u && b.u) P.push(...along(a.row, a.b, b.b, p.lane)); else if (a.u) { const u = nearest(a.row, b.b); P.push(...along(a.row, a.b, u.b, p.lane)); if (u !== a.u) P.push(toWorld(u, p.off * .5, p.lane, FLOOR)); P.push(pol(160.9, u.b, PAVE), ...pave(u.b, b.b + (b.zebra !== undefined ? p.off : 0), 160.9)); } else { const u = b.u || nearest(b.row, b.b); P.push(...pave(a.b, u.b, 160.9)); if (b.u) P.push(toWorld(u, p.off * .5, p.lane, FLOOR)); else P.push(...pave(u.b, b.b, 160.9)); }
    P.push(...enterVia(p, b)); return P; };
  const near = (x, z, far) => places.filter(q => Math.hypot(q.x - x, q.z - z) < far);
  const next = (p, a) => { const c = a.row, L2 = places.filter(q => q !== a && q.row === c && Math.abs(diff(q.b, a.b)) < (a.ring === 'in' ? 24 : 14) && !(a.gate !== undefined && q.gate !== undefined) && !(a.zebra !== undefined && q.zebra !== undefined)); const z = L2.filter(q => q.zebra !== undefined); return z.length && rnd() < .2 ? pick(z) : L2.length ? pick(L2) : a; };
  const drop = (p, x, z) => { const o = near(x, z, 72).filter(q => q.gate !== undefined || Math.hypot(q.x - x, q.z - z) > 18); p.at = o.length ? pick(o) : pick(places); if (p.at.zebra !== undefined) p.at = pick(near(p.at.x, p.at.z, 60).filter(q => q.u)) || pick(places.filter(q => q.u)); p.e.hide = 1; p.wait = rnd(.2, 9); p.pts = null; const c = p.at.u ? inside(p.at, p)[1] : down(p.at)[2]; p.x = c.x; p.y = c.y; p.z = c.z; };
  for (let i = 0; i < n; i++) { const e = folk.add(new T.Matrix4(), 'walk', Math.floor(rnd(15)), 'city'), p = { e, r: 165, off: rnd(-.9, .9), lane: rnd(1.5, 3), s: rnd(.95, 1.04), f: rnd(.92, 1.12), rest: 0, face: rnd(6), k: 0, i }; e.led = 1; e.goer = 1; e.walker = p; p.v = e.stride / clips[e.c].sec; L.push(p); drop(p, 0, -160); }
  const settle = p => { p.pts = null; p.e.led = 0; };
  let share = 1; const cross = [];
  return { L, cross, get out() { return L.filter(p => !p.e.hide).length; },
    /** the evening is the busiest, small hours nearly empty */
    set busy(v) { share = v; }, get busy() { return share; },
    tick(dt, px, pz, cars) { cross.length = 0;
      for (const p of L) {
        const e = p.e, d = Math.hypot(p.x - px, p.z - pz); if (d > 105) { drop(p, px, pz); p.wait = rnd(0, 6); }
        if (p.rest > 0) { p.rest -= dt; e.led = 0; if (p.to !== undefined) p.face += Math.atan2(Math.sin(p.to - p.face), Math.cos(p.to - p.face)) * Math.min(1, dt * 6); if (p.rest <= 0 && !p.pts) p.rest = 0; }
        else if (!p.pts) { // in a shop, below ground, or waiting at the kerb
          if (p.wait > 0) { p.wait -= dt; const u = p.at.u; if (u) { e.hide = u.room ? 0 : 1; if (e.kind === 'walk') { e.play(pick(['wait', 'talk', 'wait'])); e.led = 0; p.face = u.ry + Math.PI + rnd(-.3, .3); } } else e.hide = p.at.gate !== undefined ? 1 : 0; }
          else if (p.i / n > share) { p.wait = 4; if (p.at.u && !e.hide && d > 30) e.hide = 1; }
          else if (p.at.zebra !== undefined) { // over the road, a stroll by the hedge, and back
            const b = p.at.zebra + p.off, park = p.x * p.x + p.z * p.z < 120 * 120; e.hide = 0; if (!park) { const walk = [pol(PARK, b, PAVE)], s = pick([-1, 1]) * rnd(3, 9); p.pts = [pol(PARK + 2, b, PAVE), ...walk, ...pave(b, b + s, PARK), ...pave(b + s, b, PARK)]; p.after = 'back'; } else { p.pts = [pol(KERB + .5, b, PAVE)]; p.after = 'home'; } p.k = 0; }
          else { const b = next(p, p.at); if (b === p.at) { drop(p, px, pz); continue; } const from = p.at; if (from.u) { const c = inside(from, p)[1]; if (e.hide) { p.x = c.x; p.z = c.z; p.y = c.y; } if (rnd() < .55) { e.holds = food.includes(from.u.shop.kind) ? pick(['cup', 'bag', '']) : 'bag'; e.tone = e.holds === 'bag' ? pick(['#efe4cb', from.u.shop.bg, from.u.shop.bg, '#f4f2ec']) : undefined; } } else if (from.gate !== undefined) { e.holds = e.i > 8 && e.i < 14 ? 'purse' : ''; e.tone = pick(['#7a1f2b', '#1d1d1d', '#b98a52']); }
            p.pts = way(p, from, b); p.k = 0; p.at = b; p.after = ''; e.hide = 0; }
        } else {
          if (e.kind !== 'walk') { e.play('walk'); } e.led = 1; const c = p.pts[p.k], dx = c.x - p.x, dz = c.z - p.z, l = Math.hypot(dx, dz), want = Math.atan2(dx, dz); let go = Math.hypot(p.x + Math.sin(want) * .5 - px, p.z + Math.cos(want) * .5 - pz) > .8 || d > 2.4;
          const r = Math.hypot(p.x, p.z), road = r > R.parkEdge - .6 && r < R.inRoad + 1.2, dir = Math.sign(Math.hypot(c.x, c.z) - r); if (road) { const b = Math.atan2(p.x, -p.z) / D; cross.push({ r, a: b, dir }); for (const q of cars) if (q.ring === 'in') { const g = (q.r - r) * dir, a = diff(b, q.a) * D * q.r - q.h, half = q.e.k === 'moto' || q.e.k === 'scooter' ? .5 : 1; if (g > .4 && g < 3.4 && a > -q.h * 2 && a < 13 && q.v > 2.2 || g > half && g < half + .75 && a > -q.h * 2 - .4 && a < .35) go = false; } }
          let held = 0; if (go && !e.hide && halt(p.x, p.z, dx / (l || 1), dz / (l || 1))) { go = false; held = 1; }
          if (go) { const v = p.v * p.f * (road ? 1.12 : 1) * dt, k = Math.min(1, v / Math.max(l, .001)); p.x += dx * k; p.z += dz * k; p.y += (c.y - p.y) * Math.min(1, k + dt * (p.y < 0 || c.y < 0 ? 0 : 5)); p.face += Math.atan2(Math.sin(want - p.face), Math.cos(want - p.face)) * Math.min(1, dt * 7); e.t = (e.t + v / (e.stride * p.s)) % 1; p.stuck = 0; } else { e.led = 0; if (e.kind === 'walk') e.play('wait'); p.stuck = held ? 0 : (p.stuck || 0) + dt; if (p.stuck > .6 && !road) { p.x += Math.cos(want) * dt * .9; p.z -= Math.sin(want) * dt * .9; } }
          if (l < .14 || l < p.v * dt * 1.5) { if (++p.k >= p.pts.length) { const back = p.after; settle(p); if (back === 'back') p.wait = rnd(2, 9); else if (back === 'home') { const u = nearest(p.at.row, p.at.b); p.at = { ...p.at, zebra: undefined, gate: undefined, u: undefined }; const to = pick(places.filter(q => q.u && q.row === p.at.row && Math.abs(diff(q.b, u.b)) < 14)); if (to) { p.pts = [...pave(p.at.b, to.b, 160.9), ...enterVia(p, to)]; p.k = 0; p.at = to; p.after = ''; } else drop(p, px, pz); } else p.wait = p.at.u ? rnd(5, 20) : p.at.gate !== undefined ? rnd(1, 14) : rnd(1.5, 7); if (p.at.zebra !== undefined && !p.pts) { e.play('wait'); if (!back) p.face = Math.atan2(-p.x, -p.z); } } }
        }
        const r = Math.hypot(p.x, p.z); p.r = p.at.u && p.y > .25 && (p.at.ring === 'in' ? r > 163 : r < 298) || p.y < 0 ? 165 : r; e.m.copy(M.makeRotationY(p.face).setPosition(p.x, p.y, p.z)).multiply(S.makeScale(p.s, p.s, p.s));
      }
    } };
}
