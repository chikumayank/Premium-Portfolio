// Instanced, GPU-skinned people and animals (Microsoft Rocketbox, MIT) with motion-capture clips.
import * as THREE from 'three';
import { U, json, tex, patch, rng, clamp } from './core.js';
const dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++)u[i] = b.charCodeAt(i); return new T(u.buffer); };
export const PATKA = 1, CHUNRI = 2, PACK = 4, BANDANA = 8, PHONE = 16;
export const WOMEN = ['f03', 'f07', 'f08', 'f09', 'f14'], MEN = ['m05', 'm07', 'm08', 'm10', 'm13', 'm15', 'm17'];
const VS = `attribute vec4 aJ,aW; attribute float aT; attribute vec4 iA,iB; uniform sampler2D tB; uniform float uTm; varying vec2 vU; varying float vT; flat varying vec4 vI; varying vec3 vO;
mat4 bone(float b,float f){ int x=int(b+.5)*3,y=int(f); return mat4(texelFetch(tB,ivec2(x,y),0),texelFetch(tB,ivec2(x+1,y),0),texelFetch(tB,ivec2(x+2,y),0),vec4(0.,0.,0.,1.)); }
mat4 skin(float f){ return bone(aJ.x,f)*aW.x+bone(aJ.y,f)*aW.y+bone(aJ.z,f)*aW.z+bone(aJ.w,f)*aW.w; }
void pose(out vec3 p,out vec3 n,vec3 nn){ float t=fract(uTm*iA.z+iA.w)*iA.y,k=floor(t),fr=t-k; mat4 m=skin(iA.x+k)*(1.-fr)+skin(iA.x+mod(k+1.,iA.y))*fr; vec4 q=vec4(position,1.); p=(q*m).xyz; n=(vec4(nn,0.)*m).xyz;
 int part=int(aT+.5),fl=int(iB.z+.5); if(part>0&&((fl>>(part==4?3:part==5?4:part-1))&1)==0) p=vec3(0.,-60.,0.); if(part==1&&((fl>>3)&1)==1) p=vec3(0.,-60.,0.); }`;
