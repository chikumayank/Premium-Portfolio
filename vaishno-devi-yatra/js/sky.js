// Sun/moon, sky dome with lit clouds and stars, image-based light, GPU mountain shadows.
import * as THREE from 'three';
import { U, HALF, lerp, clamp, ss } from './core.js';
const SM = matchMedia("(pointer:coarse)").matches ? 2048 : 4096;
const K = [ // sun elevation (deg), zenith, horizon, sun colour, sun power, ambient, exposure
  [-18, '#060d28', '#15234a', '#000000', 0, .2, 1.55], [-9, '#0c1a44', '#2c3866', '#000000', 0, .32, 1.4],
  [-2, '#1f3564', '#c99f8e', '#ff7a3a', .4, .6, 1.1], [4, '#34609f', '#ecc2a0', '#ff9950', 2.3, .8, 1],
  [14, '#2e68b4', '#cfd3d2', '#ffd09a', 3.9, .9, .95], [35, '#2262b6', '#b4cde2', '#ffe9cd', 4.6, 1, .92], [70, '#1d5bb0', '#a9c8e4', '#fff3e2', 4.8, 1, .9],
].map(k => [k[0], ...k.slice(1, 4).map(c => new THREE.Color(c)), ...k.slice(4)]);
export class Sky {
  constructor(renderer, scene) {
    this.r = renderer; this.scene = scene; this.hour = 15.6; this.weather = 'clear'; this.exposure = 1;
    this.mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ...U, zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, disk: { value: 1 }, moon: { value: new THREE.Vector3(-.45, .55, .7).normalize() }, over: { value: 0 } },
      vertexShader: `varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
      fragmentShader: `varying vec3 d; uniform vec3 uSun,uSunCol,zen,hor,moon; uniform float uTime,uNight,uCloud,disk,over; uniform sampler2D uNoise;
      float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float cl(vec2 p){ vec2 q=p+(texture2D(uNoise,p*1.7).ba-.5)*.1; return texture2D(uNoise,q).r*.55+texture2D(uNoise,q*2.7+.3).g*.28+texture2D(uNoise,q*7.3).b*.17; }
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.), mu=dot(v,uSun);
        vec3 c=mix(hor,zen,1.-exp(-y*4.2)); c=mix(c,hor*.8,smoothstep(0.,-.25,v.y));
        float low=1.-smoothstep(.05,.45,uSun.y);
        c+=uSunCol*(pow(max(mu,0.),5.)*.07+pow(max(mu,0.),48.)*.28)*(.35+low*exp(-y*3.));
        if(uNight>.01&&v.y>0.){ vec3 g=v*210.,i=floor(g); float s=h3(i); vec3 o=fract(g)-.5; float st=smoothstep(.996,1.,s)*smoothstep(.34,.0,length(o))*(.55+.45*sin(uTime*2.+s*900.));
          float mw=texture2D(uNoise,v.xz*.7+.2).r*smoothstep(.5,0.,abs(dot(v,normalize(vec3(.6,.25,-.5)))));
          c+=uNight*(st*vec3(2.2,2.3,2.6)+mw*vec3(.018,.02,.034));
          float m=dot(v,moon); c+=uNight*(smoothstep(.99985,.9999,m)*vec3(3.,2.9,2.6)*(.7+.3*texture2D(uNoise,v.xy*30.).r)+pow(max(m,0.),300.)*vec3(.12,.13,.17)); }
        c+=uSunCol*disk*smoothstep(.99988,.99994,mu)*14.*(1.-over);
        if(v.y>.015){ vec2 p=v.xz/(v.y+.09)*.085+uTime*.0006; float n=cl(p); float a=smoothstep(.63-uCloud*.36,.86-uCloud*.3,n)*smoothstep(.015,.16,v.y);
          float l=cl(p+uSun.xz*.016); float lit=clamp(.62+(n-l)*4.2,0.,1.3);
          vec3 cc=mix(hor*.62+zen*.25,uSunCol*.24+hor*.55+.06*(1.-uNight),lit)+uSunCol*pow(max(mu,0.),18.)*.35*(1.-a);
          c=mix(c,cc,a*.94); }
        gl_FragColor=vec4(c,1.); }`,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), this.mat); this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);
    this.envScene = new THREE.Scene(); this.envScene.add(new THREE.Mesh(this.dome.geometry, this.mat));
    this.pm = new THREE.PMREMGenerator(renderer);
    this.sun = new THREE.DirectionalLight(0xffffff, 4); this.sun.castShadow = true; this.sun.shadow.mapSize.set(SM, SM); this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .12;
    this.hemi = new THREE.HemisphereLight('#dfe3e6', '#a08a68', 1); scene.add(this.sun, this.sun.target, this.hemi); scene.fog = new THREE.Fog(0xffffff, 1, 1e5); this.key = '';
    this.rt = new THREE.WebGLRenderTarget(1024, 1024, { format: THREE.RedFormat, depthBuffer: false }); U.uShade.value = this.rt.texture;
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); this.q.frustumCulled = false; this.qc = new THREE.Camera();
  }
  setHeights(h, n) {
    const d = new Uint16Array(n * n); for (let i = 0; i < n * n; i++)d[i] = THREE.DataUtils.toHalfFloat(h[i] / 16);
    const t = new THREE.DataTexture(d, n, n, THREE.RedFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    this.q.material = new THREE.ShaderMaterial({ depthTest: false, uniforms: { h: { value: t }, s: { value: new THREE.Vector3() } }, vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `varying vec2 v;uniform sampler2D h;uniform vec3 s;void main(){ vec3 d=s/max(length(s.xz),.02); float y=texture2D(h,v).r*16.+5.,k=1.,t=18.;
      for(int i=0;i<110;i++){ vec2 u=v+d.xz*t/${2 * HALF}.; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break; float c=y+d.y*t-texture2D(h,u).r*16.; k=min(k,.5+c/(t*.045+4.)); if(k<=0.||y+d.y*t>2750.)break; t*=1.05; t+=4.; }
      k=clamp(k,0.,1.); gl_FragColor=vec4(k*k*(3.-2.*k));}` });
  }
  set(hour, weather) { this.hour = (hour + 24) % 24; if (weather) this.weather = weather; this.apply(); }
  apply() {
    const key = this.hour.toFixed(2) + this.weather; if (key === this.key) return; this.key = key;
    const la = .576, de = -.1, ha = (this.hour - 12) * Math.PI / 12, s = U.uSun.value;
    s.set(-Math.cos(de) * Math.sin(ha), Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(ha), -(Math.cos(la) * Math.sin(de) - Math.sin(la) * Math.cos(de) * Math.cos(ha))).normalize();
    const el = Math.asin(s.y) * 57.3; let i = 0; while (i < K.length - 2 && el > K[i + 1][0]) i++;
    const a = K[i], b = K[i + 1], t = clamp((el - a[0]) / (b[0] - a[0])), m = this.mat.uniforms, W = this.weather;
    const over = W === 'rain' ? .85 : W === 'snow' ? .8 : W === 'mist' ? .5 : 0;
    m.zen.value.lerpColors(a[1], b[1], t); m.hor.value.lerpColors(a[2], b[2], t); U.uSunCol.value.lerpColors(a[3], b[3], t).multiplyScalar(ss(0, 2.3, lerp(a[4], b[4], t)));
    const gr = c => { const l = c.r * .3 + c.g * .5 + c.b * .2; c.lerp(new THREE.Color(l * .95, l, l * 1.06), over); }; gr(m.zen.value); gr(m.hor.value); m.zen.value.lerp(m.hor.value, over * .7); U.uSunCol.value.multiplyScalar(1 - over * .8);
    U.uNight.value = 1 - ss(-9, 1, el); m.over.value = over; m.disk.value = ss(-2, 0, el);
    const day = el > -1.5, pw = lerp(a[4], b[4], t) * (1 - over * .85);
    this.dir = day ? s.clone() : m.moon.value.clone(); this.dir.y = Math.max(this.dir.y, .03);
    this.sun.color.copy(day ? U.uSunCol.value.clone().lerp(new THREE.Color(1, 1, 1), .12) : new THREE.Color(.55, .68, 1)); this.sun.intensity = day ? pw * 1.22 : .62 * (1 - over * .7);
    U.uFogCol.value.copy(m.hor.value).lerp(m.zen.value, .3).multiplyScalar(.82);
    const f = { clear: [.00006, .0013, 500], mist: [.0011, .0042, 1250], rain: [.00042, .0008, 700], snow: [.0006, .0007, 800] }[W];
    U.uFog.value.set(f[0], f[1], f[2], 1); U.uCloud.value = { clear: .42, mist: .6, rain: 1.15, snow: 1.1 }[W];
    U.uSnow.value = W === 'snow' ? 1 : 0; U.uWet.value = W === 'rain' ? 1 : 0;
    this.exposure = lerp(a[6], b[6], t); this.scene.environmentIntensity = lerp(a[5], b[5], t) * (day ? 1.0 : 2.6); this.hemi.intensity = day ? 1.0 * ss(-9, 14, el) * (1 - over * .2) + .1 : .16;
    const u = this.q.material.uniforms; u.s.value.copy(this.dir); const pt = this.r.getRenderTarget(); this.r.setRenderTarget(this.rt); this.r.render(this.q, this.qc); this.r.setRenderTarget(pt);
    const o = this.env; this.env = this.pm.fromScene(this.envScene, 0, .1, 10); this.scene.environment = this.env.texture; o?.dispose();
  }
  follow(p, size) {
    const l = this.sun, sz = size * 2 / SM, c = l.shadow.camera;
    if (c.right !== size) { c.left = c.bottom = -size; c.right = c.top = size; c.near = 10; c.far = 2600; c.updateProjectionMatrix(); }
    l.target.position.set(Math.round(p.x / sz) * sz, p.y, Math.round(p.z / sz) * sz); l.position.copy(l.target.position).addScaledVector(this.dir, 1300);
  }
}
