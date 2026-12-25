import { T, V, D, rnd, pick, Batch, mats, plate, canvas, tex } from './kit.js';
import { kinds, food } from './data.js';
import { FLOOR, toWorld } from './world.js';

export const skins = ['#8d5a3b', '#a66f4a', '#c08a62', '#7a4a30', '#b57d55'], cloths = ['#b23a48', '#2a6f97', '#e0a030', '#3f7d58', '#f2ede2', '#6a4c93', '#d96c3f', '#22333b', '#c9ada7', '#386641'];
export function person(b, x, z, ry, o = {}) { // static figure
  const keep = b.m; b.m = keep.clone().multiply(new T.Matrix4().makeRotationY(ry).setPosition(x, o.y || 0, z));
  const top = o.top || pick(cloths), low = pick(['#2b2d42', '#3a3a3a', '#5c4a3a', '#1f3b57', '#d8cfbd']), sk = pick(skins), d = o.sit ? -.42 : 0;
  if (o.sit) { for (const s of [-.1, .1]) { b.box(s, .42, .2, .15, .15, .5, low); b.box(s, 0, .42, .13, .45, .14, low); } } else for (const s of [-.1, .1]) { b.box(s, .05, 0, .16, .82, .18, low); b.box(s, 0, .05, .16, .07, .28, '#241c17'); }
  b.cyl(0, .85 + d, 0, .17, .22, .58, top, 10); for (const s of [-1, 1]) b.box(s * .26, .88 + d, o.reach ? .16 : .02, .1, .5, .12, top, 0, o.reach ? -.8 : 0, s * .08);
  b.cyl(0, 1.42 + d, 0, .06, .06, .1, sk, 8); b.ball(0, 1.62 + d, 0, .125, sk, 1.2); b.ball(0, 1.68 + d, -.025, .132, '#1c1512', 1.05); if (rnd() < .4) b.box(0, 1.2 + d, -.15, .22, .5, .06, '#1c1512');
  b.m = keep; return b;
}
const plateFood = (b, x, y, z) => { b.cyl(x, y, z, .11, .15, .03, '#fbfaf6', 14); b.ball(x, y + .05, z, .085, pick(['#c9702b', '#b5391f', '#e4b04a', '#6f8f3a', '#f2e6c8']), .6); };
const table = (b, col, x, z, seats, busy, cloth) => {
  b.cyl(x, 0, z, .3, .06, .06, '#2a2521', 12); b.cyl(x, 0, z, .05, .05, .72, '#2a2521', 8); b.cyl(x, .72, z, .55, .55, .05, cloth, 20); col.push([x, z, .62]);
  for (let i = 0; i < seats; i++) { const a = i / seats * Math.PI * 2 + .4, cx = x + Math.sin(a) * .95, cz = z + Math.cos(a) * .95, k = b.m; b.m = k.clone().multiply(new T.Matrix4().makeRotationY(a + Math.PI).setPosition(cx, 0, cz)); b.box(0, .4, 0, .44, .06, .44, '#5b3a24'); b.box(0, .46, -.2, .42, .5, .05, '#5b3a24'); for (const u of [-.18, .18]) for (const v of [-.18, .18]) b.box(u, 0, v, .04, .4, .04, '#3a2416'); b.m = k; if (rnd() < busy) { person(b, cx, cz, a + Math.PI, { sit: 1 }); plateFood(b, x + Math.sin(a) * .33, .77, z + Math.cos(a) * .33); } }
};
const garment = (b, x, y, z, col, ry = 0) => { b.box(x, y, z, .06, .72, .44, col, ry); b.box(x, y + .72, z, .02, .1, .02, '#888', ry); };

