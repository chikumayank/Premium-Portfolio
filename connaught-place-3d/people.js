import { T, D, V } from './kit.js';
// People: MakeHuman (CC0) bodies with baked poses. Each figure has two detail levels; poses live in a small
// matrix texture, so hundreds can walk in a handful of draw calls. Frames: 0-23 walk, 24-31 idle, 32 chair, 33 on grass, 34 counter, 35 phone.
export const POSE = { walk: 0, idle: 24, chair: 32, grass: 33, counter: 34, phone: 35 };
export const cast = [];
const SKIN = `
  attribute vec4 aBone, aWt; attribute vec2 aPose; uniform sampler2D uPose; uniform float uRows;
  mat4 boneAt(float b, float f){ vec3 y = vec3(0., 1., 2.); int x = int(b) * 3, r = int(f); vec4 a = texelFetch(uPose, ivec2(x, r), 0), c = texelFetch(uPose, ivec2(x + 1, r), 0), d = texelFetch(uPose, ivec2(x + 2, r), 0); return mat4(a.x, c.x, d.x, 0., a.y, c.y, d.y, 0., a.z, c.z, d.z, 0., a.w, c.w, d.w, 1.); }
  mat4 poseAt(float f){ return boneAt(aBone.x, f) * aWt.x + boneAt(aBone.y, f) * aWt.y + boneAt(aBone.z, f) * aWt.z + boneAt(aBone.w, f) * aWt.w; }
  mat4 bodyPose(){ float f = aPose.x, lo, hi, k = fract(f); if (f < 24.) { lo = floor(f); hi = mod(lo + 1., 24.); } else if (f < 32.) { lo = floor(f); hi = lo + 1. > 31. ? 24. : lo + 1.; } else return poseAt(floor(f + .5)); return poseAt(lo) * (1. - k) + poseAt(hi) * k; }
`;
const patch = (m, tex, depth) => { m.onBeforeCompile = s => { s.uniforms.uPose = { value: tex }; s.vertexShader = SKIN + s.vertexShader.replace('#include <beginnormal_vertex>', 'mat4 body = bodyPose(); vec3 objectNormal = mat3(body) * normal;').replace('#include <begin_vertex>', `${depth ? 'mat4 body = bodyPose();' : ''} vec3 transformed = (body * vec4(position * 2.5, 1.)).xyz;`); }; m.customProgramCacheKey = () => 'people' + !!depth; return m; };

export async function loadPeople() {
  const base = new URL('people/', import.meta.url), [meta, bin] = await Promise.all([fetch(new URL('people.json', base)).then(r => r.json()), fetch(new URL('people.bin', base)).then(r => r.arrayBuffer())]);
  await Promise.all(meta.people.map(async (p, i) => {
    const map = await new T.TextureLoader().loadAsync(new URL(i + '.webp', base).href); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
    const n = meta.bones * 3, src = new Uint16Array(bin, p.pose, n * 4 * meta.frames), pose = new T.DataTexture(src, n, meta.frames, T.RGBAFormat, T.HalfFloatType); pose.needsUpdate = true;
    const mat = patch(new T.MeshStandardMaterial({ map, roughness: .78, alphaTest: .42, side: T.DoubleSide }), pose), depth = patch(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map, alphaTest: .42 }), pose, 1);
    const geos = p.lods.map(l => { const g = new T.BufferGeometry(), at = (A, o, c, sz, nm) => new T.BufferAttribute(new A(bin, o, l.v * c), sz ?? c, nm); g.setAttribute('position', at(Int16Array, l.pos, 4, 4, true)); g.setAttribute('normal', at(Int8Array, l.nor, 4, 4, true)); g.setAttribute('uv', at(Uint16Array, l.uv, 2, 2, true)); g.setAttribute('aBone', at(Uint8Array, l.bone, 4, 4, false)); g.setAttribute('aWt', at(Uint8Array, l.wt, 4, 4, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(bin, l.idx, l.i), 1)); return g; });
    cast[i] = { ...p, mat, depth, geos };
  }));
}
/** instanced copies of one figure; put(i, matrix, frame) then done(count) */
export function troupe(i, lod, max) {
  const c = cast[i], g = c.geos[lod].clone(), pose = new T.InstancedBufferAttribute(new Float32Array(max * 2), 2); g.setAttribute('aPose', pose); pose.setUsage(T.DynamicDrawUsage);
  const m = new T.InstancedMesh(g, c.mat, max); m.customDepthMaterial = c.depth; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.userData.noAO = true;
  m.put = (k, mtx, frame) => { m.setMatrixAt(k, mtx); pose.array[k * 2] = frame; }; m.done = n => { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; pose.needsUpdate = true; }; return m;
}

// Everyone on foot, seated or behind a counter is one entry here. Each frame the nearest get the detailed body, the rest the light one.
// frame -1 means standing and breathing.
export const folk = {
  all: [], sets: null, near: 26,
  add(m, f, i, tag, owner) { const e = { m, f, i, tag, owner, ph: (this.all.length * 2.7) % 8, d: 0 }; this.all.push(e); return e; },
  drop(owner) { this.all = this.all.filter(e => e.owner !== owner); },
  init(scene, touch) { this.near = touch ? 9 : 26; this.sets = cast.map((_, i) => [troupe(i, 0, 26), troupe(i, 1, 90)]); for (const s of this.sets) { s[1].castShadow = !touch; scene.add(...s); } },
  tick(t, cam, tag, far = 170) {
    const C = cam.position, look = cam.getWorldDirection(V()), close = [], rest = [], n = this.sets.map(() => [0, 0]);
    for (const e of this.all) { if (e.tag !== tag) continue; const a = e.m.elements, x = a[12] - C.x, y = a[13] + 1 - C.y, z = a[14] - C.z, d = e.d = Math.hypot(x, y, z); if (d > far || d > 12 && x * look.x + y * look.y + z * look.z < d * .2) continue; (d < 24 ? close : rest).push(e); }
    close.sort((a, b) => a.d - b.d); const put = (e, l) => { const k = n[e.i][l]; if (k >= (l ? 90 : 26)) return; n[e.i][l]++; this.sets[e.i][l].put(k, e.m, e.f < 0 ? 24 + (t * 1.1 + e.ph) % 8 : e.f); };
    close.forEach((e, k) => put(e, k < this.near ? 0 : 1)); for (const e of rest) put(e, 1); this.sets.forEach((s, i) => { s[0].done(n[i][0]); s[1].done(n[i][1]); });
  }
};
