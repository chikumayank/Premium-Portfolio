// Forest: photogrammetry-grade trees baked to 8-view colour+normal sprites, streamed in cells.
import * as THREE from 'three';
import { HALF, clamp, patch, rng, tex, U, noise } from './core.js';
const HT = [20.5, 17.6, 1, 1];
const VERT = `attribute vec3 iP; attribute vec4 iA; uniform float uTm; varying vec2 vTu; varying vec3 vR,vF; varying float vT,vH;
vec4 sprite(vec3 to,out vec3 rt,out vec3 up){ to=normalize(to); float y=atan(to.x,to.z); vec3 f=normalize(vec3(to.x,0.,to.z)+1e-4); rt=vec3(cos(y),0.,-sin(y));
 up=normalize(mix(vec3(0.,1.,0.),cross(to,rt),.55*abs(to.y))); float v=floor(mod((y-iA.y)/.785398+.5+16.,8.));
 vTu=vec2((v+clamp(position.x+.5,.004,.996))/8.,(iA.z+1.-clamp(position.y,.004,.996))/4.); vR=rt; vF=f; vT=iA.w; vH=position.y;
 float s=iA.x; vec3 p=iP+rt*position.x*s+up*position.y*s; p.xz+=sin(uTm*1.3+iP.x*.05+iP.z*.07+position.y*2.)*position.y*position.y*s*.012; return vec4(p,1.); }`;
