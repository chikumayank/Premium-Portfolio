import { T, V, D, pol, Batch, canvas, tex, night, mats, diff } from './kit.js';
let seed = 91; const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const u = seed / 2147483647; return b === undefined ? u * a : a + u * (b - a); }, pick = a => a[Math.floor(rnd(a.length))]; // its own dice, so nothing placed elsewhere moves
// What makes the old blocks look lived in: rooms behind the upstairs windows, pipes and cables on the walls, and the town behind.

/** Glass with a room behind it. The room is only worked out in the shader: the view ray is followed to its walls, floor and
    ceiling, with a curtain, blind, papered pane or stacked files in front, different for every window. */
export const rooms = (() => {
  const m = new T.MeshStandardMaterial({ roughness: .12, metalness: 0 }); m.onBeforeCompile = s => { s.uniforms.uNight = night;
    s.vertexShader = 'attribute vec2 aSize; varying vec3 wW, wN; varying vec2 wU, wS; flat varying vec3 wC;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 q_ = vec4(transformed, 1.); vec3 n_ = objectNormal, c_ = transformed - vec3((uv - .5) * aSize, 0.);
      #ifdef USE_INSTANCING
      q_ = instanceMatrix * q_; n_ = mat3(instanceMatrix) * n_; c_ = (instanceMatrix * vec4(c_, 1.)).xyz;
      #endif
      wW = (modelMatrix * q_).xyz; wN = normalize(n_); wU = uv * aSize; wS = aSize; wC = c_;`);
    s.fragmentShader = `varying vec3 wW, wN; varying vec2 wU, wS; flat varying vec3 wC; uniform float uNight; vec3 glow_ = vec3(0.); float dull_ = 0.;
      float gh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(gh(i), gh(i+vec2(1,0)), f.x), mix(gh(i+vec2(0,1)), gh(i+vec2(1,1)), f.x), f.y); }\n` + s.fragmentShader.replace('#include <map_fragment>', `
      { vec2 uv_ = wU / wS; if (wS.x > 2.7 && uv_.y > .629) { vec2 e_ = vec2((uv_.x - .5) / .5, (uv_.y - .629) / .371); if (dot(e_, e_) > .98) discard; }
        vec2 id = floor(wC.xz * 1.7) + floor(wC.y); float h = gh(id * .0317 + .13), h2 = gh(id * .0513 + .57), h3 = gh(id * .0771 + .31);
        vec3 n = normalize(vec3(wN.x, 0., wN.z)), t = vec3(n.z, 0., -n.x), v = normalize(wW - cameraPosition); vec3 r = vec3(dot(v, t), v.y, max(.02, -dot(v, n)));
        vec2 room = vec2(wS.x + .7, 3.3); vec3 o = vec3(wU.x + .35, wU.y + .35, 0.); float deep = 2.6 + h2 * 2.;
        vec3 far_ = vec3(r.x > 0. ? (room.x - o.x) / r.x : -o.x / min(r.x, -1e-4), r.y > 0. ? (room.y - o.y) / r.y : -o.y / min(r.y, -1e-4), deep / r.z); float k = min(far_.x, min(far_.y, far_.z)); vec3 p = o + r * k;
        vec3 wall = h3 < .3 ? vec3(.62, .60, .52) : h3 < .55 ? vec3(.44, .55, .50) : h3 < .8 ? vec3(.62, .52, .38) : vec3(.40, .47, .56), c;
        float lamp = 0.; if (k == far_.y) { c = r.y > 0. ? vec3(.7) : vec3(.20, .17, .14); lamp = r.y > 0. ? step(abs(p.x - room.x * .5), .62) * step(abs(p.z - 1.4), .06) : 0.; }
        else { c = wall * (.8 + .2 * smoothstep(0., 1., p.y)); vec2 q = k == far_.z ? p.xy : p.zy; // cupboards, files and frames along the walls
          vec2 b = floor(vec2(q.x / .85 + h * 3., q.y / .42)); float bh = gh(b * .173 + h); if (q.y < 1.9 + h2 && bh > .3 && h2 > .25) { vec2 f = fract(vec2(q.x / .85 + h * 3., q.y / .42)); c = mix(vec3(.24, .19, .14), mix(vec3(.5, .42, .3), vec3(.28, .32, .36), bh), step(.05, f.x) * step(.09, f.y)) * (.7 + .5 * gh(vec2(floor(f.x * 9.), b.y) + b.x * .37)); } else if (q.y > 1.5 && q.y < 2.2 && fract(q.x * .31 + h) < .22) c = vec3(.75, .7, .6) * (.4 + h3); }
        float day = exp(-p.z * .55) * .42 + .07, on = step(.42, h); c *= day + on * .16; // a little daylight reaches in; some keep the tube light on
        glow_ = c * on * 4.2 * uNight * mix(vec3(1., .82, .56), vec3(.86, .98, 1.1), step(.5, h2)) + lamp * on * vec3(.9, .95, 1.) * (.35 + uNight * 1.6);
        // in front of the room
        vec2 g = wU; float kind = floor(h * 97.) - 8. * floor(h * 97. / 8.); vec3 f = vec3(0.); float a = 0.;
        if (kind < 2.) { float edge = wS.x * (.16 + .3 * h2), x = min(g.x, wS.x * (h3 > .5 ? 9. : 1.) - g.x); a = step(x, edge + .05 * sin(g.y * 2.)); float w = .5 + .5 * sin(g.x * 46. + sin(g.y * 1.7 + h * 9.) * 1.2); f = mix(vec3(.55, .32, .22), mix(vec3(.62, .58, .48), vec3(.25, .36, .42), h2), step(.35, h3)) * (.45 + .55 * w); }
        else if (kind < 3.) { a = step(wS.y * (.45 + h2 * .3), g.y); f = vec3(.62, .60, .54) * (.55 + .45 * smoothstep(.1, .5, fract(g.y / .055))); }
        else if (kind < 4.) { a = 1.; f = mix(vec3(.50, .40, .27), vec3(.58, .56, .50), step(.5, h2)) * (.75 + .4 * gn(g * 1.6 + h * 40.)); } // brown paper or painted over
        else if (kind < 5.) { a = step(g.y, wS.y * (.42 + .22 * gh(vec2(floor(g.x / .33), h)))); f = mix(vec3(.46, .36, .24), vec3(.60, .54, .42), gh(floor(g / vec2(.33, .07)) + h)) * .8; } // files against the glass
        c = mix(c, f * (.34 + .1 * h3), a); glow_ = mix(glow_, f * on * uNight * 1.1 * vec3(1., .78, .5), a);
        float dirt = gn(g * vec2(2.3, 1.1) + h * 31.) * .6 + gn(g * vec2(19., 2.2) + h * 17.) * .4; c = mix(c, vec3(.42, .39, .33) * .5, smoothstep(.45, .95, dirt) * .55); dull_ = max(a * .25, smoothstep(.4, .9, dirt) * .5); diffuseColor.rgb = c; }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = .07 + dull_;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += glow_;'); };
  m.customProgramCacheKey = () => 'rooms1'; return m;
})();
/** window glass for one bay, set back behind the white lattice: [x, y, z, width, height] each */
export function panes(list, warp) {
  const P = [], N = [], U = [], S = [], I = []; for (const [x, y, z, w, h] of list) { const b = P.length / 3; for (const [a, c] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push((x + (a - .5) * w) * warp(z), y + c * h, z); N.push(0, 0, 1); U.push(a, c); S.push(w, h); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new T.BufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['aSize', S, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(v, n)); g.setIndex(I); return g;
}

/** rain pipes, cables slung along the ledge, meters and boxes, weeds in the parapet. in: a unit's own frame, z outwards */
export function clutter(units, toWorld) {
  const b = new Batch();
  for (const u of units) {
    const c = toWorld(u, 0, 0, 0), f = u.w / 10; b.at(c.x, 0, c.z, u.ry); if (u.end) continue;
    const wire = (x0, y0, x1, y1, z, sag, col, r = .012, k = 7) => { let p = [x0, y0]; for (let i = 1; i <= k; i++) { const t = i / k, q = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - sag * 4 * t * (1 - t)], L = Math.hypot(q[0] - p[0], q[1] - p[1]); b.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - r, z, L * 1.02, r * 2, r * 2, col, 0, 0, Math.atan2(q[1] - p[1], q[0] - p[0])); p = q; } };
    if (rnd() < .42) { const x = pick([-5, -1.667, 1.667]) * f + .36, col = pick(['#b9b2a2', '#8d8f8c', '#c9c3b4', '#6d5a4a']), y1 = 9.9; b.cyl(x, 6.55, 4.5, .055, .055, y1 - 6.55, col, 8); b.cyl(x, y1 - .32, 4.5, .055, .12, .26, col, 8); for (const y of [7.1, 8.2, 9.2]) b.box(x, y, 4.47, .17, .035, .13, '#4b4a47'); b.cyl(x, 5.3, 5.06, .05, .05, 1.2, col, 8); b.box(x, 6.5, 4.78, .1, .1, .6, col); }
    const lines = rnd() < .75 ? 2 + Math.floor(rnd(4)) : 0; for (let k = 0; k < lines; k++) { const z = 4.8 + k * .02; for (const [x0, x1] of [[-5, -1.667], [-1.667, 1.667], [1.667, 5]]) wire(x0 * f, 6.86 + k * .03, x1 * f, 6.86 + k * .03, z, rnd(.05, .3), pick(['#171717', '#222', '#1d1d20', '#3a3a3c', '#5b5b58']), rnd(.007, .014), 6); }
    if (rnd() < .4) { const x = pick([-1.667, 1.667]) * f; b.box(x, 7.7, 4.8, .3, .42, .12, pick(['#7f8b90', '#b8b5aa', '#5d6a63'])); wire(x, 7.7, x + rnd(-.6, .6), 6.8, 4.82, 0, '#1b1b1b', .01, 3); if (rnd() < .5) wire(x, 8.1, x + rnd(-.3, .3), 9.85, 4.82, 0, '#1b1b1b', .009, 3); }
    if (rnd() < .22) { const x = rnd(-4, 4) * f; b.cyl(x, 10.56, 4.1, .02, .02, 1.7, '#8f8f8c', 6); const d = new T.SphereGeometry(.42, 14, 6, 0, 6.29, 0, 1); b.add(d, b.mat(x, 12.35, 4.35, 1, .55, 1, 2.2, 0, 0), '#d2d0c8'); }
    if (rnd() < .35) { const x = pick([-3.333, 0, 3.333]) * f, w = 2.7, col = pick(['#4d6b57', '#8a4a35', '#c9bfa6', '#3f5f7a', '#a9a08c']); for (let i = 0; i < 9; i++) b.box(x - w / 2 + (i + .5) * w / 9, 9.02, 4.98, w / 9 * .98, .02, .95, i % 2 ? col : new T.Color(col).multiplyScalar(.86), 0, .42); for (const s of [-1, 1]) b.box(x + s * w / 2, 9.0, 4.98, .02, .02, .98, '#3b3b3a', 0, .42); b.box(x, 8.75, 5.41, w, .12, .015, col); } // an awning somebody put up
  }
  const o = b.mesh(mats.front); o.castShadow = true; o.userData.noAO = false; return o;
}