// Furniture for one shop, in the shop's own frame: x across, z negative going in, y from the floor.
export function furnish(u) {
  const s = u.shop, k = s.kind, w = u.w / 2 - .7, b = new Batch(), col = [], g = new T.Group(), eat = food.includes(k), hue = s.bg === '#ffffff' ? s.ink : s.bg, add = m => (g.add(m), m);
  g.position.copy(u.o); g.position.y = FLOOR; g.rotation.y = u.ry;
  const counter = (z, len, x = 0, top = '#efe7d8') => { b.box(x, 0, z, len, 1, .7, hue); b.box(x, 1, z, len + .1, .06, .85, top); b.box(x, 0, z + .37, len, .12, .04, '#2a2521'); for (let i = -len / 2; i <= len / 2; i += .5) col.push([x + i, z, .48]); };
  const shelf = (x, z, ry, n, fill) => { const m = b.m; b.m = m.clone().multiply(new T.Matrix4().makeRotationY(ry).setPosition(x, 0, z)); b.box(0, 0, -.2, 2.6, 2.6, .05, '#7a5636'); for (let i = 0; i < n; i++) { const y = .25 + i * 2.2 / n; b.box(0, y, 0, 2.6, .05, .42, '#8f6742'); fill(y + .05); } for (const q of [-1.3, 1.3]) b.box(q, 0, 0, .06, 2.6, .44, '#7a5636'); b.m = m; for (const q of [-.9, 0, .9]) col.push([x + Math.cos(ry) * q, z - Math.sin(ry) * q, .5]); };
  const walls = (n, fill) => { for (const z of [-3.4, -6.4, -9.4]) for (const q of [-1, 1]) shelf(q * w, z, -q * Math.PI / 2, n, fill); };
  const lamps = (z0, z1, step, kind) => { for (let z = z0; z >= z1; z -= step) for (const x of kind === 'chandelier' ? [0] : [-2.4, 2.4]) { b.box(x, 3.5, z, .03, 1, .03, '#3a332c'); if (kind === 'chandelier') { b.cyl(x, 3.45, z, .5, .65, .06, '#c79a3e', 16); for (let i = 0; i < 10; i++) b.ball(x + .6 * Math.sin(i * .63), 3.6, z + .6 * Math.cos(i * .63), .07, '#fff3cf'); } else b.cyl(x, 3.2, z, .28, .08, .3, hue, 14); b.ball(x, 3.2, z, .09, '#fff6dc'); } };
  let serve = -10.6;
  if (k === 'cinema') {
    serve = -2.9; const sx = -w + 1.7; counter(serve, 2.6, sx, '#e9c46a'); person(b, sx, serve - .7, 0); u.serveX = sx; b.box(sx, 1.06, serve, .7, .7, .5, '#c0392b'); for (let i = 0; i < 24; i++) b.ball(sx + rnd(-.3, .3), 1.8 + rnd(.12), serve + rnd(-.2, .2), .06, '#fbe9b0');
    const c = canvas(640, 280, () => {}), t = tex(c, false), scr = add(new T.Mesh(new T.PlaneGeometry(8, 3.5), new T.MeshBasicMaterial({ map: t }))); scr.position.set(0, 2.6, -14.3); g.userData.screen = { c, t }; b.box(0, .75, -14.42, 8.3, 3.7, .1, '#0c0c0c');
    for (let z = -5; z > -12.4; z -= 1.25) for (let x = -w + .5; x <= w - .4; x += .72) if (Math.abs(x) > .75) { b.box(x, .3, z, .6, .14, .55, '#8f1d2c'); b.box(x, .4, z + .3, .6, .75, .12, '#8f1d2c'); b.box(x, 0, z, .5, .3, .4, '#241a1a'); col.push([x, z, .42]); if (rnd() < .22) person(b, x, z, Math.PI, { sit: 1 }); }
    for (const q of [-1, 1]) for (let z = -4; z > -14; z -= 2) b.box(q * (w + .55), .3, z, .08, 3.4, 1.2, z % 4 ? '#7a1626' : '#97202f');
  } else if (eat) {
    counter(serve, k === 'resto' ? 4.4 : 6.2); person(b, -1.2, serve - .8, 0, { top: '#f4f1ea', reach: 1 }); person(b, 1.3, serve - .8, 0, { top: hue });
    b.box(0, 0, -13.9, 7, 1, .7, '#5b4632'); for (let y = 1.4; y < 2.6; y += .55) { b.box(0, y, -14.1, 7, .05, .4, '#6b4a2f'); for (let x = -3.3; x < 3.4; x += k === 'bar' ? .2 : .38) k === 'bar' || k === 'shake' ? (b.cyl(x, y + .05, -14.1, .05, .045, .24, pick(['#3f6b3a', '#7a3b1d', '#c79a3e', '#dfe8ea', '#8c1f2f']), 7), b.cyl(x, y + .29, -14.1, .02, .02, .1, '#d8c79a', 6)) : b.cyl(x, y + .05, -14.1, .1, .12, .2, pick(['#f2ede2', hue, '#d9a05b']), 10); }
    if (['bakery', 'sweets', 'cafe', 'fast', 'south', 'shake'].includes(k)) {
      for (const x of [-2.1, 2.1]) { b.box(x, 1.06, serve, 1.7, .04, .6, '#fff'); for (const y of [1.1, 1.38]) { if (y > 1.2) b.box(x, y - .03, serve, 1.7, .02, .5, '#e6eef0'); for (let i = 0; i < 9; i++) { const X = x - .7 + i * .175, c = pick(k === 'sweets' ? ['#f0b63a', '#f7ead0', '#e88b2e', '#c7d59f'] : k === 'bakery' ? ['#4a2514', '#f3d9dc', '#e8c27a', '#c98a4b', '#fff3e0'] : ['#c98a4b', '#e8c27a', '#7a3b1d', '#f2e2c4']); b.box(X, y, serve + .1, .13, .1, .13, c); b.ball(X, y + .12, serve + .1, .03, '#b5202e'); b.box(X, y, serve - .14, .13, .08, .15, c); } } b.box(x, 1.66, serve, 1.74, .03, .6, '#cfd8da'); }
    }
    const busy = k === 'bakery' || k === 'shake' ? .3 : .55, cloth = k === 'resto' ? '#f7f2e8' : k === 'fast' ? '#e9e4da' : '#7a4f30', xs = k === 'bakery' || k === 'shake' ? [-w + .6, w - .6] : [-w + 1.1, w - 1.1];
    for (const x of xs) for (const z of [-2.8, -5.3, -7.8]) table(b, col, x, z, k === 'bakery' || k === 'shake' ? 2 : 4, busy, cloth);
    lamps(-2.8, -8, 2.5, k === 'resto' ? 'chandelier' : '');
    if (k === 'bar') { for (let i = -2.4; i <= 2.4; i += .8) { b.cyl(i, 0, serve + .85, .2, .04, .05, '#333', 10); b.cyl(i, 0, serve + .85, .03, .03, .72, '#777', 6); b.cyl(i, .7, serve + .85, .18, .18, .08, hue, 12); col.push([i, serve + .85, .22]); } }
  } else if (['cloth', 'khadi', 'sport'].includes(k)) {
    counter(serve, 3); person(b, .3, serve - .8, 0, { top: hue }); const pal = k === 'khadi' ? ['#c8553d', '#e0a030', '#3d6b5c', '#f4ead2', '#7d2e4b', '#2f4b7c'] : ['#1f2a44', '#efeae0', '#7a8794', '#8f2436', '#3f5a48', '#c9ae88', '#15171a'];
    for (const q of [-1, 1]) for (const z of [-3.6, -6.6, -9.4]) { b.box(q * (w + .1), 1.95, z, .05, .04, 2.4, '#777'); for (let i = 0; i < 11; i++) garment(b, q * (w + .02), 1.1, z - 1.1 + i * .22, pick(pal), Math.PI / 2); b.box(q * (w + .05), .3, z, .5, .06, 2.4, '#b08a60'); for (let i = 0; i < 4; i++) b.box(q * (w + .05), .36, z - .9 + i * .6, .4, .1 + rnd(.2), .4, pick(pal)); for (const d of [-.8, 0, .8]) col.push([q * w, z + d, .5]); }
    for (const z of [-4.2, -7.4]) { b.box(0, 0, z, 1.9, .8, 1, '#c8a67c'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) b.box(-.68 + i * .45, .8 + j * .07, z, .38, .06, .7, pick(pal)); for (const d of [-.7, 0, .7]) col.push([d, z, .65]); }
    for (const x of [-3, 3]) { b.box(x, 0, -1.4, 1.2, .25, .9, '#e9e2d4'); const y = b.m; b.m = y.clone().multiply(new T.Matrix4().makeTranslation(0, .25, 0)); person(b, x, -1.4, 0, { top: pick(pal) }); b.m = y; col.push([x, -1.4, .7]); }
    if (k === 'sport') for (let i = 0; i < 5; i++) b.ball(-2 + i, 2.9, -14.1, .2, pick(['#e76f2c', '#f4f4f4', '#c0392b'])); person(b, 1.8, -5.6, 2);
    lamps(-3, -9, 3);
  } else if (['shoes', 'books', 'beauty', 'tech', 'toys'].includes(k)) {
    counter(serve, 3); person(b, 0, serve - .8, 0, { top: hue });
    walls(k === 'books' ? 6 : 5, y => { if (k === 'books') for (let x = -1.2; x < 1.2;) { const t = rnd(.035, .08); b.box(x + t / 2, y, .02, t, rnd(.22, .32), .24, pick(['#8c2f39', '#1f4e79', '#e0a030', '#386641', '#f2e8cf', '#4a3f6b', '#c06c3a', '#222'])); x += t + .004; } else if (k !== 'shoes') for (let x = -1.1; x < 1.2; x += k === 'tech' ? .5 : .2) { const c = pick(k === 'tech' ? ['#15171a', '#e8ebee', '#2f3a44'] : ['#f2b8c6', '#f4e3b0', '#7fc4c0', '#e2604f', '#6a5aa8', '#ffffff']); k === 'tech' ? (b.box(x, y, .02, .4, .26, .05, c), b.box(x, y + .03, .05, .35, .2, .01, '#4f8fc0')) : k === 'beauty' ? b.cyl(x, y, .02, .05, .04, rnd(.12, .26), c, 8) : (b.ball(x, y + .1, .02, .09, c), b.ball(x, y + .22, .02, .06, c)); } else for (let x = -1.05; x < 1.2; x += .42) { const c = pick(['#4a2a18', '#17171a', '#a5693a', '#8c1f2f', '#e8e2d6']); for (const d of [-.07, .07]) { b.box(x + d, y, .02, .1, .07, .3, c); b.box(x + d, y + .06, -.06, .1, .08, .14, c); } } });
    for (const z of [-4.4, -7.4]) { b.box(0, 0, z, 1.8, k !== 'shoes' ? .8 : .45, .9, k === 'books' ? '#8f6742' : hue); if (k === 'tech') for (let i = 0; i < 5; i++) b.box(-.7 + i * .35, .8, z, .16, .02, .3, '#15171a'); if (k === 'books') for (let i = 0; i < 10; i++) b.box(-.7 + (i % 5) * .35, .8, z + (i < 5 ? -.2 : .22), .2, rnd(.04, .16), .27, pick(['#8c2f39', '#1f4e79', '#e0a030', '#386641', '#f2e8cf'])); for (const d of [-.6, 0, .6]) col.push([d, z, .6]); }
    person(b, 2.2, -5.9, Math.PI / 2); person(b, -2.1, -8, -Math.PI / 2); lamps(-3, -9, 3);
  } else if (k === 'watch' || k === 'jewel') {
    counter(serve, 5); person(b, -.9, serve - .8, 0, { top: '#1f2430' }); person(b, 1, serve - .8, 0);
    for (const q of [-1, 1]) for (const z of [-3.3, -5.8, -8.3]) { b.box(q * (w - .5), 0, z, .8, .85, 1.9, '#4a3326'); b.box(q * (w - .5), .85, z, .76, .04, 1.86, k === 'jewel' ? '#7a1632' : '#e8edf0'); b.box(q * (w - .5), 1.12, z, .8, .02, 1.9, '#dfe9ec'); for (let i = 0; i < 12; i++) { const X = q * (w - .5) + (i % 2 ? .18 : -.18), Z = z - .8 + Math.floor(i / 2) * .32; k === 'jewel' ? (b.cyl(X, .89, Z, .08, .08, .03, '#e9bd4b', 12), b.ball(X, .95, Z, .03, pick(['#c4203a', '#1f8a5b', '#f7f3ff']))) : (b.box(X, .89, Z, .06, .02, .22, '#2a2a2a'), b.cyl(X, .9, Z, .06, .06, .03, '#d9dde0', 14)); } for (const d of [-.7, 0, .7]) col.push([q * (w - .5), z + d, .62]); }
    if (k === 'watch') for (let i = 0; i < 5; i++) { const x = -2.8 + i * 1.4; b.add(new T.CylinderGeometry(.36, .36, .06, 24), b.mat(x, 2.9, -14.4, 1, 1, 1, Math.PI / 2), '#2a2521'); b.add(new T.CylinderGeometry(.32, .32, .08, 24), b.mat(x, 2.9, -14.39, 1, 1, 1, Math.PI / 2), '#faf7ef'); b.box(x, 2.9, -14.33, .03, .22, .02, '#111', 0, 0, i * .3); b.box(x + .07, 2.88, -14.33, .16, .03, .02, '#111'); }
    person(b, .8, -5, -1.2); lamps(-3.3, -8.6, 2.6, 'chandelier');
  } else { // gallery: original abstract paintings
    counter(serve, 2.2, 2); u.serveX = 2; person(b, 2, serve - .8, 0);
    for (const q of [-1, 1]) for (const z of [-3, -5.6, -8.2, -11]) { const c = canvas(256, 200, (x, W, H) => { x.fillStyle = pick(['#efe0c0', '#22304a', '#a8412b', '#dfe4d8']); x.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) { x.fillStyle = pick(['#d9902f', '#1f5a6b', '#f5efe0', '#7a1d2a', '#2d2a32', '#7f9a55']); x.globalAlpha = .82; x.beginPath(); rnd() < .5 ? x.arc(rnd(W), rnd(H), rnd(12, 60), 0, rnd(3, 6.3)) : x.rect(rnd(W), rnd(H), rnd(15, 90), rnd(8, 70)); x.fill(); } }); const m = add(plate(c, 1.9, 1.45, .45)); m.position.set(q * (w + .5), 1.8, z); m.rotation.y = -q * Math.PI / 2; b.box(q * (w + .58), 1, z, .06, 1.6, 2.05, '#2a2018'); }
    b.box(0, 0, -6, 1, .45, 2.4, '#7a5636'); col.push([0, -5.4, .7], [0, -6.6, .7]); person(b, -1.9, -5.4, -1.5);
  }
  if (k !== 'cinema') { // own menu board, no copied artwork
    const it = kinds[k].items, c = canvas(1024, 330, (x, W, H) => { x.fillStyle = '#241f1b'; x.fillRect(0, 0, W, H); x.strokeStyle = '#c9a56a'; x.lineWidth = 5; x.strokeRect(12, 12, W - 24, H - 24); x.textAlign = 'center'; x.fillStyle = '#f6ead0'; let z = 82; do { x.font = `700 ${z}px "${s.font}", Mukta, serif`; z -= 4; } while (x.measureText(s.name).width > W - 100); x.fillText(s.name, W / 2, 112); x.font = '500 38px Mukta, sans-serif'; x.fillStyle = '#e0c691'; it.slice(0, 6).forEach((t, i) => x.fillText(t, W * (i % 3 + .5) / 3, 190 + Math.floor(i / 3) * 66)); }), m = add(plate(c, 5, 1.61, .5)); m.position.set(0, 3.62, -14.42);
  }
  for (const x of [-w + .1, w - .1]) if (!eat || k === 'cinema') { } else { b.cyl(x, 0, -1.1, .2, .28, .45, '#b5653a', 10); for (let i = 0; i < 6; i++) b.box(x, .4, -1.1, .07, .9, .22, '#4c7a3a', i, .35); col.push([x, -1.1, .35]); }
  add(b.mesh(mats.room, false)); u.col = col; u.serve = serve; u.serveX ??= 0; u.room = g; g.userData.drop = V(u.serveX + .55, 1.08, serve + .22); return g;
}
export function dish(u, item, n) { const b = new Batch(); plateFood(b, 0, 0, 0); const m = b.mesh(mats.room, false); m.position.copy(u.room.userData.drop).add(V(-(n % 4) * .33, 0, 0)); u.room.add(m); if (n >= 4) return; }
export function dropRoom(u) { if (!u.room) return; u.room.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map) { o.material.map.dispose(); o.material.dispose(); } } }); u.room.removeFromParent(); u.room = null; }

