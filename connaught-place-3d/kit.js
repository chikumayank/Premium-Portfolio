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
  constructor(uv = .25) { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.k = uv; this.m = new T.Matrix4(); this.props = {}; this.people = []; }
  // a scanned object or a person at this spot; placed later as instances
  prop(name, x, y, z, ry = 0, s = 1) { (this.props[name] ||= []).push(this.m.clone().multiply(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), typeof s === 'number' ? V(s, s, s) : s))); return this; }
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
  // smooth tube through ellipses [y, rx, rz, z offset]; used for bodies
  loft(rows, col, x = 0, z = 0, seg = 12) {
    const p = [], ix = [], n = rows.length; for (const [y, rx, rz, o = 0] of rows) for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; p.push(x + Math.sin(a) * rx, y, z + o + Math.cos(a) * rz); }
    for (let r = 0; r < n - 1; r++) for (let i = 0; i < seg; i++) { const a = r * (seg + 1) + i, b = a + seg + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    const N = g.attributes.normal; for (let r = 0; r < n; r++) { const a = r * (seg + 1), b = a + seg, q = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, q.x, q.y, q.z); N.setXYZ(b, q.x, q.y, q.z); }
    return this.add(g, new T.Matrix4(), col);
  }
  // side profile given as [z, y] points, given a width and rounded edges; used for vehicles
  side(pts, w, col, bev = .07, x = 0) {
    const s = new T.Shape(new T.CatmullRomCurve3(pts.map(([a, b]) => V(a, b, 0)), true, 'catmullrom', .12).getPoints(pts.length * 5).map(q => new T.Vector2(q.x, q.y)));
    const g = new T.ExtrudeGeometry(s, { depth: w - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * .7, bevelOffset: -bev * .7, bevelSegments: 3, curveSegments: 4 }); g.translate(0, 0, -(w - bev * 2) / 2);
    return this.add(g, new T.Matrix4().makeTranslation(x, 0, 0).multiply(new T.Matrix4().makeRotationY(-Math.PI / 2)), col);
  }
  // textured card whose shading normal points away from the tree centre
  card(c, size, rot, col, from, h = size, tile = -1) {
    const q = new T.Quaternion().setFromEuler(rot), k = new T.Color(col), b = this.p.length / 3;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = V(x * size / 2, y * h / 2, 0).applyQuaternion(q).add(c).applyMatrix4(this.m), n = v.clone().sub(from).normalize(); this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.c.push(k.r, k.g, k.b); tile < 0 ? this.u.push((x + 1) / 2, (y + 1) / 2) : this.u.push((x + 1) / 4 + (tile % 2) / 2, (y + 1) / 4 + (tile >> 1) / 2); }
    this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); return this;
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
// Interiors glow a little with their own colour so rooms read as lit even at night.
// Meshes travel as base64 inside JSON: plain .bin files are not served to everyone who may open the page.
export const unpack = async url => { const s = atob(await fetch(url).then(r => r.json())), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };
export const lit = (m, k) => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * ${k.toFixed(2)};`); }; m.customProgramCacheKey = () => 'lit' + k; return m; };
// World-space dirt: broad patches everywhere, rain streaks and splash marks on walls. Breaks up repeats.
const worn = (m, wall, amt, bump = 0) => { m.onBeforeCompile = s => {
  s.vertexShader = 'varying vec3 vW; varying vec3 vWn;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    vec4 wq = vec4(transformed, 1.); vec3 wn = objectNormal;
    #ifdef USE_INSTANCING
    wq = instanceMatrix * wq; wn = mat3(instanceMatrix) * wn;
    #endif
    vW = (modelMatrix * wq).xyz; vWn = normalize(mat3(modelMatrix) * wn);`);
  s.fragmentShader = `varying vec3 vW; varying vec3 vWn;
    float hh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
    float fb(vec2 p){ return vn(p)*.5 + vn(p*2.7)*.28 + vn(p*7.1)*.15 + vn(p*17.)*.07; }\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { float side = 1. - smoothstep(.3, .8, abs(vWn.y)); vec2 uvw = mix(vW.xz, vec2(vW.x * abs(vWn.z) + vW.z * abs(vWn.x), vW.y), side);
      float d = smoothstep(.42, .78, fb(uvw * .22)) * .55 + smoothstep(.5, .8, fb(uvw * 1.3)) * .35;
      ${wall ? `float a = atan(vW.x, -vW.z) * 300.; d += side * smoothstep(.55, .9, vn(vec2(a * .55, vW.y * .13))) * .6 + side * smoothstep(1.3, .2, vW.y) * fb(uvw * 2.) * .9;` : ''}
      diffuseColor.rgb *= mix(vec3(1.), ${wall ? 'vec3(.60,.53,.44)' : 'vec3(.62,.60,.57)'}, clamp(d * ${amt.toFixed(2)}, 0., .85)); ${wall ? '' : 'diffuseColor.rgb *= 1. + (fb(uvw * .06) - .5) * .5;'} }`); };
  m.customProgramCacheKey = () => 'worn' + wall + amt; return m; };
