import { screened } from './data.js';
import { T, D, V, unpack, night, spill, EVENING } from './kit.js';
// People: MakeHuman (CC0) bodies moved by recorded human motion (CMU Motion Capture Database).
// Every clip is worked out once per figure into a matrix texture, so hundreds can move in a few draw calls.
export const cast = [], clips = [], kinds = {};
const SKIN = `
  attribute vec4 aBone, aWt, aTint; varying vec4 vTint; varying vec3 vRest; attribute vec3 aPose; uniform sampler2D uPose; uniform vec3 uNeck;
  #ifdef FACE
  attribute vec3 aBlink, aTalk, aSmile; attribute vec4 aFace;
  #endif
  mat4 boneAt(float b, float f){ int x = int(b) * 3, r = int(f + .5); vec4 a = texelFetch(uPose, ivec2(x, r), 0), c = texelFetch(uPose, ivec2(x + 1, r), 0), d = texelFetch(uPose, ivec2(x + 2, r), 0); return mat4(a.x, c.x, d.x, 0., a.y, c.y, d.y, 0., a.z, c.z, d.z, 0., a.w, c.w, d.w, 1.); }
  mat4 poseAt(float f){ return boneAt(aBone.x, f) * aWt.x + boneAt(aBone.y, f) * aWt.y + boneAt(aBone.z, f) * aWt.z + boneAt(aBone.w, f) * aWt.w; }
  // the face: lids, mouth and cheeks move by small shifts; the head turns to look at somebody
  // no two people of one figure are equally stout (heights are measured from the hips): the trunk grows along its normals, the belly forwards
  vec3 stout(vec3 p){ if (aTint.a < .5) return p; float k = fract(aTint.r * 13.7 + aTint.g * 29.3 + aTint.b * 7.9), t = smoothstep(-.12, .1, p.y) * smoothstep(.62, .42, p.y) * smoothstep(.25, .17, abs(p.x)); float b = max(0., k - .45) * 1.8; p += normal * (k - .4) * .034 * t; p.z += b * b * .075 * smoothstep(.02, .10, p.z) * exp(-pow((p.y - .24) / .15, 2.)) * t; return p; }
  vec3 headUp(vec3 p, bool dir){ if (!dir) p = stout(p);
    #ifdef FACE
    if (!dir) p += (aBlink * aFace.x + aTalk * aFace.y + aSmile * aFace.z) * .04;
    float w = dot(vec4(equal(aBone, vec4(5.))), aWt) + .45 * dot(vec4(equal(aBone, vec4(4.))), aWt), a = aFace.w * w, s = sin(a), c = cos(a); vec3 q = dir ? p : p - uNeck; q = vec3(c * q.x + s * q.z, q.y, c * q.z - s * q.x); p = dir ? q : q + uNeck;
    #endif
    return p; }
  mat4 bodyPose(){ mat4 a = poseAt(aPose.x); return aPose.z < .01 ? a : a * (1. - aPose.z) + poseAt(aPose.y) * aPose.z; }
`;
const patch = (m, tex, depth) => { m.onBeforeCompile = s => { s.uniforms.uPose = { value: tex }; s.uniforms.uNeck = { value: m.userData.neck };  s.uniforms.uCloth = { value: m.userData.cloth }; s.uniforms.uNight = night; s.uniforms.uSpill = spill; s.vertexShader = (depth ? '' : 'varying vec3 vW, vWn;\n') + SKIN + s.vertexShader.replace('#include <project_vertex>', depth ? '#include <project_vertex>' : `#include <project_vertex>
 vW = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz; vWn = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);`).replace('#include <beginnormal_vertex>', 'vTint = aTint; vRest = position * 2.5; mat4 body = bodyPose(); vec3 objectNormal = mat3(body) * headUp(normal, true);').replace('#include <begin_vertex>', `${depth ? 'mat4 body = bodyPose();' : ''} vec3 transformed = (body * vec4(headUp(position * 2.5, false), 1.)).xyz;`);
  // light passing the rim of skin and cloth keeps bodies from looking like plastic
  // each person's own clothes: the cloth part of the picture is dyed, sometimes checked or striped, keeping folds and seams
  if (!depth) s.fragmentShader = 'varying vec4 vTint; varying vec3 vRest, vW, vWn; uniform vec4 uCloth; uniform float uNight; uniform sampler2D uSpill;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + EVENING.replace('EVE;', '.95;') + ' totalEmissiveRadiance += diffuseColor.rgb * uNight * vec3(.085, .07, .055);').replace('#include <map_fragment>', `#include <map_fragment>
    { bool hang = vMapUv.x < .5 && vMapUv.y < .125, shawl = hang && vMapUv.x > .25, coat = vMapUv.x > .5 && vMapUv.y > .5;
    if (vTint.a > .5 && (coat || hang)) { float up = hang ? 1. : smoothstep(uCloth.y - .012, uCloth.y + .012, vRest.y), g = dot(diffuseColor.rgb, vec3(.25, .6, .15)) / uCloth.x; vec3 dye = vTint.rgb;
      if (shawl && uCloth.z > .5 && uCloth.z < 1.5) dye = mix(dye.gbr, vec3(.8, .72, .55), .35); // a dupatta in another colour
      if (coat && uCloth.z > 1.5) { dye = mix(dye.brg * .7, dye, .25); up = 1.; } // and the blouse under a saree
      if (uCloth.z < .25) { float a = atan(vRest.x, vRest.z) * .17; if (vTint.a > 2.5) dye *= mix(.55, 1.12, step(.5, fract(vRest.y * 11.))); else if (vTint.a > 1.5) dye *= .62 + .3 * step(.3, fract(vRest.y * 17.)) + .3 * step(.3, fract(a * 17.)); }
      float ink = uCloth.z > .75 ? smoothstep(.04, .1, abs(diffuseColor.r / max(.001, diffuseColor.b) - uCloth.w) / uCloth.w) * smoothstep(1.35, 1.7, g) : 0.; // printed and woven motifs keep their own colour
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(dye * clamp(g, .25, 1.35) * .92, diffuseColor.rgb, ink), up); } }`).replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness; bool head_ = vMapUv.x < .5 && vMapUv.y > .5;
    if (head_) { roughnessFactor = .56; if (vTint.a > .5) diffuseColor.rgb *= mix(vec3(.80, .77, .74), vec3(1.10, 1.09, 1.07), fract(vTint.r * 7.3 + vTint.b * 3.1));
      roughnessFactor = .50 + .16 * fract(sin(dot(floor(vMapUv * 1400.), vec2(12.9, 78.2))) * 43758.5); } else if (vMapUv.x < .5) roughnessFactor = vMapUv.y < .125 ? .78 : .66; else if (vMapUv.x > .75 && vMapUv.y < .25) roughnessFactor = .06;`).replace('#include <opaque_fragment>', `if (head_ || vMapUv.x > .5 && vMapUv.x < .75 && vMapUv.y < .25) { vec3 L_ = directLight.direction; float t_ = dot(geometryNormal, L_); outgoingLight += diffuseColor.rgb * vec3(.42, .15, .07) * smoothstep(-.45, .1, t_) * smoothstep(.55, .05, t_) * directLight.color * .16; }
    if (vMapUv.x < .5 && vMapUv.y > .125 && vMapUv.y < .5) { // hair: strands, and the band of light that runs across them
      float s_ = fract(sin(dot(floor(vec2(vMapUv.x * 620., vMapUv.y * 26.)), vec2(12.9, 78.2))) * 43758.5); vec3 up_ = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz + normal * (s_ - .5) * .5), t_ = normalize(up_ - normal * dot(up_, normal)), h_ = normalize(directLight.direction + normalize(vViewPosition)); float d_ = dot(t_, h_), k_ = pow(sqrt(max(0., 1. - d_ * d_)), 38.) * max(0., dot(normal, directLight.direction) + .25);
      float real_ = step(diffuseColor.b - diffuseColor.r, .03); k_ *= real_; outgoingLight *= mix(1., .82 + .5 * s_, real_); outgoingLight += (vec3(.16, .13, .11) + diffuseColor.rgb) * k_ * (.4 + s_) * directLight.color * .16; }
    { float rim = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.); outgoingLight += diffuseColor.rgb * rim * .16; }\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'people9' + !!depth + !!m.defines?.FACE; return m; };

const half = v => T.DataUtils.toHalfFloat(v);
/** all clips on one figure: a row of 3x4 bone matrices per frame */
function rig(p, M) {
  const n = M.bones.length, id = b => M.bones.indexOf(b), J = p.joints.map(q => V(...q)), par = M.bones.map((b, i) => { const s = b.slice(-2); return b === 'root' ? -1 : b === 'spine05' || b.startsWith('upperleg') ? 0 : b.startsWith('clavicle') ? id('spine01') : b.startsWith('upperarm') ? id('clavicle' + s) : b.startsWith('lowerarm') ? id('upperarm01' + s) : b.startsWith('wrist') ? id('lowerarm01' + s) : b.startsWith('finger') ? id('wrist' + s) : b.startsWith('lowerleg') ? id('upperleg01' + s) : b.startsWith('foot') ? id('lowerleg01' + s) : i - 1; });
  const next = { upperarm01: 'lowerarm01', lowerarm01: 'wrist', wrist: 'finger3-1', upperleg01: 'lowerleg01', lowerleg01: 'foot' }, sw = M.bones.map((b, i) => {
    if (!M.dir[i]) return new T.Quaternion(); const [name, s] = b.split('.'), to = V(...M.dir[i]).normalize(), sg = s === 'L' ? 1 : -1; let d;
    if (name === 'foot') { const g = p.feet.filter(f => f[0] === i), a = g.reduce((x, y) => x[3] < y[3] ? x : y), z = g.reduce((x, y) => x[3] > y[3] ? x : y); d = V(z[1] - a[1], 0, z[3] - a[3]); } else if (name === 'finger3-1') d = J[i].clone().sub(J[id('wrist.' + s)]); else d = J[id(`${next[name]}.${s}`)].clone().sub(J[i]);
    const q = new T.Quaternion().setFromUnitVectors(d.normalize(), to); return name === 'finger3-1' ? new T.Quaternion().setFromAxisAngle(V(0, 0, 1), -sg * .62).multiply(q) : name === 'wrist' ? new T.Quaternion().setFromAxisAngle(V(0, 0, 1), -sg * .1).multiply(q) : q; });
  const leg = J[id('upperleg01.L')].y, out = new Uint16Array(M.frames * n * 12), q = new T.Quaternion(), W = [...Array(n)].map(() => new T.Matrix4()), O = V(), tmp = V(), hip = { grass: .13, ride: .62 };
  const R = new T.Matrix4(), feet = p.feet.map(f => [f[0], V(f[1], f[2], f[3])]);
  for (const c of M.clips) {
    let low = 1e9; const rows = [];
    for (let k = 0; k < c.n; k++) {
      const f = c.at + k; let min = 1e9;
      for (let b = 0; b < n; b++) {
        const o = (f * n + b) * 4; q.set(M.Q[o + 1], M.Q[o + 2], M.Q[o + 3], M.Q[o]).normalize().multiply(sw[b]); const m = W[b].makeRotationFromQuaternion(q), e = m.elements;
        if (par[b] < 0) O.set(M.P[f * 3] * leg, J[0].y + (c.ground ? 0 : M.P[f * 3 + 1] * leg), M.P[f * 3 + 2] * leg + J[0].z); else O.copy(J[b]).applyMatrix4(W[par[b]]);
        tmp.copy(J[b]).applyMatrix4(m); e[12] = O.x - tmp.x; e[13] = O.y - tmp.y; e[14] = O.z - tmp.z;
      }
      for (const [b, v] of feet) min = Math.min(min, tmp.copy(v).applyMatrix4(W[b]).y); low = Math.min(low, min);
      const dy = c.ground === 2 ? (hip[c.kind] ?? .585) - tmp.copy(J[id('upperleg01.L')]).applyMatrix4(W[id('upperleg01.L')]).y : c.ground ? -min : 0;
      for (let b = 0; b < n; b++) { const e = W[b].elements, a = (f * n + b) * 12, L = [e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13] + dy, e[2], e[6], e[10], e[14]]; for (let j = 0; j < 12; j++) out[a + j] = half(L[j]); }
      if (!c.ground) rows.push(f);
    }
    for (const f of rows) for (let b = 0; b < n; b++) { const a = (f * n + b) * 12 + 7; out[a] = half(T.DataUtils.fromHalfFloat(out[a]) - low); }
  }
  const t = new T.DataTexture(out, n * 3, M.frames, T.RGBAFormat, T.HalfFloatType); t.needsUpdate = true; return { pose: t, leg, rows: out, hands: [id('finger3-1.R'), id('finger3-1.L')].map(b => [b, J[b]]), n };
}
export async function loadPeople(touch) {
  const base = new URL('people/', import.meta.url), get = f => fetch(new URL(f, base)).then(r => r.json()), [meta, M, bin] = await Promise.all([get('people.json'), get('motion.json'), unpack(new URL('people.bin.json', base))]);
  const raw = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a.buffer; }; M.Q = Float32Array.from(new Int16Array(raw(M.q)), v => v / 32767); M.P = new Float32Array(raw(M.root));
  M.clips.forEach((c, i) => { clips[i] = c; (kinds[c.kind] ||= []).push(i); });
  await Promise.all(meta.people.map(async (p, i) => {
    const img = await createImageBitmap(await fetch(new URL(i + '.webp', base)).then(r => r.blob()), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(touch ? { resizeWidth: 1024, resizeHeight: 1024, resizeQuality: 'high' } : {}) });
    const map = new T.Texture(img); map.flipY = false; map.needsUpdate = true; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; const { pose, leg, rows, hands, n } = rig(p, M);
    const small = new OffscreenCanvas(32, 32).getContext('2d', { willReadFrequently: true }); small.drawImage(img, img.width / 2, img.height / 2, img.width / 2, img.height / 2, 0, 0, 32, 32); let lum = 0; const wear = { kurta: 1, mkurta: .5, saree: 2 }[p.wear] || 0; if (wear) { small.clearRect(0, 0, 32, 32); small.drawImage(img, 8 * img.width / 2048, img.height * (8 / 2048), img.width * .22, img.height * .1, 0, 0, 32, 32); } const px = small.getImageData(0, 0, 32, 32).data; for (let q = 0; q < px.length; q += 4) lum += (.25 * (px[q] / 255) ** 2.2 + .6 * (px[q + 1] / 255) ** 2.2 + .15 * (px[q + 2] / 255) ** 2.2) / 1024;
    const mat = patch(new T.MeshStandardMaterial({ map, roughness: .72, alphaTest: .3, alphaToCoverage: true, side: T.DoubleSide, userData: { neck: V(...p.joints[5]), cloth: new T.Vector4(Math.max(.02, lum), HEM[i], wear, 1) } }), pose), normal = patch(new T.MeshNormalMaterial({ side: T.DoubleSide }), pose), depth = patch(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map, alphaTest: .42, userData: { neck: mat.userData.neck } }), pose, 1); normal.userData.neck = mat.userData.neck;
    // the near body also carries the face shifts
    const near = [mat, normal, depth].map((m, k) => { const q = m.clone(); q.defines = { ...q.defines, FACE: 1 }; if (!k && !touch) { q.bumpMap = map; q.bumpScale = .7; } q.userData = m.userData; return patch(q, pose, k === 2); });
    const geos = p.lods.map(l => { const g = new T.BufferGeometry(), at = (A, o, c, sz, nm) => new T.BufferAttribute(new A(bin, o, l.v * c), sz ?? c, nm); g.setAttribute('position', at(Int16Array, l.pos, 4, 4, true)); g.setAttribute('normal', at(Int8Array, l.nor, 4, 4, true)); g.setAttribute('uv', at(Uint16Array, l.uv, 2, 2, true)); g.setAttribute('aBone', at(Uint8Array, l.bone, 4, 4, false)); g.setAttribute('aWt', at(Uint8Array, l.wt, 4, 4, true)); l.mood?.forEach((o, k) => g.setAttribute(['aBlink', 'aTalk', 'aSmile'][k], at(Int8Array, o, 4, 4, true))); g.setIndex(new T.BufferAttribute(new Uint16Array(bin, l.idx, l.i), 1)); return g; });
    cast[i] = { ...p, near, mat, normal, depth, geos, leg, rows, hands, bones: n };
  }));
}
/** instanced copies of one figure */
export function troupe(i, lod, max) {
  const c = cast[i], g = c.geos[lod].clone(), pose = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3); g.setAttribute('aPose', pose); pose.setUsage(T.DynamicDrawUsage); const dye = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); g.setAttribute('aTint', dye); dye.setUsage(T.DynamicDrawUsage);
  const face = lod ? null : new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); if (face) { g.setAttribute('aFace', face); face.setUsage(T.DynamicDrawUsage); } const M3 = lod ? [c.mat, c.normal, c.depth] : c.near;
  const m = new T.InstancedMesh(g, M3[0], max); m.customDepthMaterial = M3[2]; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.userData.noAO = true;
  m.twin = new T.InstancedMesh(g, M3[1], 1); m.twin.instanceMatrix = m.instanceMatrix; m.twin.frustumCulled = false;
  m.put = (k, mtx, a, b, w, d, f) => { if (face) face.array.set(f || PLAIN, k * 4); dye.array.set(d || PLAIN, k * 4); m.setMatrixAt(k, mtx); pose.array[k * 3] = a; pose.array[k * 3 + 1] = b; pose.array[k * 3 + 2] = w; }; m.done = n => { m.count = m.twin.count = n; m.visible = m.twin.visible = n > 0; dye.needsUpdate = true; if (face) face.needsUpdate = true; m.instanceMatrix.needsUpdate = true; pose.needsUpdate = true; }; return m;
}
const BROLLY = ['#17181c', '#17181c', '#1f2f52', '#7a1f2b', '#2f6b52', '#c43a5c', '#d8a531'], FADE = .38, HEM = [.09, .02, .02, .02, .02, .02, 9, .02, .02, .02, .02, .02, .02, .02, .02], PLAIN = [0, 0, 0, 0], DYES = ['#2f5d8a', '#7a1f2b', '#e9e4d6', '#3f6b4a', '#c98a2e', '#a9c4da', '#5a3a6a', '#d98a7a', '#1f2a3a', '#b8b0a0', '#8a4a2a', '#4a7f8a', '#f2efe8', '#6b6f3a'], BRIGHT = ['#a83a5c', '#c98233', '#1f7a6a', '#6a4474', '#f0c8d2', '#2a5fa8', '#d9d2a0', '#b3342a', '#f4efe2', '#3f8a4a', '#e26a4a', '#5ab0b8'], rgb = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
/** one person. c clip, t place in the clip 0..1, from/mix the pose being left */
class Actor {
  constructor(m, kind, i, tag, owner, seed) { Object.assign(this, { m, i, tag, owner, d: 0, mix: 0, from: 0, t: seed * .618 % 1, seed, rate: .9 + (seed * .37 % 1) * .2 }); const L = kinds[kind]; this.kind = kind; this.c = L[seed % L.length]; const f = i > 8 && i < 14, h = seed * 7919 % 100; if (i !== 6 && h > 22) this.dye = [...rgb((f ? BRIGHT : DYES)[seed * 31 % (f ? BRIGHT : DYES).length]), !f && h > 78 ? 2 : h > 66 ? 3 : 1]; }
  play(kind, which) { if (kind === this.kind && which === undefined) return; const L = kinds[kind]; this.from = this.frame(); this.mix = FADE; this.kind = kind; this.c = L[(which ?? this.seed) % L.length]; if (kind !== 'walk' && kind !== 'run') this.t = 0; }
  frame() { const c = clips[this.c]; return c.at + Math.floor(this.t * c.n) % c.n; }
  /** where a hand is now, in the scene (0 right, 1 left) */
  hand(k = 0, out = V()) {
    const q = cast[this.i], c = clips[this.c], [b, j] = q.hands[k], f = this.t * c.n, lo = Math.floor(f) % c.n, w = f - Math.floor(f), h = T.DataUtils.fromHalfFloat, p = [0, 0, 0];
    for (const [fr, g] of [[lo, 1 - w], [(lo + 1) % c.n, w]]) { const a = ((c.at + fr) * q.bones + b) * 12; for (let r = 0; r < 3; r++) { const o = a + r * 4; p[r] += g * (h(q.rows[o]) * j.x + h(q.rows[o + 1]) * j.y + h(q.rows[o + 2]) * j.z + h(q.rows[o + 3])); } }
    return out.set(...p).applyMatrix4(this.m);
  }
  /** metres walked per full step cycle, for feet that do not slide */
  get stride() { return clips[this.c].step * cast[this.i].leg; }
}
// Everyone on foot, seated or behind a counter is one entry here. Each frame the nearest get the detailed body, the rest the light one.
export const folk = {
  all: [], sets: null, held: {}, ghost: new T.Scene(),
  /** things people carry: name, geometry, which hand, how far below it, tilt */
  carryable(scene, name, geo, mat, hand = 0, drop = 0, tilt = 0, max = 60) { const m = new T.InstancedMesh(geo, mat, max); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = true; m.count = 0; this.held[name] = { m, hand, drop, tilt, max, n: 0 }; scene.add(m); return m; }, near: 18, count: 0,
  add(m, kind, i, tag, owner) { const e = new Actor(m, kind, i, tag, owner, this.count++); this.all.push(e); return e; },
  drop(owner) { this.all = this.all.filter(e => e.owner !== owner); },
  init(scene, touch) { this.near = touch ? 7 : 18; this.sets = cast.map((_, i) => [troupe(i, 0, 26), troupe(i, 1, 90)]); for (const s of this.sets) { s[1].castShadow = !touch; scene.add(...s); this.ghost.add(s[0].twin, s[1].twin); } },
  /** blinking, speaking, smiling, and turning the head to whoever comes near. watch: a point to look at, say: seconds left to speak */
  watch: null, now: 0,
  mood(e, dt, C) {
    const f = e.face ||= [0, 0, 0, 0], T0 = this.now + e.seed * 1.7, per = 2.6 + e.seed * .37 % 2.2, b = T0 % per, talk = e.say > 0 || e.kind === 'talk' || e.kind === 'chat'; f[0] = e.doll ? 0 : Math.max(0, 1 - Math.abs(b - .09) / .09);
    if (e.say > 0) e.say -= dt; const open = talk && (e.say > 0 || Math.sin(T0 * .6) > -.1) ? Math.abs(Math.sin(T0 * 7.1) * Math.sin(T0 * 3.3 + 1)) : 0; f[1] += (open * .5 - f[1]) * Math.min(1, dt * 16); const m = e.m.elements, w = e.look || this.watch || C, dx = w.x - m[12], dz = w.z - m[14], d = Math.hypot(dx, dz); let a = 0;
    if (!e.doll && !e.star && d < (e.look ? 30 : 4.2)) { a = Math.atan2(dx, dz) - Math.atan2(m[8], m[10]); a = Math.atan2(Math.sin(a), Math.cos(a)); a = Math.abs(a) > 1.9 ? 0 : Math.max(-1.05, Math.min(1.05, a)); } f[3] += (a - f[3]) * Math.min(1, dt * 5); const g = e.glad ?? (a && e.seed % 3 ? .75 : e.seed % 5 * .12); f[2] += (g - f[2]) * Math.min(1, dt * 4);
  },
  tick(dt, cam, tag, far = 170) { this.now += dt; const cut = tag === 'city' ? screened(cam.position) : () => false;
    for (const k in this.held) this.held[k].n = 0; const X = new T.Matrix4(), Hp = V(), Hc = new T.Color();
    const hold = e => { const r0 = e.walker?.r, brolly = this.rain && r0 && e.kind === 'walk' && e.seed % 4 && !(r0 > 162.5 && r0 < 169) && !(r0 > 292 && r0 < 298.5) && tag === 'city', h = this.held[brolly ? 'umbrella' : e.holds || (e.kind === 'phone' || e.kind === 'snap' ? 'phone' : '')]; if (!h || h.n >= h.max || e.mix > .1) return; e.hand(h.hand, Hp); const q = e.m.elements, ry = Math.atan2(q[8], q[10]); X.makeRotationFromEuler(new T.Euler(brolly ? .1 : e.kind === 'snap' ? 0 : h.tilt, ry, brolly ? -.16 : 0, 'YXZ')).setPosition(Hp.x, Hp.y - h.drop, Hp.z); h.m.setMatrixAt(h.n, X); if (brolly) h.m.setColorAt(h.n, Hc.set(BROLLY[e.seed % BROLLY.length])); else if (e.tone) h.m.setColorAt(h.n, Hc.set(e.tone)); else if (h.m.instanceColor) h.m.setColorAt(h.n, Hc.set('#fff')); h.n++; };
    const C = cam.position, look = cam.getWorldDirection(V()), close = [], rest = [], n = this.sets.map(() => [0, 0]);
    for (const e of this.all) { if (e.tag !== tag || e.hide) continue; const c = clips[e.c]; if (!e.led) e.t = (e.t + dt * e.rate / c.sec) % 1; if (e.mix > 0) e.mix -= dt; const a = e.m.elements, x = a[12] - C.x, y = a[13] + 1 - C.y, z = a[14] - C.z, d = e.d = Math.hypot(x, y, z); if (d > far || cut(x + C.x, z + C.z, d) || d > 12 && x * look.x + y * look.y + z * look.z < d * .2) continue; (d < 24 || e.star ? close : rest).push(e); }
    for (const e of close) this.mood(e, dt, C); close.sort((a, b) => a.d - b.d); const put = (e, l) => { const k = n[e.i][l]; if (k >= (l ? 90 : 26)) return; n[e.i][l]++; const c = clips[e.c], f = e.t * c.n, lo = Math.floor(f) % c.n; e.mix > 0 ? this.sets[e.i][l].put(k, e.m, e.from, c.at + lo, 1 - (x => x * x * (3 - 2 * x))(e.mix / FADE), e.dye, e.face) : this.sets[e.i][l].put(k, e.m, c.at + lo, c.at + (lo + 1) % c.n, l && e.d > 40 ? 0 : f - Math.floor(f), e.dye, e.face); };
    close.forEach((e, k) => { put(e, k < this.near ? 0 : 1); hold(e); }); for (const k in this.held) { const h = this.held[k]; h.m.count = h.n; h.m.visible = h.n > 0; h.m.instanceMatrix.needsUpdate = true; if (h.m.instanceColor) h.m.instanceColor.needsUpdate = true; } for (const e of rest) put(e, 1); this.sets.forEach((s, i) => { s[0].done(n[i][0]); s[1].done(n[i][1]); });
  }
};

/** the figures seated, seen from eight sides, in one picture: what vehicles show behind their glass. Rows 0-5 drive, the rest ride along */
export const SITTERS = 14;
export function portraits(gl, touch) {
  const w = touch ? 64 : 128, h = w * 1.25, W = w * 8, H = h * SITTERS, rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: touch ? 0 : 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), sc = new T.Scene(), cam = new T.OrthographicCamera(-.42, .42, 1.05, 0, .1, 10), clear = gl.getClearColor(new T.Color()), alpha = gl.getClearAlpha(), was = night.value, auto = gl.autoClear;
  sc.add(new T.HemisphereLight('#f2f5f8', '#8d8072', 2.1)); const key = new T.DirectionalLight('#fff4e2', 1.3); sc.add(key, key.target); night.value = 0; gl.setClearColor(0, 0); gl.autoClear = false; gl.setRenderTarget(rt); gl.clear();
  const who = [0, 3, 1, 5, 7, 2, 9, 4, 10, 8, 11, 13, 6, 12], M = new T.Matrix4();
  who.forEach((i, row) => { const t = troupe(i, 0, 1), kind = kinds[row < 6 ? 'ride' : row % 2 ? 'chat' : 'sit'], c = clips[kind[0]], f = c.at + (row * 13) % c.n, hip = row < 6 ? .62 : .585; t.castShadow = t.receiveShadow = false; t.put(0, M, f, f, 0, [...rgb((i > 8 && i < 14 ? BRIGHT : DYES)[(row * 5 + 2) % 12]), 1], [0, 0, .25, 0]); t.done(1); sc.add(t);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; cam.position.set(Math.sin(a) * 4, hip - .06, Math.cos(a) * 4); cam.lookAt(0, hip - .06, 0); key.position.set(Math.sin(a + .7) * 3, 4, Math.cos(a + .7) * 3); rt.viewport.set(k * w, row * h, w, h); rt.scissor.set(k * w, row * h, w, h); rt.scissorTest = true; gl.setRenderTarget(rt); gl.render(sc, cam); } sc.remove(t); t.geometry.dispose(); });
  rt.viewport.set(0, 0, W, H); rt.scissorTest = false; gl.setRenderTarget(null); gl.setClearColor(clear, alpha); gl.autoClear = auto; night.value = was; return rt.texture;
}
