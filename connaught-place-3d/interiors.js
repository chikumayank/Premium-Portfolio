import { T, V, D, rnd, pick, Batch, mats, plate, canvas, tex, instanced } from './kit.js';
import { kinds, food, menuOf } from './data.js';
import { serveDish } from './food.js';
import { FLOOR, potted } from './world.js';
import { settle } from './props.js';
import { folk } from './people.js';
import { goods, cloth } from './goods.js';
import { Cards, tile, glow } from './stock.js';

const cloths = ['#b23a48', '#2a6f97', '#e0a030', '#3f7d58', '#f2ede2', '#6a4c93', '#d96c3f', '#22333b', '#c9ada7', '#386641'];
// a person: which body, which pose; drawn by people.js together with everyone else
const men = [0, 1, 2, 3, 4, 5, 6, 7, 8, 14], women = [9, 10, 11, 12, 13], staff = [0, 1, 3, 5, 8, 14];
export function person(b, x, z, ry, o = {}) {
  const work = o.reach || o.staff, i = o.who ?? (work ? pick(staff) : (o.fem ?? rnd() < .42) ? pick(women) : pick(men)), kind = o.do || (o.grass ? 'grass' : o.sit ? pick(['sit', 'chat']) : o.reach ? 'serve' : o.staff ? pick(['till', 'wipe', 'serve']) : o.still ? 'wait' : pick(['phone', 'wait', 'talk']));
  b.people.push({ i, kind, still: o.still, m: b.m.clone().multiply(new T.Matrix4().makeRotationY(ry).setPosition(x, o.y || 0, z)) }); return b;
}
const plateFood = (b, x, y, z, s) => serveDish(b, x, y, z, pick(menuOf(s)));
const table = (b, col, x, z, seats, busy, cloth, k, s, free) => {
  b.prop('table', x, 0, z, rnd(6), V(.8, .76, .8)); if (cloth) { b.cyl(x, .745, z, .57, .57, .02, cloth, 28); b.loft([[.5, .6, .6], [.62, .585, .585], [.76, .565, .565]], cloth, x, z, 28); } col.push([x, z, .62]); b.cyl(x, .765, z, .03, .035, .11, '#e9eef0', 10);
  for (let i = 0; i < seats; i++) { const a = i / seats * Math.PI * 2 + .4, cx = x + Math.sin(a) * .95, cz = z + Math.cos(a) * .95; b.prop(k === 'south' || k === 'fast' ? 'plastic' : 'chair2', cx, 0, cz, a + Math.PI); if (rnd() < busy) { person(b, cx - Math.sin(a) * .06, cz - Math.cos(a) * .06, a + Math.PI, { do: pick(['eat', 'eat', 'chat', 'sit']) }); plateFood(b, x + Math.sin(a) * .33, .77, z + Math.cos(a) * .33, s); } else free?.push({ x: cx - Math.sin(a) * .06, z: cz - Math.cos(a) * .06, ry: a + Math.PI, tx: x, tz: z, px: x + Math.sin(a) * .33, pz: z + Math.cos(a) * .33 }); }
};
let stock; const garment = (b, x, y, z, col, ry, k) => { (b.hung ||= {}); (b.hung[k] ||= []).push({ m: new T.Matrix4().makeRotationY(ry + rnd(-.12, .12)).setPosition(x, y + (k === 'kurti' ? .1 : .13), z), c: col }); }, pile = (b, x, y, z, col) => garment(b, x, y - .13, z, col, 0, 'fold');