/** A town behind the ring: plain Delhi blocks of flats and offices, so streets and gaps end in houses and not in a field */
export function town(roads, taken) {
  const list = [], ok = (x, z, r) => taken.every(q => Math.hypot(q[0] - x, q[1] - z) > r + q[2] + 5);
  for (const [r, n, lo, hi] of [[425, 74, 11, 24], [478, 84, 14, 34], [535, 92, 15, 46], [590, 100, 18, 60]]) for (let i = 0; i < n; i++) {
    const b = (i + rnd(-.3, .3)) * 360 / n, q = pol(r + rnd(-9, 9), b), w = rnd(15, 27), d = rnd(13, 21), h = Math.round(rnd(lo, hi) / 3.4) * 3.4 + .8; if (roads.some(k => Math.abs(diff(b, k.b)) * D * r < 25) || (b > 205 && b < 262 && r < 560) || !ok(q.x, q.z, 15)) continue;
    list.push({ m: new T.Matrix4().compose(V(q.x, 0, q.z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), -b * D + rnd(-.16, .16)), V(w, h, d)), c: pick(['#d9cdb6', '#cdbb9f', '#e2dccf', '#c59f86', '#b9b3a6', '#d8c08f', '#a86f55', '#cfd2cd']) }); }
  const m = new T.MeshStandardMaterial({ roughness: .9 }); m.onBeforeCompile = s => { s.uniforms.uNight = night;
    s.vertexShader = 'varying vec3 tP, tN; varying vec3 tS; flat varying float tH;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      tS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); tP = position * tS; tN = normal; tH = fract(instanceMatrix[3].x * .137 + instanceMatrix[3].z * .311);`);
    s.fragmentShader = `varying vec3 tP, tN, tS; flat varying float tH; uniform float uNight; float win_ = 0.; vec3 lit_ = vec3(0.);
      float th(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float tn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(th(i), th(i+vec2(1,0)), f.x), mix(th(i+vec2(0,1)), th(i+vec2(1,1)), f.x), f.y); }\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (abs(tN.y) < .5) { vec2 p = vec2(abs(tN.x) > .5 ? tP.z + tS.z * .5 : tP.x + tS.x * .5, tP.y); float wd = abs(tN.x) > .5 ? tS.z : tS.x, n = floor(wd / 3.1), cw = wd / n, side = abs(tN.x) > .5 ? 3. : tN.z > 0. ? 1. : 2., fw = fwidth(p.x) + fwidth(p.y), soft = smoothstep(1.6, .4, fw);
        vec2 id = vec2(floor(p.x / cw), floor(p.y / 3.4)), f = vec2(fract(p.x / cw) * cw, fract(p.y / 3.4) * 3.4); float h = th(id * .137 + tH + side), h2 = th(id * .271 + tH * 3. + side), bal = step(.5, th(vec2(id.x, tH + side))) * step(tH, .7), top = step(p.y, tS.y - 1.2);
        float w0 = bal > .5 ? .25 : .75, w1 = cw - w0, y0 = bal > .5 ? .12 : 1.05, y1 = 2.75, e = .04 + fw; vec2 a = smoothstep(vec2(w0, y0) - e, vec2(w0, y0) + e, f) * smoothstep(vec2(w1, y1) + e, vec2(w1, y1) - e, f); float hole = a.x * a.y * top;
        vec3 c = diffuseColor.rgb * (.86 + .2 * tn(p * .21 + tH * 30.)); c *= 1. - .34 * smoothstep(.5, .9, tn(vec2(p.x * 1.4 + tH * 50., p.y * .12))); // rain marks
        c *= mix(1., mix(.66, 1.08, smoothstep(.0, .22, f.y)), soft); // the slab edge and the shade under it
        vec3 in_ = bal > .5 ? mix(vec3(.10, .09, .08), diffuseColor.rgb * .42, smoothstep(1.2, 2.7, f.y) * .5) : vec3(.055, .07, .08) + vec3(.09, .10, .11) * h2; if (bal < .5) { in_ = mix(in_, vec3(.42, .38, .32) * (.5 + h2), step(.62, h) * step(fract(f.x * .7 + h), .5)); in_ = mix(in_, c * .9, (1. - smoothstep(.02, .02 + fw, abs(f.x - cw * .5) - .03)) * soft); }
        else if (f.y < 1.1) in_ = h2 > .5 ? c * .92 : mix(in_, vec3(.2), .5 * step(.5, fract(f.x * 7.)) * soft + .2); // solid or barred balcony
        else if (h > .55 && f.y < 2.) in_ = mix(in_, mix(vec3(.6, .3, .2), vec3(.35, .45, .6), h2), step(.3, fract(f.x * 1.9 + h)) * .8 * soft); // washing
        c = mix(c, in_, hole); if (bal < .5 && h2 > .72 && f.y > .45 && f.y < .95 && abs(f.x - cw * .5) < .45) c = vec3(.62, .62, .58) * (.6 + .4 * step(.5, fract(f.y * 14.))); win_ = hole * (1. - bal);
        diffuseColor.rgb = c; float on = step(.6, th(id * .093 + tH * 7. + side)); lit_ = hole * on * mix(vec3(1., .72, .42), vec3(.8, .95, 1.1), step(.55, h2)) * (.25 + .5 * h) * uNight; }
      else diffuseColor.rgb *= .8;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .18, win_);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += lit_ + diffuseColor.rgb * uNight * vec3(.05, .045, .05);'); };
  m.customProgramCacheKey = () => 'town1'; const g = new T.BoxGeometry(1, 1, 1); g.translate(0, .5, 0); const o = new T.InstancedMesh(g, m, list.length), t = new Batch(); o.castShadow = false; o.receiveShadow = false; list.forEach((q, i) => { o.setMatrixAt(i, q.m); o.setColorAt(i, new T.Color(q.c)); });
  // what stands on their roofs: stair heads, tanks, parapets, aerials
  for (const { m: M, c } of list) { const p = V(), q = new T.Quaternion(), s = V(); M.decompose(p, q, s); t.m = new T.Matrix4().compose(p, q, V(1, 1, 1)); const [w, h, d] = [s.x, s.y, s.z], k = new T.Color(c).multiplyScalar(.94); for (const z of [-1, 1]) { t.box(0, h, z * (d / 2 - .1), w, 1, .2, k); t.box(z * (w / 2 - .1), h, 0, .2, 1, d, k); } t.box(rnd(-.25, .25) * w, h, rnd(-.2, .2) * d, 4, 2.9, 3.6, k); for (let i = 0; i < 3; i++) { const x = rnd(-.38, .38) * w, z = rnd(-.38, .38) * d; t.box(x, h, z, 1.2, .9, 1.2, '#8f8a80'); t.cyl(x, h + .9, z, .7, .68, 1.3, pick(['#17191b', '#17191b', '#d9d6cc', '#2f5f86']), 10); } if (rnd() < .3) t.cyl(rnd(-.3, .3) * w, h, 0, .08, .04, rnd(6, 11), '#a9a39a', 5); }
  const g2 = new T.Group(); g2.add(o, t.mesh(mats.plain, false)); return g2;
}

/** a metro gate: low walls faced in polished granite, glass above them, a steel and glass roof, maps and a lit blue band */
export function gate(city, n, b) {
  const c = pol(156.6, b), ry = Math.PI - b * D, stone = new Batch(.9), steel = new Batch(), glass = new Batch(), light = new Batch(), step_ = new Batch(.8); for (const q of [stone, steel, glass, light, step_]) q.at(c.x, .15, c.z, ry);
  const G = '#6d6a68', G2 = '#a39a90';
  for (const s of [-1, 1]) { stone.box(s * 1.9, 0, 0, .3, .12, 5.1, '#3e3c3b'); stone.box(s * 1.9, .12, 0, .28, .88, 5, G); stone.box(s * 1.9, 1, 0, .38, .07, 5.1, G2); for (let i = 0; i < 4; i++) { glass.box(s * 1.9, 1.12, -1.83 + i * 1.22, .025, 1.15, 1.14, '#fff'); } for (let i = 0; i < 5; i++) steel.box(s * 1.9, 1.07, -2.44 + i * 1.22, .05, 1.28, .05, '#c3c8cb'); steel.cyl(s * 1.9, 2.32, 0, .001, .001, .001, '#fff', 6); steel.box(s * 1.9, 2.32, 0, .06, .05, 4.95, '#c3c8cb'); steel.box(s * 1.66, .92, .2, .045, .045, 4.7, '#d6dadc'); for (const z of [-1.6, .2, 2]) steel.box(s * 1.72, .9, z, .12, .03, .03, '#d6dadc'); for (const z of [-2.3, 2.3]) { steel.cyl(s * 1.9, 1.07, z, .07, .07, 1.93, '#cdd2d5', 14); } }
  stone.box(0, 0, -2.4, 4.1, 2.75, .28, G); for (const y of [.9, 1.8]) stone.box(0, y, -2.4, 4.12, .012, .3, '#2f2d2c'); for (const x of [-1.03, 0, 1.03]) stone.box(x, 0, -2.4, .012, 2.75, .3, '#2f2d2c'); stone.box(0, 2.75, -2.4, 4.2, .1, .4, G2);
  for (let i = 0; i < 9; i++) { step_.box(0, .001, 2.2 - i * .5, 3.5, .02, .46, i % 2 ? '#7d7874' : '#96908a'); step_.box(0, .02, 2.42 - i * .5, 3.5, .006, .05, '#d5b23a'); } step_.box(0, .015, -1.6, 3.4, .8, 1.3, '#0b0b0c'); // the dark of the stairwell
  // roof: steel ribs, glass between, a lamp strip and a drip edge
  steel.box(0, 2.98, 2.8, 4.7, .2, .08, '#aeb4b8'); steel.box(0, 2.98, -2.8, 4.7, .2, .08, '#aeb4b8'); for (const s of [-1, 1]) steel.box(s * 2.32, 2.98, 0, .08, .2, 5.6, '#aeb4b8'); for (let i = 0; i < 7; i++) steel.box(0, 3.0, -2.4 + i * .8, 4.6, .12, .05, '#c7ced2'); glass.box(0, 3.15, 0, 4.7, .03, 5.7, '#fff'); for (const s of [-1, 1]) light.box(s * 1.1, 2.97, 0, .09, .03, 4.6, '#fff');
  // the back towards the pavement: band, map and notices
  const map = canvas(1024, 512, g => { g.fillStyle = '#12356b'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#fff'; g.font = '700 58px Mukta'; g.textAlign = 'left'; g.fillText('राजीव चौक', 40, 76); g.font = '600 34px Mukta'; g.fillText('Rajiv Chowk  ·  Gate ' + n, 40, 122); g.fillStyle = '#e9eef4'; g.fillRect(40, 150, 560, 322); g.lineWidth = 11; g.lineCap = 'round'; const L = (col, pts) => { g.strokeStyle = col; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); g.fillStyle = '#fff'; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k / 5, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k / 5, 3.4, 0, 7); g.fill(); } };
    L('#f0c419', [[320, 165], [320, 260], [290, 330], [290, 455]]); L('#1f6fc4', [[60, 380], [180, 330], [320, 300], [450, 300], [580, 250]]); L('#c4252c', [[60, 200], [250, 215], [420, 200], [580, 185]]); L('#7b3fa0', [[330, 240], [420, 330], [430, 455]]); g.fillStyle = '#c4252c'; g.beginPath(); g.arc(313, 300, 15, 0, 7); g.fill(); g.fillStyle = '#ffd34a'; g.fillRect(640, 150, 340, 322); g.fillStyle = '#1b1b1b'; g.font = '700 40px Mukta'; ['कृपया लाइन', 'में चलें', '', 'Please keep left'].forEach((t, i) => g.fillText(t, 664, 215 + i * 62)); }), t = tex(map, false);
  for (const [z, turn, y, w] of [[-2.555, Math.PI, 1.62, 3.3], [-2.245, 0, 1.62, 3.3]]) { const o = new T.Mesh(new T.PlaneGeometry(w, w / 2), new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: .28, roughness: .3 })); o.position.copy(V(0, y, z).applyMatrix4(steel.m)); o.rotation.y = ry + turn; city.add(o); }
  for (const s of [-1, 1]) steel.box(s * 1.69, .76, -2.56, .05, 1.74, .04, '#c3c8cb'); for (const y of [.74, 2.46]) steel.box(0, y, -2.56, 3.42, .05, .04, '#c3c8cb');
  const gl = glass.mesh(mats.glass, false); gl.renderOrder = 3; city.add(stone.mesh(mats.terrazzo), step_.mesh(mats.terrazzo, false), steel.mesh(mats.metal), gl, light.mesh(mats.lamp, false)); return { c, ry };
}
