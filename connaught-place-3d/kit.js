import * as T from './vendor/three.module.min.js';
import { ROAD, PAINT, LAWN, officeGlass } from './ground.js';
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
export const wet = { value: 0 };
export const night = { value: 0 }, spill = { value: null }; // how dark it is; colours of light round the rings (fronts.js)
// Winter haze over Delhi: it thickens smoothly instead of starting at a line, and it is bright on the side of the sun.
T.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  float far_ = max(0., vFogDepth - fogNear * .15) / fogFar, fogFactor = max(1. - exp(-pow(far_ * 1.75, 1.35)), smoothstep(.8, 1., vFogDepth / fogFar)); vec3 fogC_ = fogColor;
  #if defined( STANDARD ) && NUM_DIR_LIGHTS > 0
    float to_ = max(0., dot(-normalize(vViewPosition), directionalLights[0].direction)); fogC_ += directionalLights[0].color * (pow(to_, 3.) * .06 + pow(to_, 8.) * .07 + pow(to_, 40.) * .07);
  #endif
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogC_, fogFactor);
#endif`;
// Interiors glow a little with their own colour so rooms read as lit even at night.
// Meshes travel as base64 inside JSON: plain .bin files are not served to everyone who may open the page.
export const unpack = async url => { const s = atob(await fetch(url).then(r => r.json())), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };
export const lit = (m, k, eve = 0) => { m.onBeforeCompile = s => { s.uniforms.uNight = night; s.fragmentShader = 'uniform float uNight;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * (${k.toFixed(2)} + uNight * ${eve.toFixed(2)});`); }; m.customProgramCacheKey = () => 'lit' + k + '_' + eve; return m; };
// World-space dirt: broad patches everywhere, rain streaks and splash marks on walls. Breaks up repeats.
// After dark it also adds what shops and street lamps throw on it, worked out from the ring geometry, so the whole circle is lit at the price of a few texture reads.
export const EVENING = `
    if (uNight > .01) { float r = length(vW.xz), a = atan(vW.x, -vW.z) / 6.2831853; vec2 e = vW.xz / max(r, .01); vec3 L = vec3(0.);
      float ring = r < 232. ? 0. : r < 343. ? 1. : 2., wr = ring < .5 ? 168. : ring < 1.5 ? 293. : 356., d = ring > .5 && ring < 1.5 ? r - wr : wr - r; vec2 w = ring > .5 && ring < 1.5 ? -e : e;
      if (d > -1. && d < 34.) { vec3 c = texture2D(uSpill, vec2(a, (ring + .5) / 16.)).rgb; float face = vWn.y > .5 ? 1. : d < .9 ? .62 : .16 + .84 * max(0., dot(vWn.xz, w));
        float low = 1. - smoothstep(4.9, 6.2, vW.y), up = smoothstep(5.3, 6.6, vW.y) * step(d, 7.) * (1. - smoothstep(6.5, 12.5, vW.y) * .7);
        L += c * c * face * low * (vWn.y > .5 ? .62 : 1.) * (1.5 / (1. + d * d * .035)) * (d > 5.4 ? .55 + .45 * smoothstep(7., 5.4, d) : 1.) + vec3(1., .72, .42) * up * .3 * (vWn.y > .5 ? .2 : 1.); }
      if (r > 214. && r < 256.) { for (int k = 0; k < 2; k++) { float q = k == 0 ? r - 222. : 248. - r; vec2 to = k == 0 ? -e : e; if (q > -4.) { vec3 c = texture2D(uSpill, vec2(a, (7.5 + float(k)) / 16.)).rgb; L += c * c * (vWn.y > .5 ? .8 : q < .2 ? .75 : .12 + .88 * max(0., dot(vWn.xz, to))) * (1. - smoothstep(3.2, 5.4, vW.y)) * 1.25 / (1. + q * q * .07); } }
        float on = texture2D(uSpill, vec2(a, 9.5 / 16.)).r; L += on * vec3(1., .80, .56) * .20 * (1. - smoothstep(5., 9.6, vW.y) * .8); }
      for (int i = 0; i < 4; i++) { float lr = i == 0 ? 109.8 : i == 1 ? 153. : i == 2 ? 305. : 54.5, n = i == 0 ? 30. : i == 1 ? 40. : i == 2 ? 60. : 14.; if (abs(r - lr) > 34.) continue;
        float s = 6.2831853 / n, b = a * 6.2831853 - .0349066, q = (b / s - floor(b / s + .5)) * s, on = texture2D(uSpill, vec2((floor(b / s + .5) * s + .0349066) / 6.2831853, (float(i) + 3.5) / 16.)).r; vec3 to = vec3(lr * sin(a * 6.2831853 - q), 4.6, -lr * cos(a * 6.2831853 - q)) - vW; float k = dot(to, to); L += on * vec3(1., .66, .34) * max(0., dot(normalize(to), vWn)) * 20. / (8. + k) * (1. + smoothstep(60., 500., k) * 1.6); }
      if (r > 111. && r < 372. && vWn.y > .5) L += vec3(1., .76, .52) * .26;
      totalEmissiveRadiance += diffuseColor.rgb * L * uNight * EVE; }`;
// Granite slabs laid along the curve, cream bands, and the ribbed strip for blind walkers; polished, so it takes the light.
// rain water: a film everywhere, puddles in the hollows. At night the lit shops are mirrored: the view ray is followed to the ring of shops it would hit.
const WET = ` if (uWet > .01 && vWn.y > .5) { vec3 v_ = normalize(vW - cameraPosition); float r_ = length(vW.xz), f_ = pow(1. - clamp(-v_.y, 0., 1.), 4.), pool_ = puddle; vec2 h_ = normalize(v_.xz + 1e-5); float up_ = -v_.y / max(.001, length(v_.xz)), b_ = dot(vW.xz, h_), wob = (vn(vW.xz * vec2(9., 9.)) - .5) * (1. - pool_) * .9; vec3 M = vec3(0.);
      for (int i = 0; i < 4; i++) { float R_ = i == 0 ? 168. : i == 1 ? 293. : i == 2 ? (r_ < 232. ? 222. : 248.) : 356.; if (i == 0 && r_ > 168. || i == 1 && r_ < 293. || i == 2 && (r_ < 222. || r_ > 248.) || i == 3 && r_ < 293.) continue; float c_ = r_ * r_ - R_ * R_, q_ = b_ * b_ - c_; if (q_ < 0.) continue; float t_ = r_ > R_ ? -b_ - sqrt(q_) : -b_ + sqrt(q_); if (t_ < 0. || t_ > 90.) continue; float y_ = t_ * up_ * (1. + wob); vec2 p_ = vW.xz + h_ * t_; float a_ = atan(p_.x, -p_.y) / 6.2831853; vec3 c2 = texture2D(uSpill, vec2(a_, i == 0 ? .5 / 16. : i == 1 ? 1.5 / 16. : i == 3 ? 2.5 / 16. : R_ < 230. ? 7.5 / 16. : 8.5 / 16.)).rgb; M += c2 * c2 * (smoothstep(.2, .8, y_) * smoothstep(5.2, 3.6, y_) + .35 * smoothstep(5., 5.6, y_) * smoothstep(7.4, 6.4, y_)) / (1. + t_ * .02); }
      totalEmissiveRadiance += M * uNight * uWet * (.10 + .9 * f_) * mix(.55, 1.5, pool_); }`;
const SLABS = ` float slab = 0.; { float r = length(vW.xz); if (r > 149.5 && r < 372. && (r < 214. || r > 256.) && vWn.y > .5) { slab = 1.; float R0 = r < 232. ? 160. : r < 343. ? 299. : 354., a = atan(vW.x, -vW.z) / 6.2831853, n = floor(6.2831853 * R0 / 1.25 / 8. + .5) * 8., q = a * n, v = r / .64, row = floor(v), u = q + .5 * mod(row, 2.), fu = fwidth(vW.x) + fwidth(vW.z);
      float h = hh(vec2(mod(floor(u), n), row) * .0713 + .31), h2 = hh(vec2(mod(floor(u), n), row) * .0391 + .77); vec3 c = mix(vec3(.185,.118,.098), vec3(.245,.168,.138), h); if (h2 < .2) c = vec3(.2,.18,.168) * (.88 + h * .24);
      float band = max(step(mod(q, 8.), .32), step(mod(row, 9.), .5)); c = mix(c, vec3(.35,.275,.21) * (.92 + h * .12), band);
      vec2 f = vec2(fract(u), fract(v)); float j = min(min(f.x, 1. - f.x) * 1.25, min(f.y, 1. - f.y) * .64); c *= 1. - .55 * (1. - smoothstep(.004, .012 + fu, j)) * (1. - smoothstep(.1, .5, fu));
      c *= 1. + (hh(floor(vW.xz * 70.)) - .5) * .35 * (1. - smoothstep(.01, .05, fu));
      float t = abs(r - (r < 232. ? 158.9 : 302.2)); if (t < .2) { c = vec3(.2,.17,.12) * (1. + .5 * sin(t * 62.) * (1. - smoothstep(.02, .1, fu))); slab = .5; }
      diffuseColor.rgb = c; } }`;
// Lime-washed walls that have stood ninety monsoons: runs below every ledge, black mould on ledges and copings, paint gone in flakes, hairline cracks, damp rising from the pavement.
const OLD = ` if (length(vW.xz) < 380.) { float s_ = atan(vW.x, -vW.z) * (length(vW.xz) < 232. ? 170. : 300.) + length(vW.xz) + vW.y * .02, y_ = vW.y, run_ = 0.;
      if (side > .5) { for (int i = 0; i < 6; i++) { float L_ = i == 0 ? 5.3 : i == 1 ? 6.35 : i == 2 ? 7.2 : i == 3 ? 9.24 : i == 4 ? 10.26 : 11.77, d_ = L_ - y_; if (d_ < 0. || d_ > 2.) continue; float q_ = vn(vec2(s_ * 5.3 + L_ * 9., 1.7)), l_ = .15 + 1.7 * q_ * q_ * q_; run_ += smoothstep(l_, 0., d_) * (.35 + .65 * smoothstep(.3, .7, vn(vec2(s_ * 13., y_ * .35)))) * .75; }
        float fl_ = vn(uvw * 1.15 + 3.) * .62 + vn(uvw * 5.1) * .26 + vn(uvw * 19.) * .12, bare_ = smoothstep(.79, .81, fl_), rim_ = smoothstep(.75, .79, fl_) * (1. - bare_); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.50, .465, .41) * (.8 + .4 * vn(uvw * 31.)), bare_ * .85); diffuseColor.rgb *= 1. - .22 * rim_; hi_ -= bare_ * .006;
        float ck_ = abs((vn(uvw * vec2(.7, .5) + vn(uvw * 5.) * .3) * .8 + vn(uvw * 3.1) * .2) - .5), cm_ = smoothstep(.64, .82, vn(uvw * .31 + 11.)), c2_ = (1. - smoothstep(.0015, .0015 + fwidth(ck_) * 1.3, ck_)) * cm_; diffuseColor.rgb *= 1. - .34 * c2_; hi_ -= c2_ * .003;
        float damp_ = smoothstep(1.5, .15, y_ + vn(vec2(s_ * 1.7, 4.)) * .9) * step(.1, y_); diffuseColor.rgb *= mix(vec3(1.), vec3(.66, .60, .50), damp_ * .8); hi_ += (vn(uvw * 23.) - .5) * .0018; }
      else if (vWn.y > .5 && y_ > 4.) run_ = .45 + .5 * vn(vW.xz * 1.9);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.155, .145, .115), clamp(run_, 0., 1.) * .46); }`;
// flakes, cracks and trowel marks catch the light
const RAISED = `\n { vec3 px_ = dFdx(-vViewPosition), py_ = dFdy(-vViewPosition), r1_ = cross(py_, normal), r2_ = cross(normal, px_); float dt_ = dot(px_, r1_) * faceDirection; vec3 g_ = sign(dt_) * (clamp(dFdx(hi_), -.004, .004) * r1_ + clamp(dFdy(hi_), -.004, .004) * r2_); normal = normalize(mix(normal, normalize(abs(dt_) * normal - g_), smoothstep(26., 8., length(vViewPosition)))); }`;
const worn = (m, wall, amt, eve = 1, self = 0, pave = 0, more = '') => { m.onBeforeCompile = s => { s.uniforms.uNight = night; s.uniforms.uSpill = spill; s.uniforms.uWet = wet;
  s.vertexShader = 'varying vec3 vW; varying vec3 vWn;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    vec4 wq = vec4(transformed, 1.); vec3 wn = objectNormal;
    #ifdef USE_INSTANCING
    wq = instanceMatrix * wq; wn = mat3(instanceMatrix) * wn;
    #endif
    vW = (modelMatrix * wq).xyz; vWn = normalize(mat3(modelMatrix) * wn);`);
  s.fragmentShader = `varying vec3 vW; varying vec3 vWn; uniform float uNight, uWet; uniform sampler2D uSpill; float puddle = 0., ro_ = 0., hi_ = 0.;
    float hh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
    float fb(vec2 p){ return vn(p)*.5 + vn(p*2.7)*.28 + vn(p*7.1)*.15 + vn(p*17.)*.07; }\n` + s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>${pave ? '\n if (slab > 0.) normal = nonPerturbedNormal;' : ''}${more === 'old' ? RAISED : ''}${wall ? '' : '\n normal = normalize(mix(normal, nonPerturbedNormal, clamp(puddle + uWet * .35, 0., 1.)));'}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>${more === 'road' ? '\n roughnessFactor -= ro_ * .34;' : ''}${pave ? '\n if (slab > 0.) roughnessFactor = mix(.75, .34 + .2 * fb(vW.xz * .7), step(.9, slab));' : ''}${wall ? '' : '\n if (vWn.y > .5) roughnessFactor = mix(roughnessFactor, mix(.36, .03, puddle), uWet);'}`).replace('#include <color_fragment>', `#include <color_fragment>
    ${pave ? SLABS : ''}
    { float side = 1. - smoothstep(.3, .8, abs(vWn.y)); vec2 uvw = mix(vW.xz, vec2(${more === 'old' ? 'atan(vW.x, -vW.z) * (length(vW.xz) < 232. ? 170. : 300.) + length(vW.xz)' : 'vW.x * abs(vWn.z) + vW.z * abs(vWn.x)'}, vW.y), side);
      float d = smoothstep(.42, .78, fb(uvw * .22)) * .55 + smoothstep(.5, .8, fb(uvw * 1.3)) * .35;
      ${wall ? `float a = atan(vW.x, -vW.z) * 300.; d += side * smoothstep(.55, .9, vn(vec2(a * .55, vW.y * .13))) * .6 + side * smoothstep(1.3, .2, vW.y) * fb(uvw * 2.) * .9;` : ''}
      diffuseColor.rgb *= mix(vec3(1.), ${wall ? 'vec3(.60,.53,.44)' : 'vec3(.62,.60,.57)'}, clamp(d * ${amt.toFixed(2)}, 0., .85)); ${{ road: ROAD, paint: PAINT, lawn: LAWN, old: OLD }[more] || ''} ${wall ? '' : 'diffuseColor.rgb *= 1. + (fb(uvw * .06) - .5) * .5; if (uWet > .01 && vWn.y > .5) { puddle = uWet * smoothstep(.53, .60, fb(vW.xz * .13 + 3.)); diffuseColor.rgb *= mix(1., mix(.55, .22, puddle), uWet); }'} }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * ${self.toFixed(2)};` + EVENING.replace('EVE;', `${eve.toFixed(2)};${pave ? ' if (slab > .9 && d > -1. && d < 34.) { vec3 vv = normalize(cameraPosition - vW); totalEmissiveRadiance += texture2D(uSpill, vec2(a, (ring + .5) / 16.)).rgb * uNight * pow(1. - max(vv.y, 0.), 4.) * .3 / (1. + d * d * .02); }' : ''}`) + (wall ? '' : WET)); };
  m.customProgramCacheKey = () => 'worn' + wall + amt + '_' + eve + '_' + self + '_' + pave + more; return m; };
const leafy = m => { const old = m.onBeforeCompile; m.onBeforeCompile = s => { old(s); s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', ` { vec3 fn_ = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); diffuseColor.a *= smoothstep(.2, .3, abs(dot(fn_, normalize(vViewPosition)))); }\n#include <alphatest_fragment>`); }; const k = m.customProgramCacheKey(); m.customProgramCacheKey = () => 'leafy' + k; return m; };
const leafTex = draw => { const t = tex(canvas(256, 256, draw), false); return t; };
const leaf1 = (g, x, y, l, w, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(w, l * .45, 0, l); g.quadraticCurveTo(-w, l * .45, 0, 0); g.fill(); g.strokeStyle = 'rgba(255,255,220,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, l - 3); g.stroke(); g.restore(); };
const std = o => new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, ...o });
export const mats = {
  plaster: worn(std({}), 1, .5, 1, 0, 0, 'old'), asphalt: worn(std({ roughness: .93 }), 0, .7, 1.7, 0, 0, 'road'), marking: worn(std({ roughness: .8 }), 0, .3, 1.2, 0, 0, 'paint'),
  paving: worn(std({ roughness: .8 }), 0, .45, 1, 0, 1), grass: worn(std({ roughness: 1 }), 0, .5, 1, 0, 0, 'lawn'),
  plain: std({}), shell: lit(std({ roughness: .35 }), .14), room: lit(std({ roughness: .6 }), .12, .2),
  front: worn(std({ roughness: .5 }), 1, .42, .8, .04), leaf: std({ roughness: 1 }),
  frond: lit(std({ roughness: .8, side: T.DoubleSide, alphaTest: .4, alphaToCoverage: true, map: leafTex((g, w) => { g.strokeStyle = '#ddd'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, w / 2); g.lineTo(w, w / 2); g.stroke(); for (let x = 6; x < w - 8; x += 7) { const l = Math.sin(Math.min(1, x / w * 1.1 + .12) * 3.0) * w * .46 + 12; for (const s of [-1, 1]) leaf1(g, x, w / 2, l, 5, s > 0 ? -.45 : Math.PI + .45, `hsl(0,0%,${70 + rnd(30)}%)`); } }) }), .14),
  leaves0: leafy(lit(std({ roughness: .75, side: T.DoubleSide, alphaTest: .4, alphaToCoverage: true, color: new T.Color(1.12, 1.52, 1.3) }), .16)), leaves1: leafy(lit(std({ roughness: .75, side: T.DoubleSide, alphaTest: .4, alphaToCoverage: true, color: new T.Color(1.0, 1.5, 1.5) }), .16)), leaves2: leafy(lit(std({ roughness: .75, side: T.DoubleSide, alphaTest: .4, alphaToCoverage: true, color: new T.Color(.82, 1.3, 1.45) }), .16)),
  marble: lit(std({ roughness: .24, color: '#cfcac2' }), .04, .3), terrazzo: lit(std({ roughness: .3, color: '#c9c4bc' }), .04, .3), wood: lit(std({ roughness: .42, color: '#c9b49c' }), .05, .3), wall: lit(std({ roughness: .8 }), .16, .4), shutter: worn(std({ roughness: .55, metalness: .25 }), 1, .8, .8), stone: worn(std({ roughness: .95 }), 1, .5),
  metal: std({ roughness: .3, metalness: .75 }), gold: std({ roughness: .25, metalness: .9 }),
  paint: std({ roughness: .3, metalness: .15 }),
  glass: new T.MeshStandardMaterial({ color: '#cfe3e6', roughness: .05, metalness: .3, transparent: true, opacity: .2, depthWrite: false }),
  window: officeGlass(new T.MeshStandardMaterial({ color: '#2b3a41', roughness: .1, metalness: .5, emissive: '#ffc98a', emissiveIntensity: 0 }), night),
  // many-paned white windows over a pierced panel; the second picture is the arched one
  sash: (() => { for (let i = 0; i < 66; i++) rnd(); const draw = () => canvas(1024, 1024, (g, W) => { const bar = '#ece8df', pane = (x, y, w, h) => { g.clearRect(x, y, w, h); g.fillStyle = '#00000038'; g.fillRect(x, y, w, 3); };
    g.clearRect(0, 0, W, W); g.fillStyle = bar; g.fillRect(0, 512, 512, 512); for (let c = 0; c < 6; c++) for (let r = 0; r < 6; r++) pane((c % 2 ? 14 : 22) + c * 81, 528 + r * 61, 60, 43);
    g.fillStyle = '#8d8a83'; for (let c = 0; c < 26; c++) for (let r = 0; r < 5; r++) { g.beginPath(); g.arc(20 + c * 19, 914 + r * 21, 6.4, 0, 7); g.fill(); }
    g.save(); g.beginPath(); g.moveTo(512, 1024); g.lineTo(512, 702); g.ellipse(768, 702, 256, 190, 0, Math.PI, 0); g.lineTo(1024, 1024); g.clip(); for (let c = 0; c < 6; c++) for (let r = 0; r < 5; r++) pane(529 + c * 83, 714 + r * 62, 64, 46); g.strokeStyle = bar; g.lineWidth = 15; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(768, 702); g.lineTo(768 - Math.cos(i * Math.PI / 8) * 256, 702 - Math.sin(i * Math.PI / 8) * 190); g.stroke(); } for (const k of [.35, .7, 1]) { g.beginPath(); g.ellipse(768, 702, 256 * k, 190 * k, 0, Math.PI, 0); g.stroke(); } g.lineWidth = 17; for (let c = 0; c <= 6; c++) { g.beginPath(); g.moveTo(518 + c * 83, 702); g.lineTo(518 + c * 83, 1024); g.stroke(); } for (let r = 0; r <= 5; r++) { g.beginPath(); g.moveTo(512, 706 + r * 62); g.lineTo(1024, 706 + r * 62); g.stroke(); } g.restore(); });
    const m = std({ roughness: .35, metalness: .1, alphaTest: .5, alphaToCoverage: true, map: tex(draw(), false) }); return m; })(),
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
