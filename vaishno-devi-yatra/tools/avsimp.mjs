import {MeshoptSimplifier as S} from './npm/node_modules/meshoptimizer/meshopt_simplifier.js';
import fs from 'fs';
await S.ready;const out={};const q=(a,T,s)=>{const r=new T(a.length);for(let i=0;i<a.length;i++)r[i]=Math.round(a[i]*s);return Buffer.from(r.buffer).toString('base64')};
for(const id of process.argv.slice(2)){const j=JSON.parse(fs.readFileSync(`av/${id}_p.json`));const P=new Float32Array(j.P),n=P.length/3,A=new Float32Array(n*5);for(let i=0;i<n;i++){A.set([j.N[i*3],j.N[i*3+1],j.N[i*3+2],j.uv[i*2]*1,j.uv[i*2+1]*1],i*5)}
 const parts=[...new Set(j.part)],human=j.names.includes('Bip01_Head');const L=[[],[]];const groups={};
 const T0={0:2700,1:300,2:1300,3:260,4:340,5:12,6:1150,7:1300,8:1700,9:3300},T1={0:700,1:110,2:380,3:70,4:140,5:12,6:320,7:360,8:520,9:760};
 for(const p of parts){const I=[];for(let i=0;i<j.I.length;i+=3)if(j.part[j.I[i]]===p)I.push(j.I[i],j.I[i+1],j.I[i+2]);const U=new Uint32Array(I);
  [[human?T0[p]:2200,.01],[human?T1[p]:600,.08]].forEach(([t,e],l)=>{let R=U;if(U.length/3>t&&p!=5){R=S.simplifyWithAttributes(U,P,3,A,5,[.3,.3,.3,1.5,1.5],null,t*3,e,[])[0];if(l&&R.length>t*3*1.6)R=S.simplifyWithAttributes(U,P,3,A,5,[.05,.05,.05,.3,.3],null,t*3,.3,[])[0]}groups[p]||=[];groups[p][l]=[L[l].length,R.length];for(const i of R)L[l].push(i)})}
 const used=new Map(),ord=[];const I=L.map(a=>a.map(i=>{let k=used.get(i);if(k==null){used.set(i,k=ord.length);ord.push(i)}return k}));
 const g=(a,k)=>ord.flatMap(i=>a.slice(i*k,i*k+k));const nf=j.F.length/j.nb/12;
 out[id]={n:ord.length,nb:j.nb,nf,C:j.C,meta:j.meta,groups,ni:I.map(a=>a.length),P:q(g(j.P,3),Int16Array,8192),N:q(g(j.N,3),Int8Array,127),U:q(g(j.uv,2),Uint16Array,65535),J:q(g(j.SI,4),Uint8Array,1),W:q(g(j.SW,4),Uint8Array,255),T:q(g(j.part,1),Uint8Array,1),I:I.map(a=>q(a,Uint16Array,1)),F:q(j.F,Int16Array,8192),names:j.names};
 console.log(id,ord.length,I.map(a=>a.length/3),j.nb,nf);fs.writeFileSync('av/'+id+'_s.json',JSON.stringify(out[id]))}