export class Crowd {
  constructor(nm) { this.nm = nm; }
  async load() { this.d = await json('crowd.json'); const t = this.t = {}; await Promise.all(Object.keys(this.d).map(async k => { const hu = this.d[k].groups['1']; t[k] = await Promise.all([tex(`p_${k}.webp`, { srgb: true, repeat: false }), hu && this.nm ? tex(`p_${k}_n.webp`, { repeat: false }) : null]); })); }
  build(scene, hq) {
    this.g = new THREE.Group(); scene.add(this.g); this.T = {}; this.hq = hq;
    for (const [id, d] of Object.entries(this.d)) {
      const P = dec(d.P, Int16Array), F = dec(d.F, Int16Array), n = d.n, p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++)p[i] = P[i] / 8192; const f = new Float32Array(F.length); for (let i = 0; i < f.length; i++)f[i] = F[i] / 8192;
      const tb = new THREE.DataTexture(f, d.nb * 3, d.nf, THREE.RGBAFormat, THREE.FloatType); tb.needsUpdate = true; const human = !!d.groups['1'];
      const at = { position: new THREE.BufferAttribute(p, 3), normal: new THREE.BufferAttribute(dec(d.N, Int8Array), 3, true), uv: new THREE.BufferAttribute(dec(d.U, Uint16Array), 2, true), aJ: new THREE.BufferAttribute(dec(d.J, Uint8Array), 4), aW: new THREE.BufferAttribute(dec(d.W, Uint8Array), 4, true), aT: new THREE.BufferAttribute(dec(d.T, Uint8Array), 1) };
      const [c, nm] = this.t[id], ex = { tB: { value: tb }, tC: { value: c }, tNm: { value: nm }, uTm: U.uTime };
      const vs = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VS); };
      const mat = patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, alphaTest: .45, roughness: .78, envMapIntensity: .9 }), s => {
        vs(s); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 sp,objectNormal; pose(sp,objectNormal,normal); vU=uv; vT=aT; vI=iB; vO=position;').replace('#include <begin_vertex>', 'vec3 transformed=sp;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
          uniform sampler2D tC,tNm; varying vec2 vU; varying float vT; flat varying vec4 vI; varying vec3 vO; float gR,gM; vec3 gE;
          vec3 hue(vec3 c,float a){ const vec3 k=vec3(.57735); float s=sin(a),q=cos(a); return c*q+cross(k,c)*s+k*dot(k,c)*(1.-q); }
          vec3 pal(float s){ return s<.34?vec3(.62,.012,.022):s<.5?vec3(.78,.16,.012):s<.62?vec3(.82,.42,.03):s<.74?vec3(.62,.03,.2):s<.84?vec3(.05,.24,.12):s<.92?vec3(.28,.05,.3):vec3(.7,.03,.05); }`)
          .replace('#include <map_fragment>', `gR=.8; gM=0.; gE=vec3(0.); int part=int(vT+.5); float sd=vI.y; vec3 c;
          if(part==0){ vec4 t=texture2D(tC,vU); diffuseColor.a=t.a; c=t.rgb; ${human ? `
            bool bd=vU.x<.5&&vU.y<.5,hd=vU.x>=.5&&vU.y<.5; float mk=0.; if(bd) mk=texture2D(tC,vec2(.5+vU.x*.5,.5+vU.y*.5)).r; if(hd) mk=texture2D(tC,vec2(.75+(vU.x-.5)*.5,.5+vU.y*.5)).r;
            vec3 tone=mix(vec3(.80,.66,.55),vec3(.42,.27,.19),vI.x); c=mix(c,c*tone,mk); gR=mix(.82,.52,mk);
            if(bd&&mk<.5){ float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),sa=(mx-mn)/max(mx,.01); float w=smoothstep(.06,.42,sa)*smoothstep(-.03,.03,c.r-c.b)*step(.5,vO.y); c=max(hue(c,(sd-.5)*2.1*w*(1.-mk)),0.)*mix(.72,1.2,fract(sd*7.31)); }` : 'c*=mix(vec3(1.),vec3(.1,.095,.09),vI.x);'} }
          else if(part==2){ c=pal(fract(sd*3.77)); vec2 q=vec2(vU.x*1.5,vU.y*1.4); float e=min(min(vU.x,1.-vU.x)*1.5,min(vU.y+1.,1.-vU.y)*1.3); float b=smoothstep(.028,.024,e)*(.6+.4*step(.5,fract((q.x+q.y)*40.))); vec2 g=fract(q*15.+vec2(0.,.5*step(.5,fract(q.x*7.5))))-.5; b=max(b,smoothstep(.085,.05,length(g))*.75*step(.3,fract(sd*13.))); c*=.86+.28*texture2D(uNoise,q*1.3).g; c=mix(c,vec3(.75,.47,.12),b); gM=b*.7; gR=mix(.68,.35,b); }
          else if(part==1||part==4){ c=fract(sd*5.1)<.75?vec3(.62,.012,.02):vec3(.8,.2,.015); float u=vU.x*4.,y=part==1?vU.y:vU.y*4.5-.1; float tx=step(.3,y)*step(y,.72)*step(.28,abs(fract(u)-.5)+.22)*step(.35,texture2D(uNoise,vec2(u*1.9,y*.35)).a); float ln=smoothstep(.06,.03,abs(y-.74))*step(.12,fract(u))*step(fract(u),.88); float gd=max(tx*step(abs(fract(u)-.5),.36),ln); gd=max(gd,smoothstep(.1,.05,min(abs(y-.03),abs(y-.97)))); c=mix(c,vec3(.85,.6,.15),gd); gR=.6; }
          else if(part==3){ float h=fract(sd*9.7); c=h<.4?vec3(.018,.02,.026):h<.55?vec3(.03,.06,.14):h<.7?vec3(.13,.02,.025):h<.85?vec3(.05,.075,.05):vec3(.16,.16,.17); float s=min(abs(vU.y-.32),abs(vU.y-.78)); c*=mix(.45,1.,smoothstep(.0,.012,s)); c+=smoothstep(.006,.0,abs(vU.y-.335))*.15; gR=.62; }
          else { c=vec3(.01); float sc=step(.05,vU.x)*step(vU.x,.95)*step(.06,vU.y)*step(vU.y,.94); gE=sc*mix(vec3(.25,.5,.75),vec3(.9,.8,.6),step(.5,fract(vU.x*6.+sd)))*.35; gR=.15; }
          diffuseColor.rgb=c*mix(1.,.75,uWet);`)
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(gR,gR*.6,uWet);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gM;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE+diffuseColor.rgb*vec3(1.,.78,.52)*uNight*.11;')
          .replace('#include <normal_fragment_maps>', nm && hq ? `if(vT<.5){ vec3 mn=texture2D(tNm,vU).xyz*2.-1.; vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(vU),s1=dFdy(vU); vec3 S=q0*s1.y-q1*s0.y,Tt=q1*s0.x-q0*s1.x; float l=inversesqrt(max(dot(S,S),dot(Tt,Tt))+1e-20); normal=normalize(S*l*mn.x+Tt*l*mn.y*-1.+normal*mn.z); }` : '');
      }, ex);
      const dep = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), s => { vs(s); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 sp,sn; pose(sp,sn,vec3(0.,1.,0.)); vec3 transformed=sp;'); }, ex);
      const L = d.I.map((I, l) => { const cap = l ? 90 : 26, g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(dec(I, Uint16Array), 1)); const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', a); g.setAttribute('iB', b); const m = new THREE.InstancedMesh(g, mat, cap); m.customDepthMaterial = dep; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; this.g.add(m); return { m, a, b, cap }; });
      this.T[id] = { L, d };
    }
    this.O = new THREE.Object3D();
  }
  begin(cam) { this.cam = cam.position; this.f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); for (const k in this.T) for (const l of this.T[k].L) l.n = 0; this.seen = []; }
  // one draw request: type, position, heading, clip, look
  put(id, x, y, z, ry, o) {
    const c = this.cam, dx = x - c.x, dy = y - c.y, dz = z - c.z, d = Math.hypot(dx, dy, dz); if (d > 260) return; if (d > 6 && dx * this.f.x + dy * this.f.y + dz * this.f.z < -d * .35 && d > 22) return;
    if (d < 16 && id.length < 4 && id !== 'dog' && id !== 'cow') this.seen.push([x, y + 1.72 * (o.sc || 1), z, d]); const t = this.T[id], l = t.L[d < (this.hq ? 24 : 11) && t.L[0].n < t.L[0].cap ? 0 : 1]; if (l.n >= l.cap) return; const i = l.n++, O = this.O, C = t.d.C[o.clip] || t.d.C.idle; O.position.set(x, y, z); O.rotation.set(o.rx || 0, ry, 0, 'YXZ'); O.scale.setScalar(o.sc || 1); O.updateMatrix(); O.matrix.toArray(l.m.instanceMatrix.array, i * 16); l.a.array.set([C[0], C[1], (o.rate || 1) / C[2], o.ph], i * 4); l.b.array.set([o.tone, o.sd, o.fl, 0], i * 4);
  }
  end() { for (const k in this.T) for (const l of this.T[k].L) { l.m.count = l.n; l.m.visible = l.n > 0; if (l.n) { l.m.instanceMatrix.needsUpdate = true; l.a.needsUpdate = l.b.needsUpdate = true; } } }
}
const r0 = rng(515); let wi = 0, mi = 0;
export function person(kind) { // a plausible 2026 yatri
  const r = r0, k = kind || (r() < .48 ? 'w' : r() < .9 ? 'm' : 'c'), w = k === 'w', id = w ? WOMEN[wi = (wi + 1 + (r() * 3 | 0)) % 5] : k === 'c' ? (r() < .5 ? 'cf' : 'cm') : k === 's' ? 'sec' : MEN[mi = (mi + 1 + (r() * 4 | 0)) % 7]; let fl = 0; const a = r();
  if (w) fl = a < .55 || id === 'f03' ? CHUNRI : a < .85 ? PATKA : 0; else if (k === 'm') fl = id === 'm15' ? BANDANA : a < .5 ? PATKA : a < .68 ? BANDANA : 0; else if (k === 'c') fl = a < .7 ? PATKA : 0; if (r() < .42 && k !== 'c' && k !== 's') fl |= PACK;
  return { id, k, fl, tone: .12 + r() * .8, sd: r(), ph: r(), sc: (w ? .93 : k === 'c' ? .8 + r() * .18 : .96) * (.96 + r() * .08) };
}
// Pilgrim flow: families and friends keeping left, riders on ponies, both directions.
export class Walkers {
  constructor(C, n) {
    this.C = C; this.g = []; this.pool = Array.from({ length: 320 }, () => person()); this.kids = Array.from({ length: 30 }, () => person('c')); const r = rng(2026); let c = 0; while (c < n) { const k = Math.min(1 + (r() * r() * 5.2 | 0), 5), d = r() < .6 ? 1 : -1, v = .82 + r() * .42, G = { u: r(), d, v, m: [], lane: r() }; for (let i = 0; i < k; i++) { G.m.push({ p: this.cast(i, v), ds: (i >> 1) * -1.05 + r() * .25, o: (i % 2) * .74 + r() * .1 }); } this.g.push(G); c += k; }
    this.h = Array.from({ length: Math.max(3, n / 16 | 0) }, (_, i) => ({ u: r(), d: r() < .6 ? 1 : -1, v: 1.25 + r() * .25, p: { ...person(r() < .5 ? 'm' : 'w'), clip: 'ride' }, l: { ...person('m'), clip: 'walk' }, ph: r() }));
  }
  cast(i, v) { const a = i === 2 && Math.random() < .6 ? this.kids : this.pool, p = a[Math.random() * a.length | 0]; return { ...p, clip: v < .98 ? 'stroll' : 'walk', ph: Math.random() }; }
  recast(g) { if (!g.m) { g.p = { ...this.pool[Math.random() * 320 | 0], clip: 'ride' }; return; } g.v = .8 + Math.random() * .46; g.lane = Math.random(); g.m.forEach((m, i) => { m.p = this.cast(i, g.v); m.o = (i % 2) * .74 + Math.random() * .16; m.ds = (i >> 1) * -1.1 + Math.random() * .45; m.q = null; }); }
  update(R, s0, dt, lat, cheer) {
    const W = 118, C = this.C, at = (s, o, d) => { const a = R.at(s); return [a.x - a.dz * o, a.y + .08, a.z + a.dx * o, Math.atan2(a.dx * d, a.dz * d)]; }, place = (g) => { if (g.s == null || g.R !== R || Math.abs(g.s - s0) > W * 1.7) { g.s = s0 + (Math.random() * 2 - 1) * W; g.R = R; this.recast(g); } g.s += g.v * g.d * dt; if (g.s > s0 + W) { g.s -= 2 * W; this.recast(g); } if (g.s < s0 - W) { g.s += 2 * W; this.recast(g); } };
    for (const g of this.g) { place(g); for (const m of g.m) { const s = g.s + m.ds * g.d; if (s < 1 || s > R.len - 3) continue; let o = -g.d * (.5 + g.lane * .75 + m.o); o = clamp(o, -2.15, 2.15); const q = Math.abs(s - s0); if (lat != null && q < 3.2) { const k = 1 - q / 3.2, e = o - lat; if (Math.abs(e) < .95) o = lat + (e < 0 ? -1 : 1) * Math.max(Math.abs(e), .95 * k); } o = m.q = m.q == null ? o : m.q + (o - m.q) * Math.min(1, dt * 3); const [x, y, z, ry] = at(s, o, g.d), c = m.p; C.put(c.id, x, y, z, ry, { ...c, rate: g.v / (c.clip === 'walk' ? 1.18 : .88) / c.sc * 1 }); } }
    for (const g of this.h) { place(g); if (g.s < 30 || g.s > R.len - 30) continue; const o = -g.d * .25, [x, y, z, ry] = at(g.s, o, g.d), b = at(g.s + g.d * .9, o, g.d), f = at(g.s - g.d * .9, o, g.d), pit = -Math.atan2(b[1] - f[1], 1.8); if (lat != null && Math.abs(g.s - s0) < 2.6) { continue; } C.put('horse', x, y, z, ry, { clip: 'walk', tone: 0, sd: 0, fl: 0, ph: g.ph, sc: .82, rx: pit, rate: g.v / 1.3 }); C.put(g.p.id, x - Math.sin(ry) * .08, y + .36 + Math.abs(Math.sin(U.uTime.value * 5)) * .015, z - Math.cos(ry) * .08, ry, g.p); const l = at(g.s + g.d * 1.15, o + .62 * g.d, g.d); C.put(g.l.id, l[0], l[1], l[2], l[3], g.l); }
  }
}
