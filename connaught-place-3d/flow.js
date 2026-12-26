// How traffic moves: clockwise round the rings with changes of lane, in and out along the radial roads, giving way at the
// joins, to people on foot and to the player. ring is 'in', 'out', 'mid' (Middle Circle) or 'rad' (on a radial road).
import { T, D, pol, diff } from './kit.js';
import { roads } from './data.js';
export const LANES = { in: [115, 119.2, 123.6, 128.4], out: [311, 317, 323, 329.5], mid: [235] };
const spokes = roads.filter(q => q.inner), spot = (b, r, x) => { const s = Math.sin(b * D), c = Math.cos(b * D); return [r * s + x * c, -r * c + x * s]; }, two = k => k === 'moto' || k === 'scooter';
/** the way over a radial road as points 0.5 m apart; stop: where to wait for a gap */
const lay = (from, bend1, a, b, bend2, to) => { const raw = [], q = (p, c, e) => { for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t; raw.push([u * u * p[0] + 2 * u * t * c[0] + t * t * e[0], u * u * p[1] + 2 * u * t * c[1] + t * t * e[1]]); } }; q(from, bend1, a); q(b, bend2, to); const pts = [raw[0]]; for (const e of raw.slice(1)) { let p = pts.at(-1), l = Math.hypot(e[0] - p[0], e[1] - p[1]); while (l >= .5) { p = [p[0] + (e[0] - p[0]) * .5 / l, p[1] + (e[1] - p[1]) * .5 / l]; pts.push(p); l = Math.hypot(e[0] - p[0], e[1] - p[1]); } } return pts; };
const X = 2.5, WAYS = spokes.flatMap(({ b }) => [
  { b, out: 1, at: b - 14 / 128.4 / D, end: b + 17 / 311 / D, pts: lay(spot(b, 128.4 * Math.cos(14 / 128.4), -128.4 * Math.sin(14 / 128.4)), spot(b, 128.4, -X), spot(b, 150, -X), spot(b, 297, -X), spot(b, 311, -X), spot(b, 311 * Math.cos(17 / 311), 311 * Math.sin(17 / 311))) },
  { b, out: 0, at: b - 10 / 311 / D, end: b + 9 / 128.4 / D, pts: lay(spot(b, 311 * Math.cos(10 / 311), -311 * Math.sin(10 / 311)), spot(b, 311, X), spot(b, 298, X), spot(b, 146, X), spot(b, 128.4, X), spot(b, 128.4 * Math.cos(9 / 128.4), 128.4 * Math.sin(9 / 128.4))) }
]); for (const w of WAYS) { w.len = (w.pts.length - 1) * .5; w.stop = w.len - (w.out ? 25 : 17); }
let onSpokes = [];
/** is a vehicle on a radial road in the way of someone stepping from (x,z) towards direction (dx,dz)? */
export const halt = (x, z, dx, dz) => { let stop = false; for (const c of onSpokes) { const m = c.e.m.elements; if (Math.abs(m[12] - x) > 14 || Math.abs(m[14] - z) > 14) continue; const seen = (px, pz) => { const u = px - m[12], v = pz - m[14]; return [u * m[8] + v * m[10], Math.abs(u * m[0] + v * m[2])]; }, [al0, now] = seen(x, z), [al, ac] = seen(x + dx * 1.1, z + dz * 1.1); if (now <= 1.35 && al0 > 0 && al0 < c.h + 5) return false; // already in front of one: get across
  if (now > 1.35 && ac < 1.45 && al > -c.h - .4 && al < c.h + (c.v > .8 ? 3 + c.v : c.held > 5 ? 3 : c.held > 2 ? .15 : .7)) stop = true; } return stop; };
