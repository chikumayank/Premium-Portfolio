// Scene pass with resolved depth: ambient occlusion, contact shading and cinematic depth of field.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from '../vendor/postprocessing/Pass.js';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const LIN = `uniform sampler2D tD; uniform vec2 nf; float lin(vec2 u){ float z=texture2D(tD,u).r*2.-1.; return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x)); }`;
export class ScenePass extends Pass {
  constructor(scene, camera, samples, ao) {
    super(); this.scene = scene; this.camera = camera; this.needsSwap = false; this.ao = ao; const o = { type: THREE.HalfFloatType };
    this.rt = new THREE.WebGLRenderTarget(4, 4, { ...o, samples }); this.rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); this.a = new THREE.WebGLRenderTarget(4, 4, { format: THREE.RedFormat }); this.b = this.a.clone();
    const nf = { value: new THREE.Vector2() }, D = { value: this.rt.depthTexture }; this.nf = nf;
    this.mA = new THREE.ShaderMaterial({ depthTest: false, uniforms: { tD: D, nf, p: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() } }, vertexShader: VS, fragmentShader: `varying vec2 v; uniform vec2 p,px; ${LIN}
      vec3 pos(vec2 u){ float d=lin(u); return vec3((u*2.-1.)*p*d,-d); }
      void main(){ vec3 P=pos(v); if(-P.z>420.){ gl_FragColor=vec4(1.); return; } vec3 dx1=pos(v+vec2(px.x,0.))-P,dx2=P-pos(v-vec2(px.x,0.)),dy1=pos(v+vec2(0.,px.y))-P,dy2=P-pos(v-vec2(0.,px.y)); vec3 dx=abs(dx1.z)<abs(dx2.z)?dx1:dx2,dy=abs(dy1.z)<abs(dy2.z)?dy1:dy2; vec3 N=normalize(cross(dx,dy));
        float rn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); float R=mix(.55,3.5,smoothstep(8.,160.,-P.z)); vec2 rs=R/(-P.z*p)*.5; rs=min(rs,vec2(.12)); float o=0.; for(int i=0;i<14;i++){ float a=(float(i)+rn)*2.39996,r=sqrt((float(i)+.5)/14.); vec3 q=pos(v+vec2(cos(a),sin(a))*r*rs)-P; float d2=dot(q,q); o+=max(0.,dot(N,q)-.012*-P.z*.12-.01)/(d2+.02*R)*smoothstep(R*R*2.2,R*R*.2,d2); }
        gl_FragColor=vec4(clamp(1.-o*R*2./14.*1.05,0.,1.)); }` });
    this.mB = new THREE.ShaderMaterial({ depthTest: false, uniforms: { tD: D, nf, t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: VS, fragmentShader: `varying vec2 v; uniform sampler2D t; uniform vec2 d; ${LIN} void main(){ float z=lin(v),s=0.,w=0.; for(int i=-3;i<=3;i++){ vec2 u=v+d*float(i); float k=exp(-float(i*i)*.16)*max(0.,1.-abs(lin(u)-z)/(z*.03+.05)); s+=texture2D(t,u).r*k; w+=k; } gl_FragColor=vec4(s/max(w,1e-3)); }` });
    this.mC = new THREE.ShaderMaterial({ depthTest: false, uniforms: { tD: D, nf, t: { value: this.rt.texture }, a: { value: null }, on: { value: 1 }, dof: { value: new THREE.Vector4(0, 10, 0, 1) } }, vertexShader: VS, fragmentShader: `varying vec2 v; uniform sampler2D t,a; uniform float on; uniform vec4 dof; ${LIN}
      vec3 ok3(vec3 c){ return (c.r>=0.&&c.g>=0.&&c.b>=0.&&c.r<1e4&&c.g<1e4&&c.b<1e4)?c:vec3(0.); }
      float coc(float z){ return clamp((1.-dof.y/max(z,.05))*dof.x,-1.,1.); }
      void main(){ float z=lin(v); vec3 c=ok3(texture2D(t,v).rgb); if(dof.x>.001){ float cc=abs(coc(z)); vec3 s=c; float w=1.; float rn=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); for(int i=0;i<36;i++){ float an=(float(i)+rn)*2.39996,r=sqrt((float(i)+.5)/36.); vec2 u=v+vec2(cos(an)/dof.w,sin(an))*r*.016; float q=lin(u),k=abs(coc(q)); float ok=smoothstep(r-.25,r+.1,q<z-.5?k:min(k,cc+.05)); vec3 x=min(ok3(texture2D(t,u).rgb),vec3(9.)); float b=1.+dot(x,vec3(.3))*.6; s+=x*ok*b; w+=ok*b; } c=s/w; }
        if(on>.5){ float o=texture2D(a,v).r; o=mix(1.,o,smoothstep(420.,120.,z)); c*=mix(vec3(o),pow(vec3(o),vec3(.72,.82,.9)),.6); } gl_FragColor=vec4(c,1.); }` });
    this.q = new FullScreenQuad(this.mA);
  }
  get dof() { return this.mC.uniforms.dof.value; }
  setSize(w, h) { this.rt.setSize(w, h); const W = Math.max(1, w >> 1), H = Math.max(1, h >> 1); this.a.setSize(W, H); this.b.setSize(W, H); this.w = W; this.h = H; }
  render(r, wb, rb) {
    const c = this.camera; r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, c); this.nf.value.set(c.near, c.far); const t = Math.tan(c.fov * Math.PI / 360); this.mA.uniforms.p.value.set(t * c.aspect, t); this.mA.uniforms.px.value.set(1 / this.w, 1 / this.h); this.mC.uniforms.dof.value.w = c.aspect;
    if (this.ao) { this.q.material = this.mA; r.setRenderTarget(this.a); this.q.render(r); this.q.material = this.mB; for (const [s, d, x, y] of [[this.a, this.b, 1 / this.w, 0], [this.b, this.a, 0, 1 / this.h]]) { this.mB.uniforms.t.value = s.texture; this.mB.uniforms.d.value.set(x, y); r.setRenderTarget(d); this.q.render(r); } }
    this.mC.uniforms.a.value = this.a.texture; this.mC.uniforms.on.value = this.ao ? 1 : 0; this.q.material = this.mC; r.setRenderTarget(rb); this.q.render(r);
  }
}
