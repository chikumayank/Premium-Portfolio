import { T, D, V, unpack } from './kit.js';
// People: MakeHuman (CC0) bodies moved by recorded human motion (CMU Motion Capture Database).
// Every clip is worked out once per figure into a matrix texture, so hundreds can move in a few draw calls.
export const cast = [], clips = [], kinds = {};
const SKIN = `
  attribute vec4 aBone, aWt; attribute vec3 aPose; uniform sampler2D uPose;
  mat4 boneAt(float b, float f){ int x = int(b) * 3, r = int(f + .5); vec4 a = texelFetch(uPose, ivec2(x, r), 0), c = texelFetch(uPose, ivec2(x + 1, r), 0), d = texelFetch(uPose, ivec2(x + 2, r), 0); return mat4(a.x, c.x, d.x, 0., a.y, c.y, d.y, 0., a.z, c.z, d.z, 0., a.w, c.w, d.w, 1.); }
  mat4 poseAt(float f){ return boneAt(aBone.x, f) * aWt.x + boneAt(aBone.y, f) * aWt.y + boneAt(aBone.z, f) * aWt.z + boneAt(aBone.w, f) * aWt.w; }
  mat4 bodyPose(){ mat4 a = poseAt(aPose.x); return aPose.z < .01 ? a : a * (1. - aPose.z) + poseAt(aPose.y) * aPose.z; }
`;
const patch = (m, tex, depth) => { m.onBeforeCompile = s => { s.uniforms.uPose = { value: tex }; s.vertexShader = SKIN + s.vertexShader.replace('#include <beginnormal_vertex>', 'mat4 body = bodyPose(); vec3 objectNormal = mat3(body) * normal;').replace('#include <begin_vertex>', `${depth ? 'mat4 body = bodyPose();' : ''} vec3 transformed = (body * vec4(position * 2.5, 1.)).xyz;`);
  // light passing the rim of skin and cloth keeps bodies from looking like plastic
  if (!depth) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float rim = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.); outgoingLight += diffuseColor.rgb * rim * .16; }\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'people3' + !!depth; return m; };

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
  const t = new T.DataTexture(out, n * 3, M.frames, T.RGBAFormat, T.HalfFloatType); t.needsUpdate = true; return { pose: t, leg };
}
export async function loadPeople(touch) {
  const base = new URL('people/', import.meta.url), get = f => fetch(new URL(f, base)).then(r => r.json()), [meta, M, bin] = await Promise.all([get('people.json'), get('motion.json'), unpack(new URL('people.bin.json', base))]);
  const raw = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a.buffer; }; M.Q = Float32Array.from(new Int16Array(raw(M.q)), v => v / 32767); M.P = new Float32Array(raw(M.root));
  M.clips.forEach((c, i) => { clips[i] = c; (kinds[c.kind] ||= []).push(i); });
  await Promise.all(meta.people.map(async (p, i) => {
    const img = await createImageBitmap(await fetch(new URL(i + '.webp', base)).then(r => r.blob()), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(touch ? { resizeWidth: 1024, resizeHeight: 1024, resizeQuality: 'high' } : {}) });
    const map = new T.Texture(img); map.flipY = false; map.needsUpdate = true; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; const { pose, leg } = rig(p, M);
    const mat = patch(new T.MeshStandardMaterial({ map, roughness: .72, alphaTest: .3, alphaToCoverage: true, side: T.DoubleSide }), pose), depth = patch(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map, alphaTest: .42 }), pose, 1);
    const geos = p.lods.map(l => { const g = new T.BufferGeometry(), at = (A, o, c, sz, nm) => new T.BufferAttribute(new A(bin, o, l.v * c), sz ?? c, nm); g.setAttribute('position', at(Int16Array, l.pos, 4, 4, true)); g.setAttribute('normal', at(Int8Array, l.nor, 4, 4, true)); g.setAttribute('uv', at(Uint16Array, l.uv, 2, 2, true)); g.setAttribute('aBone', at(Uint8Array, l.bone, 4, 4, false)); g.setAttribute('aWt', at(Uint8Array, l.wt, 4, 4, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(bin, l.idx, l.i), 1)); return g; });
    cast[i] = { ...p, mat, depth, geos, leg };
  }));
}
/** instanced copies of one figure */
export function troupe(i, lod, max) {
  const c = cast[i], g = c.geos[lod].clone(), pose = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3); g.setAttribute('aPose', pose); pose.setUsage(T.DynamicDrawUsage);
  const m = new T.InstancedMesh(g, c.mat, max); m.customDepthMaterial = c.depth; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.userData.noAO = true;
  m.put = (k, mtx, a, b, w) => { m.setMatrixAt(k, mtx); pose.array[k * 3] = a; pose.array[k * 3 + 1] = b; pose.array[k * 3 + 2] = w; }; m.done = n => { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; pose.needsUpdate = true; }; return m;
}
const FADE = .38;
/** one person. c clip, t place in the clip 0..1, from/mix the pose being left */
class Actor {
  constructor(m, kind, i, tag, owner, seed) { Object.assign(this, { m, i, tag, owner, d: 0, mix: 0, from: 0, t: seed * .618 % 1, seed, rate: .9 + (seed * .37 % 1) * .2 }); const L = kinds[kind]; this.kind = kind; this.c = L[seed % L.length]; }
  play(kind, which) { if (kind === this.kind && which === undefined) return; const L = kinds[kind]; this.from = this.frame(); this.mix = FADE; this.kind = kind; this.c = L[(which ?? this.seed) % L.length]; if (kind !== 'walk' && kind !== 'run') this.t = 0; }
  frame() { const c = clips[this.c]; return c.at + Math.floor(this.t * c.n) % c.n; }
  /** metres walked per full step cycle, for feet that do not slide */
  get stride() { return clips[this.c].step * cast[this.i].leg; }
}
// Everyone on foot, seated or behind a counter is one entry here. Each frame the nearest get the detailed body, the rest the light one.
export const folk = {
  all: [], sets: null, near: 26, count: 0,
  add(m, kind, i, tag, owner) { const e = new Actor(m, kind, i, tag, owner, this.count++); this.all.push(e); return e; },
  drop(owner) { this.all = this.all.filter(e => e.owner !== owner); },
  init(scene, touch) { this.near = touch ? 9 : 26; this.sets = cast.map((_, i) => [troupe(i, 0, 26), troupe(i, 1, 90)]); for (const s of this.sets) { s[1].castShadow = !touch; scene.add(...s); } },
  tick(dt, cam, tag, far = 170) {
    const C = cam.position, look = cam.getWorldDirection(V()), close = [], rest = [], n = this.sets.map(() => [0, 0]);
    for (const e of this.all) { if (e.tag !== tag || e.hide) continue; const c = clips[e.c]; if (!e.led) e.t = (e.t + dt * e.rate / c.sec) % 1; if (e.mix > 0) e.mix -= dt; const a = e.m.elements, x = a[12] - C.x, y = a[13] + 1 - C.y, z = a[14] - C.z, d = e.d = Math.hypot(x, y, z); if (d > far || d > 12 && x * look.x + y * look.y + z * look.z < d * .2) continue; (d < 24 || e.star ? close : rest).push(e); }
    close.sort((a, b) => a.d - b.d); const put = (e, l) => { const k = n[e.i][l]; if (k >= (l ? 90 : 26)) return; n[e.i][l]++; const c = clips[e.c], f = e.t * c.n, lo = Math.floor(f) % c.n; e.mix > 0 ? this.sets[e.i][l].put(k, e.m, e.from, c.at + lo, 1 - (x => x * x * (3 - 2 * x))(e.mix / FADE)) : this.sets[e.i][l].put(k, e.m, c.at + lo, c.at + (lo + 1) % c.n, l && e.d > 40 ? 0 : f - Math.floor(f)); };
    close.forEach((e, k) => put(e, k < this.near ? 0 : 1)); for (const e of rest) put(e, 1); this.sets.forEach((s, i) => { s[0].done(n[i][0]); s[1].done(n[i][1]); });
  }
};