// Films shown at the three cinemas: a small original animation of Delhi at dusk
export function film({ c, t }, time) {
  const g = c.getContext('2d'), W = 640, H = 280, k = (time * .06) % 1, s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#2b2350'); s.addColorStop(.6, '#d9683c'); s.addColorStop(1, '#f6c667'); g.fillStyle = s; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff0c2'; g.beginPath(); g.arc(470, 90 + k * 130, 34, 0, 7); g.fill(); g.fillStyle = '#5b2c3f'; for (let i = 0; i < 16; i++) { const x = ((i * 58 - time * 14) % 900 + 900) % 900 - 60; g.fillRect(x, 170 - (i * 37 % 50), 40, 120); }
  g.fillStyle = '#2a1626'; g.fillRect(0, 222, W, 60); for (let i = 0; i < 12; i++) { const x = ((i * 80 - time * 46) % 960 + 960) % 960 - 80; g.fillRect(x, 130, 12, 95); g.fillRect(x - 5, 126, 22, 7); } g.fillRect(0, 112, W, 15);
  g.fillStyle = '#e8b53a'; g.fillRect(250, 212, 74, 26); g.fillStyle = '#2f7d4a'; g.fillRect(256, 192, 58, 22); g.fillStyle = '#111'; for (const x of [266, 310]) { g.beginPath(); g.arc(x, 240, 9, 0, 7); g.fill(); } t.needsUpdate = true;
}