const leafTex = draw => { const t = tex(canvas(256, 256, draw), false); return t; };
const leaf1 = (g, x, y, l, w, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(w, l * .45, 0, l); g.quadraticCurveTo(-w, l * .45, 0, 0); g.fill(); g.strokeStyle = 'rgba(255,255,220,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, l - 3); g.stroke(); g.restore(); };
const std = o => new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, ...o });
export const mats = {
  plaster: worn(std({}), 1, .5), asphalt: worn(std({ roughness: .93 }), 0, .7),
  paving: worn(std({ roughness: .8 }), 0, .75), grass: worn(std({ roughness: 1 }), 0, .8),
  plain: std({}), shell: lit(std({ roughness: .35 }), .14), room: lit(std({ roughness: .6 }), .12),
  front: lit(std({ roughness: .5 }), .06), leaf: std({ roughness: 1 }),
  frond: lit(std({ roughness: .8, side: T.DoubleSide, alphaTest: .4, map: leafTex((g, w) => { g.strokeStyle = '#ddd'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, w / 2); g.lineTo(w, w / 2); g.stroke(); for (let x = 6; x < w - 8; x += 7) { const l = Math.sin(Math.min(1, x / w * 1.1 + .12) * 3.0) * w * .46 + 12; for (const s of [-1, 1]) leaf1(g, x, w / 2, l, 5, s > 0 ? -.45 : Math.PI + .45, `hsl(0,0%,${70 + rnd(30)}%)`); } }) }), .14),
  leaves0: lit(std({ roughness: .75, side: T.DoubleSide, alphaTest: .4, color: new T.Color(1.55, 1.6, 1.4) }), .16), leaves1: lit(std({ roughness: .75, side: T.DoubleSide, alphaTest: .4, color: new T.Color(1.0, 1.5, 1.5) }), .16), leaves2: lit(std({ roughness: .75, side: T.DoubleSide, alphaTest: .4, color: new T.Color(.82, 1.3, 1.45) }), .16),
  marble: lit(std({ roughness: .24, color: '#cfcac2' }), .04), terrazzo: lit(std({ roughness: .3, color: '#c9c4bc' }), .04), wood: lit(std({ roughness: .42, color: '#c9b49c' }), .05), wall: lit(std({ roughness: .8 }), .16), shutter: std({ roughness: .5, metalness: .35 }), stone: worn(std({ roughness: .95 }), 1, .5),
  metal: std({ roughness: .3, metalness: .75 }), gold: std({ roughness: .25, metalness: .9 }),
  paint: std({ roughness: .3, metalness: .15 }),
  glass: new T.MeshStandardMaterial({ color: '#cfe3e6', roughness: .05, metalness: .3, transparent: true, opacity: .2, depthWrite: false }),
  window: new T.MeshStandardMaterial({ color: '#26343b', roughness: .12, metalness: .55, emissive: '#ffc477', emissiveIntensity: 0 }),
  lamp: new T.MeshStandardMaterial({ color: '#fff6df', emissive: '#ffdf9e', emissiveIntensity: .15 }),
  water: new T.MeshStandardMaterial({ color: '#4d8a97', roughness: .06, metalness: .5 })
};
export function instanced(geo, mat, list, shadow = true) {
  const m = new T.InstancedMesh(geo, mat, list.length); list.forEach((x, i) => { m.setMatrixAt(i, x.m || x); if (x.c) m.setColorAt(i, new T.Color(x.c)); });
  m.castShadow = m.receiveShadow = shadow; m.computeBoundingSphere(); return m;
}
// The same, cut into slices of the circle, so whatever is behind the camera or outside the shadow is skipped.
export function sliced(geo, mat, list, shadow = true) {
  const by = {}, g = new T.Group(); for (const x of list) { const e = (x.m || x).elements, r = Math.hypot(e[12], e[14]); (by[Math.floor((Math.atan2(e[12], e[14]) / Math.PI + 1) * (r < 240 ? 4 : 7.999)) + (r < 120 ? 'a' : r < 240 ? 'b' : r < 420 ? 'c' : 'd')] ||= []).push(x); }
  for (const q of Object.values(by)) g.add(instanced(geo, mat, q, shadow)); return g;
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
