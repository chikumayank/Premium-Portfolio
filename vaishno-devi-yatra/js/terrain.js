// Height field (Copernicus DEM + erosion detail + carved track) and streamed quadtree mesh.
import * as THREE from 'three';
import { HALF, clamp, lerp, ss, noise, patch, tex, pixels, U } from './core.js';
const N = 1025, ST = 12;
export class Terrain {
  async load() {
    const dec = (p) => { const o = new Float32Array(p.n * p.n); for (let i = 0; i < o.length; i++)o[i] = (p.d[i * 4] * 256 + p.d[i * 4 + 1]) / 16; return o; };
    const [h, f, m, sp, ...t] = await Promise.all([pixels('height.png'), pixels('far.png'), pixels('mask.webp', 1024), pixels('sat.webp', 1024), tex('sat.webp', { srgb: true, repeat: false }), tex('mask.webp', { repeat: false }),
      ...['ground', 'grass', 'cliff'].flatMap(n => [tex(n + '_d.webp', { srgb: true }), tex(n + '_n.webp')])]);
    this.h = dec(h); this.far = dec(f); this.mask = m; this.sat = sp; this.t = t; this.pads = []; this.seg = new Map(); this.riv = new Map();
  }
  base(x, z) { // cubic B-spline
    const u = clamp((x + HALF) / ST, 1, N - 3), v = clamp((z + HALF) / ST, 1, N - 3), i = u | 0, j = v | 0, f = u - i, g = v - j, h = this.h;
    const w = t => { const q = 1 - t; return [q * q * q / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (3 * q * q * q - 6 * q * q + 4) / 6, t * t * t / 6]; }, a = w(f), b = w(g); let s = 0;
    for (let k = 0; k < 4; k++) { const o = (j + k - 1) * N + i - 1; s += b[k] * (a[0] * h[o] + a[1] * h[o + 1] + a[2] * h[o + 2] + a[3] * h[o + 3]); } return s;
  }
  m(x, z, c, p = this.mask) { const n = p.n, i = clamp((x + HALF) / (2 * HALF) * n | 0, 0, n - 1), j = clamp((z + HALF) / (2 * HALF) * n | 0, 0, n - 1); return p.d[(j * n + i) * 4 + c] / 255; }
  addPath(pts, half, map = this.seg) { // pts [x,y,z]; spatial hash
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], r = half + 15;
      for (let cx = Math.floor((Math.min(a[0], b[0]) - r) / 32); cx <= (Math.max(a[0], b[0]) + r) / 32; cx++)for (let cz = Math.floor((Math.min(a[2], b[2]) - r) / 32); cz <= (Math.max(a[2], b[2]) + r) / 32; cz++) {
        const k = cx * 4096 + cz; let l = map.get(k); if (!l) map.set(k, l = []); l.push([a, b, half]);
      }
    }
  }
  path(x, z, map = this.seg) { // -> [distance beyond edge, height]
    const l = map.get(Math.floor(x / 32) * 4096 + Math.floor(z / 32)); if (!l) return null; let best = 1e9, sw = 0, sh = 0, lo = 1e9;
    for (const [a, b, hf] of l) {
      const dx = b[0] - a[0], dz = b[2] - a[2], t = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1)), d = Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t) - hf;
      const py = a[1] + (b[1] - a[1]) * t; if (d < 1.3 && py < lo) lo = py; if (d < best) best = d; const w = 1 / (Math.max(d, 0) + .4) ** 4; sw += w; sh += w * (a[1] + (b[1] - a[1]) * t);
    } return [best, sh / sw, lo];
  }
  height(x, z) {
    let h = this.base(x, z); const gx = (this.base(x + 8, z) - h) / 8, gz = (this.base(x, z + 8) - h) / 8, sl = Math.min(Math.hypot(gx, gz), 1.5);
    const r = (s, o) => 1 - Math.abs(noise(x / s + o, z / s - o) * 2 - 1), k = sl * sl;
    let d = k * ((r(46, 3) - .6) * 9 + (r(19, 9) - .6) * 4.2 + (r(8, 1) - .6) * 2.6 + (r(3.4, 5) - .6) * .9) + (.12 + sl * .5) * (noise(x / 3.1, z / 3.1) - .5) * 1.1;
    let fl = 1; for (const p of this.pads) { const q = ss(p.r + p.b, p.r, Math.hypot(x - p.x, z - p.z)); if (q > 0) { h = lerp(h, p.y, q); fl *= 1 - q; } }
    h += d * fl; const rv = this.path(x, z, this.riv); if (rv) h = lerp(h, Math.min(h, rv[1] - .5 + Math.max(rv[0], 0) * .32 + (noise(x / 2.2, z / 2.2) - .4) * .7), ss(14, 9, rv[0])); const p = this.path(x, z); if (p) { const w = ss(13, 1.2, p[0]); h = lerp(h, p[1] - .12 - .36 * ss(.9, -.2, p[0]), w); if (p[2] < 1e8) h = Math.min(h, p[2] - .12 - .36 * ss(.9, -.2, p[0])); }
    return h;
  }
  build(scene, seg) {
    this.scene = scene; this.S = seg; this.g = new THREE.Group(); scene.add(this.g);
    const S = seg, ix = [], W = S + 3; // one skirt ring
    for (let j = 0; j < W - 1; j++)for (let i = 0; i < W - 1; i++) { const a = j * W + i; ix.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
    this.ix = new THREE.BufferAttribute(new Uint16Array(ix), 1);
    // global normal map from the DEM
    const nd = new Uint8Array(N * N * 4), h = this.h; for (let j = 0; j < N; j++)for (let i = 0; i < N; i++) { const q = j * N + i, gx = (h[j * N + Math.min(i + 1, N - 1)] - h[j * N + Math.max(i - 1, 0)]) / 24, gz = (h[Math.min(j + 1, N - 1) * N + i] - h[Math.max(j - 1, 0) * N + i]) / 24, l = 127 / Math.hypot(gx, gz, 1); nd[q * 4] = 128 - gx * l; nd[q * 4 + 1] = 128 + l; nd[q * 4 + 2] = 128 - gz * l; nd[q * 4 + 3] = 255; }
    const nt = new THREE.DataTexture(nd, N, N); nt.magFilter = THREE.LinearFilter; nt.minFilter = THREE.LinearMipmapLinearFilter; nt.generateMipmaps = true; nt.anisotropy = 8; nt.needsUpdate = true;
    const [sat, mask, gd, gn, rd, rn, cd, cn] = this.t, v = value => ({ value });
    this.mat = patch(new THREE.MeshStandardMaterial({ roughness: .95, metalness: 0, envMapIntensity: .85 }), s => {
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tSat,tMask,tN,gd,gn,rd,rn,cd,cn; vec3 gW; float gR,gAO;
      vec3 un(vec2 x){ vec2 n=x*2.-1.; return vec3(n,sqrt(max(0.,1.-dot(n,n)))); }`)
        .replace('#include <map_fragment>', `
      vec3 P=vWP; float dist=length(P-cameraPosition); vec2 guv=(P.xz+${HALF}.)/${2 * HALF}.; vec2 nuv=(P.xz+${HALF + 6}.)/${N * ST}.;
      vec3 sat=texture2D(tSat,guv).rgb; vec3 mk=texture2D(tMask,guv).rgb; gAO=mix(.45,1.,mk.b*mk.b);
      vec3 wn=normalize(transpose(mat3(viewMatrix))*vNormal); vec3 gnm=normalize(texture2D(tN,nuv).xyz*2.-1.);
      float fr=smoothstep(350.,1500.,dist); gW=normalize(mix(wn,gnm,fr*.9));
      float k0=texture2D(uNoise,P.xz*.05).g; float nz=texture2D(uNoise,P.xz*.011).r; float steep=smoothstep(.80,.62,gW.y+(nz-.5)*.22); float green=smoothstep(.45,.78,mk.r+(nz-.5)*.35);
      float nr=1.-smoothstep(250.,1600.,dist);
      // real colour from Sentinel-2, real texture from scans
      float bare=1.-smoothstep(.35,.6,mk.r); vec3 alb=pow(sat,vec3(1.12))*1.25; alb=mix(alb,vec3(dot(alb,vec3(.33)))*vec3(1.08,1.,.88),bare*(1.-smoothstep(150.,900.,dist))*.8); float L=dot(alb,vec3(.3,.55,.15));
      alb=mix(alb,alb*vec3(.84,.92,.66),green*.85); alb=mix(alb,vec3(L)*vec3(.92,1.,.62),green*.45);
      float urb=smoothstep(.10,.38,mk.g)*smoothstep(.45,.7,gW.y)*step(600.,P.z)*(1.-smoothstep(300.,1500.,dist)); { vec3 cp=texture2D(gd,P.xz*.11).rgb; alb=mix(alb,vec3(dot(cp,vec3(.33)))*vec3(1.9,1.85,1.75)*(.7+.6*k0),urb*.85); }
      alb*=mix(1.,min(1.,.27/max(dot(alb,vec3(.33)),.01)),1.-smoothstep(300.,1400.,dist)); gR=.95; vec3 dn=vec3(0.,0.,1.);
      { float l=dot(alb,vec3(.33)); alb*=mix(1.,mix(l,.055,.6)/max(l,.004),green*.75); } float md=1.-smoothstep(1800.,5200.,dist); // canopy clumps and rock strata between the scan and the satellite pixel
      vec4 k1=texture2D(uNoise,P.xz*.0125),k2=texture2D(uNoise,P.xz*.041+k1.xy*.2); float can=smoothstep(.34,.66,k1.b*.45+k2.g*.55);
      float st=texture2D(uNoise,vec2((P.x+P.z)*.004,P.y*.03+k1.r*.35)).b*.6+texture2D(uNoise,vec2((P.x-P.z)*.02,P.y*.011)).g*.4; 
      alb*=mix(1.,mix(mix(.72,1.28,can),mix(.74,1.24,smoothstep(.34,.66,st*.5+k2.r*.5)),max(steep,(1.-green)*.45)),md);
      gW=normalize(gW+md*vec3(k2.r-.5,0.,k2.b-.5)*mix(.9,1.6,steep));
      if(nr>.001){
        vec2 a=P.xz*.23,b=P.xz*.031; float near=1.-smoothstep(25.,220.,dist);
        vec3 g1=texture2D(gd,a).rgb*mix(vec3(1.),texture2D(gd,b).rgb*6.5,.55),g2=texture2D(rd,a*.5).rgb*mix(vec3(1.),texture2D(rd,b).rgb*6.,.5)*vec3(.8,1.,.9);
        vec3 top=mix(g1,g2,green*.85); vec3 tn=mix(un(texture2D(gn,a).xy),un(texture2D(rn,a*.5).xy),green);
        vec3 w=abs(gW); w=pow(w,vec3(5.)); w/=w.x+w.y+w.z; vec2 cx=P.zy*.085,cz=P.xy*.085;
        vec3 c=texture2D(cd,cx).rgb*w.x+texture2D(cd,cz).rgb*w.z+texture2D(cd,P.xz*.085).rgb*w.y; c*=mix(vec3(1.),(texture2D(cd,cx*.13).rgb*w.x+texture2D(cd,cz*.13).rgb*(1.-w.x))*5.2,.6);
        c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.02,1.,.96),.55)*1.25;
        vec3 cnm=normalize(un(texture2D(cn,cx).xy)*w.x+un(texture2D(cn,cz).xy)*(w.z+w.y));
        vec3 tx=mix(top,c,steep); float tl=dot(tx,vec3(.3,.55,.15)); float avg=mix(mix(.10,.075,green),.125,steep);
        float d2=texture2D(gd,P.xz*.9).g*6.; float crv=texture2D(cd,P.zy*.31+P.xy*.2).g*5.; tl*=mix(1.,mix(d2,crv,steep),near*.6); tx*=mix(1.,mix(d2,crv,steep),near*.55); alb=mix(alb,mix(alb*clamp(pow(tl/avg,1.25),.18,2.6),tx*mix(.9,1.3,L*3.),near*mix(.62,.8,steep)),nr);
        dn=mix(vec3(0.,0.,1.),mix(tn,cnm,steep),nr*1.);
        vec3 T=normalize(vec3(gW.y,-gW.x,0.)+1e-4),B=cross(gW,T)*-1.; gW=normalize(T*dn.x*1.7+B*dn.y*1.7+gW*dn.z);
        gR=mix(.95,.82,steep);
      }
      float sn=uSnow*smoothstep(1050.,1500.,P.y+nz*250.)*smoothstep(.55,.8,gW.y); alb=mix(alb,vec3(.86,.9,.95),sn); gR=mix(gR,.6,sn);
      alb*=mix(1.,.6,uWet); gR=mix(gR,.45,uWet*(1.-steep*.5));
      diffuseColor.rgb=alb;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;')
        .replace('#include <normal_fragment_maps>', 'normal=normalize(mat3(viewMatrix)*gW);')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=gAO; reflectedLight.indirectSpecular*=gAO*.6;');
    }, { tSat: v(sat), tMask: v(mask), tN: v(nt), gd: v(gd), gn: v(gn), rd: v(rd), rn: v(rn), cd: v(cd), cn: v(cn) });
    this.root = this.node(0, 0, 2 * HALF); this.make(this.root); this.q = []; this.count = 0;
    this.farMesh(scene);
  }
  node(x, z, s) { return { x, z, s, kids: null, mesh: null, y: this.base(x, z) }; }
  make(n) {
    const S = this.S, W = S + 3, e = n.s / S, M = S + 5, hs = new Float32Array(M * M), H = n.s / 2, deep = n.s < 800;
    for (let j = 0; j < M; j++)for (let i = 0; i < M; i++) { const x = n.x - H + (i - 2) * e, z = n.z - H + (j - 2) * e; hs[j * M + i] = deep ? this.height(x, z) : this.base(x, z); }
    const p = new Float32Array(W * W * 3), q = new Int8Array(W * W * 4); let lo = 1e9, hi = -1e9;
    for (let j = 0; j < W; j++)for (let i = 0; i < W; i++) {
      const sk = i == 0 || j == 0 || i == W - 1 || j == W - 1, a = clamp(i, 1, W - 2), b = clamp(j, 1, W - 2), o = (b + 1) * M + a + 1, k = j * W + i, h = hs[o];
      p[k * 3] = (a - 1) * e - H; p[k * 3 + 1] = h - (sk ? n.s * .05 + 1 : 0); p[k * 3 + 2] = (b - 1) * e - H; if (h < lo) lo = h; if (h > hi) hi = h;
      const gx = (hs[o + 1] - hs[o - 1]) / (2 * e), gz = (hs[o + M] - hs[o - M]) / (2 * e), l = 127 / Math.hypot(gx, gz, 1); q[k * 4] = -gx * l; q[k * 4 + 1] = l; q[k * 4 + 2] = -gz * l;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 4, true)); g.setIndex(this.ix);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, (lo + hi) / 2, 0), Math.hypot(H * 1.42, (hi - lo) / 2 + n.s * .05)); g.boundingBox = new THREE.Box3(new THREE.Vector3(-H, lo, -H), new THREE.Vector3(H, hi, H));
    const m = n.mesh = new THREE.Mesh(g, this.mat); m.position.set(n.x, 0, n.z); m.updateMatrixWorld(); m.matrixAutoUpdate = false; m.receiveShadow = true; m.visible = false; this.g.add(m); this.count++; n.y = (lo + hi) / 2; n.hy = (hi - lo) / 2;
  }
  update(c, ms = 7, minSize = 96) {
    for (const m of this.vis || []) m.visible = false; this.vis = []; const q = [], t = ++this.tick || (this.tick = 1);
    const go = n => {
      n.t = t; const dx = Math.max(Math.abs(c.x - n.x) - n.s / 2, 0), dz = Math.max(Math.abs(c.z - n.z) - n.s / 2, 0), dy = Math.max(Math.abs(c.y - n.y) - (n.hy || 0), 0), d = Math.hypot(dx, dy, dz);
      if (n.s > minSize && d < n.s * 1.25) {
        if (!n.kids) { const s = n.s / 2, o = s / 2; n.kids = [[-o, -o], [o, -o], [-o, o], [o, o]].map(k => this.node(n.x + k[0], n.z + k[1], s)); }
        let ok = true; for (const k of n.kids) if (!k.mesh) { ok = false; q.push([d + k.s, k]); } if (ok) { for (const k of n.kids) go(k); return; }
      } n.mesh.visible = true; this.vis.push(n.mesh);
    }; go(this.root);
    q.sort((a, b) => a[0] - b[0]); const t0 = performance.now(); let did = 0; for (const [, n] of q) { this.make(n); did++; if (performance.now() - t0 > ms) break; }
    if (this.count > 900 && t % 60 == 0) { const cut = n => { if (n.kids) { for (const k of n.kids) cut(k); if (n.kids.every(k => !k.kids && (k.t || 0) < t - 240)) { for (const k of n.kids) if (k.mesh) { k.mesh.geometry.index = null; k.mesh.geometry.dispose(); this.g.remove(k.mesh); this.count--; } n.kids = null; } } }; cut(this.root); }
    return q.length - did;
  }
  prefetch(c, ms) { const t0 = performance.now(), go = n => { const d = Math.hypot(Math.max(Math.abs(c.x - n.x) - n.s / 2, 0), Math.max(Math.abs(c.z - n.z) - n.s / 2, 0), Math.max(Math.abs(c.y - n.y) - (n.hy || 0), 0)); n.t = this.tick; if (n.s > 96 && d < n.s * 1.25) { if (!n.kids) { const s = n.s / 2, o = s / 2; n.kids = [[-o, -o], [o, -o], [-o, o], [o, o]].map(k => this.node(n.x + k[0], n.z + k[1], s)); } for (const k of n.kids) { if (performance.now() - t0 > ms) return; if (!k.mesh) this.make(k); } n.kids.sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z)); for (const k of n.kids) go(k); } }; go(this.root); }
  farMesh(scene) { // surrounding 60 km of real relief
    const n = 513, H = 30000, s = 2 * H / (n - 1), p = new Float32Array(n * n * 3), c = new Float32Array(n * n * 3), ix = [];
    for (let j = 0; j < n; j++)for (let i = 0; i < n; i++) {
      const k = j * n + i, x = i * s - H, z = j * s - H, e = Math.max(Math.abs(x), Math.abs(z)); let h = this.far[k]; if (e < HALF - 60) h -= 500; else if (e < HALF + 130) h -= 12;
      const f = ss(20000, 30000, Math.hypot(x, z)); h = lerp(h, h * .8, f); p.set([x, h, z], k * 3); const q = noise(x / 900, z / 900) * .5 + noise(x / 260, z / 260) * .5, g = ss(600, 1500, h) * .5 + q * .6;
      const col = h > 2850 ? [.6, .64, .7] : [lerp(.17, .045, g), lerp(.15, .075, g), lerp(.095, .035, g)]; c.set(col, k * 3);
      if (i < n - 1 && j < n - 1 && !(Math.abs(x + s / 2) < HALF - 260 && Math.abs(z + s / 2) < HALF - 260)) ix.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.frustumCulled = false; scene.add(m);
  }
}