// The two places below ground share one collision idea: a list of allowed rectangles or rings plus round obstacles.
export function palika() {
  const g = new T.Group(), b = new Batch(.4), sh = new Batch(.5), col = [], spots = [], Y = -40; g.position.y = Y; g.visible = false;
  sh.ring(0, 34, 0, 360, 0, '#d9cdb8'); sh.ring(13, 13.15, 0, 360, 3.1, '#efe6d4', 3.1);
  const roof = new Batch(); roof.ring(0, 34, 0, 360, 0, '#cfc8ba'); const rm = roof.mesh(mats.room, false); rm.rotation.x = Math.PI; rm.position.y = 3.3; g.add(rm);
  const names = ['T-shirt गली', 'Video game कोना', 'बेल्ट और पर्स', 'Electronics', 'जींस वाला', 'घड़ी घर', 'चश्मे', 'Mobile cover', 'कुर्ती सेंटर', 'जूता बाज़ार', 'खिलौने', 'Leather jacket', 'शॉल और स्टोल', 'बैग हाउस', 'टैटू', 'गिफ़्ट सेंटर', 'Headphone', 'टोपी'], pal = ['#d1495b', '#edae49', '#00798c', '#f3e9d2', '#7b2d57', '#30638e', '#66a182', '#222'];
  names.forEach((n, i) => { const a = i * 20 + 10; for (const [r, face, w] of [[21.6, -1, 6.4], [11.4, 1, 3.4]]) { if (face > 0 && i % 2) continue; const x = r * Math.sin(a * D), z = -r * Math.cos(a * D), ry = face < 0 ? -a * D : Math.PI - a * D; b.at(x, 0, z, ry); b.box(0, 0, -3, w, 3.2, .1, '#e9e0cf'); for (const s of [-1, 1]) b.box(s * w / 2, 0, -1.5, .12, 3.2, 3, '#b9a98e'); b.box(0, 0, .1, w * .7, .9, .6, pick(pal)); for (let y = 1; y < 2.6; y += .8) for (let q = -w / 2 + .4; q < w / 2 - .2; q += .34) b.box(q, y, -2.85, .28, .66, .1, pick(pal)); for (let q = 0; q < 8; q++) b.box(rnd(-w * .3, w * .3), .9, .1 + rnd(-.2, .2), .22, .1, .22, pick(pal)); person(b, rnd(-.6, .6), -1, 0); for (const q of [-.35, 0, .35]) col.push([x + Math.cos(ry) * q * w, z - Math.sin(ry) * q * w, .9]); const nm = face < 0 ? n : names[(i + 7) % 18]; const m = plate(canvas(384, 72, (c, W, H) => { c.fillStyle = pick(['#a8231f', '#14407a', '#1f5a34', '#5a1a4a']); c.fillRect(0, 0, W, H); c.fillStyle = '#fff4d0'; c.font = '700 44px Mukta, sans-serif'; c.textAlign = 'center'; c.fillText(nm, W / 2, 51); }), Math.min(w, 4.2), .62, .8); m.position.set(x + Math.sin(ry) * .08, 2.75, z + Math.cos(ry) * .08); m.rotation.y = ry; g.add(m); if (face < 0) spots.push({ x: x + Math.sin(ry) * 1.6, z: z + Math.cos(ry) * 1.6, r: 2, type: 'cart', name: n, items: [n + ': नमूना 1', n + ': नमूना 2'], label: `${n}: दुकानदार से बात करें` }); } });
  for (let i = 0; i < 14; i++) { const a = rnd(360), r = rnd(14.6, 19.6), x = r * Math.sin(a * D), z = -r * Math.cos(a * D); if (z > 13) continue; b.at(0, 0, 0); person(b, x, z, rnd(6.28)); col.push([x, z, .3]); } b.at(0, 0, 0);
  for (let a = 0; a < 360; a += 15) b.box(16.8 * Math.sin(a * D), 3.2, -16.8 * Math.cos(a * D), 1.4, .06, .3, '#ffffff', -a * D);
  g.add(b.mesh(mats.room, false), sh.mesh(mats.shell, false)); spots.push({ x: 0, z: 17, r: 2.2, type: 'up', label: 'ऊपर CP में लौटें' });
  const e = plate(canvas(384, 90, (c, W, H) => { c.fillStyle = '#0f6b3c'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = '700 48px Mukta'; c.textAlign = 'center'; c.fillText('निकास  Exit ↑', W / 2, 61); }), 2.6, .6, .9); e.position.set(0, 2.5, 19.6); e.rotation.y = Math.PI; g.add(e);
  return { g, Y, col, spots, start: V(0, 0, 15.8), free: (x, z) => { const r = Math.hypot(x, z); return r > 13.6 && r < 20.6; }, title: 'पालिका बाज़ार', sub: 'ज़मीन के नीचे का गोल बाज़ार; दुकानों के नाम नमूना हैं' };
}
export function metro() {
  const g = new T.Group(), b = new Batch(.3), sh = new Batch(.5), col = [], spots = [], Y = -80; g.position.y = Y; g.visible = false;
  sh.box(0, -.1, 0, 22, .1, 90, '#cfc9bd'); sh.box(0, 5, 0, 40, .2, 90, '#d9d7d0'); for (const s of [-1, 1]) { sh.box(s * 15, -1.4, 0, 8, .1, 90, '#5a5754'); sh.box(s * 19, -1.4, 0, .2, 6.6, 90, '#e2dccf'); b.box(s * 10.2, 0, 0, .5, .02, 90, '#e8b820'); b.box(s * 11, -1.4, 0, .1, 1.38, 90, '#77706a'); b.box(s * 18.85, 2, 0, .1, .5, 90, s < 0 ? '#1f5fae' : '#e8b820'); for (const q of [14, 16]) b.box(s * q, -1.3, 0, .1, .14, 90, '#9a9a9a'); }
  for (const z of [-45, 45]) sh.box(0, -1.4, z, 40, 6.6, .2, '#d8d0c0');
  for (let z = -36; z <= 36; z += 9) for (const x of [-6, 6]) { b.cyl(x, 0, z, .5, .5, 5, '#bfb6a6', 18); b.cyl(x, 1.2, z, .53, .53, .5, '#a8412b', 18); col.push([x, z, .7]); }
  for (let z = -40; z <= 40; z += 5) b.box(0, 4.9, z, 9, .06, .3, '#ffffff');
  for (let x = -8; x <= 8; x += 1.45) { if (Math.abs(x) > 9.4) continue; b.box(x, 0, 26, .35, 1.05, 1.9, '#c9ced1'); b.box(x, 1.05, 26, .37, .05, 1.9, '#2b5a93'); b.box(x + .55, .5, 26, .55, .45, .05, '#d0402f'); for (const q of [-.7, 0, .7]) col.push([x, 26 + q, .25]); }
  for (const z of [-22, 0, 14]) for (const x of [-2.6, 2.6]) { b.box(x, .4, z, .6, .08, 2.6, '#8f9599'); b.box(x, 0, z, .4, .4, 2, '#5d6266'); col.push([x, z - .8, .6], [x, z + .8, .6]); person(b, x, z + .6, x > 0 ? Math.PI / 2 : -Math.PI / 2, { sit: 1 }); }
  for (let i = 0; i < 26; i++) { const x = rnd(-9.4, 9.4), z = rnd(-38, 22); if (Math.abs(Math.abs(x) - 6) < 1.2 || Math.abs(z - 14) < 2.4) continue; person(b, x, z, x > 0 ? Math.PI / 2 : -Math.PI / 2); col.push([x, z, .32]); }
  const sign = (t, sub, x, z, ry, bg, ink = '#fff') => { const m = plate(canvas(768, 150, (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = ink; c.textAlign = 'center'; c.font = '700 64px Mukta'; c.fillText(t, W / 2, 74); c.font = '600 34px Mukta'; c.fillText(sub, W / 2, 122); }), 5, .98, .8); m.position.set(x, 3.7, z); m.rotation.y = ry; g.add(m); };
  for (const z of [-28, 4]) { sign('← ब्लू लाइन', 'Dwarka · Noida', -4.2, z, 0, '#1f5fae'); sign('येलो लाइन →', 'Samaypur Badli · Gurugram', 4.2, z, 0, '#e8b820', '#1a1a1a'); } for (const s of [-1, 1]) for (const z of [-24, 0, 20]) { sign('राजीव चौक', 'Rajiv Chowk', s * 18.7, z, -s * Math.PI / 2, '#f4efe2', '#1b2b4b'); g.children.at(-1).position.y = 3.2; } sign('निकास  Exit ↑', 'Gates 1 to 8', 0, 30, Math.PI, '#0f6b3c'); sign('निकास  Exit ↑', 'Gates 1 to 8', 0, 23.5, 0, '#0f6b3c');
  g.add(b.mesh(mats.room, false), sh.mesh(mats.shell, false));
  const trains = [-1, 1].map(s => { const t = new Batch(); for (let i = 0; i < 4; i++) { const z = -33 + i * 22, c = s < 0 ? '#1f5fae' : '#e8b820'; t.box(0, -1.05, z, 3, .5, 21, '#3a3d40'); t.box(0, -.55, z, 3.2, 1.35, 21.4, '#d5dadd'); t.box(0, .8, z, 3.16, 1, 21.3, '#1b2a33'); t.box(0, 1.8, z, 3.2, 1, 21.4, '#d5dadd'); t.box(0, .45, z, 3.24, .22, 21.45, c); for (let d = -8; d <= 8; d += 5.3) { t.box(0, -.2, z + d, 3.26, 2.6, 1.5, '#b9c0c4'); t.box(0, .9, z + d, 3.28, .95, 1.1, '#f7e8b8'); } for (let d = -9.5; d < 10; d += 5.3) t.box(0, .92, z + d + 2.4, 3.2, .72, 2.4, '#f3e3b0'); } const m = t.mesh(mats.room, false); m.position.set(s * 13, 0, 0); g.add(m); return { m, s, off: s < 0 ? 0 : 15 }; });
  spots.push({ x: 0, z: 34, r: 4, type: 'up', label: 'ऊपर CP में लौटें' });
  return { g, Y, col, spots, start: V(0, 0, 31), free: (x, z) => Math.abs(x) < 10.4 && Math.abs(z) < 43 && !(Math.abs(z - 26) < 1 && Math.abs(x) > 9), title: 'राजीव चौक मेट्रो', sub: 'ब्लू और येलो लाइन; सरल किया हुआ platform',
    tick: t => trains.forEach(q => { const k = (t + q.off) % 30, e = x => x * x * x, d = k < 6 ? e(1 - k / 6) * -150 : k < 20 ? 0 : e((k - 20) / 10) * 150; q.m.position.z = d * q.s; }) };
}