export class Trees {
  async load() { [this.c, this.n] = await Promise.all([tex('tree_c.webp', { srgb: true, repeat: false }), tex('tree_n.webp', { repeat: false })]); }
  constructor(T) { this.T = T; this.cells = new Map(); }
  build(scene, q) {
    this.q = q; this.g = new THREE.Group(); scene.add(this.g); const ex = { tC: { value: this.c }, tN: { value: this.n }, uTm: U.uTime };
    this.quad = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0);
    this.mat = patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, alphaTest: .38, alphaToCoverage: true, roughness: .8, envMapIntensity: 1.25 }), s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', 'vec3 sr,su; vec3 transformed=sprite(cameraPosition-iP,sr,su).xyz;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tC,tN; varying vec2 vTu; varying vec3 vR,vF; varying float vT,vH;')
        .replace('#include <map_fragment>', `vec4 tc=texture2D(tC,vTu); float ds=length(vWP-cameraPosition); diffuseColor.a=clamp(tc.a*(1.+ds*.0016),0.,1.);
         vec3 gr=tc.rgb*mix(vec3(1.,1.5,.95),vec3(1.3,1.5,.78),vT*vT)*(.8+vT*.4)*mix(1.,.72,step(tc.r*1.35,tc.g)); diffuseColor.rgb=gr;
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.85,.9),uSnow*smoothstep(1100.,1500.,vWP.y)*smoothstep(.1,.9,vH)*.5*smoothstep(.01,.07,tc.g)); diffuseColor.rgb*=mix(1.,.7,uWet);`)
        .replace('#include <normal_fragment_begin>', `vec3 tn=texture2D(tN,vTu).xyz*2.-1.; tn=normalize(tn+vec3(0.,.35,.15)); vec3 normal=normalize(mat3(viewMatrix)*(vR*tn.x+vec3(0.,1.,0.)*tn.y+vF*tn.z)); vec3 nonPerturbedNormal=normal;`)
        .replace('#include <normal_fragment_maps>', '').replace('#include <opaque_fragment>','float bk=pow(max(dot(normalize(cameraPosition-vWP),-uSun),0.),2.); outgoingLight+=diffuseColor.rgb*uSunCol*(.05+.32*bk)*sunShade(vWP)*smoothstep(.0,.2,uSun.y+.1);\n#include <opaque_fragment>');
    }, ex);
    this.dep = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, alphaTest: .4 }), s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSun;\n' + VERT).replace('#include <begin_vertex>', 'vec3 sr,su; vec3 transformed=sprite(uSun,sr,su).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tC; varying vec2 vTu;').replace('#include <map_fragment>', 'diffuseColor.a=texture2D(tC,vTu).a;');
    }, ex);
  }
  forest(x, z) { const T = this.T, nd = T.m(x, z, 0), r = T.m(x, z, 0, T.sat), g = T.m(x, z, 1, T.sat), b = T.m(x, z, 2, T.sat), l = (r + g + b) / 3; return clamp((nd - .42) * 2.4) * clamp((.53 - l) * 5) * clamp((g - r) * 9 + .55) * (1 - clamp(T.m(x, z, 1) * 3)); }
  cell(cx, cz, size, far) {
    const r = rng(cx * 7349 + cz * 9151 + size), T = this.T, P = [], A = [], n = Math.round((far ? 900 : 860) * this.q), x0 = cx * size, z0 = cz * size; let lo = 1e9, hi = 0;
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * size, z = z0 + r() * size, a = r(), b = r(), c = r(), d = r(); if (Math.abs(x) > HALF - 30 || Math.abs(z) > HALF - 30) continue;
      const cl = noise(x / 42, z / 42), f = this.forest(x, z) * (.45 + cl); const pn = !far && T.path(x, z); const shrub = !far && a > f && b < (pn && pn[0] < 12 ? .95 : .55) && T.m(x, z, 0) > .28 && T.m(x, z, 1) < .25; if (a > f && !shrub) continue;
      const rv = T.path(x, z, T.riv); if (rv && rv[0] < 3) continue; const p = T.path(x, z); if (p && p[0] < (shrub ? 1.6 : 4.2)) continue; if (T.pads.some(p => Math.hypot(x - p.x, z - p.z) < p.r + (p.clear || 3))) continue; if (this.avoid?.(x, z)) continue;
      const y = far ? T.base(x, z) : T.height(x, z), sl = Math.hypot(T.base(x + 6, z) - T.base(x - 6, z), T.base(x, z + 6) - T.base(x, z - 6)) / 12; if (sl > 1.45) continue;
      const pine = b < clamp((y - 850) / 500, .12, .85), sp = shrub ? (c < .5 ? 2 : 3) : pine ? (c < .5 ? 0 : 1) : (c < .7 ? 2 : 3); let s = shrub ? 1.6 + d * 2 : pine ? 13 + d * 11 : 8 + d * 6.5; if (far) s *= 1.25;
      P.push(x, y - s * .02 - (shrub ? .1 : .2), z); A.push(s, c * 6.28, sp, d); lo = Math.min(lo, y); hi = Math.max(hi, y + s);
    }
    if (!P.length) return { m: null };
    const g = new THREE.InstancedBufferGeometry(); g.index = this.quad.index; g.attributes.position = this.quad.attributes.position; g.attributes.normal = this.quad.attributes.normal; g.attributes.uv = this.quad.attributes.uv;
    g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(P), 3)); g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.instanceCount = P.length / 3;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x0 + size / 2, (lo + hi) / 2, z0 + size / 2), Math.hypot(size * .75, (hi - lo) / 2 + 10));
    const m = new THREE.Mesh(g, this.mat); m.customDepthMaterial = this.dep; m.castShadow = !far; m.receiveShadow = !far; m.matrixAutoUpdate = false; this.g.add(m); return { m };
  }
  update(c, ms = 5) {
    const t0 = performance.now(), want = []; this.tk = (this.tk || 0) + 1;
    const ring = (size, r0, r1, far) => { const k = Math.ceil(r1 / size), ax = Math.floor(c.x / size), az = Math.floor(c.z / size); for (let i = -k; i <= k; i++)for (let j = -k; j <= k; j++) { const cx = ax + i, cz = az + j, d = Math.hypot((cx + .5) * size - c.x, (cz + .5) * size - c.z); if (d < r1 && d >= r0 && Math.abs((cx + .5) * size) < HALF && Math.abs((cz + .5) * size) < HALF) want.push([d, cx, cz, size, far]); } };
    const R = this.q < .6 ? 800 : 1150; ring(192, 0, R, false); ring(768, R - 250, this.q < .6 ? 3200 : 5200, true); want.sort((a, b) => a[0] - b[0]); let left = 0;
    for (const [d, cx, cz, s, far] of want) { const k = s + ':' + cx + ':' + cz; let o = this.cells.get(k); if (!o) { if (performance.now() - t0 > ms) { left++; continue; } this.cells.set(k, o = this.cell(cx, cz, s, far)); } o.t = this.tk; if (o.m) o.m.visible = true; }
    for (const [k, o] of this.cells) if (o.t !== this.tk) { if (o.m) o.m.visible = false; if (this.tk - o.t > 400 || this.cells.size > 700) { o.m?.geometry.dispose(); if (o.m) this.g.remove(o.m); this.cells.delete(k); } }
    return left;
  }
}

