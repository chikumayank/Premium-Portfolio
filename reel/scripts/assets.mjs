// Upscales the genuine screenshots (no content change) and builds the dot-matrix world map.
import sharp from 'sharp';import fs from 'fs';import {geoContains} from 'd3-geo';import {feature} from 'topojson-client';
for (const k of ['Title','Signed','Scope','GCC','Review','Contract']){
  const m=await sharp(`originals/WH-${k}.jpg`).metadata();
  await sharp(`originals/WH-${k}.jpg`).resize(m.width*3,null,{kernel:'lanczos3'}).sharpen({sigma:1.6,m1:0.6,m2:1.4}).png().toFile(`public/docs/${k}.png`);
}
const w=JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-110m.json'));
const land=feature(w,w.objects.land), cs=feature(w,w.objects.countries).features;
const us=cs.find(c=>c.properties.name==='United States of America'), ind=cs.find(c=>c.properties.name==='India');
// Stylised dots, no borders drawn. J&K and Ladakh are included in the India group.
const north={type:'Polygon',coordinates:[[[74,32],[72.6,34.5],[72.6,36.5],[74.8,37.2],[77.8,35.6],[80.3,35.5],[79,32.3],[76,32],[74,32]]]};
const dots=[];const st=2;
for(let lat=-34;lat<=70;lat+=st)for(let lon=-128;lon<=134;lon+=st){const p=[lon,lat];
  if(!geoContains(land,p))continue;
  const k=geoContains(us,p)?1:(geoContains(ind,p)||geoContains(north,p))?2:0;dots.push([lon,lat,k]);}
fs.writeFileSync('src/dots.json',JSON.stringify(dots));console.log(dots.length,dots.filter(d=>d[2]==2).length);
