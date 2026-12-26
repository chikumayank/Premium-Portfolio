// Getting a vehicle at the press of a button, learning to drive it, the way painted on the road, and the map.
import { T, D, pol, bearing, diff, tex, canvas } from './kit.js';
import { roads } from './data.js';
const $ = i => document.getElementById(i);
export const RIDES = [['auto', 'Auto', 'दिल्ली की शान'], ['scooter', 'Scooter', 'आराम से निकल जाए'], ['moto', 'Bike', 'सबसे फुर्तीली'], ['sedan', 'Car', 'तेज़ और आरामदायक'], ['suv', 'SUV', 'ऊँची और भारी'], ['taxi', 'Taxi', 'आरामदायक सवारी'], ['hatch', 'छोटी कार', 'तंग जगह में आसान'], ['muv', 'बड़ी गाड़ी', 'पूरे परिवार के लिए']];
const IN = 137, OUT = 322, WALK_IN = 156, WALK_OUT = 302, inner = roads.filter(q => q.inner);

/** c: P, cars, group, ground, hits, car(), level(), go(p, x, z), getIn(e), leave(), toast, now(), target(), keys */
export function rides(c) {
  const { P } = c, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // ---- a vehicle, here, now
  const free = (x, z) => !c.hits(x, z) && !c.cars.list.some(o => { const q = o.e.m.elements; return Math.hypot(q[12] - x, q[14] - z) < 9; });
  const place = e => { const r0 = Math.hypot(P.x, P.z) < 262 ? IN : OUT, b0 = bearing(P.x, P.z); for (let k = 0; k < 40; k++) { const b = b0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.6, p = pol(r0, b); if (k === 39 || [-2.4, 0, 1, 2.4, 5, 9, 13].every(m => { const q = pol(r0, b + m / r0 / D); return m === 0 ? free(q.x, q.z) : !c.hits(q.x, q.z); })) { const q = pol(r0, b + 6); c.go({ x: p.x, z: p.z }, q.x, q.z); e.m.makeRotationY(Math.PI / 2 - b * D).setPosition(p.x, .01, p.z); return; } } };
  /** vehicles left standing in the road are pushed to its edge, while the screen is dark */
  const aside = not => { for (const e of c.cars.parked) { const q = e.m.elements, r = Math.hypot(q[12], q[14]), b = bearing(q[12], q[14]), to = r > 112 && r < 142 ? 142.6 : r > 311 && r < 338 ? 308.6 : 0; if (e === not || !to) continue; const p = pol(to, b); e.m.makeRotationY(Math.PI / 2 - b * D).setPosition(p.x, .01, p.z); e.solid[0] = p.x; e.solid[1] = p.z; } };
  const call = k => { panel(0); if (c.level()) c.leave(); if (c.car()) c.out(); const e = c.cars.parked.filter(e => e.k === k).sort((a, b) => a.d - b.d)[0]; if (!e) return; const f = $('fade'); f.classList.add('on'); setTimeout(() => { aside(e); place(e); c.getIn(e); setTimeout(() => f.classList.remove('on'), 120); }, 260); return e; };
  const reset = () => { const e = c.car(); if (!e) return; e.v = 0; place2(e); }, place2 = e => { c.hold(e, () => place(e)); };
  const panel = on => { const g = $('garage'); g.hidden = on === undefined ? !g.hidden : !on; };
  for (const [k, n, s] of RIDES) { const b = document.createElement('button'); b.dataset.k = k; b.innerHTML = `<b>${n}</b><span>${s}</span>`; b.addEventListener('click', () => call(k)); $('gList').append(b); }
  $('bRide').addEventListener('click', () => c.car() ? c.out() : panel()); $('gClose').addEventListener('click', () => panel(0)); $('dReset').addEventListener('click', reset);

  // ---- first lesson: one thing at a time, each goes away once it has been done
  let lesson = -1, held = 0, stuck = 0; const LESSON = [['↑', 'दबाकर रखें, गाड़ी चलेगी', e => e.v > 3.5], ['← →', 'से गाड़ी मोड़ें', e => Math.abs(e.steer) > .1], ['↓', 'दबाएँ, brake लगेगा', () => c.keys.ArrowDown || c.keys.KeyS], ['H', 'हॉर्न। उतरने के लिए E', () => held > 4]];
  let taught = 0; try { taught = +localStorage['cp-drive'] || 0; } catch { }
  const tip = () => { const q = LESSON[lesson]; $('tip').hidden = !q; if (q) { $('tip').firstElementChild.textContent = q[0]; $('tip').lastElementChild.textContent = q[1]; } for (const b of document.querySelectorAll('#dash [data-k]')) b.classList.toggle('hint', !!q && (lesson === 0 && b.dataset.k === 'ArrowUp' || lesson === 1 && /Left|Right/.test(b.dataset.k) || lesson === 2 && b.dataset.k === 'ArrowDown')); held = 0; };
  /** keeps the vehicle along the round road when nobody steers */
  const follow = (e, dt) => { const r = Math.hypot(P.x, P.z), b = bearing(P.x, P.z), q = inner.find(q => Math.abs(diff(b, q.b)) < 20 && Math.abs(Math.sin(diff(b, q.b) * D) * r) < 9); let want = null, best = .62; const ring = r > 108 && r < 150 ? IN : r > 304 && r < 342 ? OUT : 0, near = a => { const g = Math.abs(wrap(a - e.ry)); if (g < best) { best = g; want = a; } };
    if (ring) for (const s of [0, Math.PI]) { const off = Math.max(-1, Math.min(1, (r - ring) / 9)); near(Math.PI / 2 - b * D + s + (s ? -1 : 1) * off * -.24); } if (q && !ring) for (const s of [0, Math.PI]) near(Math.PI - q.b * D + s);
    if (want !== null) e.ry += wrap(want - e.ry) * Math.min(1, dt * Math.min(2.4, Math.abs(e.v) * .3)); };

  // ---- the way there: along the ring, over a radial road, along the other ring
  const arc = (r, a, b, L) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) * D * r / 3)); for (let i = 0; i <= n; i++) L.push(pol(r, a + (b - a) * i / n)); };
  const way = t => { const drive = !!c.car(), rP = Math.hypot(P.x, P.z), rT = Math.hypot(t.x, t.z), a = bearing(P.x, P.z), b = bearing(t.x, t.z), L = [], R = r => r < 235 ? drive ? IN : WALK_IN : drive ? OUT : WALK_OUT, from = R(rP), to = R(rT), go = (x, y) => { const cw = ((y - x) % 360 + 360) % 360; return drive ? cw > 335 ? cw - 360 : cw : cw > 180 ? cw - 360 : cw; };
    if (Math.hypot(t.x - P.x, t.z - P.z) < (drive ? 16 : 26) || rP < 100 || rP > 360 || rT < 100) { const n = Math.ceil(Math.hypot(t.x - P.x, t.z - P.z) / 3); for (let i = 0; i <= n; i++) L.push({ x: P.x + (t.x - P.x) * i / n, z: P.z + (t.z - P.z) * i / n }); return L; }
    if (from === to) arc(from, a, a + go(a, b), L); else { const q = inner.map(q => { const g = go(a, q.b), h = go(q.b, b); return [Math.abs(g) * from + Math.abs(h) * to, q.b, g, h]; }).sort((x, y) => x[0] - y[0])[0]; arc(from, a, a + q[2], L); for (let i = 1; i <= 60; i++) L.push(pol(from + (to - from) * i / 60, q[1])); arc(to, q[1], q[1] + q[3], L); }
    const e = L[L.length - 1], n = Math.ceil(Math.hypot(t.x - e.x, t.z - e.z) / 3); for (let i = 1; i <= n; i++) L.push({ x: e.x + (t.x - e.x) * i / n, z: e.z + (t.z - e.z) * i / n }); return L; };
  const MAX = 90, geo = new T.BufferGeometry(), pos = new Float32Array(MAX * 6), uv = new Float32Array(MAX * 4), idx = []; for (let i = 0; i < MAX - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const arrows = tex(canvas(64, 64, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = '#ffc72c'; g.beginPath(); g.moveTo(4, 34); g.lineTo(32, 8); g.lineTo(60, 34); g.lineTo(60, 52); g.lineTo(32, 26); g.lineTo(4, 52); g.fill(); }), true), road = new T.Mesh(geo, new T.MeshBasicMaterial({ map: arrows, transparent: true, opacity: .85, depthWrite: false, fog: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 })); road.frustumCulled = false; road.renderOrder = 4; road.visible = false;
  const glow = tex(canvas(8, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,205,60,0)'); q.addColorStop(1, 'rgba(255,205,60,.85)'); g.fillStyle = q; g.fillRect(0, 0, 8, 128); }), false), beam = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 9, 28, 1, true).translate(0, 4.5, 0), new T.MeshBasicMaterial({ map: glow, opacity: .6, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, blending: T.AdditiveBlending })); beam.visible = false; beam.renderOrder = 4; c.group.add(road, beam);
  let path = [], pathT = 0, was = null, rode = null;
  const paint = () => { const L = path, w = c.car() ? .8 : .38; let k = 0; while (k < L.length - 1 && Math.hypot(L[k].x - P.x, L[k].z - P.z) < (c.car() ? 6 : 2.4)) k++; const M = Math.min(MAX, L.length - k); let far = 0; for (let i = 0; i < M; i++) { const a = L[k + i], b = L[Math.min(L.length - 1, k + i + 1)], z = L[Math.max(0, k + i - 1)], dx = b.x - z.x, dz = b.z - z.z, l = Math.hypot(dx, dz) || 1, y = c.ground(a.x, a.z) + .05; if (i) far += Math.hypot(a.x - z.x, a.z - z.z); pos.set([a.x - dz / l * w, y, a.z + dx / l * w, a.x + dz / l * w, y, a.z - dx / l * w], i * 6); uv.set([0, -far / 2.6, 1, -far / 2.6], i * 4); } geo.setDrawRange(0, Math.max(0, M - 1) * 6); geo.attributes.position.needsUpdate = geo.attributes.uv.needsUpdate = true; };

  return { call, reset, panel, get path() { return path; }, follow,
    teach() { if (taught) return; lesson = 0; tip(); }, off() { lesson = -1; tip(); $('dReset').classList.remove('hint'); },
    tick(dt) {
      const e = c.car(), t = c.level() ? null : c.target();
      if (e && lesson >= 0) { held += dt; if (LESSON[lesson][2](e)) { lesson++; if (lesson >= LESSON.length) { lesson = -1; taught = 1; try { localStorage['cp-drive'] = 1; } catch { } } tip(); } }
      if (e) { stuck = Math.abs(e.v) < .7 && (c.keys.ArrowUp || c.keys.KeyW) ? stuck + dt : 0; if (stuck > 1.6) $('dReset').classList.add('hint'); else if (e.v > 4) $('dReset').classList.remove('hint'); }
      if (t !== was || e !== rode) { was = t; rode = e; pathT = 0; path = []; } if (!t) { road.visible = beam.visible = false; return; }
      if ((pathT -= dt) <= 0) { pathT = .6; path = way(t); paint(); road.visible = path.length > 2; } arrows.offset.y = c.calm ? 0 : (arrows.offset.y - dt * .9) % 1;
      beam.visible = true; beam.position.set(t.x, c.ground(t.x, t.z), t.z); beam.scale.setScalar(1 + (c.calm ? 0 : Math.sin(c.now() * 3) * .06));
    } };
}

