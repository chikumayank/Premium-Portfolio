import { T, D, V, pol, bearing, diff } from './kit.js';
import { mats } from './kit.js';
import { R, roads, blocks, shops, kinds, food, fonts, gates, landmarks, carts } from './data.js';
import { buildCity, units, unitAt, toLocal, toWorld, solids, spots, flag, FLOOR } from './world.js';
import { furnish, dish, dropRoom, film } from './interiors.js';
import { palika, metro } from './under.js';
import { traffic, crowd, pigeons, mount, carry, lineFor } from './life.js';
import { EffectComposer } from './vendor/post/EffectComposer.js';
import { RenderPass } from './vendor/post/RenderPass.js';
import { GTAOPass } from './vendor/post/GTAOPass.js';
import { UnrealBloomPass } from './vendor/post/UnrealBloomPass.js';
import { OutputPass } from './vendor/post/OutputPass.js';
import { dark } from './vehicles.js';
import { shots } from './tour.js';
import { loadPeople, folk } from './people.js';
import { loadProps, photo } from './props.js';

const $ = i => document.getElementById(i), touch = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const step = t => new Promise(r => { $('load').textContent = t; setTimeout(r, 30); });

async function boot() {
  await step('Fonts आ रहे हैं');
  await Promise.race([Promise.all([...fonts.map(f => document.fonts.load(`700 40px "${f}"`)), document.fonts.load('700 40px Mukta', 'राजीव Aa')]), new Promise(r => setTimeout(r, 5000))]).catch(() => {});
  let gl; try { gl = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); } catch { $('load').textContent = 'इस browser में 3D (WebGL) बंद है। दूसरे browser में खोलें।'; return; }
  let pr = Math.min(devicePixelRatio, touch ? 1.4 : 1.75); gl.setPixelRatio(pr); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(68, 1, .08, 1500); cam.rotation.order = 'YXZ'; scene.fog = new T.Fog('#d8d2c4', 160, 760);
  // contact shadows and glow; dropped automatically on slow machines
  let fx = null; if (!touch) { fx = new EffectComposer(gl, new T.WebGLRenderTarget(innerWidth, innerHeight, { type: T.HalfFloatType, samples: 4 })); fx.addPass(new RenderPass(scene, cam)); const ao = new GTAOPass(scene, cam, innerWidth, innerHeight); ao.updateGtaoMaterial({ radius: .9, distanceExponent: 1.4, thickness: 1.2, scale: 1.15, samples: 12 }); ao.updatePdMaterial({ radius: 6, samples: 12 }); const bl = new UnrealBloomPass(new T.Vector2(innerWidth / 2, innerHeight / 2), .16, .5, .95); fx.addPass(ao); fx.addPass(bl); const out = new OutputPass(); // film-like finish: deeper contrast, warm lights, cool shadows, darker corners
    out.material.fragmentShader = out.material.fragmentShader.replace(/}\s*$/, `  vec3 c_ = gl_FragColor.rgb; float l_ = dot(c_, vec3(.3, .59, .11)); c_ = mix(vec3(l_), c_, 1.12); c_ = mix(c_, c_ * c_ * (3. - 2. * c_), .34); c_ += mix(vec3(-.012, .0, .022), vec3(.022, .008, -.018), smoothstep(.15, .75, l_)); vec2 q_ = vUv - .5; c_ *= 1. - dot(q_, q_) * .42; gl_FragColor.rgb = c_; }`); fx.addPass(out); fx.ao = ao; fx.bloom = bl; }
  const size = () => { gl.setSize(innerWidth, innerHeight, false); if (fx) { fx.setPixelRatio(pr); fx.setSize(innerWidth, innerHeight); } cam.aspect = innerWidth / innerHeight; cam.fov = innerWidth < innerHeight ? 78 : 68; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();

  await step('लोग, पेड़ और सामान आ रहे हैं'); await Promise.all([loadPeople(touch), loadProps()]); folk.init(scene, touch);
  await step('Colonnade खड़ा हो रहा है'); const city = buildCity(scene);
  await step('सड़क पर लोग और autos आ रहे हैं'); const cars = traffic(city.city, touch), people = crowd(city.city, city.vendors), birds = pigeons(city.city), fl = flag(city.pole); city.city.add(fl.mesh);
  for (const e of cars.parked) { const q = e.m.elements; e.solid = [q[12], q[14], e.k === 'moto' || e.k === 'scooter' ? .7 : 1.15]; solids.push(e.solid); }
  const levels = { palika: palika(), metro: metro() }; for (const k in levels) scene.add(levels[k].g);

  // sky, sun, time of day
  const skyU = { top: { value: new T.Color() }, hor: { value: new T.Color() }, sun: { value: V(0, 1, 0) }, sc: { value: new T.Color() }, night: { value: 0 }, t: { value: 0 }, day: { value: photo.day }, dusk: { value: photo.dusk }, low: { value: 0 }, az: { value: 0 } };
  const sky = new T.Mesh(new T.SphereGeometry(1200, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: skyU, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 top,hor,sun,sc; uniform float night,t,low,az; uniform sampler2D day,dusk;
    vec3 shot(sampler2D m, vec3 v, float su){ float u = atan(v.x, -v.z) / 6.28318 - az + su, w = acos(clamp(v.y, 0., 1.)) / 3.14159 * 1024. / 540.; return textureLod(m, vec2(u, 1. - w), 0.).rgb; }
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(hor,top,pow(y,.55)); float s=max(dot(v,normalize(sun)),0.); vec3 pic = mix(mix(shot(day, v, .6), vec3(dot(shot(day, v, .6), vec3(.3,.5,.2))), .32) * vec3(1.95,1.8,1.6), shot(dusk, v, .605) * 1.5, low); c = mix(mix(pic, hor, smoothstep(.34, 0., v.y) * .8), c, night); c+=sc*(pow(s,900.)*4.+pow(s,24.)*.2+pow(s,5.)*.05);
    if(v.y>.02 && night>.02){ vec2 p=v.xz/(v.y+.12)*1.6+t*.004; float k=n(p)*.5+n(p*2.1)*.28+n(p*4.3)*.14+n(p*9.)*.08; c=mix(c,mix(hor*1.12,vec3(1.),.35)*(1.-night*.8),smoothstep(.52,.85,k)*.6*night*smoothstep(.02,.25,v.y)); vec2 q=floor(v.xz/(v.y+.3)*210.); c+=night*step(.9972,h(q))*h(q+3.)*.8; }
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); scene.add(sky);
  const sun = new T.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -70; sc.right = sc.top = 70; sc.near = 1; sc.far = 400; sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; scene.add(sun, sun.target);
  const hemi = new T.HemisphereLight('#dfeaf2', '#b3a58c', 1); scene.add(hemi); const pool = [...Array(touch ? 4 : 7)].map(() => { const l = new T.PointLight('#ffd79a', 0, 30, 1.5); scene.add(l); return l; }), roomLight = new T.PointLight('#ffe7c2', 0, 18, 1.3); scene.add(roomLight);
  const pm = new T.PMREMGenerator(gl), envScene = new T.Scene(), envSky = sky.clone(); envScene.add(envSky); let envT;
  const K = [[0, '#070d1f', '#1c2238', 0, '#9db4e0', 1.15, 1], [5, '#121a38', '#4a3d55', 0, '#9db4e0', 1.15, 1], [6.5, '#4d77ab', '#f0b98c', 1.5, '#ffb27a', .9, .35], [9, '#3f7fc4', '#dcdcd2', 3, '#ffeacb', 1.25, 0], [13, '#3478c4', '#d6dcda', 3.5, '#fff5e4', 1.35, 0], [16.5, '#3f79b8', '#ecd2a8', 3.1, '#ffd9a0', 1.15, 0], [18.2, '#3a4f8c', '#f29a5c', 1.6, '#ff9a55', .8, .45], [19.3, '#121a3c', '#443a50', .12, '#d98a8a', 1.05, .95], [20.5, '#080e22', '#232743', 0, '#9db4e0', 1.15, 1], [24, '#070d1f', '#1c2238', 0, '#9db4e0', 1.15, 1]];
  let hemiAt = 1, night = 0, sunDir = V(0, 1, 0);
  function setTime(h) {
    let i = 0; while (K[i + 1][0] < h) i++; const a = K[i], b = K[i + 1], k = (h - a[0]) / (b[0] - a[0]), mix = (x, y) => x + (y - x) * k, col = j => new T.Color(a[j]).lerp(new T.Color(b[j]), k);
    skyU.top.value.copy(col(1)); skyU.hor.value.copy(col(2)); night = skyU.night.value = mix(a[6], b[6]); const dayA = (h - 6) / 12.6 * Math.PI; sunDir = V(Math.cos(dayA) * .9, Math.max(.06, Math.sin(dayA)), .42).normalize(); skyU.sun.value.copy(sunDir); skyU.az.value = Math.atan2(sunDir.x, -sunDir.z) / 6.28318; { const e = Math.abs(h - 12.3) - 4.3; skyU.low.value = Math.max(0, Math.min(1, e / 1.5)); } skyU.sc.value.copy(col(4)).multiplyScalar(h > 5.7 && h < 19 ? 1 : 0);
    const mo = night > .9; sun.intensity = mo ? .35 : mix(a[3], b[3]); sun.color.copy(mo ? new T.Color('#8fa6dc') : col(4)); if (mo) sunDir = V(-.4, .8, .45).normalize(); hemiAt = hemi.intensity = mix(a[5], b[5]); hemi.color.copy(col(1)).lerp(new T.Color('#ffffff'), .62); scene.fog.color.copy(col(2));
    gl.toneMappingExposure = .95 + night * .3; if (fx) fx.bloom.strength = .12 + night * .16; dark.value = night; mats.lamp.emissiveIntensity = .1 + night * 5; mats.window.emissiveIntensity = night * .55; city.signs.material.emissiveIntensity = .12 + night * .3; $('clock').textContent = `${((Math.floor(h) + 11) % 12) + 1}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')} ${h < 12 || h >= 24 ? 'AM' : 'PM'}`;
    envSky.material = sky.material; const old = envT; envT = pm.fromScene(envScene, 0, .1, 1300); scene.environment = envT.texture; scene.environmentIntensity = .55; old?.dispose();
  }
  $('time').addEventListener('input', e => setTime(+e.target.value)); setTime(+$('time').value);

  // player
  const P = { x: 0, z: 0, y: .15, yaw: 0, pitch: 0, bob: 0 }, keys = {}, joy = { x: 0, y: 0 }; let mode = 'title', level = null, room = null, drone = 0, bag = [], focus = null, back = null;
  let ac, mg; const me = folk.add(new T.Matrix4(), 'wait', 1, 'city', 'me'); me.star = 1; me.led = 0; P.face = 0;
  const wrap = a => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI, look = (x, z) => { P.yaw = Math.atan2(P.x - x, P.z - z); P.pitch = 0; };
  const go = (p, tx, tz) => { P.x = p.x; P.z = p.z; look(tx, tz); P.y = ground(P.x, P.z); P.face = P.yaw + Math.PI; if (car) getOut(); };
  const front = u => { go(toWorld(u, 0, 6.7), u.o.x, u.o.z); P.pitch = .06; };
  function ground(x, z) {
    if (level) return 0; const r = Math.hypot(x, z), b = bearing(x, z);
    if (r < 24) return .17; if (r > 28 && r < 48 && Math.abs(diff(b, 348)) < 21) return .5; if (r > 60 && r < 76.3 && Math.abs(diff(b, 348)) < 26) return .35 + Math.floor((r - 60) / 3.2) * .38; if (r < R.parkEdge) return .15;
    const u = unitAt(x, z); if (u) { const [, lz] = toLocal(u, x, z); if (lz < 5.3) return FLOOR; }
    if (onRoad(r, b, 8.4)) return 0; if (r > R.inRoad + 3 && r < R.inCol + 1 || r > R.outCol - .5 && r < R.outKerb || r > R.outRoad && r < 351.5 || r > R.inRoad + 3 && r < R.outKerb && b > 187.1 && b < 239.4) return .15; return 0;
  }
  const onRoad = (r, b, w) => roads.find(q => (r < R.outKerb + 2 ? q.inner : r > R.outRoad - 6 && q.out) && Math.abs(diff(b, q.b)) < 20 && Math.abs(Math.sin(diff(b, q.b) * D) * r) < w);
  function hits(x, z, cam) { // cam: only what a camera cannot pass
    if (level) return !level.free(x, z) || !cam && level.col.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < (r + .25) ** 2);
    const r = Math.hypot(x, z); if (r > R.world - 12) return true;
    if (r > R.lawn - 1.7 && r < R.lawn - .1 && !roads.some(q => q.inner && Math.abs(diff(bearing(x, z), q.b)) < 3)) return true;
    if ((r > R.inBack - .6 && r < R.inRear + .5 || r > R.outRear - .5 && r < R.outBack + .6)) { const b = bearing(x, z), g = r < 235 ? 3 : 1.9; if (blocks.some(k => k[1] !== 'far' && (b > k[2] + g && b < k[3] - g || b + 360 > k[2] + g && b + 360 < k[3] - g))) return true; }
    const u = unitAt(x, z);
    if (u) {
      const [lx, lz] = toLocal(u, x, z), h = u.w / 2, k = u.w / 10;
      if (lz < .3) { if (!u.shop) return true; if (lz > -.75) return Math.abs(lx) > .95 * k; if (lz < -14.1 || Math.abs(lx) > h - .7) return true; return !cam && !!u.col && u.col.some(([a, b, q]) => (lx - a) ** 2 + (lz - b) ** 2 < (q + .18) ** 2); }
      if (!cam) for (const c of [-4.55, -1.67, 1.67, 4.55]) if ((lx - c * k) ** 2 + (lz - 4.65) ** 2 < .4) return true;
    }
    if (cam) return false; for (const [a, b, q] of solids) { const s = q + .28, dx = x - a, dz = z - b; if (q && dx * dx + dz * dz < s * s) return true; }
    return false;
  }
  const move = (dx, dz) => { const n = Math.ceil(Math.hypot(dx, dz) / .12) || 1; for (let i = 0; i < n; i++) { const stuck = hits(P.x, P.z); if (stuck || !hits(P.x + dx / n, P.z)) P.x += dx / n; if (stuck || !hits(P.x, P.z + dz / n)) P.z += dz / n; } };

  // interface
  const seen = new Set(); try { JSON.parse(localStorage.getItem('cp-seen') || '[]').forEach(n => seen.add(n)); } catch { }
  const shopUnits = units.filter(u => u.shop), total = shopUnits.length;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  let toastT; const toast = (a, b = '') => { $('toast').replaceChildren(el('b', '', a), el('span', '', b)); $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 4200); };
  for (const u of shopUnits) u.key = `${u.shop.name} ${u.block}`; const visit = n => { if (!seen.has(n)) { seen.add(n); try { localStorage.setItem('cp-seen', JSON.stringify([...seen])); } catch { } } count(); }, count = () => { $('count').textContent = `${shopUnits.filter(u => seen.has(u.key)).length} / ${total} दुकानें देखीं`; }; count();
  const sheet = id => { for (const k of ['places', 'menu', 'help']) $(k).hidden = k !== id; };
  // a pressed button must not keep the keyboard, or Space and the arrows would act on it
  document.addEventListener('click', e => { if (e.target.closest('button') && mode === 'walk' && document.activeElement !== $('q')) $('view').focus({ preventScroll: true }); });
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => { sheet(); $('view').focus(); }));
  function list() {
    const q = $('q').value.trim().toLowerCase(), f = $('kind').value, box = $('rows'), rows = [], row = (name, sub, act) => { const b = el('button', 'row'); b.append(el('b', '', name), el('span', '', sub)); b.addEventListener('click', () => { leave(); drone = 0; act(); sheet(); $('view').focus(); }); return b; }, ok = t => !q || t.toLowerCase().includes(q);
    if (f === 'all' || f === 'place') landmarks.filter(l => ok(l[0] + l[3])).forEach(([n, r, b, note, tr, tb]) => rows.push(row(n, note, () => { const t = pol(tr, tb); go(pol(r, b), t.x, t.z); P.pitch = .16; toast(n, note); })));
    if (f !== 'place') shopUnits.filter(u => (f === 'all' || (f === 'food') === food.includes(u.shop.kind)) && ok([u.shop.name, u.shop.addr, u.shop.note, kinds[u.shop.kind].hi, 'block ' + u.block].join(' '))).forEach(u => rows.push(row(u.shop.name, `${u.shop.addr} · ${kinds[u.shop.kind].hi}${seen.has(u.key) ? ' · देखी' : ''}`, () => { front(u); toast(u.shop.name, u.shop.note || u.shop.addr); })));
    box.replaceChildren(...(rows.length ? rows : [el('p', '', 'इस नाम की जगह यहाँ नहीं है। छोटा नाम लिखकर देखें।')]));
  }
  $('q').addEventListener('input', list); $('kind').addEventListener('change', list); const places = () => { list(); sheet('places'); if (!touch) $('q').focus(); };
  $('bPlaces').addEventListener('click', places); $('bHelp').addEventListener('click', () => sheet('help')); 
  function menu(title, sub, items, take) {
    $('mTitle').textContent = title; $('mSub').textContent = sub; const draw = () => { $('bag').textContent = bag.length ? 'आपके थैले में: ' + Object.entries(bag.reduce((o, x) => (o[x] = (o[x] || 0) + 1, o), {})).map(([k, n]) => n > 1 ? `${k} ×${n}` : k).join(', ') : 'थैला अभी खाली है।'; };
    $('items').replaceChildren(...items.map(t => { const b = el('button', 'row'); b.append(el('b', '', t)); b.addEventListener('click', () => { bag.push(t); draw(); take?.(t); b.classList.add('got'); chime(); }); return b; })); draw(); sheet('menu');
  }
  const fade = f => { $('fade').classList.add('on'); setTimeout(() => { f(); setTimeout(() => $('fade').classList.remove('on'), 120); }, calm ? 0 : 330); };
  function enter(k) { if (car) getOut(); back = { x: P.x, z: P.z, yaw: P.yaw }; level = levels[k]; city.city.visible = false; level.g.visible = true; P.x = level.start.x; P.z = level.start.z; P.y = 0; P.yaw = k === 'palika' ? 1.35 : 0; P.pitch = 0; toast(level.title, level.sub); }
  function leave() { if (!level) return; level.g.visible = false; city.city.visible = true; level = null; Object.assign(P, back); P.yaw += Math.PI; P.y = ground(P.x, P.z); }
  function use() {
    if (car) return getOut(); if (!focus) return; const f = focus; if (f.type === 'drive') return getIn(f.e); if (f.type === 'talk') return talk(f.e);
    if (f.type === 'metro' || f.type === 'palika') fade(() => enter(f.type)); else if (f.type === 'up') fade(leave); else if (f.type === 'cart') menu(f.name, 'जो पसंद हो चुनें', f.items);
    else if (f.type === 'shop') { const s = f.u.shop; let n = f.u.n || 0; menu(s.name, `${[s.addr, s.note].filter(Boolean).join(' · ')}`, kinds[s.kind].items, t => { if (food.includes(s.kind) && f.u.room && n < 5) dish(f.u, t, n++); f.u.n = n; }); }
  }
  // talking: whoever is spoken to stops, turns round and answers
  let speech = null; const talk = e => {
    const seat = ['sit', 'eat', 'chat', 'grass', 'ride'].includes(e.kind), ry = Math.atan2(P.x - e.m.elements[12], P.z - e.m.elements[14]); if (speech) hush();
    speech = { e, was: e.kind, till: T0 + 5.5, m: e.m.clone(), ry }; if (e.walker) { e.walker.rest = 5.5; e.walker.to = ry; e.play('wait'); setTimeout(() => e.walker.rest > 0 && e.play('talk'), 250); } else if (!seat && !['serve', 'cook', 'till', 'fold', 'wipe'].includes(e.kind)) { e.play('talk'); speech.turn = 1; }
    P.face = ry + Math.PI; me.play('wait'); $('say').textContent = lineFor({ kind: speech.was }); $('say').classList.add('on'); [180, 210, 165, 200, 175].forEach((f, i) => setTimeout(() => tone(f * (e.i > 8 && e.i < 14 ? 1.7 : 1), .13, .03, 'triangle'), i * 140));
  }, hush = () => { const { e, was, m, turn } = speech; if (turn) { e.m.copy(m); } if (!e.walker) e.play(was); $('say').classList.remove('on'); speech = null; };
  // driving: any parked vehicle can be taken for a round
  let car = null; const getIn = e => { car = e; e.v = 0; e.y = 0; e.solid[2] = 0; const q = e.m.elements; P.x = q[12]; P.z = q[14]; e.ry = Math.atan2(q[8], q[10]); P.yaw = e.ry + Math.PI; P.pitch = -.12; me.hide = 1; if (['auto', 'moto', 'scooter'].includes(e.k)) { mount(cars.fleet, e); e.on[0][0].hide = 0; } toast('चलिए!', touch ? 'तीर से चलाएँ, उतरने के लिए लाल button' : '↑ आगे, ↓ brake/पीछे, ← → मोड़ें, E से उतरें'); engine(1); };
  const getOut = () => { const e = car; car = null; engine(0); if (e.on) folk.drop(e); e.on = null; e.solid[0] = P.x; e.solid[1] = P.z; e.solid[2] = e.k === 'moto' || e.k === 'scooter' ? .7 : 1.15; me.hide = 0; out: for (let r = 1.6; r < 9; r += .5) for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI, 0, 2.2, -2.2]) { const x = P.x + Math.sin(e.ry + a) * r, z = P.z + Math.cos(e.ry + a) * r; if (!hits(x, z)) { P.x = x; P.z = z; break out; } } P.y = ground(P.x, P.z); P.pitch = 0; };
  const drive = dt => {
    const e = car, big = e.k === 'bus', two = e.k === 'moto' || e.k === 'scooter', len = big ? 5 : two ? .8 : 1.7, top = e.k === 'auto' ? 13 : 21, gas = Math.max(-1, Math.min(1, (keys.KeyW || keys.ArrowUp || 0) - (keys.KeyS || keys.ArrowDown || 0) - joy.y)), st = Math.max(-1, Math.min(1, (keys.KeyA || keys.ArrowLeft || 0) - (keys.KeyD || keys.ArrowRight || 0) - joy.x));
    e.v += (gas * (gas * e.v < 0 ? 15 : gas > 0 ? 6.5 : 4) - e.v * (gas ? .16 : .7) - (keys.Space ? Math.sign(e.v) * 13 : 0)) * dt; e.v = Math.max(-5, Math.min(top, e.v)); if (!gas && Math.abs(e.v) < .12) e.v = 0;
    e.steer += (st * (.62 / (1 + Math.abs(e.v) * .075)) - e.steer) * Math.min(1, dt * 7); const turn = e.v * Math.tan(e.steer) / (len * 1.55) * dt, ry = e.ry + turn, dx = Math.sin(ry) * e.v * dt, dz = Math.cos(ry) * e.v * dt, bad = (x, z) => [-len, 0, len].some(k => hits(x + Math.sin(ry) * k, z + Math.cos(ry) * k)) || cars.list.some(c => { const q = c.e.m.elements; return Math.hypot(q[12] - x, q[14] - z) < c.h * .75 + len * .75 && (q[12] - x) * dx + (q[14] - z) * dz > 0; });
    if (!bad(P.x + dx, P.z + dz)) { P.x += dx; P.z += dz; e.ry = ry; } else if (bad(P.x, P.z)) { P.x += dx * .5; P.z += dz * .5; e.ry = ry; } else { if (Math.abs(e.v) > 2.5) { tone(70, .25, .3, 'sawtooth'); shake = Math.min(1, Math.abs(e.v) / 12); } e.v *= -.25; }
    const y0 = ground(P.x + Math.sin(e.ry) * len, P.z + Math.cos(e.ry) * len), y1 = ground(P.x - Math.sin(e.ry) * len, P.z - Math.cos(e.ry) * len); e.y += ((y0 + y1) / 2 - e.y) * Math.min(1, dt * 10); e.tilt = (e.tilt || 0) + (Math.atan2(y1 - y0, len * 2) - gas * .012 - (e.tilt || 0)) * Math.min(1, dt * 8); e.lean = (e.lean || 0) + ((two ? -1 : .28) * e.steer * Math.min(1, Math.abs(e.v) / 9) * .8 - (e.lean || 0)) * Math.min(1, dt * 6);
    e.spin += e.v * dt; e.m.makeRotationFromEuler(new T.Euler(e.tilt, e.ry, e.lean * (two ? 1 : .25), 'YXZ')).setPosition(P.x, e.y + .01, P.z); carry(e); P.y = e.y; if (!looking) P.yaw = wrap(P.yaw + wrap(e.ry + Math.PI - P.yaw) * Math.min(1, dt * 2.6)); engine(1, Math.abs(e.v)); $('speed').textContent = `${Math.round(Math.abs(e.v) * 3.6)} km/h`;
  };
  let shake = 0, looking = 0, eng = null; const engine = (on, v = 0) => { document.body.classList.toggle('drive', !!on); if (!ac) return; if (on && !eng) { eng = { o: ac.createOscillator(), g: ac.createGain(), f: ac.createBiquadFilter() }; eng.o.type = 'sawtooth'; eng.f.type = 'lowpass'; eng.f.frequency.value = 260; eng.o.connect(eng.f).connect(eng.g).connect(mg); eng.o.start(); } if (eng) { eng.o.frequency.setTargetAtTime(38 + v * 5.5 % 60 + v * 1.5, ac.currentTime, .08); eng.g.gain.setTargetAtTime(on ? .11 : 0, ac.currentTime, .1); } };
  $('use').addEventListener('click', use);
  const view3 = () => { third = third ? 0 : 1; toast(third ? 'पीछे से देखें' : 'अपनी आँखों से देखें'); }; let third = 1; $('bEye').addEventListener('click', view3);
  const bird = () => { if (level || car) return; drone = drone ? 0 : 1; toast(drone ? 'ऊपर से CP' : 'वापस पैदल', drone ? 'V या यही बटन दबाकर नीचे उतरें' : ''); }; $('bBird').addEventListener('click', bird);

  // sound: soft city hum, horns now and then, no recordings
  const sound = on => { if (on && !ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); mg = ac.createGain(); mg.connect(ac.destination); const n = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = n.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .985 + (Math.random() * 2 - 1) * .03; d[i] = l; } const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = n; s.loop = true; f.type = 'lowpass'; f.frequency.value = 480; s.connect(f).connect(mg); s.start(); setInterval(() => { if (ac.state === 'running' && !level && !document.hidden && Math.random() < .5) tone([390, 430, 350][Math.floor(Math.random() * 3)], .16, .018, 'square'); }, 4200); } catch { return; } } if (mg) mg.gain.value = on ? .5 : 0; if (on) ac?.resume(); $('bSound').textContent = on ? 'आवाज़ बंद करें' : 'आवाज़ चालू करें'; $('bSound').dataset.on = on ? 1 : ''; };
  const tone = (f, t, v, ty = 'sine') => { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = ty; o.frequency.value = f; g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + t); o.connect(g).connect(mg); o.start(); o.stop(ac.currentTime + t); }, chime = () => { tone(660, .3, .16); setTimeout(() => tone(990, .4, .12), 90); };
  $('bSound').addEventListener('click', () => sound(!$('bSound').dataset.on));

  const start = () => { if (mode === 'walk') return; mode = 'walk'; document.body.classList.add('walk'); sound(true); front(shopUnits.find(u => u.shop.name === "Wenger's")); $('view').focus(); toast('A Block, Inner Circle', 'तीर वाले button से चलें, screen को खींचकर देखें। दरवाज़े खुले हैं।'); };
  $('go').addEventListener('click', start); $('go').disabled = $('goTour').disabled = false; $('goTour').textContent = 'सैर शुरू करें'; $('load').textContent = `${total} दुकानें, 8 metro gates और Palika Bazaar तैयार हैं`;

  // guided tour: a short film of moving shots, no controls needed
  let shot = -1, shotT = 0, cut = 0; const A = V(), B = V();
  const at = q => q.shop ? (u => toWorld(u, q.x, q.z, FLOOR + (q.y ?? 1.6)))(shopUnits.find(u => u.shop.name === q.shop)) : q.level ? V(q.x, levels[q.level].Y + q.y, q.z) : pol(q.r, q.b, q.y ?? 1.8);
  function cue(i) { shot = (i + shots.length) % shots.length; shotT = 0; const s = shots[shot]; if (s.time !== undefined) { setTime(s.time); $('time').value = s.time; } for (const k in levels) levels[k].g.visible = k === s.level; city.city.visible = !s.level; level = s.level ? levels[s.level] : null; back = level ? { x: 0, z: -155, yaw: 0 } : back; const c = at(s.from); P.x = c.x; P.z = c.z; if (!level) for (let k = 0; k < 4; k++) rooms(); $('tTitle').textContent = s.title; $('tText').textContent = s.text; $('tBar').style.width = `${(shot + 1) / shots.length * 100}%`; }
  const next = d => { if (cut) return; cut = 1; $('fade').classList.add('on'); setTimeout(() => { if (mode === 'tour') cue(shot + d); setTimeout(() => { $('fade').classList.remove('on'); cut = 0; }, 160); }, 330); };
  const tour = () => { mode = 'tour'; drone = 0; sheet(); document.body.classList.remove('walk'); document.body.classList.add('tour'); sound(true); shot = -1; next(1); };
  const stopTour = () => { const s = shots[shot] || shots[0]; for (const k in levels) levels[k].g.visible = false; city.city.visible = true; level = null; document.body.classList.remove('tour'); mode = 'title'; start(); 
    if (s.level) { const g = spots.find(q => q.type === s.level); P.x = g.x; P.z = g.z; enter(s.level); }
    else if (s.inside) front(shopUnits.find(u => u.shop.name === s.stop));
    else if (!s.high) { const c = at(s.to), l = at(s.look2 || s.look); if (!hits(c.x, c.z)) { P.x = c.x; P.z = c.z; P.yaw = Math.atan2(c.x - l.x, c.z - l.z); P.pitch = 0; P.y = ground(P.x, P.z); } }
    if (!s.level) toast(s.title, 'तीर से चलें, screen खींचकर देखें'); };
  $('goTour').addEventListener('click', tour); $('bTour').addEventListener('click', tour); $('tNext').addEventListener('click', () => next(1)); $('tPrev').addEventListener('click', () => next(-1)); $('tWalk').addEventListener('click', stopTour);
  const film2 = dt => { if (shot < 0) return; const s = shots[shot], d = s.sec || 8; shotT += dt; const k = Math.max(0, Math.min(1, shotT / d)), e = calm ? .5 : k; A.copy(at(s.from)).lerp(B.copy(at(s.to)), e); cam.position.copy(A); P.x = A.x; P.z = A.z; A.copy(at(s.look)).lerp(B.copy(at(s.look2 || s.look)), e); cam.lookAt(A); camP.copy(cam.position); if (k >= 1) next(1); };

  // input
  const turn = (dx, dy, k) => { P.yaw = wrap(P.yaw - dx * k); P.pitch = Math.max(-1.2, Math.min(1.2, P.pitch - dy * k)); };
  // keys always walk, whatever was pressed last; only typing in the search box keeps them
  addEventListener('keydown', e => {
    if (mode === 'tour') { if (e.code === 'ArrowRight') next(1); if (e.code === 'ArrowLeft') next(-1); if (e.code === 'Escape') stopTour(); return; } if (mode !== 'walk') return; if (e.code === 'Escape') return sheet();
    if (e.target.id === 'q' || e.target.tagName === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey) return; const tab = e.target.closest?.('button') && (e.code === 'Enter' || e.code === 'Space'); if (tab) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = 1;
    if (e.code === 'KeyE') $('menu').hidden ? use() : sheet(); if (e.code === 'KeyV') bird(); if (e.code === 'KeyC') view3(); if (e.code === 'KeyH') horn(); if (e.code === 'KeyM') { e.preventDefault(); places(); } });
  const horn = () => { tone(415, .35, .2, 'square'); tone(520, .35, .14, 'square'); };
  for (const b of document.querySelectorAll('#pad [data-k]')) { const k = b.dataset.k, off = () => { keys[k] = 0; b.classList.remove('on'); }; b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { } if (k === 'run') { P.run = !P.run; b.classList.toggle('on', P.run); return; } keys[k] = 1; b.classList.add('on'); }); if (k !== 'run') for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, off); b.addEventListener('contextmenu', e => e.preventDefault()); }
  $('time').addEventListener('change', () => $('view').focus()); addEventListener('keyup', e => keys[e.code] = 0); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
  const v = $('view'), drag = {}; v.addEventListener('contextmenu', e => e.preventDefault());
  v.addEventListener('pointerdown', e => { if (mode !== 'walk') return; if (document.activeElement !== v) v.focus({ preventScroll: true }); v.setPointerCapture(e.pointerId); drag[e.pointerId] = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, joy: e.pointerType === 'touch' && false }; looking = 1; if (drag[e.pointerId].joy) { $('stick').style.cssText = `left:${e.clientX}px;top:${e.clientY}px;opacity:1`; } });
  addEventListener('pointermove', e => { const d = drag[e.pointerId]; if (!d) return; if (d.joy) { const x = e.clientX - d.sx, y = e.clientY - d.sy, l = Math.max(1, Math.hypot(x, y) / 52); joy.x = x / l / 52; joy.y = y / l / 52; $('stick').firstElementChild.style.transform = `translate(${joy.x * 38}px,${joy.y * 38}px)`; } else { turn(e.clientX - d.x, e.clientY - d.y, e.pointerType === 'touch' ? .0052 : .004); d.x = e.clientX; d.y = e.clientY; } });
  const up = e => { if (drag[e.pointerId]?.joy) { joy.x = joy.y = 0; $('stick').style.opacity = 0; $('stick').firstElementChild.style.transform = ''; } delete drag[e.pointerId]; if (!Object.keys(drag).length) looking = 0; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);

  // map, north up
  const mc = $('map'), mg2 = mc.getContext('2d'), ms = 360, base = document.createElement('canvas'); mc.width = mc.height = base.width = base.height = ms; { const g = base.getContext('2d'), k = ms / 2 / 385; g.translate(ms / 2, ms / 2); const ring = (r0, r1, a, b, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r1 * k, (a - 90) * D, (b - 90) * D); g.arc(0, 0, r0 * k, (b - 90) * D, (a - 90) * D, true); g.fill(); }; ring(0, 385, 0, 359.99, '#8d8a86'); g.strokeStyle = '#8d8a86'; ring(0, 104, 0, 359.99, '#7f9c58'); ring(0, 24, 0, 359.99, '#d9b79a'); ring(152, 306, 187, 239, '#a9ba83'); for (const [id, r, a, b] of blocks) { ring(...(r === 'in' ? [163, 222] : r === 'out' ? [248, 298] : [351, 371]), a + (r === 'far' ? 0 : r === 'in' ? 3 : 2), b - (r === 'far' ? 0 : r === 'in' ? 3 : 2), '#fbf7ee'); const c = pol(r === 'in' ? 194 : r === 'out' ? 272 : 361, (a + b) / 2); g.fillStyle = '#1b2b4b'; g.font = '700 17px Mukta, sans-serif'; g.textAlign = 'center'; r !== 'far' && g.fillText(id, c.x * k, c.z * k + 6); } for (const u of shopUnits) { g.fillStyle = food.includes(u.shop.kind) ? '#c2412d' : '#2f5ea8'; const c = pol(u.ring === 'in' ? 168 : u.ring === 'out' ? 292 : 356, u.b); g.beginPath(); g.arc(c.x * k, c.z * k, 2, 0, 7); g.fill(); } }
  const drawMap = () => { const k = ms / 2 / 385; mg2.clearRect(0, 0, ms, ms); mg2.drawImage(base, 0, 0); let x = level ? back.x : P.x, z = level ? back.z : P.z; const r = Math.hypot(x, z); if (r > 374) { x *= 374 / r; z *= 374 / r; } mg2.save(); mg2.translate(ms / 2 + x * k, ms / 2 + z * k); mg2.rotate(-P.yaw); mg2.fillStyle = '#e0115f'; mg2.strokeStyle = '#fff'; mg2.lineWidth = 3; mg2.beginPath(); mg2.moveTo(0, -15); mg2.lineTo(10, 11); mg2.lineTo(0, 6); mg2.lineTo(-10, 11); mg2.closePath(); mg2.stroke(); mg2.fill(); mg2.restore(); };
  const whereAmI = () => { if (level) return level.title; if (room) return room.shop.name; const r = Math.hypot(P.x, P.z), b = bearing(P.x, P.z), q = onRoad(r, b, 9); if (r < R.lawn) return 'Central Park'; if (q && r > R.parkEdge) return q.hi; const ring = r < 235 ? 'in' : r < 320 ? 'out' : 'far', bl = blocks.find(k => k[1] === ring && (b >= k[2] && b <= k[3] || b + 360 >= k[2] && b + 360 <= k[3])), nm = bl && (bl[0] === 'Regal' ? 'Regal Building' : bl[0] + ' ब्लॉक'); return (r < 200 ? 'Inner Circle' : r < 262 ? 'Middle Circle' : r < 372 ? 'Outer Circle' : 'CP के बाहर') + (nm && r > 150 && r < 372 && !(r > 310 && r < 340) ? ', ' + nm : ''); };

  // keep the nearest shops furnished, let go of far ones
  let queueT = 0; function rooms() { if (level) return; const d = shopUnits.map(u => [u, Math.hypot(u.o.x - P.x, u.o.z - P.z)]).sort((a, b) => a[1] - b[1]); const next = d.find(([u, m], i) => !u.room && m < 48 && i < (touch ? 5 : 9)); if (next) city.city.add(furnish(next[0])); for (const [u, m] of d) if (u.room && m > 75) { dropRoom(u); u.n = 0; } }
  let last = performance.now(), slow = 0, tick = 0, T0 = 0; const camP = V(0, 0, 0), eye = V();
  function frame(now) {
    const raw = Math.min(1, (now - last) / 1000), real = Math.min(.25, raw), dt = Math.min(.05, real); last = now; T0 += dt; const t = T0; tick++;
    if (mode === 'walk' && !drone && car) drive(dt); else if (mode === 'walk' && !drone) {
      const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y, s = (keys.KeyD || 0) - (keys.KeyA || 0) + joy.x, tl = (keys.ArrowLeft || 0) - (keys.ArrowRight || 0); P.yaw = wrap(P.yaw + tl * dt * 1.9);
      const l = Math.hypot(f, s), run = P.run || keys.ShiftLeft || keys.ShiftRight || Math.hypot(joy.x, joy.y) > .97, want = l > .05 ? (room || level ? run ? 3.6 : 1.9 : run ? 6.6 : 2.3) * Math.min(1, l) : 0; P.v = (P.v || 0) + (want - (P.v || 0)) * Math.min(1, dt * 8); const x0 = P.x, z0 = P.z;
      if (l > .05) { const c = Math.cos(P.yaw), n = Math.sin(P.yaw), dx = (s * c - f * n) / l, dz = (-s * n - f * c) / l; P.dx = dx; P.dz = dz; P.face = wrap(P.face + wrap(Math.atan2(dx, dz) - P.face) * Math.min(1, dt * 9)); } else if (tl && !third) P.face = P.yaw + Math.PI;
      if (P.v > .06) { const sp = P.v * dt; move(P.dx * sp, P.dz * sp); P.bob += sp * 1.9; }
      const went = Math.hypot(P.x - x0, P.z - z0), pace = went / Math.max(dt, .001); me.v = (me.v || 0) + (pace - (me.v || 0)) * Math.min(1, dt * 12);
      if (me.v > .35) { me.play(me.v > 3.1 ? 'run' : 'walk', 0); me.led = 1; me.t = (me.t + went / me.stride) % 1; } else { if (me.kind === 'walk' || me.kind === 'run') me.play('wait'); me.led = 0; }
      P.y += (ground(P.x, P.z) - P.y) * Math.min(1, dt * 12);
    }
    if (speech) { const e = speech.e; if (speech.turn) { const q = e.m.elements, a = Math.atan2(q[8], q[10]); e.m.makeRotationY(a + wrap(speech.ry - a) * Math.min(1, dt * 5)).setPosition(q[12], q[13], q[14]); } if (T0 > speech.till || Math.hypot(e.m.elements[12] - P.x, e.m.elements[14] - P.z) > 5) hush(); }
    const Y = level ? level.Y : 0;
    if (mode === 'tour') film2(raw); else if (mode === 'title' || drone) { const a = mode === 'title' ? 200 + (calm ? 0 : t * 1.6) : 0; if (mode === 'title') { eye.copy(pol(330, a, 112)); camP.copy(eye); cam.position.copy(camP); cam.lookAt(V(0, innerWidth < 760 ? -8 : 10, 0)); } else { const f = V(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)), k = ((keys.KeyW || 0) - (keys.KeyS || 0) - joy.y) * dt * 60, s = ((keys.KeyD || 0) - (keys.KeyA || 0) + joy.x) * dt * 60; const nx = P.x + f.x * k - f.z * s, nz = P.z + f.z * k + f.x * s; if (Math.hypot(nx, nz) < 560) { P.x = nx; P.z = nz; } eye.set(P.x - f.x * 60, 95, P.z - f.z * 60); camP.lerp(eye, Math.min(1, dt * 3)); cam.position.copy(camP); cam.lookAt(P.x + f.x * 30, 0, P.z + f.z * 30); } wasUp = 1; }
    else { if (wasUp && hits(P.x, P.z)) { for (let r = 1; r < 40 && hits(P.x, P.z); r++) for (let a = 0; a < 12; a++) { const x = P.x + r * .8 * Math.sin(a), z = P.z + r * .8 * Math.cos(a); if (!hits(x, z)) { P.x = x; P.z = z; break; } } } wasUp = 0; 
      // camera behind the shoulder; pulled in when a wall is in the way
      const v3 = third || car, reach = !v3 ? 0 : car ? (car.k === 'bus' ? 12 : 6.2) : room ? 2.1 : level ? 2.5 : 3.1, c = Math.cos(P.yaw), n = Math.sin(P.yaw), cp = Math.cos(P.pitch), sh = car || !v3 ? 0 : .42, hy = Y + P.y + (car ? 1.75 : v3 ? 1.58 : 1.66 + (calm ? 0 : Math.sin(P.bob) * .024)); let k = 0; for (; k < reach; k += .15) { const q = Math.min(1, (k + .25) / 1.2) * sh; if (hits(P.x + n * cp * (k + .25) + c * q, P.z + c * cp * (k + .25) - n * q, !car || k > 0)) break; }
      if (car) k = reach; P.back = k < (P.back ?? reach) ? k : (P.back ?? reach) + (k - (P.back ?? reach)) * Math.min(1, dt * 4); const B = v3 ? P.back : 0, q = Math.min(1, B / 1.2) * sh, lowest = Y + ground(P.x, P.z) + .35, top = level ? Y + level.roof : room ? FLOOR + 4 : 1e3; shake = Math.max(0, shake - dt * 2.5);
      cam.position.set(P.x + n * cp * B + c * q, Math.max(lowest, Math.min(top, hy - Math.sin(P.pitch) * B + (car ? .55 : B * .06))) + (shake && !calm ? Math.sin(t * 60) * shake * .06 : 0), P.z + c * cp * B - n * q); cam.rotation.set(P.pitch - (car ? .06 : 0), P.yaw, 0); camP.copy(cam.position);
      me.hide = car || !v3 || B < .55 ? 1 : 0; me.tag = level ? Object.keys(levels).find(k => levels[k] === level) : 'city'; me.m.makeRotationY(P.face).setPosition(P.x, Y + P.y, P.z); }
    if (mode !== 'walk' || drone) me.hide = 1;
    const C = cam.position; sky.position.copy(C); skyU.t.value = t; fl.time.value = calm ? 0 : t; sky.visible = !level;
    const far = mode === 'title' || drone || mode === 'tour' && shots[shot]?.high; if (sc.right !== (far ? 370 : 70)) { sc.right = sc.top = far ? 370 : 70; sc.left = sc.bottom = -sc.right; sc.updateProjectionMatrix(); sun.shadow.normalBias = far ? .25 : .06; } sc.far = far ? 800 : 400; scene.fog.near = far ? 380 : 160; scene.fog.far = far ? 1150 : 760;
    { const g = far ? 2 : 1, x = far && mode === 'title' ? 0 : Math.round(P.x / g) * g, z = far && mode === 'title' ? 0 : Math.round(P.z / g) * g; sun.target.position.set(x, 0, z); sun.position.set(x + sunDir.x * (far ? 420 : 200), sunDir.y * (far ? 420 : 200), z + sunDir.z * (far ? 420 : 200)); }
    if (!level) { const angry = cars.tick(dt, P.x, P.z, car ? 2 : 0); if (angry && T0 > (P.horn || 0) && mode === 'walk') { P.horn = T0 + 3; tone(400 + angry % 5 * 25, .4, .06, 'square'); } cars.fleet.tick(cam, far ? 900 : 420); people.tick(dt, t, P.x, P.z); birds.tick(dt, t, P.x, P.z); if (tick % 5 === 0) rooms(); } else level.tick?.(t, dt, P.x, P.z);
    folk.tick(dt, cam, level ? Object.keys(levels).find(k => levels[k] === level) : 'city', far ? 420 : 170);
    if (tick % 6 === 0) {
      const u = level ? null : unitAt(P.x, P.z); let inn = null; if (u?.shop && !drone) { const [, lz] = toLocal(u, P.x, P.z); if (lz < -.8) inn = u; } if (inn !== room) { room = inn; if (room && mode === 'walk') { visit(room.key); toast(room.shop.name, [room.shop.addr, room.shop.note || kinds[room.shop.kind].hi].join(' · ')); } }
      focus = null; if (mode === 'walk' && !drone) { if (room?.room) { const [lx, lz] = toLocal(room, P.x, P.z); if (Math.hypot(lx - room.serveX, lz - room.serve) < 3.4) focus = { type: 'shop', u: room, label: food.includes(room.shop.kind) ? 'Counter पर order करें' : 'सामान देखें' }; } else { let best = 9; for (const q of level ? level.spots : spots) { const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < q.r && d < best) { best = d; focus = q; } } if (!focus && !level) { let n = 2.7; for (const e of cars.parked) { const d = Math.hypot(e.m.elements[12] - P.x, e.m.elements[14] - P.z); if (d < n) { n = d; focus = { type: 'drive', e, label: e.k === 'auto' ? 'Auto चलाएँ' : e.k === 'moto' || e.k === 'scooter' ? 'गाड़ी पर बैठें' : 'गाड़ी चलाएँ' }; } } } } if (!focus && !car && !speech) { let n = 2; for (const e of folk.all) { if (e === me || e.tag !== me.tag || e.doll || e.hide || e.kind === 'run' || e.kind === 'ride') continue; const q = e.m.elements, d = Math.hypot(q[12] - P.x, q[14] - P.z); if (d < n && Math.abs(q[13] - Y - P.y) < 1.2) { n = d; focus = { type: 'talk', e, label: 'बात करें' }; } } } if (car) focus = { type: 'out', label: 'उतरें' }; }
      $('use').hidden = !focus || !$('menu').hidden; if (focus) $('useT').textContent = focus.label; $('where').textContent = whereAmI(); drawMap();
      const L = level ? level.lights.map(p => [p, p.distanceToSquared(C)]).sort((a, b) => a[1] - b[1]) : night > .2 ? city.lamps.map(p => [p, p.distanceToSquared(C)]).sort((a, b) => a[1] - b[1]) : []; pool.forEach((l, i) => { l.intensity = L[i] ? level ? 7 : night * 17 : 0; if (L[i]) l.position.copy(L[i][0]); }); const lr = (mode === 'tour' ? shots[shot]?.inside : room) || level; roomLight.intensity = level ? 5 : lr ? 11 : 0; hemi.intensity = level ? .75 : hemiAt; scene.environmentIntensity = level ? .3 : .55; if (lr) roomLight.position.set(P.x, Y + 3.2, P.z);
      sun.visible = !level;
    }
    const scr = shopUnits.find(u => u.room?.userData.screen); if (scr && tick % 3 === 0) film(scr.room.userData.screen, t);
    if (tick > 60) { slow = slow * .97 + real * .03; if (slow > .04 && tick % 90 === 0 && fx) { fx.dispose(); fx = null; slow = 0; } else if (slow > .034 && tick % 90 === 0 && pr > .75) { folk.near = Math.min(folk.near, 10); cars.fleet.near = Math.min(cars.fleet.near, 5); pr = Math.max(.75, pr * .82); gl.setPixelRatio(pr); size(); } }
    // shadows of a still city do not need redrawing every frame
    const every = far ? 24 : touch ? 3 : 1; gl.shadowMap.autoUpdate = false; if (tick % every === 0 || tick < 4 || far !== wasFar || shot !== wasShot) gl.shadowMap.needsUpdate = true; wasFar = far; wasShot = shot;
    if (fx) fx.render(dt); else gl.render(scene, cam); requestAnimationFrame(frame);
  }
  let wasUp = 1, wasFar, wasShot;
  requestAnimationFrame(frame);
  window.cp = { me, cars, use, focus: () => focus, car: () => car, ground, keys, levels, third: v => third = v, P, scene, folk, tour, cue, slowT: (v = -1e6) => shotT = v, sheet, noFx: () => { fx = null; }, units: shopUnits, front, start, hits, spots, enter, leave, setTime, move, gl, setYaw: (y, p = 0) => { P.yaw = y; P.pitch = p; }, go, toWorld, state: () => ({ mode, tick, tris: gl.info.render.triangles, calls: gl.info.render.calls, room: room?.shop.name, focus: focus?.label, where: whereAmI(), pr, slow }) };
}
boot().catch(e => { console.error(e); document.getElementById('load').textContent = 'कुछ गड़बड़ हुई: ' + e.message; });
