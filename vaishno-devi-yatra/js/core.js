// Shared state: uniforms, aerial-perspective fog, terrain sun-shadow, loaders, noise.
import * as THREE from 'three';
export const HALF = 6144;
export const U = {
  uTime: { value: 0 }, uSun: { value: new THREE.Vector3(.4, .6, .5) }, uSunCol: { value: new THREE.Color(1, .9, .7) },
  uFogCol: { value: new THREE.Color(.6, .7, .8) }, uFog: { value: new THREE.Vector4(.00005, .0011, 700, .5) },
  uNight: { value: 0 }, uSnow: { value: 0 }, uWet: { value: 0 }, uCloud: { value: .4 },
  uShade: { value: null }, uNoise: { value: null },
};
const C = THREE.ShaderChunk;
C.fog_pars_vertex = `#ifdef USE_FOG
varying vec3 vWP;
#endif`;
C.fog_vertex = `#ifdef USE_FOG
vWP = cameraPosition + transpose(mat3(viewMatrix)) * mvPosition.xyz;
#endif`;
C.fog_pars_fragment = `#ifdef USE_FOG
varying vec3 vWP;
uniform vec3 uSun,uSunCol,uFogCol; uniform vec4 uFog; uniform float uTime,uNight,uSnow,uWet,uCloud;
uniform sampler2D uShade,uNoise;
float sunShade(vec3 p){
  if(uFog.w<0.) return 1.;
  vec2 uv=(p.xz+${HALF}.)/${2 * HALF}.;
  float s=1.; if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.) s=texture2D(uShade,uv).r;
  vec2 c=(p.xz+uSun.xz/max(uSun.y,.15)*(3400.-p.y))*.00011+uTime*.0006;
  float n=texture2D(uNoise,c).r*.65+texture2D(uNoise,c*3.1).g*.35;
  return s*mix(1.,.35,smoothstep(.62-uCloud*.35,.8-uCloud*.3,n)*(1.-uNight));
}
vec3 aerial(vec3 col,vec3 p){
  vec3 V=p-cameraPosition; float d=length(V); vec3 v=V/max(d,1e-3);
  float t=uFog.y*V.y, I=exp(-uFog.y*(cameraPosition.y-uFog.z))*(abs(t)>1e-3?(1.-exp(-t))/t:1.);
  vec3 e=exp(-uFog.x*d*I*vec3(.8,1.,1.25));
  float mu=max(dot(v,uSun),0.);
  return col*e+(uFogCol+uSunCol*(pow(mu,6.)*.12+pow(mu,40.)*.2)*abs(uFog.w))*(1.-e);
}
#endif`;
C.fog_fragment = `#ifdef USE_FOG
gl_FragColor.rgb = aerial(gl_FragColor.rgb, vWP);
#endif`;
C.lights_fragment_begin = C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',
  `getDirectionalLightInfo( directionalLight, directLight );
  #ifdef USE_FOG
  directLight.color *= sunShade(vWP);
  #endif`);
THREE.Material.prototype.onBeforeCompile = function (s) { Object.assign(s.uniforms, U); };
// patch a material while keeping the shared uniforms
let pid = 0;
export function patch(mat, fn, extra = {}) {
  const id = 'p' + pid++;
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U, extra); fn(s); };
  mat.customProgramCacheKey = () => id;
  return mat;
}
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// value noise
const R = new Float32Array(65536); { const r = rng(7); for (let i = 0; i < 65536; i++) R[i] = r(); }
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  const a = (j & 255) << 8, b = (j + 1 & 255) << 8, k = i & 255, l = i + 1 & 255;
  return (R[a | k] * (1 - f) + R[a | l] * f) * (1 - g) + (R[b | k] * (1 - f) + R[b | l] * f) * g;
}
const base = new URL('../assets/', import.meta.url).href;
export const progress = { done: 0, total: 1, cb: () => { } };
const step = p => { progress.total++; return p.then(v => { progress.done++; progress.cb(); return v; }); };
const img = n => step(fetch(base + n).then(r => { if (!r.ok) throw Error(n + ' ' + r.status); return r.blob(); }).then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })));
export const json = n => step(fetch(base + n).then(r => r.json()));
export async function tex(n, { srgb = false, repeat = true, aniso = 8, scale = 1 } = {}) {
  let b = await img(n); if (scale < 1) b = await createImageBitmap(b, { resizeWidth: b.width * scale, resizeHeight: b.height * scale, resizeQuality: 'high', colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); const t = new THREE.Texture(b); t.flipY = false;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso; t.needsUpdate = true; return t;
}
export async function pixels(n, size) {
  const b = await img(n), c = document.createElement('canvas'); c.width = c.height = size || b.width;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0, c.width, c.height);
  return { d: x.getImageData(0, 0, c.width, c.height).data, n: c.width };
}
export function noiseTexture() {
  const n = 256, d = new Uint8Array(n * n * 4);
  const per = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const q = (a, b) => R[((b % p + s * 37) & 255) << 8 | ((a % p + s * 91) & 255)]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) {
    let a = .5, s = 0, w = 0; for (let o = 0; o < 5; o++) { const p = (c < 2 ? 6 : 12) << o; s += a * per(i / n * p, j / n * p, p, c * 5 + o); w += a; a *= .52; }
    d[(j * n + i) * 4 + c] = s / w * 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