/** a round map that turns with you: what is ahead is up */
export function radar(cv, base, scale, c) {
  const n = 360, g = cv.getContext('2d'); cv.width = cv.height = n; let zoom = 1.5;
  return (x, z, yaw, path, target, dots) => { const want = c.car() ? 1.05 : 1.75; zoom += (want - zoom) * .15; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#5c6b4a'; g.fillRect(0, 0, n, n); g.translate(n / 2, n * .6); g.rotate(yaw); g.scale(zoom, zoom); g.translate(-x, -z); g.drawImage(base, -base.width / 2 / scale, -base.height / 2 / scale, base.width / scale, base.height / scale);
    for (const [a, b, col] of dots) { g.fillStyle = col; g.beginPath(); g.arc(a, b, 3.2 / zoom, 0, 7); g.fill(); }
    if (path.length) { g.strokeStyle = '#ffc72c'; g.lineWidth = 8 / zoom; g.lineJoin = g.lineCap = 'round'; g.beginPath(); path.forEach((p, i) => i ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z)); g.stroke(); }
    if (target) { const dx = target.x - x, dz = target.z - z, l = Math.hypot(dx, dz), m = 128 / zoom, k = l > m ? m / l : 1; g.fillStyle = '#ffc72c'; g.strokeStyle = '#14213d'; g.lineWidth = 3 / zoom; g.beginPath(); g.arc(x + dx * k, z + dz * k, 9 / zoom, 0, 7); g.fill(); g.stroke(); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.save(); g.translate(n / 2, n / 2); g.rotate(yaw); g.fillStyle = '#fff'; g.font = '700 26px Mukta, sans-serif'; g.textAlign = 'center'; g.strokeStyle = '#14213d'; g.lineWidth = 5; g.save(); g.translate(0, -156); g.rotate(-yaw); g.strokeText('N', 0, 9); g.fillText('N', 0, 9); g.restore(); g.restore();
    g.translate(n / 2, n * .6); g.fillStyle = '#fff'; g.strokeStyle = '#14213d'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -18); g.lineTo(13, 13); g.lineTo(0, 6); g.lineTo(-13, 13); g.closePath(); g.stroke(); g.fill(); };
}