export function flow(all, { fleet, carry }) {
  const list = [...all], honks = [], self = { list, honks, walkers: [], goers: [], busy: 1 }, E = new T.Euler(), arc = (a, b, r) => ((a - b + 720) % 360) * D * r, wish = {}; for (const c of all) wish[c.ring] = (wish[c.ring] || 0) + 1; let count = {}, thin = 0;
  const seen = (c, x, z) => { const m = c.e.m.elements, u = x - m[12], v = z - m[14]; return [u * m[8] + v * m[10], u * m[0] + v * m[2]]; }, near = (c, o, k) => { const p = c.e.m.elements, q = o.e.m.elements; return Math.abs(p[12] - q[12]) < k && Math.abs(p[14] - q[14]) < k; };
  const clear = (a, r, ahead, behind, but) => !list.some(o => { if (o === but || o.ring === 'rad' || o.ring === 'mid' || Math.abs(o.r - r) > 2.2 && !(o.to === r)) return false; const g = arc(o.a, a, r); return g < ahead + o.h || Math.PI * 2 * r - g < behind + o.h + o.v * .9; });
  const pose = (c, dt, x, z, ry, was) => { const e = c.e, acc = (c.v - was) / Math.max(dt, .001); e.spin += c.v * dt; e.m.makeRotationFromEuler(E.set(-Math.max(-.02, Math.min(.02, acc * .004)), ry, two(e.k) ? Math.sin(performance.now() / 900 + c.sway) * .025 : 0, 'YXZ')).setPosition(x, .01, z); carry(e); };
  const tick = (dt, px, pz, me = 0, cross = []) => {
    const pr = Math.hypot(px, pz), pb = Math.atan2(px, -pz) / D; let horn = 0; honks.length = 0;
    if ((thin -= dt) < 0) { thin = 1.5; const n = Math.max(.12, self.busy); all.forEach((c, i) => { const off = i * .618 % 1 > n && c.ring !== 'rad', m = c.e.m.elements; if (off !== !!c.e.hide && Math.hypot(m[12] - px, m[14] - pz) > 95 && (off || c.ring === 'mid' || clear(c.a, c.r, 6, 6, c))) { c.e.hide = off ? 1 : 0; if (off) list.splice(list.indexOf(c), 1); else list.push(c); for (const [p] of c.e.on || []) p.hide = off ? 1 : 0; } }); }
    const rad = onSpokes = list.filter(c => c.ring === 'rad'); count = {}; for (const c of list) count[c.ring] = (count[c.ring] || 0) + 1; const mids = list.filter(c => c.ring === 'mid');
    for (const c of list) {
      const e = c.e; let room = 99, top = c.v0; const free = c.held > 7 && c.held % 5 > 3; // after a long wait somebody has to squeeze through
      if (c.ring === 'rad') {
        const w = c.way, hold = g => { if (g < room) room = g; }, R0 = c.r;
        for (const o of rad) if (o !== c && o.way === w && o.s > c.s) hold(o.s - c.s - o.h - c.h);
        if (c.s < 24 || c.s > w.stop) top = Math.min(top, 4.2); else top = Math.min(top, 8);
        if (c.s < w.stop + .5) { const end = w.out ? 311 : 128.4, g = w.stop - c.s; if (g < 14) { c.go = clear(w.end, end, (c.held > 20 ? 2.4 : c.held > 6 ? 3.5 : 5) + c.h, (c.held > 20 ? 2.4 : c.held > 6 ? 5 : 11) + c.h, c) && !rad.some(o => o !== c && o.way === w && o.s > w.stop) && (w.out || !cross.some(q => Math.abs(q.r - 128.4) < (c.held > 20 ? 1.6 : c.held > 8 ? 2.6 : 6) && Math.abs(diff(q.a, w.end)) * D * 128 < (c.held > 8 ? 5 : 8))); if (!c.go) hold(g + 1.2 - c.h * .3); } }
        { const g = (w.out ? 235 - R0 : R0 - 235) - 3.5 - c.h; if (g > -1.2 && g < 12 && mids.some(o => Math.abs(diff(o.a, w.b)) * D * 235 < o.h + 3.1) && !free) hold(Math.max(0, g) + 1.4); }
        for (const o of list) { if (o === c || o.way === w && o.ring === 'rad' || !near(c, o, 11)) continue; const m = o.e.m.elements, [al, ac] = seen(c, m[12], m[14]); if (al > 1 && al < 10 + c.h && Math.abs(ac) < 1.75 && !(free && o.ring !== 'rad') && !(free && o.way !== w && c.h + al > 0 && c.sway > o.sway)) hold(al - c.h - o.h * .8); }
        const foot = (x, z) => { const [al, ac] = seen(c, x, z); if (al > 0 && al < c.h + 2.5 + c.v * 1.3 && Math.abs(ac) < 1.25) hold(al - c.h - .4); }; if (Math.hypot(e.m.elements[12] - px, e.m.elements[14] - pz) < 150) { for (const p of self.walkers) if (!p.e.hide) { const m = p.e.m.elements; if (Math.abs(m[12] - e.m.elements[12]) < 11 && Math.abs(m[14] - e.m.elements[14]) < 11) foot(m[12], m[14]); } for (const p of self.goers) if (!p.e.hide && Math.abs(p.x - e.m.elements[12]) < 11 && Math.abs(p.z - e.m.elements[14]) < 11) foot(p.x, p.z); }
        { const [al, ac] = seen(c, px, pz); if (al > 0 && al < c.h + 10 && Math.abs(ac) < 1.5 + me * .35) { hold(al - c.h - .8 - me); if (al < c.h + 5 && c.v < 1.5) horn = c.r; } }
      } else {
        for (const o of list) { if (o === c || o.ring !== c.ring) continue; if (Math.abs(o.r - c.r) < (two(e.k) || two(o.e.k) ? 1.35 : 2) || o.to === c.to) { const g = arc(o.a, c.a, c.r) - o.h - c.h; if (g < room && g > -c.h * 1.6) room = g; } }
        for (const o of rad) { if (!near(c, o, 15)) continue; const m = o.e.m.elements, [al, ac] = seen(c, m[12], m[14]); if (c.ring === 'mid') { const g = arc(o.way.b, c.a, 235); if (!free && g < 18 && g > c.h + 3.9 && Math.abs(o.r - 235) < 7 + o.v) room = Math.min(room, g - 3 - c.h); } else if (al > 1 && al < 14 && Math.abs(ac) < 1.7 && !(free && c.sway > 3)) room = Math.min(room, al - c.h - o.h * .8); }
        if (Math.abs(pr - c.r) < 2.4 + me * .4) { const g = arc(pb, c.a, c.r) - c.h - 1 - me; if (g < room) { room = g; if (g < 5 && g > -2 && c.v < 1.5) horn = c.r; } }
        if (c.ring === 'in') for (const q of cross) { const g0 = (c.r - q.r) * q.dir, g1 = (c.to - q.r) * q.dir; if (g0 > -1.3 && g0 < 3.8 || g1 > -1.3 && g1 < 3.8) { const g = arc(q.a, c.a, c.r) - c.h - 1.2; if (g < room && g > (Math.abs(g0) < (two(e.k) ? .5 : 1) ? -1.2 - c.h : -.85)) room = g; } } // people on the crossing go first
      }
      if (c.v < .7) { c.held = (c.held || 0) + dt; if (c.held > 2.2 && Math.random() < dt * .1) { const q = e.m.elements; honks.push({ k: e.k, x: q[12], z: q[14] }); } } else c.held = 0;
      const was = c.v; c.v += (Math.min(top, Math.max(0, (room - 1.6) * .9)) - c.v) * Math.min(1, dt * 2.5);
      if (c.ring === 'rad') { c.s += c.v * dt; const w = c.way; if (c.s >= w.len) { c.ring = w.out ? 'out' : 'in'; c.lane = w.out ? 0 : 3; c.r = c.to = LANES[c.ring][c.lane]; c.a = (w.end + (c.s - w.len) / c.r / D + 360) % 360; c.way = null; c.calm = 6; } else { const i = Math.min(w.pts.length - 2, Math.floor(c.s * 2)), f = c.s * 2 - i, p = w.pts[i], q = w.pts[i + 1], j = Math.max(0, i - 2), k = Math.min(w.pts.length - 1, i + 3), ry = Math.atan2(w.pts[k][0] - w.pts[j][0], w.pts[k][1] - w.pts[j][1]), x = p[0] + (q[0] - p[0]) * f, z = p[1] + (q[1] - p[1]) * f; c.turn ??= ry; const d = Math.atan2(Math.sin(ry - c.turn), Math.cos(ry - c.turn)); c.turn += d * Math.min(1, dt * c.v * 1.2); e.steer = Math.max(-.5, Math.min(.5, d * 2.2)); c.r = Math.hypot(x, z); c.a = (Math.atan2(x, -z) / D + 360) % 360; pose(c, dt, x, z, c.turn, was); continue; } }
      const a0 = c.a; c.a = (c.a + c.v * dt / c.r / D) % 360; let slip = 0;
      if (c.to !== c.r) { const g = c.to - c.r, m = Math.min(Math.abs(g), (two(e.k) ? .3 : .2) * c.v * dt); c.r += Math.sign(g) * m; if (Math.abs(c.to - c.r) < .02) c.r = c.to; slip = c.v > .3 ? Math.sign(g) * Math.min(.2, Math.abs(g) * .16) : 0; }
      else if (c.ring !== 'mid') {
        if ((c.calm = (c.calm || 0) - dt) < 0 && c.v > .8 && e.k !== 'bus' && !(c.ring === 'in' && cross.some(q => arc(q.a, c.a, c.r) < 22))) { c.calm = 1.2 + Math.random() * 3; const L = LANES[c.ring]; if (room < 13 || Math.random() < .05) for (const l of Math.random() < .5 ? [c.lane - 1, c.lane + 1] : [c.lane + 1, c.lane - 1]) if (L[l] && clear(c.a, L[l], Math.min(room + 3, 9) + c.h, 5 + c.h, c)) { c.lane = l; c.to = L[l]; break; } }
        if (e.k !== 'bus' && c.r === c.to && c.lane === (c.ring === 'in' ? 3 : 0)) for (const w of WAYS) if (!!w.out === (c.ring === 'in') && arc(w.at, a0, c.r) < c.v * dt + .001 && Math.random() < (w.out ? .28 : .36) * (count[c.ring] || 1) / (wish[c.ring] * self.busy) && !rad.some(o => o.way === w && o.s < 11) && rad.length < 34) { c.ring = 'rad'; c.way = w; c.s = 0; c.go = 0; c.turn = Math.PI / 2 - c.a * D; break; }
      }
      const p = pol(c.r, c.a); e.steer = -(fleet.G[e.k].L || 4) * .6 / c.r - slip * .5; c.slip = (c.slip || 0) + (slip - (c.slip || 0)) * Math.min(1, dt * 3); pose(c, dt, p.x, p.z, Math.PI / 2 - c.a * D + c.slip, was);
    } return horn;
  };
  return Object.assign(self, { tick, ways: WAYS });
}