// Grass clumps around the walker
export class Grass {
  constructor(T, scene, q) {
    this.T = T; this.cells = new Map(); this.g = new THREE.Group(); scene.add(this.g); this.q = q; const r = rng(31), P = [], N = [], H = [], I = [];
    for (let b = 0; b < 16; b++) { const a = r() * 6.28, d = r() * .22, x = Math.cos(a) * d, z = Math.sin(a) * d, h = .22 + r() * .34, l = .05 + r() * .2, t = r() * 6.28, w = .007 + r() * .006, c = Math.cos(t), s = Math.sin(t), o = P.length / 3; for (let k = 0; k <= 3; k++) { const u = k / 3, W = w * (1 - u * .9); for (const e of [-1, 1]) { P.push(x + c * l * u * u - s * W * e, h * u * (1 - u * .12), z + s * l * u * u + c * W * e); N.push(c * .3, .9, s * .3); H.push(u); } if (k) { const j = o + k * 2; I.push(j - 2, j - 1, j, j, j - 1, j + 1); } } }
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(H, 1)); g.setIndex(I);
    this.mat = patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .75 }), s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aH; uniform float uTm; varying float vH;').replace('#include <begin_vertex>', 'vec3 transformed=position; vH=aH; vec3 ip=instanceMatrix[3].xyz; transformed.xz+=sin(uTm*2.1+ip.x*.7+ip.z*.5)*.05*aH*aH; transformed*=1.-smoothstep(38.,54.,length(ip-cameraPosition));'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(.35,1.25,vH); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.85,.9),uSnow*.7*smoothstep(1100.,1500.,vWP.y));').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'); }, { uTm: U.uTime });
  }
  update(c, ms = 2) {
    const T = this.T, Z = 14, t0 = performance.now(), ax = Math.floor(c.x / Z), az = Math.floor(c.z / Z), t = this.t = (this.t || 0) + 1, on = c.y - T.base(c.x, c.z) < 45; this.g.visible = on; if (!on) return;
    for (let i = -4; i <= 4; i++)for (let j = -4; j <= 4; j++) { const X = ax + i, Y = az + j, k = X + ':' + Y; let o = this.cells.get(k); if (!o) { if (performance.now() - t0 > ms) continue; this.cells.set(k, o = this.cell(X, Y, Z)); } o.t = t; if (o.m) o.m.visible = true; }
    for (const [k, o] of this.cells) if (t - o.t > 2) { if (o.m) o.m.visible = false; if (t - o.t > 300) { if (o.m) { this.g.remove(o.m); o.m.dispose(); } this.cells.delete(k); } }
  }
  cell(X, Y, Z) {
    const r = rng(X * 311 + Y * 977), T = this.T, L = [], C = [], O = new THREE.Object3D(), c = new THREE.Color(); for (let i = 0; i < 520 * this.q; i++) { const x = (X + r()) * Z, z = (Y + r()) * Z, a = r(), b = r(); if (a > clamp((T.m(x, z, 0) - .15) * 2.2) * (.3 + noise(x / 4, z / 4) * 1.2)) continue; const p = T.path(x, z); if (p && p[0] < .75) continue; if (T.avoidRoad(x, z) || T.pads.some(p => Math.hypot(x - p.x, z - p.z) < p.r)) continue; const y = T.height(x, z); if (Math.hypot(T.base(x + 5, z) - T.base(x - 5, z), T.base(x, z + 5) - T.base(x, z - 5)) > 14) continue; O.position.set(x, y - .03, z); O.rotation.set(0, b * 6.3, 0); O.scale.setScalar(.7 + b * .9); O.updateMatrix(); L.push(O.matrix.clone()); const d = noise(x / 9 + 50, z / 9); c.setRGB(.10 + d * .16, .15 + d * .08, .035 + d * .03); C.push(c.clone()); }
    this.n = (this.n || 0) + L.length; if (!L.length) return { m: null }; const m = new THREE.InstancedMesh(this.geo, this.mat, L.length); L.forEach((x, i) => { m.setMatrixAt(i, x); m.setColorAt(i, C[i]); }); m.receiveShadow = true; m.computeBoundingSphere(); this.g.add(m); return { m };
  }
}