// What is seen from the arcade: dressed windows, doors, lamps over the name, notices on the glass, sometimes a guard; and the finish of walls and ceiling.
function front(u, { b, kd, gb, col, k, s, seedOf, eat, old, I0 }) {
  const f = u.w / 10, W = u.w / 2 - .36, wall = k === 'cinema' ? 7 : old ? 7 : { bakery: 1, shake: 1, cafe: 0, bar: 0, south: 1, fast: 6, sweets: 3, khadi: 3, cloth: 4, shoes: 2, books: 2, watch: 5, jewel: 7, art: 4, resto: 5 }[k] ?? 4, alt = [0, 2, 4, 5][seedOf % 4], T1 = tile('wall', seedOf % 3 || k === 'cinema' ? wall : alt), H = Math.PI / 2;
  // walls: one side in brick, tile, wood, stone or paper, the other left plain; the back always finished
  const hi = eat ? 1.12 : 0, tall = 4.2 - hi; if (!old) kd.cover(I0, (seedOf % 2 ? 1 : -1) * (W - .015), hi, -7.4, 13.6, tall, T1, seedOf % 2 ? -H : H, 1.55); kd.cover(I0, 0, 0, -14.47, u.w - .8, 4.3, T1, 0, 1.55);
  // ceiling: a lowered panel with a line of light round it and small lamps
  b.box(0, 4.36, -7.4, u.w - 2.6, .08, 11.6, '#f6f3ec'); for (const q of [-1, 1]) { gb.box(q * (u.w / 2 - 1.26), 4.4, -7.4, .04, .05, 11.6, '#ffe9c0'); for (let z = -2.6; z > -13; z -= 2.6) gb.cyl(q * 2.9 * f, 4.34, z, .07, .07, .03, '#fff6e2', 12); }
  if (k !== 'cinema') { // windows either side of the door
    const L = menuOf(s); for (const q of [-1, 1]) { const X = q * 2.75 * f; gb.box(X, 3.02, -.62, 2.7 * f, .04, .05, '#fff0cf');
      if (['cloth', 'khadi', 'sport'].includes(k)) { b.box(X, .02, -1.35, 2.8 * f, .16, 1.15, '#d9cdb8'); for (const d of [-1.05, 1.05]) { b.hung ||= {}; (b.hung.bag ||= []).push({ m: new T.Matrix4().makeRotationY(d).setPosition(X + d, .18, -1.1), c: pick(cloths) }); } }
      else if (!['resto', 'bar'].includes(k)) { const deep = eat ? .55 : .7, rows = eat ? 2 : 3; for (let r = 0; r < rows; r++) b.box(X, 0, -.95 - r * .3 * (deep / .6), 2.5 * f, .62 + r * .24, .34, r % 2 ? '#efe7d8' : '#e4d8c2'); for (const d of [-.8, 0, .8]) col.push([X + d, -1.2, .5]);
        for (let r = 0; r < rows; r++) for (let i = 0; i < 6; i++) { const x = X + (i - 2.5) * .4 * f, y = .62 + r * .24, z = -.95 - r * .3 * (deep / .6);
          if (eat) serveDish(b, x, y, z, L[(i + r * 2 + (q > 0 ? 3 : 0)) % L.length]); else if (k === 'books') { kd.put(I0, x, y, z + .06, .2, .29, tile('book', i + r * 6 + (q > 0 ? 9 : 0)), 0, .2); b.box(x, y, z + .01, .2, .28, .02, '#efe6d0', 0, -.2); }
          else if (k === 'shoes') for (const d of [-.06, .06]) { b.hung ||= {}; (b.hung.shoe ||= []).push({ m: new T.Matrix4().makeRotationY(.5).setPosition(x + d, y, z), c: pick(['#4a2a18', '#17171a', '#a5693a', '#8c1f2f', '#e8e2d6']) }); }
          else if (k === 'toys' && i % 2) { b.hung ||= {}; (b.hung.toy ||= []).push({ m: new T.Matrix4().setPosition(x, y, z), c: pick(cloths) }); }
          else if (k === 'watch' || k === 'jewel') { b.cyl(x, y, z, .05, .08, .2, '#7a2433', 14); b.ball(x, y + .2, z, .05, '#7a2433'); b.add(new T.TorusGeometry(.075, .012, 8, 24), b.mat(x, y + .15, z + .07, 1, 1.25, 1, -.25), k === 'watch' ? '#d9dde0' : '#e9bd4b'); if (k === 'watch') b.add(new T.CylinderGeometry(.03, .03, .012, 18), b.mat(x, y + .16, z + .08, 1.8, 1, 1.8, H), '#f6f2e6'); }
          else { const t = k === 'tech' ? 6 + i % 3 : k === 'beauty' ? 2 + i % 4 : k === 'toys' ? 9 + i % 3 : i % 2; b.box(x, y, z, .2, .26, .12, '#efe9dc'); k === 'art' ? kd.put(I0, x, y, z + .064, .26, .26, tile('art', i + r)) : kd.put(I0, x, y, z + .063, .2, .26, tile('pack', t)); } } }
      const n = q > 0 ? [1, 3, 5][seedOf % 3] : eat ? 3 : [0, 4, 0][seedOf % 3]; kd.put(I0, X + q * .95 * f, 2.05, -.2, .46, .46, 40 + n); }
    // two glass-panelled doors standing open
    for (const q of [-1, 1]) { const m = b.m; b.m = m.clone().multiply(new T.Matrix4().makeRotationY(q * 1.35).setPosition(q * .98 * f, 0, -.55)); const w = -q * .45, c = old ? '#6b4027' : '#30343a'; for (const x of [0, w * 2]) b.box(x, 0, 0, .07, 2.55, .05, c); for (const y of [0, .95, 2.48]) b.box(w, y, 0, .9, .09, .05, c); b.cyl(w * 1.7, .95, .07, .018, .018, .5, '#d9b45a', 8); kd.put(b.m, w, 1.5, .012, .26, .26, 47); b.m = m; }
  }
  b.box(0, .012, 1.05, 1.9, .02, .9, '#4a2f22'); b.box(0, .02, 1.05, 1.7, .02, .7, '#7a5238');
  for (const x of [-2, 0, 2]) { b.box(x * f, 4.83, .22, .03, .03, .5, '#26221e'); b.cyl(x * f, 4.7, .47, .05, .1, .13, '#26221e', 12); gb.cyl(x * f, 4.69, .47, .08, .08, .015, '#ffe6b0', 12); }
  if (['jewel', 'watch', 'resto', 'bar'].includes(k) || seedOf % 4 === 0) { person(b, 1.75 * f, .95, .1, { who: 14, do: 'stand' }); b.people.at(-1).guard = 1; }
}

