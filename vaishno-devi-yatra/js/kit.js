// Materials and architectural building blocks.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { patch, tex, U, rng } from './core.js';
export const M = {};
// world-space triplanar PBR so masonry never stretches
function tri(d, n, sc, { tint = [1, 1, 1], desat = 0, rough = 1, glow = 0, gain = 1, ...o } = {}) {
  return patch(new THREE.MeshStandardMaterial({ roughness: .9, ...o }), s => {
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tD,tNn; vec3 gW; float gR;')
      .replace('#include <map_fragment>', `vec3 P=vWP*${sc.toFixed(4)}; gW=normalize(transpose(mat3(viewMatrix))*normalize(vNormal)); vec3 w=pow(abs(gW),vec3(6.)); w/=w.x+w.y+w.z;
      vec3 c=texture2D(tD,P.zy*vec2(1.,-1.)).rgb*w.x+texture2D(tD,P.xy*vec2(1.,-1.)).rgb*w.z+texture2D(tD,P.xz).rgb*w.y;
      vec3 a=texture2D(tNn,P.zy*vec2(1.,-1.)).xyz,b=texture2D(tNn,P.xy*vec2(1.,-1.)).xyz,e=texture2D(tNn,P.xz).xyz;
      vec2 na=a.xy*2.-1.,nb=b.xy*2.-1.,ne=e.xy*2.-1.; gR=(a.z*w.x+b.z*w.z+e.z*w.y)*${rough.toFixed(2)};
      gW=normalize(gW+vec3(0.,na.y,na.x)*w.x+vec3(nb.x,nb.y,0.)*w.z+vec3(ne.x,0.,-ne.y)*w.y);
      c=mix(c,vec3(dot(c,vec3(.333))),${desat.toFixed(2)})*vec3(${tint.map(v => v.toFixed(3))})*${gain.toFixed(2)};
      float gr=texture2D(uNoise,vWP.xz*.03+vWP.y*.05).r; diffuseColor.rgb*=c*(.82+gr*.36)*mix(1.,.7,uWet); gR=mix(gR,gR*.4,uWet*w.y);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gR,.04,1.);').replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=diffuseColor.rgb*uNight*vec3(1.,.76,.46)*${glow.toFixed(2)};`).replace('#include <normal_fragment_maps>', 'normal=normalize(mat3(viewMatrix)*gW);');
  }, { tD: { value: d }, tNn: { value: n } });
}
export async function materials() {
  const L = ['pave', 'wall', 'marble', 'cave', 'tin', 'river', 'cliff', 'way'], t = {};
  await Promise.all(L.map(async n => { const [d, k] = await Promise.all([tex(n + '_d.webp', { srgb: true }), tex(n + '_n.webp')]); t[n] = [d, k]; })); M.t = t;
  M.way = patch(new THREE.MeshStandardMaterial({ roughness: .85 }), s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tD,tNn; varying vec2 vQ; vec3 gT; float gR;').replace('#include <map_fragment>', `vec2 q=vQ*.46; float ed=smoothstep(2.18,2.2,abs(vQ.x)); q=mix(q,q.yx*1.35,ed); vec3 c=texture2D(tD,q).rgb; vec3 n=texture2D(tNn,q).xyz; gR=n.z; gT=vec3(n.xy*2.-1.,1.); float l=dot(c,vec3(.333)); float id=fract(sin(dot(floor(vec2(q.x*10.,q.y*10.)),vec2(12.9,78.2)))*43758.5); c=mix(vec3(l)*vec3(1.06,1.,.93),c,.35)*2.05*(.86+.28*id); c=mix(c,vec3(l)*vec3(2.9,1.05,.78),ed); float band=smoothstep(.02,.0,abs(fract(vQ.y/12.)-.5)-.014)*(1.-ed); c=mix(c,vec3(l)*vec3(2.7,1.1,.8),band); float g=texture2D(uNoise,vQ*.06).r,g2=texture2D(uNoise,vQ*.9).b; c*=mix(.72,1.12,smoothstep(.3,.66,g))*mix(.9,1.06,g2); float pd=uWet*smoothstep(.48,.58,texture2D(uNoise,vQ*.11).g); diffuseColor.rgb=c*mix(1.,.55,uWet); gR=mix(gR,mix(.45,.04,pd),uWet); gT.xy*=1.-pd;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', 'vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(vQ),s1=dFdy(vQ); vec3 S=normalize(q0*s1.y-q1*s0.y+1e-9),Tt=normalize(q1*s0.x-q0*s1.x+1e-9); normal=normalize(S*gT.x*.9+Tt*gT.y*.9+normal);'); }, { tD: { value: t.way[0] }, tNn: { value: t.way[1] } });
  M.pave = tri(...t.pave, .42, { desat: .45, gain: 1.9 }); M.asphalt = tri(...t.river, .3, { desat: .8, gain: .55 });
  M.wall = tri(...t.wall, .4, { desat: .4, gain: 2.1, tint: [1.05, 1, .92] }); M.marble = tri(...t.marble, .5, { desat: .72, gain: 1.55, rough: .6, glow: .3 });
  M.rock = tri(...t.cliff, .12, { desat: .5, gain: 1.15 }); M.red = tri(...t.pave, .4, { desat: 1, tint: [.95, .18, .1], gain: 1.6 });
  for (const [k, c] of Object.entries({ tinG: [.25, .62, .42], tinR: [1.1, .25, .16], tinB: [.4, .58, .86] })) M[k] = tri(...t.tin, .6, { desat: .9, tint: c, gain: 2.3, rough: .8, side: 2, metalness: .15 });
  const S = (o) => new THREE.MeshStandardMaterial(o);
  M.white = S({ color: '#e9e4d8', roughness: .72 }); M.cream = S({ color: '#e3cfa4', roughness: .8 }); M.sand = S({ color: '#c99a6b', roughness: .85 }); M.redP = S({ color: '#a51c16', roughness: .6 });
  M.gold = patch(S({ color: '#f0b040', metalness: 1, roughness: .24 }), s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(1.,.55,.12)*uNight*.14;'); }); M.silver = S({ color: '#dcdfe4', metalness: 1, roughness: .28 }); M.steel = S({ color: '#b9bec4', metalness: .9, roughness: .33 }); M.dark = S({ color: '#1b1d20', roughness: .5, metalness: .3 });
  M.glass = S({ color: '#10181f', roughness: .06, metalness: .55 }); M.tank = S({ color: '#121314', roughness: .55 }); M.yellow = S({ color: '#f2c111', roughness: .6 });
  M.mari = S({ color: '#f08a08', roughness: .8 }); M.leafy = S({ color: '#2c5a1c', roughness: .8 }); M.lamp = S({ color: '#fff', emissive: '#ffd59a', emissiveIntensity: 0 }); M.ballast = tri(...t.river, .5, { desat: .6, gain: .9 });
  M.flag = patch(new THREE.MeshStandardMaterial({ color: '#d0121b', side: 2, roughness: .8 }), s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', 'vec3 transformed=position; float fl=uv.x; transformed.z+=sin(uTime*5.+uv.x*7.+modelMatrix[3].x)*.22*fl; transformed.y+=sin(uTime*3.3+uv.x*5.)*.06*fl-fl*fl*.12;'); });
}
export class Kit { // collects geometry by material, then merges
  constructor() { this.b = {}; this.m = new THREE.Matrix4(); }
  add(mat, g, x = 0, y = 0, z = 0, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
    g = g.index ? g.toNonIndexed() : g.clone(); for (const k in g.attributes) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz)).premultiply(this.m)); (this.b[mat] ||= []).push(g); return this;
  }
  box(mat, w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { return this.add(mat, BOX, x, y, z, ry, w, h, d, rx, rz); } // base-origin box
  cyl(mat, r, h, x, y, z, r2 = r, n = 14) { return this.add(mat, new THREE.CylinderGeometry(r2, r, h, n), x, y + h / 2, z); }
  group(shadow = true) { const g = new THREE.Group(); for (const k in this.b) { const m = new THREE.Mesh(mergeGeometries(this.b[k]), M[k]); m.castShadow = shadow; m.receiveShadow = true; g.add(m); } return g; }
}
const BOX = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
export const lathe = (p, n = 24) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), n);
// North-Indian nagara shikhara with ratha offsets, ridges, amalaka and kalash
export function shikhara(k, mat, r, h, x, y, z) {
  const prof = []; const q = [[1, .42], [.92, .42], [.92, .62], [.78, .62], [.78, .78], [.62, .78], [.62, .92], [.42, .92], [.42, 1]], pts = [];
  for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2, c = Math.cos(a), n = Math.sin(a); const arr = [[1, -.42], [1, .42], ...q.slice(1)]; for (const [u, v] of arr) pts.push([u * c - v * n, u * n + v * c]); }
  const L = 44, P = [], I = [], n = pts.length; for (let j = 0; j <= L; j++) { const t = j / L, c = (1 - .78 * Math.pow(t, 1.9)) * (1 + (j % 3 == 0 ? .035 : 0)); for (const [u, v] of pts) { const s = THREE.MathUtils.lerp(1, .8, t); P.push(u * r * c, t * h, v * r * c); } }
  for (let j = 0; j < L; j++)for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const f = g.toNonIndexed(); f.computeVertexNormals(); f.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(f.attributes.position.count * 2), 2)); k.add(mat, f, x, y, z);
  k.cyl(mat, r * .2, h * .05, x, y + h, z); k.add(mat, lathe([[0, 0], [r * .2, 0], [r * .33, h * .035], [r * .2, h * .07], [0, h * .07]], 20), x, y + h * 1.04, z); kalash(k, r * .2, x, y + h * 1.11, z);
}
export const kalash = (k, r, x, y, z) => k.add('gold', lathe([[0, 0], [r * .5, 0], [r * .3, r * .25], [r, r * 1.1], [r * .85, r * 1.7], [r * .35, r * 2.05], [r * .55, r * 2.3], [r * .2, r * 2.6], [r * .12, r * 3.5], [0, r * 4]], 20), x, y, z);
export const dome = (k, mat, r, x, y, z) => { k.cyl(mat, r * 1.02, r * .22, x, y, z, r * 1.02, 28); k.add(mat, lathe([[r * .94, 0], [r * 1.04, r * .28], [r, r * .55], [r * .78, r * .95], [r * .42, r * 1.25], [r * .12, r * 1.42], [0, r * 1.45]], 32), x, y + r * .2, z); kalash(k, r * .16, x, y + r * 1.62, z); };
// wall with cusped arches
export function arches(k, mat, w, h, d, n, x, y, z, ry = 0, hf = .7) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath(); const b = w / n;
  for (let i = 0; i < n; i++) { const c = -w / 2 + b * (i + .5), a = b * .34, t = h * hf, o = new THREE.Path(); o.moveTo(c - a, .02); o.lineTo(c - a, t - a); for (let j = 1; j < 24; j++) { const q = Math.PI * (1 - j / 24), l = 1 - .09 * Math.abs(Math.sin(j / 24 * Math.PI * 5)); o.lineTo(c + Math.cos(q) * a * l, t - a + Math.sin(q) * a * 1.25 * l); } o.lineTo(c + a, t - a); o.lineTo(c + a, .02); o.closePath(); s.holes.push(o); }
  k.add(mat, new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), x, y, z, ry);
}
export function mandir(k, { w = 9, d = 9, h = 4.6, mat = 'marble', tower = 9, flag, domes = true, n = 3, x = 0, y = 0, z = 0 }) { // faces +z
  k.box('wall', w + 3, 6, d + 4, x, y - 5.4, z + .6); for (let i = 0; i < 3; i++) k.box('marble', w * .5, .2 * (3 - i), .36, x, y + .0, z + d / 2 + 2.7 + i * .36);
  const b = y + .6; k.box(mat, w * .72, h, d * .66, x, b, z - d * .12); arches(k, mat, w, h, .35, n, x, b, z + d / 2 - .35); arches(k, mat, d, h, .35, n, x + w / 2 - .35, b, z, Math.PI / 2); arches(k, mat, d, h, .35, n, x - w / 2, b, z, Math.PI / 2);
  k.box(mat, w + 1, .28, d + 1, x, b + h, z); k.box(mat, w + .3, .55, d + .3, x, b + h + .28, z); k.box('redP', w + .36, .16, d + .36, x, b + h + .42, z); k.box('gold', 2, 2.9, .1, x, b, z + d * .215);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const X = x + sx * (w / 2 - .6), Z = z + sz * (d / 2 - .6); if (domes) { for (const [p, q] of [[-.4, -.4], [.4, -.4], [.4, .4], [-.4, .4]]) k.cyl(mat, .07, 1, X + p, b + h + .8, Z + q); k.box(mat, 1.2, .12, 1.2, X, b + h + 1.8, Z); dome(k, mat, .55, X, b + h + 1.9, Z); } }
  if (tower) shikhara(k, mat, w * .27, tower, x, b + h + .8, z - d * .08); else dome(k, 'gold', w * .26, x, b + h + .8, z); return b + h + .8 + tower;
}
export function sign(lines, { w = 3, h = 1.1, bg = '#0c5a38', fg = '#fff', px = 512, font = 'Mukta' } = {}) {
  const c = document.createElement('canvas'); c.width = px; c.height = px * h / w; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = fg; x.lineWidth = px / 90; x.strokeRect(px / 50, px / 50, c.width - px / 25, c.height - px / 25); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  const sum = lines.reduce((a, l) => a + (l[1] || 1), 0), H = c.height * .84; let y = c.height * .08; for (const [t, s = 1, col] of lines) { const lh = H * s / sum; let f = lh * .68; x.font = `700 ${f}px ${font}, "Noto Sans Devanagari", sans-serif`; const m = x.measureText(t).width; if (m > c.width * .9) { f *= c.width * .9 / m; x.font = `700 ${f}px ${font}, "Noto Sans Devanagari", sans-serif`; } x.fillStyle = col || fg; x.fillText(t, c.width / 2, y + lh / 2); y += lh; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .5, emissiveMap: t, emissive: '#fff', emissiveIntensity: .02 })); signs.push(m.material); return m;
}
export const signs = [];
// instanced buildings with procedural facade
export class Blocks {
  constructor() { this.a = []; }
  add(x, y, z, w, h, d, ry, col, base = 0, style = 0) { this.a.push([x, y, z, w, h, d, ry, col, base, style]); }
  build() {
    const n = this.a.length, g = BOX.clone(), S = new Float32Array(n * 4), C = new Float32Array(n * 4), o = new THREE.Object3D(), c = new THREE.Color(), r = rng(3);
    const mat = patch(new THREE.MeshStandardMaterial({ roughness: .8 }), s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iS,iC; varying vec3 vRd; flat varying vec4 vC,vS; varying vec3 vL,vNl;').replace('#include <begin_vertex>', 'vec3 transformed=position; { mat3 im=mat3(instanceMatrix); vec3 ax=normalize(im[0]),az=normalize(im[2]); vec3 rw=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz-cameraPosition; vRd=vec3(dot(rw,ax),rw.y,dot(rw,az)); } vL=position*iS.xyz; vL.y-=iS.w; vNl=normal; vC=iC; vS=iS;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRd; flat varying vec4 vC,vS; varying vec3 vL,vNl; uniform sampler2D tW,tS; float gR,gG; vec3 room(vec2 f,vec2 sz,vec3 rd,float rn){ vec3 ro=vec3(f*sz,0.); vec3 d=vec3(rd.x,rd.y,-abs(rd.z)-1e-3); vec3 b=vec3(sz,-3.4); vec3 t=(mix(vec3(0.),b,vec3(step(0.,d.x),step(0.,d.y),1.))-ro)/d; float k=min(min(t.x,t.y),t.z); vec3 p=ro+d*k; vec3 wl=mix(vec3(.62,.55,.45),vec3(.42,.5,.52),step(.5,fract(rn*5.3))); wl=mix(wl,vec3(.6,.4,.34),step(.8,fract(rn*9.1))); vec3 c=wl; if(t.y<=t.x&&t.y<=t.z) c=d.y>0.?vec3(.8):vec3(.28,.2,.15); else if(t.z<=t.x){ vec2 q=p.xy/sz; c=wl*.92; c=mix(c,vec3(.25,.12,.06),step(.12,q.x)*step(q.x,.5)*step(q.y,.34)); c=mix(c,vec3(.7,.5,.2),step(.62,q.x)*step(q.x,.82)*step(.5,q.y)*step(q.y,.75)); } c*=mix(1.,.35,clamp(-p.z/3.6,0.,1.)); float cu=step(.45,fract(rn*3.1)); float cw=mix(.24,.38,fract(rn*17.)); float cx=min(f.x,1.-f.x); if(cu>.5&&cx<cw){ vec3 cc=mix(vec3(.5,.1,.1),mix(vec3(.55,.5,.4),vec3(.15,.25,.35),step(.5,fract(rn*11.))),step(.3,fract(rn*7.))); c=cc*(.7+.3*sin(f.x*90.)); } return c; } vec3 gE; float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`)
        .replace('#include <map_fragment>', `float sd=fract(vC.a),style=floor(vC.a); gE=vec3(0.); gR=.85; gG=0.; float ds=length(vWP-cameraPosition); float aa=clamp(ds*.0016,.008,.3);
        float gr=texture2D(uNoise,vWP.xz*.05+vWP.y*.09).r, fn=texture2D(uNoise,vec2((vL.x+vL.z)*.9,vL.y*.9)).b; vec3 col=vC.rgb*(.88+gr*.2)*(.95+fn*.1);
        vec3 wood=vec3(.30,.135,.06)*(.75+.5*texture2D(uNoise,vec2((vL.x+vL.z)*.25,vL.y*4.)).g), char_=vec3(.045,.05,.056), terra=vec3(.44,.15,.075); vec3 acc=sd<.34?wood:sd<.6?char_:sd<.82?terra:vec3(.2,.18,.155);
        if(abs(vNl.y)>.5){ vec2 tl=abs(fract(vL.xz/.6)-.5); col=mix(vec3(.36,.345,.32),vec3(.5,.48,.44),gr)*(1.-.18*smoothstep(.46,.49,max(tl.x,tl.y))*(1.-aa*3.)); vec2 e=vS.xz*.5-abs(vL.xz); if(min(e.x,e.y)<.25) col=vC.rgb*.95; }
        else { bool sx=abs(vNl.x)>.5; float u=sx?vL.z:vL.x, W=sx?vS.z:vS.x, v=vL.y; vec3 sT=texture2D(tS,vec2(u,v)*.42).rgb; float sl=clamp(dot(sT,vec3(.333))/.36,.6,1.35);
          if(v<0.){ col=texture2D(tW,vec2(u,v)*.4).rgb*vec3(2.5,2.15,1.7); if(style>1.5){ float bw=W/max(1.,floor(W/4.2)),x=(fract(u/bw+.5)-.5)*bw,y=mod(v,5.4),r=bw*.34; float k=y<2.4?abs(x)/r:length(vec2(x,(y-2.4)*.8))/r; float ins=1.-smoothstep(1.-aa,1.+aa,k); col=mix(col,vC.rgb*sl*.8,smoothstep(1.22,1.2,k)*(1.-ins)); col*=mix(1.,.34+.25*clamp(y*.15,0.,1.),ins); col=mix(col,vC.rgb*sl,smoothstep(5.12,5.16,y)); } }
          else { float bay=style<.5?3.7:style<1.5?3.3:2.9,fh=3.1,nb=max(1.,floor(W/bay)); vec2 q=vec2((u/W+.5)*nb,v/fh),id=floor(q),f=fract(q); float top=vS.y-vS.w-v; float rn=h2(id+floor(sd*71.)+(sx?9.:0.)+vNl.x*3.+vNl.z*5.);
            float gf=step(id.y,.5)*(1.-step(1.5,style)); vec2 lo,hi; float ah=0.; bool glass=true;
            if(gf>.5){ lo=vec2(.05,.02); hi=vec2(.95,.74); col=acc*1.1; }
            else if(style<.5){ lo=vec2(.03,.24); hi=vec2(.985,.965); vec2 pj=abs(fract(vec2(q.x*2.,f.y))-.5); col=mix(sd>.5?vC.rgb*.95:char_*1.6,acc,step(.72,h2(vec2(id.y,sd*9.)))); col*=1.-.35*smoothstep(.485,.497,pj.x)*(1.-aa*3.); gR=.38; if(f.x<.03||f.x>.985) col=vC.rgb; }
            else if(style<1.5){ lo=vec2(.12,.05); hi=vec2(.88,.83); float cb=floor(nb*fract(sd*5.7)); if(id.x==cb||(nb>4.&&id.x==nb-1.-cb)){ glass=f.y>.18&&f.y<.9; lo=vec2(.36,.18); hi=vec2(.64,.9); float sl2=abs(fract(v*5.5)-.5); col=sd<.82?acc*(1.-.45*smoothstep(.42,.48,sl2)*(1.-aa*3.)):texture2D(tW,vec2(u,v)*.5).rgb*2.6; } else { float sh=smoothstep(.9,.905,f.y); col=mix(col,acc,sh*.9); } }
            else { col=vC.rgb*sl*(.93+.12*gr); lo=style<2.5?vec2(.27,.17):vec2(.1,.03); hi=style<2.5?vec2(.73,.56):vec2(.9,.52); ah=style<2.5?.23:.3; }
            float hw=(hi.x-lo.x)*.5,cx=(hi.x+lo.x)*.5,dx=abs(f.x-cx)/hw; float ky=f.y>hi.y&&ah>0.?pow(dx,1.7)+pow((f.y-hi.y)/ah,1.35):max(dx,f.y>hi.y?1.+(f.y-hi.y)*9.:0.); ky=max(ky,f.y<lo.y?1.+(lo.y-f.y)*9.:0.); float win=1.-smoothstep(1.-aa*1.5,1.+aa*1.5,ky); float fr=(1.-smoothstep(1.12,1.14+aa,ky))*(1.-win);
            if(top<.95){ win=0.; fr=0.; if(style>1.5){ vec2 j=abs(fract(vec2(u*1.6,top*1.75))-.5); col=vC.rgb*sl*mix(1.,.45,(1.-smoothstep(.26,.3,j.x+j.y*.8))*step(.18,top)*step(top,.8)*(1.-aa*2.)); } else col=mix(vC.rgb,acc,step(top,.16)); }
            if(style>1.5){ col=mix(col,vC.rgb*sl*1.16,fr); float cn=smoothstep(.945,.95,f.y); col=mix(col,vec3(.36,.14,.07),cn*.8*step(.95,top)); float dt=step(.5,fract(u*3.2))*smoothstep(.915,.92,f.y)*(1.-cn)*(1.-aa*3.); col*=1.-.35*dt*step(.95,top); } else col=mix(col,style<.5?char_:vec3(.5,.49,.47),fr*.8);
            vec3 rdl=sx?vec3(-vRd.z*sign(vNl.x),vRd.y,vRd.x*sign(vNl.x)):vec3(vRd.x*sign(vNl.z),vRd.y,vRd.z*sign(vNl.z)); vec2 top2=vec2(hi.x,hi.y+ah),wf=clamp((f-lo)/(top2-lo),0.,1.); if(sx?vNl.x>0.:vNl.z<0.) wf.x=1.-wf.x; vec3 rm=ds<160.?room(wf,vec2(W/nb*(hi.x-lo.x),fh*(top2.y-lo.y)),normalize(rdl),rn):vec3(.24,.19,.14);
            float mu=style<.5?min(abs(f.x-.35),abs(f.x-.67)):abs(f.x-cx); float ml=(1.-smoothstep(.008,.012+aa*.3,mu))*(1.-aa*2.); vec3 gl=rm*mix(style<.5?.12:.22,.05,uNight); gl=mix(gl,style>1.5?vec3(.16,.07,.03):vec3(.03),ml); float jal=0.; if(style>1.5&&f.y<(style<2.5?.33:.27)){ vec2 j=abs(fract(vec2(u,v)*(style<2.5?6.:4.5))-.5); jal=1.-(1.-smoothstep(.2,.25,length(j)))*(1.-aa*2.); gl=mix(gl,vC.rgb*sl*1.02,jal); }
            col=mix(col,gl,win); float g=win*(1.-jal)*(1.-ml); gR=mix(gR,style<.5?.05:.12,g); gG=g*(style<.5?.72:.3); float on=step(.46,fract(rn*7.3))*uNight; gE+=g*on*rm*2.2*mix(vec3(1.,.72,.42),vec3(1.,.86,.66),step(.6,fract(rn*3.7)))*(.35+rn*.6); if(gf>.5) gE+=g*uNight*rm*2.5;
            if(style<1.5) gE+=acc*uNight*.1+uNight*vec3(1.,.62,.28)*smoothstep(.985,1.,f.y)*step(.62,sd)*.8; col*=mix(.8,1.,smoothstep(0.,.1,1.-f.y)); } }
        if(style>1.5&&abs(vNl.y)<.5) gE+=col*uNight*vec3(1.,.74,.44)*(.07+.34*exp(-mod(max(vL.y,0.),3.1)*1.1)*.5); diffuseColor.rgb=pow(col,vec3(1.1))*mix(1.,.75,uWet); `)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gG;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=gE*1.6;');
    }, { tW: { value: M.t.wall[0] }, tS: { value: M.t.marble[0] } });
    const cells = new Map(); this.a.forEach(b => { const k = Math.floor(b[0] / 600) + ':' + Math.floor(b[2] / 600); (cells.get(k) || cells.set(k, []).get(k)).push(b); }); const G = new THREE.Group();
    for (const l of cells.values()) {
      const m = new THREE.InstancedMesh(g.clone(), mat, l.length), S = new Float32Array(l.length * 4), C = new Float32Array(l.length * 4);
      l.forEach(([x, y, z, w, h, d, ry, col, base, style], i) => { o.position.set(x, y - base, z); o.rotation.y = ry; o.scale.set(w, h + base, d); o.updateMatrix(); m.setMatrixAt(i, o.matrix); S.set([w, h + base, d, base], i * 4); c.set(col); C.set([c.r, c.g, c.b, style + r() * .99], i * 4); });
      m.geometry.setAttribute('iS', new THREE.InstancedBufferAttribute(S, 4)); m.geometry.setAttribute('iC', new THREE.InstancedBufferAttribute(C, 4)); m.castShadow = m.receiveShadow = true; G.add(m);
    } return G;
  }
}
