import {MeshoptSimplifier as S} from './npm/node_modules/meshoptimizer/meshopt_simplifier.js';
import fs from 'fs';
await S.ready;const out={};const q=(a,T,s)=>{const r=new T(a.length);for(let i=0;i<a.length;i++)r[i]=Math.round(a[i]*s);return Buffer.from(r.buffer).toString('base64')};
for(const id of process.argv.slice(2)){const j=JSON.parse(fs.readFileSync(`av/${id}_p.json`));const P=new Float32Array(j.P),n=P.length/3,A=new Float32Array(n*5);for(let i=0;i<n;i++){A.set([j.N[i*3],j.N[i*3+1],j.N[i*3+2],j.uv[i*2]*1,j.uv[i*2+1]*1],i*5)}
 const parts=[...new Set(j.part)],human=j.names.includes('Bip01_Head');const L=[[],[]];const groups={};
 for(const p of parts){const I=[];for(let i=0;i<j.I.length;i+=3)if(j.part[j.I[i]]===p)I.push(j.I[i],j.I[i+1],j.I[i+2]);const U=new Uint32Array(I);
  [[human&&p==0?4600:human?(p==2?2400:900):2200,.012],[human&&p==0?1000:human?(p==2?420:110):600,.12]].forEach(([t,e],l)=>{let R=U;if(U.length/3>t&&p!=5){R=S.simplifyWithAttributes(U,P,3,A,5,[.25,.25,.25,1.2,1.2],null,t*3,e,l?['Permissive'].filter(()=>0):[])[0];if(l&&R.length>t*3*1.5)R=S.simplifySloppy(U,P,3,null,t*3,.2)[0]}groups[p]||=[];groups[p][l]=[L[l].length,R.length];for(const i of R)L[l].push(i)})}
 const used=new Map(),ord=[];const I=L.map(a=>a.map(i=>{let k=used.get(i);if(k==null){used.set(i,k=ord.length);ord.push(i)}return k}));
 const g=(a,k)=>ord.flatMap(i=>a.slice(i*k,i*k+k));const nf=j.F.length/j.nb/12;
 out[id]={n:ord.length,nb:j.nb,nf,C:j.C,groups,ni:I.map(a=>a.length),P:q(g(j.P,3),Int16Array,8192),N:q(g(j.N,3),Int8Array,127),U:q(g(j.uv,2),Uint16Array,65535),J:q(g(j.SI,4),Uint8Array,1),W:q(g(j.SW,4),Uint8Array,255),T:q(g(j.part,1),Uint8Array,1),I:I.map(a=>q(a,Uint16Array,1)),F:q(j.F,Int16Array,8192),names:j.names};
 console.log(id,ord.length,I.map(a=>a.length/3),j.nb,nf);fs.writeFileSync('av/'+id+'_s.json',JSON.stringify(out[id]))}