// Furniture for one shop, in the shop's own frame: x across, z negative going in, y from the floor.
export function furnish(u) {
  const s = u.shop, k = s.kind, w = u.w / 2 - .7, b = new Batch(), col = [], g = new T.Group(), eat = food.includes(k), hue = s.bg === '#ffffff' ? s.ink : s.bg, add = m => (g.add(m), m), kd = new Cards(), gb = new Batch(), I0 = new T.Matrix4(), free = [], seedOf = [...s.name].reduce((a, c) => a + c.charCodeAt(0), 0), old = s.font === 'Playfair Display' || s.name === 'Rodeo'; u.look = [];
  g.position.copy(u.o); g.position.y = FLOOR; g.rotation.y = u.ry;
  const counter = (z, len, x = 0, top = '#efe7d8') => { b.box(x, 0, z, len, 1, .7, hue); b.box(x, 1, z, len + .1, .06, .85, top); b.box(x, 0, z + .37, len, .12, .04, '#2a2521'); for (let i = -len / 2; i <= len / 2; i += .5) col.push([x + i, z, .48]); };
  const shelf = (x, z, ry, n, fill) => { const m = b.m; b.m = m.clone().multiply(new T.Matrix4().makeRotationY(ry).setPosition(x, 0, z)); b.box(0, 0, -.2, 2.6, 2.6, .05, '#7a5636'); for (let i = 0; i < n; i++) { const y = .25 + i * 2.2 / n; b.box(0, y, 0, 2.6, .05, .42, '#8f6742'); fill(y + .05); } for (const q of [-1.3, 1.3]) b.box(q, 0, 0, .06, 2.6, .44, '#7a5636'); b.m = m; for (const q of [-.9, 0, .9]) col.push([x + Math.cos(ry) * q, z - Math.sin(ry) * q, .5]); };
  const walls = (n, fill) => { for (const z of [-3.4, -6.4, -9.4]) for (const q of [-1, 1]) shelf(q * w, z, -q * Math.PI / 2, n, fill); };
  const lamps = (z0, z1, step, kind) => { for (let z = z0; z >= z1; z -= step) for (const x of kind === 'chandelier' ? [0] : [-2.4, 2.4]) { if (kind === 'chandelier') { b.prop('chandelier', x, 4.8, z, rnd(6), 1.5); continue; } b.box(x, 3.5, z, .03, 1.3, .03, '#3a332c'); b.cyl(x, 3.2, z, .28, .08, .3, hue, 14); gb.ball(x, 3.2, z, .09, '#fff2d0'); } };
  // walls: panelling below, moulding above, framed prints or mirrors between pilasters
  if (eat && k !== 'cinema') {
    const wood = old ? '#6b4027' : pick(['#8a6a4a', '#4a4038', '#a98a62', '#5b6b60']), trim = old ? '#c9a24d' : '#efe7d8', W = u.w / 2 - .42;
    for (const q of [-1, 1]) {
      b.box(q * W, 0, -7.4, .08, 1.05, 14, wood); b.box(q * (W - .03), 1.05, -7.4, .12, .07, 14, trim); b.box(q * (W - .04), 4.22, -7.4, .16, .2, 14.2, trim); b.box(q * (W - .02), 0, -7.4, .12, .16, 14, '#3a2a1e');
      for (let z = -1.4; z > -14; z -= 2.5) { if (old) { b.box(q * (W - .02), 1.1, z, .12, 3.1, .34, '#f4ead4'); b.box(q * (W - .05), 4, z, .2, .22, .48, trim); } for (let y = 0; y < 2; y++) b.box(q * (W - .05), .22, z - .65 - y * 1.05, .03, .68, .85, new T.Color(wood).multiplyScalar(1.25)); }
      for (let z = -2.65; z > -13; z -= 2.5) { const h = old ? 1.5 : rnd(.7, 1.2), w2 = old ? 1.1 : rnd(.7, 1.5); const glass = old && rnd() < .5; if (!glass) b.box(q * (W - .02), 1.55, z, .07, h, w2, old ? trim : '#2a2320'); if (glass) b.prop('mirror', q * (W - .06), 2.38, z, -q * Math.PI / 2, 2.05); else { const X = q * (W - .065), e = Math.min(h, w2) - .16; b.box(q * (W - .055), 1.63, z, .015, h - .16, w2 - .16, '#f4eedf'); kd.put(I0, X - q * .012, 1.63 + (h - .16 - e) / 2, z, e * .96, e * .96, tile('art'), -q * Math.PI / 2); }
        b.box(q * (W - .12), 3.35, z, .18, .05, .05, '#b58f45'); gb.ball(q * (W - .22), 3.48, z, .085, '#fff0c8', 1.2); }
    }
    b.box(0, 4.24, -14.3, u.w - 1, .2, .3, trim); for (let z = -2.5; z > -13; z -= 2.6) b.box(0, 4.4, z, u.w - 1, .13, .16, old ? '#f4ead4' : wood);
    if (old) b.box(0, .012, -6, 2, .012, 7.6, '#7a1f24'), b.box(0, .018, -6, 1.7, .012, 7.3, '#9a2f30');
  }
  let serve = -10.6;
  if (k === 'cinema') {
    serve = -2.9; const sx = -w + 1.7; counter(serve, 2.6, sx, '#e9c46a'); person(b, sx, serve - .7, 0, { staff: 1 }); u.serveX = sx; b.box(sx, 1.06, serve, .7, .7, .5, '#c0392b'); for (let i = 0; i < 24; i++) b.ball(sx + rnd(-.3, .3), 1.8 + rnd(.12), serve + rnd(-.2, .2), .06, '#fbe9b0');
    const c = canvas(640, 280, () => {}), t = tex(c, false), scr = add(new T.Mesh(new T.PlaneGeometry(8, 3.5), new T.MeshBasicMaterial({ map: t }))); scr.position.set(0, 2.6, -14.3); g.userData.screen = { c, t }; b.box(0, .75, -14.42, 8.3, 3.7, .1, '#0c0c0c');
    for (let z = -5; z > -12.4; z -= 1.25) for (let x = -w + .5; x <= w - .4; x += .72) if (Math.abs(x) > .75) { b.box(x, .3, z, .6, .14, .55, '#8f1d2c'); b.box(x, .4, z + .3, .6, .75, .12, '#8f1d2c'); b.box(x, 0, z, .5, .3, .4, '#241a1a'); col.push([x, z, .42]); if (rnd() < .22) person(b, x, z, Math.PI, { do: 'sit' }); }
    for (const q of [-1, 1]) for (let z = -4; z > -14; z -= 2) b.box(q * (w + .55), .3, z, .08, 3.4, 1.2, z % 4 ? '#7a1626' : '#97202f');
  } else if (eat) {
    counter(serve, k === 'resto' ? 4.4 : 6.2); person(b, -1.4, serve - .62, 0, { reach: 1, do: k === 'bar' || k === 'cafe' ? 'serve' : 'cook' }); person(b, k === 'resto' ? 1.25 : .1, serve - .66, 0, { staff: 1, do: 'till' }); if (k !== 'resto') person(b, 2.6, serve - .62, 0, { staff: 1, do: 'wipe' }); else person(b, .1, -4.05, Math.PI / 2, { staff: 1, do: 'serve' }); b.prop('till', k === 'resto' ? 1.7 : .55, 1.06, serve - .05, Math.PI, .72); if (['south', 'sweets', 'fast'].includes(k)) for (const z of [-4, -7.4]) b.prop('fan', 0, 4.75, z, rnd(6), 1.15);
    b.box(0, 0, -13.9, 7, 1, .7, '#5b4632'); for (let y = 1.4; y < 2.6; y += .55) { b.box(0, y, -14.1, 7, .05, .4, '#6b4a2f'); for (let x = -3.3; x < 3.4; x += k === 'bar' ? .2 : .38) k === 'bar' || k === 'shake' ? (b.cyl(x, y + .05, -14.1, .05, .045, .24, pick(['#3f6b3a', '#7a3b1d', '#c79a3e', '#dfe8ea', '#8c1f2f']), 7), b.cyl(x, y + .29, -14.1, .02, .02, .1, '#d8c79a', 6)) : b.cyl(x, y + .05, -14.1, .1, .12, .2, pick(['#f2ede2', hue, '#d9a05b']), 10); }
    if (['bakery', 'sweets', 'cafe', 'fast', 'south', 'shake'].includes(k)) {
      for (const x of [-2.1, 2.1]) { b.box(x, 1.06, serve, 1.7, .04, .6, '#fff'); for (const y of [1.1, 1.38]) { if (y > 1.2) b.box(x, y - .03, serve, 1.7, .02, .5, '#e6eef0'); for (let i = 0; i < 5; i++) serveDish(b, x - .66 + i * .33, y, serve + .05, menuOf(s)[(i + (y > 1.2 ? 2 : 0) + (x > 0 ? 3 : 0)) % menuOf(s).length]); } b.box(x, 1.66, serve, 1.74, .03, .6, '#cfd8da'); }
    }
    const busy = k === 'bakery' || k === 'shake' ? .3 : .55, plain = /Kake|Dhaba|Kalsang/.test(s.name), cloth = plain ? '' : k === 'resto' ? '#f7f2e8' : k === 'sweets' ? '#f1e4c6' : '', xs = k === 'bakery' || k === 'shake' ? [-w + .6, w - .6] : [-w + 1.1, w - 1.1];
    for (const x of xs) for (const z of [-2.8, -5.3, -7.8]) table(b, col, x, z, k === 'bakery' || k === 'shake' ? 2 : 4, plain ? .85 : busy, cloth, plain ? 'south' : k, s, free);
    if (plain) { for (const z of [-3.4, -7]) b.prop('fan', 0, 4.75, z, rnd(6), 1.15); for (const x of [-1.5, 0, 1.5]) { b.loft([[1.06, .2, .2], [1.1, .24, .24], [1.36, .25, .25], [1.4, .27, .27], [1.36, .23, .23], [1.33, .001, .001]], '#aeb4b7', x - .9, serve, 22); b.cyl(x - .9, 1.31, serve, .23, .23, .03, ['#c4521c', '#5b2f1a', '#4f6b2a'][(x + 1.5) / 1.5], 22); b.box(x - .8, 1.36, serve, .02, .3, .02, '#c3c9cc', 0, 0, -.5); } } else lamps(-2.8, -8, 2.5, k === 'resto' ? 'chandelier' : '');
    if (k === 'bar') { for (let i = -2.4; i <= 2.4; i += .8) { b.prop('stool', i, 0, serve + .85, Math.PI + rnd(-.4, .4), 1.05); col.push([i, serve + .85, .22]); } }
  } else if (['cloth', 'khadi', 'sport'].includes(k)) {
    counter(serve, 3); person(b, -.25, serve - .66, 0, { staff: 1, do: 'till' }); person(b, .8, serve - .62, 0, { staff: 1, do: 'fold' }); for (let j = 0; j < 4; j++) pile(b, .8, 1.06 + j * .042, serve - .08, pick(cloths)); b.prop('till', -.7, 1.06, serve - .05, Math.PI, .72); const pal = k === 'khadi' ? ['#c8553d', '#e0a030', '#3d6b5c', '#f4ead2', '#7d2e4b', '#2f4b7c'] : ['#1f2a44', '#efeae0', '#7a8794', '#8f2436', '#3f5a48', '#c9ae88', '#15171a'];
    for (const q of [-1, 1]) for (const z of [-3.6, -6.6, -9.4]) { b.box(q * (w - .05), 1.98, z, .03, .03, 2.4, '#b9bec2'); for (let i = 0; i < 11; i++) garment(b, q * (w - .05), 1.1, z - 1.1 + i * .22, pick(pal), Math.PI / 2, k === 'khadi' ? 'kurti' : z === -6.6 ? 'jacket' : 'shirt'), i % 2 && garment(b, q * (w - .05), 1.1, z - 1 + i * .22, pick(pal), Math.PI / 2, k === 'khadi' ? 'kurti' : z === -6.6 ? 'jacket' : 'shirt'); b.box(q * (w + .05), .3, z, .5, .06, 2.4, '#b08a60'); for (let i = 0; i < 4; i++) b.box(q * (w + .05), .36, z - .9 + i * .6, .4, .1 + rnd(.2), .4, pick(pal)); for (const d of [-.8, 0, .8]) col.push([q * w, z + d, .5]); }
    for (const z of [-4.2, -7.4]) { b.box(0, 0, z, 1.9, .8, 1, '#c8a67c'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (const d of [-.3, 0, .3]) for (const e of [-.11, .15]) pile(b, -.68 + i * .45 + e, .8 + j * .042, z + d, pick(pal)); for (const d of [-.7, 0, .7]) col.push([d, z, .65]); }
    for (const x of [-3, 3]) { b.box(x, 0, -1.4, 1.2, .25, .9, '#e9e2d4'); const y = b.m; b.m = y.clone().multiply(new T.Matrix4().makeTranslation(0, .25, 0)); person(b, x, -1.4, 0, { still: 1, who: pick([0, 2, 3, 8, 9, 10, 12]) }); b.m = y; col.push([x, -1.4, .7]); }
    if (k === 'sport') for (let i = 0; i < 5; i++) b.ball(-2 + i, 2.9, -14.1, .2, pick(['#e76f2c', '#f4f4f4', '#c0392b'])); person(b, 1.8, -5.6, 2, { do: 'phone' }); person(b, -1.35, -5.8, 1.9, { do: 'talk' }); person(b, -.55, -5.9, -1.3, { do: 'wait' });
    lamps(-3, -9, 3);
  } else if (['shoes', 'books', 'beauty', 'tech', 'toys'].includes(k)) {
    counter(serve, 3); person(b, .42, serve - .66, 0, { staff: 1, do: 'till' }); person(b, -.6, serve - .62, 0, { staff: 1, do: 'wipe' }); b.prop('till', .9, 1.06, serve - .05, Math.PI, .72);
    walls(k === 'books' ? 6 : 5, y => { if (k === 'books') { const face = Math.abs(y - 1.4) < .2; if (face) for (let x = -1.1; x < 1.2; x += .27) { kd.put(b.m, x, y, .1, .21, .3, tile('book'), 0, .16); b.box(x, y, .06, .21, .29, .03, '#efe6d0', 0, -.16); } else { b.box(0, y, -.02, 2.4, .28, .2, '#4a3524'); for (let x = -.9; x < 1; x += .6) kd.put(b.m, x, y, .085, .6, .31, tile('spine')); } } else if (k !== 'shoes') for (let x = -1.1; x < 1.2; x += k === 'tech' ? .5 : .2) { const c = pick(k === 'tech' ? ['#15171a', '#e8ebee', '#2f3a44'] : ['#f2b8c6', '#f4e3b0', '#7fc4c0', '#e2604f', '#6a5aa8', '#ffffff']); k === 'tech' ? (b.box(x, y, .02, .4, .28, .05, c), kd.put(b.m, x, y + .02, .048, .37, .24, y > 1 && y < 2 ? tile('screen', Math.floor(rnd(3))) : tile('pack', 6 + Math.floor(rnd(3))))) : k === 'beauty' ? (x * 10 & 1 ? (b.cyl(x, y, .02, .05, .045, .15, c, 12), b.cyl(x, y + .15, .02, .025, .025, .05, '#d9b45a', 10)) : (b.box(x, y, .02, .14, .24, .1, c), kd.put(b.m, x, y, .073, .14, .24, tile('pack', 2 + Math.floor(rnd(4)))))) : x * 10 & 1 ? (b.box(x, y, 0, .19, .27, .16, c), kd.put(b.m, x, y, .083, .19, .27, tile('pack', 9 + Math.floor(rnd(3))))) : (b.ball(x, y + .1, .02, .09, c), b.ball(x, y + .22, .02, .06, c)); } else for (let x = -1.05; x < 1.2; x += .35) { const c = pick(['#4a2a18', '#17171a', '#a5693a', '#8c1f2f', '#e8e2d6']); for (const d of [-.065, .065]) (b.hung ||= {}), (b.hung.shoe ||= []).push({ m: b.m.clone().multiply(new T.Matrix4().makeTranslation(x + d, y, .04)), c }); } });
    for (const z of [-4.4, -7.4]) { b.box(0, 0, z, 1.8, k !== 'shoes' ? .8 : .45, .9, k === 'books' ? '#8f6742' : hue); if (k === 'tech') for (let i = 0; i < 5; i++) { const X = -.7 + i * .35; b.box(X, .8, z - .05, .05, .1, .05, '#c3c9cc'); b.box(X, .88, z, .1, .19, .012, '#15171a', 0, -.35); kd.put(I0, X, .885, z + .008, .092, .178, tile('screen', 0), 0, .35); } if (k === 'books') for (let i = 0; i < 10; i++) { const h = rnd(.05, .2), X = -.7 + (i % 5) * .35, Z = z + (i < 5 ? -.2 : .22); b.box(X, .8, Z, .2, h, .28, '#efe6d0'); kd.put(I0, X, .8 + h + .002, Z + .14, .2, .28, tile('book'), 0, Math.PI / 2); } if (k === 'toys' || k === 'beauty') for (let i = 0; i < 12; i++) { const X = -.72 + (i % 6) * .29, Z = z + (i < 6 ? -.2 : .2), c = pick(cloths); if (k === 'toys' && i % 3 === 0) { b.hung ||= {}; (b.hung.toy ||= []).push({ m: new T.Matrix4().setPosition(X, .8, Z), c }); } else { const w = k === 'toys' ? .22 : .12, h = k === 'toys' ? .2 : .2; b.box(X, .8, Z, w, h, .12, '#efe9dc'); kd.put(I0, X, .8, Z + .063, w, h, tile('pack', (k === 'toys' ? 9 : 2) + i % (k === 'toys' ? 3 : 4))); } } for (const d of [-.6, 0, .6]) col.push([d, z, .6]); }
    person(b, 2.2, -5.9, Math.PI / 2); person(b, -2.1, -8, -Math.PI / 2); lamps(-3, -9, 3);
  } else if (k === 'watch' || k === 'jewel') {
    counter(serve, 5); person(b, -.9, serve - .62, 0, { staff: 1, do: 'wipe' }); person(b, 1, serve - .62, 0, { staff: 1, do: 'serve' });
    for (const q of [-1, 1]) for (const z of [-3.3, -5.8, -8.3]) { b.box(q * (w - .5), 0, z, .8, .85, 1.9, '#4a3326'); b.box(q * (w - .5), .85, z, .76, .04, 1.86, k === 'jewel' ? '#7a1632' : '#e8edf0'); b.box(q * (w - .5), 1.12, z, .8, .02, 1.9, '#dfe9ec'); for (let i = 0; i < 12; i++) { const X = q * (w - .5) + (i % 2 ? .18 : -.18), Z = z - .8 + Math.floor(i / 2) * .32; k === 'jewel' ? (b.cyl(X, .89, Z, .08, .08, .03, '#e9bd4b', 12), b.ball(X, .95, Z, .03, pick(['#c4203a', '#1f8a5b', '#f7f3ff']))) : (b.box(X, .89, Z, .06, .02, .22, '#2a2a2a'), b.cyl(X, .9, Z, .06, .06, .03, '#d9dde0', 14)); } for (const d of [-.7, 0, .7]) col.push([q * (w - .5), z + d, .62]); }
    if (k === 'watch') for (let i = 0; i < 5; i++) { const x = -2.8 + i * 1.4; b.add(new T.CylinderGeometry(.36, .36, .06, 24), b.mat(x, 2.9, -14.4, 1, 1, 1, Math.PI / 2), '#2a2521'); b.add(new T.CylinderGeometry(.32, .32, .08, 24), b.mat(x, 2.9, -14.39, 1, 1, 1, Math.PI / 2), '#faf7ef'); b.box(x, 2.9, -14.33, .03, .22, .02, '#111', 0, 0, i * .3); b.box(x + .07, 2.88, -14.33, .16, .03, .02, '#111'); }
    person(b, .8, -5, -1.2); lamps(-3.3, -8.6, 2.6, 'chandelier');
  } else { // gallery: original abstract paintings
    counter(serve, 2.2, 2); u.serveX = 2; person(b, 2, serve - .8, 0);
    for (const q of [-1, 1]) for (const z of [-3, -5.6, -8.2, -11]) { kd.put(I0, q * (w + .27), 1.02, z, 1.55, 1.55, tile('art'), -q * Math.PI / 2); b.box(q * (w + .31), .95, z, .06, 1.69, 1.69, '#2a2018'); }
    b.box(0, 0, -6, 1, .45, 2.4, '#7a5636'); col.push([0, -5.4, .7], [0, -6.6, .7]); person(b, -1.9, -5.4, -1.5);
  }
  if (k !== 'cinema') { // own menu board, no copied artwork
    const it = menuOf(s), c = canvas(1024, 330, (x, W, H) => { x.fillStyle = '#241f1b'; x.fillRect(0, 0, W, H); x.strokeStyle = '#c9a56a'; x.lineWidth = 5; x.strokeRect(12, 12, W - 24, H - 24); x.textAlign = 'center'; x.fillStyle = '#f6ead0'; let z = 82; do { x.font = `700 ${z}px "${s.font}", Mukta, serif`; z -= 4; } while (x.measureText(s.name).width > W - 100); x.fillText(s.name, W / 2, 112); x.font = '500 38px Mukta, sans-serif'; x.fillStyle = '#e0c691'; it.slice(0, 6).forEach((t, i) => x.fillText(t, W * (i % 3 + .5) / 3, 190 + Math.floor(i / 3) * 66)); }), m = add(plate(c, 5, 1.61, .5)); m.position.set(0, 3.62, -14.42);
  }
  front(u, { b, kd, gb, col, k, s, seedOf, eat, old, I0 }); u.seats = free;
  if (!eat && k !== 'cinema') for (const z of [-3.6, -4.4, -6.6, -7.4, -9.2]) u.look.push([0, z], [-w + .3, z], [w - .3, z]);
  for (const x of [-w + .1, w - .1]) if (!eat || k === 'cinema') { } else { potted(b, x, 0, -1.1, 1.4); col.push([x, -1.1, .35]); }
  add(b.mesh(mats.room, false)); if (kd.i.length) add(kd.mesh()); add(glow(gb)); if (b.hung) { stock ||= goods(); for (const q in b.hung) add(instanced(stock[q].geo, cloth, b.hung[q], false)).userData.shared = 1; } settle(b, g); g.updateMatrix(); for (const q of b.people) { const e = folk.add(g.matrix.clone().multiply(q.m), q.kind, q.i, 'city', u); if (q.still) e.led = e.doll = 1; if (q.guard) { e.guard = s.name; e.dye = [.035, .05, .11, 1]; } } u.col = col; u.serve = serve; u.serveX ??= 0; u.room = g; g.userData.drop = V(u.serveX + .55, 1.08, serve + .22); return g;
}
export function dish(u, item, n) { const b = new Batch(); serveDish(b, 0, 0, 0, item); const m = b.mesh(mats.room, false); settle(b, m); m.position.copy(u.room.userData.drop).add(V(-(n % 4) * .33, 0, 0)); u.room.add(m); if (n >= 4) return; }
export function dropRoom(u) { if (!u.room) return; folk.drop(u); u.room.traverse(o => { if (o.userData.shared) o.dispose(); else if (o.isMesh) { o.geometry.dispose(); if (!o.userData.keep && o.material.map) { o.material.map.dispose(); o.material.dispose(); } } }); u.room.removeFromParent(); u.room = null; }

// Films shown at the three cinemas: a small original animation of Delhi at dusk
export function film({ c, t }, time) {
  const g = c.getContext('2d'), W = 640, H = 280, k = (time * .06) % 1, s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#2b2350'); s.addColorStop(.6, '#d9683c'); s.addColorStop(1, '#f6c667'); g.fillStyle = s; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff0c2'; g.beginPath(); g.arc(470, 90 + k * 130, 34, 0, 7); g.fill(); g.fillStyle = '#5b2c3f'; for (let i = 0; i < 16; i++) { const x = ((i * 58 - time * 14) % 900 + 900) % 900 - 60; g.fillRect(x, 170 - (i * 37 % 50), 40, 120); }
  g.fillStyle = '#2a1626'; g.fillRect(0, 222, W, 60); for (let i = 0; i < 12; i++) { const x = ((i * 80 - time * 46) % 960 + 960) % 960 - 80; g.fillRect(x, 130, 12, 95); g.fillRect(x - 5, 126, 22, 7); } g.fillRect(0, 112, W, 15);
  g.fillStyle = '#e8b53a'; g.fillRect(250, 212, 74, 26); g.fillStyle = '#2f7d4a'; g.fillRect(256, 192, 58, 22); g.fillStyle = '#111'; for (const x of [266, 310]) { g.beginPath(); g.arc(x, 240, 9, 0, 7); g.fill(); } t.needsUpdate = true;
}
