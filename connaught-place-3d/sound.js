// Everything you hear. Nothing is recorded: each sound is computed here once, then played from where it happens (cars, stalls, doors, trains).
// Spoken Hindi uses the voice the phone or computer already has; without one, hawkers further off still call wordlessly.
import { pol } from './kit.js';

const SR = 22050, TAU = Math.PI * 2, R = Math.random, r2 = (a, b) => a + R() * (b - a), any = a => a[Math.floor(R() * a.length)];
const pole = (f, bw) => { const r = Math.exp(-Math.PI * bw / SR), a = 2 * r * Math.cos(TAU * f / SR), b = -r * r, g = (1 - r) * Math.sqrt(1 - 2 * r * Math.cos(2 * TAU * f / SR) + r * r); let y = 0, z = 0; return x => { const o = g * x + a * y + b * z; z = y; y = o; return o; }; };
const low = f => { const k = 1 - Math.exp(-TAU * f / SR); let y = 0; return x => y += (x - y) * k; };
const buf = (sec, f) => { const d = new Float32Array(Math.floor(sec * SR)); for (let i = 0; i < d.length; i++) d[i] = f(i / SR, i); return d; };
const level = (d, peak) => { let m = 1e-9; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] *= peak / m; return d; };
/** the end flows into the start, so the loop has no click */
const seamless = (d, sec = .3) => { const n = Math.floor(sec * SR), o = d.slice(0, d.length - n); for (let i = 0; i < n; i++) { const w = i / n; o[i] = d[i] * Math.sqrt(w) + d[o.length + i] * Math.sqrt(1 - w); } return o; };

// ---- a throat: pulses through three resonances that glide from vowel to vowel
const VOWEL = { a: [730, 1200, 2500], i: [310, 2200, 2950], u: [330, 900, 2300], e: [460, 1900, 2600], o: [510, 920, 2450], A: [640, 1100, 2400] };
/** adds one speaker into d from sample s0. notes: [vowel, seconds, pitch, strength] */
function voice(d, s0, notes, { fem = 0, gain = 1, breath = .06 } = {}) {
  const k = fem ? 1.16 : 1; let y = [0, 0, 0], z = [0, 0, 0], ph = 0, F = (VOWEL[notes[0][0]] || VOWEL.a).map(v => v * k), n = s0, f0 = notes[0][2], amp = 0, last = 0;
  for (const [v, sec, pitch, loud] of notes) {
    const T = VOWEL[v] || VOWEL.a, len = Math.floor(sec * SR), rest = v === '-', noisy = R() < .4; for (let i = 0; i < len; i++, n++) {
      if (n >= d.length) return; const t = i / len; f0 += (pitch * (1 + .018 * Math.sin(n / SR * TAU * 5.4)) - f0) * .0009; amp += ((rest ? 0 : loud * Math.min(1, t * 9 + .12) * Math.min(1, (1 - t) * 5 + .15)) - amp) * .006;
      ph += f0 / SR; if (ph >= 1) ph -= 1; const open = ph < .62 ? Math.sin(Math.PI * ph / .62) ** 2 : 0, src = (open - last) * 5 + (R() - .5) * breath * open + (noisy && i < .035 * SR && !rest ? (R() - .5) * .3 : 0); last = open; let o = 0;
      for (let q = 0; q < 3; q++) { F[q] += (T[q] * k - F[q]) * .0016; const bw = [90, 120, 190][q], r = Math.exp(-Math.PI * bw / SR), w = r * y[q] * 2 * Math.cos(TAU * F[q] / SR) - r * r * z[q] + src * [.055, .05, .035][q]; z[q] = y[q]; y[q] = w; o += w; }
      d[n] += o * amp * gain;
    }
  }
}
const chatter = (sec, fem) => { const base = fem ? r2(185, 245) : r2(98, 145), N = []; let t = 0; while (t < sec) { const words = 3 + Math.floor(R() * 9), lift = r2(.95, 1.2); for (let i = 0; i < words; i++) { const s = r2(.09, .21); N.push([any(['a', 'a', 'i', 'e', 'o', 'u', 'A']), s, base * lift * (1.12 - .25 * i / words + r2(-.05, .05)), r2(.5, 1)]); t += s; if (R() < .4) { N.push(['-', r2(.03, .07), base, 0]); t += .05; } } const p = r2(.3, 1.6); N.push(['-', p, base, 0]); t += p; } return N; };
const crowdOf = (sec, n) => { const d = new Float32Array(sec * SR); for (let i = 0; i < n; i++) voice(d, 0, [['-', R() * 1.2, 120, 0], ...chatter(sec, R() < .4)], { fem: R() < .4, gain: r2(.35, 1) }); return d; };

/** each sound, by name: a function that computes it */
export const RECIPES = {
  murmur: () => level(seamless(crowdOf(9, 13)), .5), murmur2: () => level(seamless(crowdOf(7, 9)), .5),
  // hawkers calling from further off: long last syllable, as street cries have
  cry0: () => { const d = new Float32Array(2.2 * SR); voice(d, 0, [['a', .22, 190, 1], ['o', .3, 235, 1], ['-', .06, 235, 0], ['a', .2, 225, 1], ['i', .85, 250, 1], ['a', .3, 205, .7]]); return level(d, .8); },
  cry1: () => { const d = new Float32Array(2.4 * SR); voice(d, 0, [['e', .16, 175, 1], ['a', .18, 200, 1], ['a', .55, 262, 1], ['-', .1, 200, 0], ['o', .16, 215, 1], ['e', .8, 236, 1], ['a', .2, 190, .6]]); return level(d, .8); },
  cry2: () => { const d = new Float32Array(2 * SR); for (let k = 0; k < 2; k++) voice(d, Math.floor(k * .92 * SR), [['o', .13, 210, 1], ['i', .13, 222, 1], ['a', .14, 205, 1], ['A', .36, 180, .9]]); return level(d, .8); },
  // engines: one second or two of idling, sped up with the car
  auto: () => { const n = 26, d = buf(1, t => { const p = (t * n) % 1, k = Math.floor(t * n), s = 1 - .3 * (k % 2); return s * Math.exp(-p * 7) * Math.sin(TAU * p * 3.2) + .35 * Math.exp(-p * 16) * (R() - .5) + .12 * Math.sin(TAU * t * n * 8) * Math.exp(-p * 3); }); return level(d, .6); },
  moto: () => { const n = 22, a = pole(180, 90), d = buf(1, t => { const p = (t * n) % 1; return Math.exp(-p * 9) * Math.sin(TAU * p * 2.4) + a((R() - .5) * Math.exp(-p * 12)) * 1.5; }); return level(d, .6); },
  car: () => { const a = low(420), c = low(90), d = buf(2.3, t => { const q = R() - .5; return a(q) * .8 + c(q) * 3 + .1 * Math.sin(TAU * 55 * t) + .05 * Math.sin(TAU * 110 * t); }); return level(seamless(d), .5); },
  bus: () => { const n = 17, a = low(700), d = buf(2.3, t => { const p = (t * n) % 1; return Math.exp(-p * 6) * Math.sin(TAU * p * 2) + a(R() - .5) * .5 + .3 * Math.exp(-p * 22) * (R() - .5); }); return level(seamless(d), .6); },
  // horns: two reeds a third apart; buses have the long trumpet
  horn: () => level(buf(.42, t => { const e = Math.min(1, t * 60) * Math.min(1, (.42 - t) * 40); return e * [[415, 1], [523, .9]].reduce((s, [f, g]) => s + g * Math.tanh(3 * Math.sin(TAU * f * t)) * (.8 + .2 * Math.sin(TAU * f * 3 * t)), 0); }), .6),
  peep: () => level(buf(.16, t => Math.min(1, t * 90) * Math.min(1, (.16 - t) * 60) * Math.tanh(2.5 * Math.sin(TAU * 610 * t) + .8 * Math.sin(TAU * 1220 * t))), .5),
  trumpet: () => level(buf(1.1, t => { const f = [392, 494, 587, 494][Math.min(3, Math.floor(t / .2))], e = Math.min(1, t * 30) * Math.min(1, (1.1 - t) * 9); return e * (Math.tanh(4 * Math.sin(TAU * f * t)) + .5 * Math.tanh(3 * Math.sin(TAU * f * 1.26 * t))); }), .6),
  // near a stall
  sizzle: () => { const a = low(5200); let c = 0; return level(seamless(buf(2.6, () => { const q = R() - .5; if (R() < .0012) c = 1; c *= .992; const h = q - a(q); return h * (.35 + c * 1.4); })), .4); },
  boil: () => { const a = pole(420, 160), c = pole(900, 260); let g = 0; return level(seamless(buf(2.6, () => { if (R() < .0009) g = 1; g *= .9985; const q = (R() - .5) * g; return a(q) + c(q) * .7; })), .4); },
  clink: () => level(buf(.5, t => [2650, 4130, 5890, 7300].reduce((s, f, i) => s + Math.sin(TAU * f * t) * Math.exp(-t * (11 + i * 7)) / (i + 1), 0)), .5),
  // birds, dogs, insects
  crow: () => { const a = pole(1250, 260), c = pole(1900, 320), d = new Float32Array(1.3 * SR); for (let k = 0; k < 2; k++) { const s = Math.floor(k * .6 * SR); let p = 0; for (let i = 0; i < .36 * SR; i++) { const t = i / SR; p += (520 - 260 * t + 14 * R()) / SR; const x = ((p % 1) - .5 + (R() - .5) * .7) * Math.sin(Math.PI * t / .36) ** .7; d[s + i] += a(x) + c(x); } } return level(d, .55); },
  sparrow: () => { const d = new Float32Array(1.4 * SR); let s = 0; while (s < 1.2 * SR) { const f = r2(3300, 4700), n = Math.floor(r2(.045, .09) * SR); let p = 0; for (let i = 0; i < n; i++) { const t = i / n; p += (f + 1100 * Math.sin(t * 5)) / SR; d[Math.floor(s) + i] += Math.sin(TAU * p) * Math.sin(Math.PI * t); } s += n + r2(.05, .22) * SR; } return level(d, .4); },
  coo: () => level(buf(1.5, t => { const e = Math.max(0, Math.sin(Math.PI * Math.min(1, t / .28))) * .6 * (t < .28) + (t > .36 && t < 1.25 ? Math.sin(Math.PI * (t - .36) / .89) : 0); return e * Math.sin(TAU * (330 * t + 9 * Math.sin(t * 2.6))) * (.72 + .28 * Math.sin(TAU * 27 * t)); }), .4),
  flap: () => { const a = low(1500); return level(buf(1.6, t => a(R() - .5) * Math.max(0, Math.sin(TAU * 11 * t)) ** 2 * Math.exp(-t * 1.6)), .6); },
  dog: () => { const a = pole(640, 180), c = pole(1300, 260), d = new Float32Array(1.5 * SR); for (const s0 of [0, .38, .95]) { let p = 0; for (let i = 0; i < .2 * SR; i++) { const t = i / SR; p += (430 - 900 * Math.abs(t - .06)) / SR; const x = ((p % 1) - .5 + (R() - .5) * .5) * Math.sin(Math.PI * t / .2); d[Math.floor(s0 * SR) + i] += a(x) + .7 * c(x); } } return level(d, .6); },
  cricket: () => level(buf(2, t => { const c = (t * 1.5) % 1; return c < .55 ? Math.sin(TAU * 4350 * t) * Math.max(0, Math.sin(TAU * 27 * t)) ** 2 * Math.sin(Math.PI * c / .55) : 0; }), .3),
  bell: () => level(buf(4, t => [[523, 1, .9], [1050, .7, 1.4], [1568, .5, 2], [2207, .35, 3], [2930, .2, 4.5]].reduce((s, [f, g, k]) => s + g * Math.sin(TAU * f * t) * Math.exp(-t * k), 0) * Math.min(1, t * 400)), .6),
  // underfoot and overhead
  step: () => { const a = low(900), c = pole(160, 120); return level(buf(.16, t => { const q = R() - .5; return a(q) * Math.exp(-t * 55) + c(q) * 3 * Math.exp(-t * 38) + (t > .05 ? a(q) * .3 * Math.exp(-(t - .05) * 60) : 0); }), .5); },
  splash: () => { const a = low(2600), c = low(500); return level(buf(.3, t => { const q = R() - .5; return (a(q) - c(q)) * Math.exp(-t * 17) * (.6 + .4 * Math.sin(t * 140)); }), .5); },
  thunder: () => { const a = low(150), c = low(420), h = [r2(.2, .7), r2(.9, 1.7), r2(1.9, 2.8)]; return level(buf(6, t => { const q = R() - .5; return (a(q) * 3 + c(q) * .5 * Math.exp(-t * 2)) * Math.min(1, t * 3) * (Math.exp(-t * .75) + h.reduce((s, x) => s + (t > x ? .7 * Math.exp(-(t - x) * 2.6) : 0), 0)); }), .8); },
  // metro
  train: () => { const a = low(260), c = low(1500), e = pole(540, 60); return level(seamless(buf(3.2, t => { const q = R() - .5, j = Math.exp(-((t * 1.9) % 1) * 14) + .8 * Math.exp(-((t * 1.9 + .8) % 1) * 14); return a(q) * 3 + c(q) * .15 + e(q) * .5 + a(q) * j * 6; })), .7); },
  squeal: () => level(buf(1.8, t => Math.sin(Math.PI * t / 1.8) * (Math.sin(TAU * (2380 * t - 60 * t * t)) + .6 * Math.sin(TAU * (3170 * t - 90 * t * t)) + (R() - .5) * .3)), .3),
  doors: () => level(buf(1.5, t => { const k = Math.floor(t / .25), p = t % .25; return k < 6 ? Math.sin(TAU * (k % 2 ? 760 : 980) * p) * Math.min(1, p * 200) * Math.exp(-p * 9) : 0; }), .4),
  dingdong: () => level(buf(2, t => [[659, 0], [523, .38], [784, .76]].reduce((s, [f, a]) => t > a ? s + (Math.sin(TAU * f * (t - a)) + .3 * Math.sin(TAU * 2 * f * (t - a))) * Math.exp(-(t - a) * 3.4) * Math.min(1, (t - a) * 200) : s, 0)), .45),
  gate: () => level(buf(.3, t => t < .09 ? Math.sin(TAU * 1760 * t) : t > .13 && t < .16 ? (R() - .5) * 1.4 : 0), .3),
  hum: () => { const a = low(210); return level(seamless(buf(2.4, t => a(R() - .5) * 2 + .06 * Math.sin(TAU * 100 * t))), .5); }
};

// what sellers shout, by trade or by the name on the cart
export const CRIES = {
  chashma: ['चश्मे ले लो, चश्मे!', 'सौ-डेढ़ सौ में चश्मा!'], kitab: ['किताबें, novel, सब आधे दाम में!'], belt: ['बेल्ट, पर्स, असली चमड़ा!'], jhumka: ['झुमके, चूड़ियाँ, दीदी देखिए तो!'], cover: ['Mobile cover, charger, earphone!'], moza: ['सौ के तीन! सौ के तीन!'], mehndi: ['मेहंदी लगवा लो, मेहंदी!'], polish: ['पॉलिश! जूता पॉलिश!'], bhel: ['भेलपूरी, चटपटी भेलपूरी!'], chai: ['चाय गरम! गरम चाय!', 'चाय, अदरक वाली चाय!'], phool: ['गुलाब ले लो, ताज़ा गुलाब!'], gubbare: ['गुब्बारे! रंग-बिरंगे गुब्बारे!'], sharbat: ['ठंडा पानी, ठंडी शिकंजी!'],
  'मोमोज़': ['गरमा गरम मोमोज़!'], 'चाट': ['गोलगप्पे, पापड़ी चाट!'], 'कुल्फ़ी': ['कुल्फ़ी! मलाई कुल्फ़ी!'], 'पान': ['मीठा पान, सादा पान!'], 'नारियल पानी': ['नारियल पानी, ठंडा नारियल पानी!'], 'भुट्टा': ['भुट्टा गरम! नींबू मसाला भुट्टा!'], 'शिकंजी': ['ठंडी ठंडी शिकंजी!'], 'पुरानी किताबें': ['किताब, magazine, ले जाओ!'], 'छोले कुलचे': ['छोले कुलचे! गरम छोले कुलचे!'], 'आइसक्रीम': ['Ice cream! ठंडी ice cream!'],
  palika: ['आइए madam, jeans देखिए!', 'दो सौ में t-shirt, दो सौ में!', 'भैया, एक बार देख तो लो!', 'खिलौने, घड़ी, सब मिलेगा!', 'साइज़ सब है, अंदर आइए!']
};
const HOT = { chai: 'boil', bhel: 'sizzle', 'मोमोज़': 'boil', 'चाट': 'sizzle', 'छोले कुलचे': 'sizzle', 'भुट्टा': 'sizzle' };

/** the voice of the device. Hindi only: another language would read it wrongly */
export const speaker = {
  synth: typeof speechSynthesis === 'undefined' ? null : speechSynthesis, on: false, busy: 0,
  voices() { try { return (this.synth?.getVoices() || []).filter(v => /^hi([-_]|$)/i.test(v.lang)); } catch { return []; } },
  /** first: interrupts a passing cry */
  speak(text, { fem = 0, vol = 1, first = 0, rate = 1, seed = 0 } = {}) {
    const L = this.voices(); if (!this.on || !L.length || vol < .05) return false; if (this.synth.speaking || this.synth.pending) { if (!first) return false; this.synth.cancel(); }
    const F = /female|swara|kalpana|lekha|ananya|kavya|aarti|google/i, M = /(^|[^e])male|madhur|hemant|aarav|kunal|rehaan|arjun|neel/i, own = L.filter(v => fem ? F.test(v.name) : M.test(v.name) && !/female/i.test(v.name)), v = (own.length ? own : L)[seed % (own.length || L.length)];
    const u = new SpeechSynthesisUtterance(text.replace(/[“”"]/g, '').replace(/₹\s?(\d+)/g, '$1 रुपये')); u.voice = v; u.lang = 'hi-IN'; u.volume = Math.min(1, vol); u.rate = rate; u.pitch = own.length ? .92 + seed % 5 * .05 : fem ? 1.25 : .62 + seed % 4 * .05; this.synth.speak(u); return true;
  },
  stop() { try { this.synth?.cancel(); } catch { } }
};

export async function soundscape(ac, out, { stalls = [], carts = [], touch = 0 } = {}) {
  const B = {}; for (const k in RECIPES) { const d = RECIPES[k](), b = B[k] = ac.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); await new Promise(r => setTimeout(r, 0)); }
  // street goes through a wall when you are inside; halls and tunnels ring
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }, wall = ac.createBiquadFilter(); wall.type = 'lowpass'; wall.frequency.value = 9000; const wallG = gain(1, out); wall.connect(wallG);
  const near = gain(1, out), ring = ac.createConvolver(), wet = gain(0, out); { const n = Math.floor(1.7 * ac.sampleRate), ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { y += ((R() * 2 - 1) - y) * .45; d[i] = y * Math.exp(-i / n * 6.5); } } ring.buffer = ir; } near.connect(ring); ring.connect(wet);
  const place = (n, x, y, z) => { if (n.positionX) { const t = ac.currentTime; n.positionX.setTargetAtTime(x, t, .05); n.positionY.setTargetAtTime(y, t, .05); n.positionZ.setTargetAtTime(z, t, .05); } else n.setPosition(x, y, z); };
  const spot = (x, y, z, ref, to) => { const p = ac.createPanner(); p.panningModel = touch ? 'equalpower' : 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = 1.35; if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); p.connect(to); return p; };
  /** once, from a place */
  const hit = (k, x, y, z, { g = 1, rate = 1, ref = 4, bus = wall } = {}) => { const s = ac.createBufferSource(), p = spot(x, y, z, ref, bus), v = gain(g, p); s.buffer = B[k]; s.playbackRate.value = rate; s.connect(v); s.start(); s.onended = () => { v.disconnect(); p.disconnect(); }; };
  const flat = (k, g = 1, rate = 1, bus = near) => { const s = ac.createBufferSource(), v = gain(g, bus); s.buffer = B[k]; s.playbackRate.value = rate; s.connect(v); s.start(); s.onended = () => v.disconnect(); };
  const bed = (k, bus, rate = 1) => { const s = ac.createBufferSource(), v = gain(0, bus); s.buffer = B[k]; s.loop = true; s.playbackRate.value = rate; s.connect(v); s.start(0, R() * B[k].duration); return v.gain; };
  const beds = { road: bed('car', wall, .72), road2: bed('bus', wall, .81), people: bed('murmur', wall), people2: bed('murmur2', wall, 1.07), hall: bed('murmur', near, .96), hall2: bed('murmur2', near, 1.04), hum: bed('hum', near), night: bed('cricket', wall) };
  const slots = new Map(), MAX = touch ? 6 : 10; // looping things nearest the ear
  const loops = (list, dt) => {
    list.sort((a, b) => b.loud - a.loud); const keep = new Set(); for (const q of list.slice(0, MAX)) { if (q.loud < .012) break; keep.add(q.id); let s = slots.get(q.id); if (!s) { const p = spot(q.x, q.y, q.z, q.ref, q.bus || wall), v = gain(0, p), n = ac.createBufferSource(); n.buffer = B[q.k]; n.loop = true; n.connect(v); n.start(0, R() * B[q.k].duration); slots.set(q.id, s = { p, v, n }); } place(s.p, q.x, q.y, q.z); s.v.gain.setTargetAtTime(q.g, ac.currentTime, .15); s.n.playbackRate.setTargetAtTime(Math.max(.3, q.rate || 1), ac.currentTime, .12); }
    for (const [id, s] of slots) if (!keep.has(id)) { s.v.gain.setTargetAtTime(0, ac.currentTime, .12); s.n.stop(ac.currentTime + .6); s.n.onended = () => { s.v.disconnect(); s.p.disconnect(); }; slots.delete(id); } void dt;
  };
  const sellers = [...stalls.map(s => ({ x: s.x, z: s.z, k: s.k, fem: s.e?.i > 8 && s.e.i < 14, seed: s.e?.seed || 0, e: s.e })), ...carts.map((s, i) => ({ x: s.x, z: s.z, k: s.name, seed: i * 7 }))];
  const at = {}; const due = (k, a, b) => { const t = ac.currentTime; if (at[k] === undefined) at[k] = t + R() * b; if (t < at[k]) return false; at[k] = t + r2(a, b); return true; };
  const honk = (k, x, z, g = 1) => { if (k === 'bus') hit('trumpet', x, 1.5, z, { g: .5 * g, ref: 9, rate: r2(.94, 1.05) }); else if (k === 'moto' || k === 'scooter' || k === 'auto') { const rate = r2(.85, 1.1); hit('peep', x, 1, z, { g: .4 * g, ref: 6, rate }); if (R() < .7) setTimeout(() => hit('peep', x, 1, z, { g: .4 * g, ref: 6, rate }), 230); } else { const rate = r2(.88, 1.12); hit('horn', x, 1, z, { g: .4 * g, ref: 7, rate }); if (R() < .4) setTimeout(() => hit('horn', x, 1, z, { g: .35 * g, ref: 7, rate }), 520); } };
  let walked = 0, px = 0, pz = 0, first = 1, was = '', trains = [0, 0], up = 0; const prev = new Map(), stat = { cries: 0, horns: 0, spoken: 0, steps: 0 };
  return { B, honk, hit, stat, slots, beds,
    /** s: x,y,z,yaw (ear), level, room, hour, night, rain, crowd (people near), cars, honks, birdsUp, foot, food, trains, play */
    tick(dt, s) {
      const t = ac.currentTime, L = ac.listener, fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw), set = (g, v, k = .4) => g.setTargetAtTime(v, t, k); if (L.positionX) { L.positionX.setTargetAtTime(s.x, t, .03); L.positionY.setTargetAtTime(s.y, t, .03); L.positionZ.setTargetAtTime(s.z, t, .03); L.forwardX.setTargetAtTime(fx, t, .03); L.forwardZ.setTargetAtTime(fz, t, .03); L.forwardY.value = 0; L.upY.value = 1; } else { L.setPosition(s.x, s.y, s.z); L.setOrientation(fx, 0, fz, 0, 1, 0); }
      const r = Math.hypot(s.x, s.z), inside = !!s.room, below = s.level, busy = s.busy, day = 1 - s.night; set(wall.frequency, inside ? 700 : 9000); set(wallG.gain, below ? 0 : inside ? .4 : 1); set(wet.gain, below ? .32 : inside ? .05 : 0);
      const road = Math.max(Math.exp(-(Math.max(0, Math.abs(r - 130) - 15) / 22)), 1.25 * Math.exp(-(Math.max(0, Math.abs(r - 322) - 14) / 26)), .3 * Math.exp(-Math.abs(r - 235) / 18)); set(beds.road, below ? 0 : (.05 + .13 * road) * (.45 + .55 * busy)); set(beds.road2, below ? 0 : .035 * road * (.4 + .6 * busy));
      const n = Math.min(1, s.crowd / 26); set(beds.people, below || inside ? 0 : .02 + n * .2); set(beds.people2, below || inside ? 0 : n * n * .14); set(beds.hall, below ? .13 + n * .16 : inside ? .03 + Math.min(1, s.crowd / 9) * (s.food ? .17 : .08) : 0); set(beds.hall2, below ? .1 + n * .1 : inside && s.food ? .07 : 0); set(beds.hum, below ? .12 : inside ? .05 : 0); set(beds.night, below || inside || s.rain ? 0 : s.night * .035 * Math.exp(-Math.max(0, r - 100) / 9));
      const list = [];
      if (!below) {
        for (const c of s.cars) { const m = c.e.m.elements, x = m[12], z = m[14], d = Math.hypot(x - s.x, z - s.z); if (d > 75) { prev.delete(c); continue; } const k = c.e.k, w = k === 'auto' ? 'auto' : k === 'moto' || k === 'scooter' ? 'moto' : k === 'bus' ? 'bus' : 'car', g = { auto: .34, moto: .3, bus: .5, car: .22 }[w] * (.5 + c.v / 18), o = prev.get(c), vr = o === undefined ? 0 : (d - o) / Math.max(dt, .02); prev.set(c, d); list.push({ id: c, k: w, x, y: .7, z, g, ref: 4, loud: g * 4 / (4 + 1.35 * Math.max(0, d - 4)), rate: (.72 + c.v / 13) * (1 - Math.max(-14, Math.min(14, vr)) / 340) * (.94 + c.v0 % 1 * .14) }); }
        for (const q of sellers) if (HOT[q.k]) { const d = Math.hypot(q.x - s.x, q.z - s.z); if (d < 16) list.push({ id: q, k: HOT[q.k], x: q.x, y: 1, z: q.z, g: .3, ref: 1.2, loud: .3 * 1.2 / Math.max(1.2, d) * 1.5 }); }
        for (const h of s.honks) { stat.horns++; honk(h.k, h.x, h.z); }
        if (due('horn', 1.6 + 5 * (1 - busy), 5 + 12 * (1 - busy))) { const c = any(s.cars.filter(c => { const m = c.e.m.elements; return Math.hypot(m[12] - s.x, m[14] - s.z) < 130; })); if (c) { stat.horns++; honk(c.e.k, c.e.m.elements[12], c.e.m.elements[14], .75); } }
        if (!s.rain && day > .5) { if (due('crow', 9, 26)) hit('crow', s.x + r2(-40, 40), 14, s.z + r2(-40, 40), { g: .35, ref: 12, rate: r2(.9, 1.1) }); if (due('sparrow', 3, 11)) hit('sparrow', s.x + r2(-14, 14), 6, s.z + r2(-14, 14), { g: .13, ref: 6, rate: r2(.9, 1.15) }); if (r < 60 && due('coo', 4, 10)) { const c = pol(17, 184); hit('coo', c.x + r2(-6, 6), .3, c.z + r2(-6, 6), { g: .4, ref: 4, rate: r2(.92, 1.08) }); } }
        if (s.birdsUp && !up) { const c = pol(17, 184); hit('flap', c.x, 2, c.z, { g: .8, ref: 9 }); } up = s.birdsUp; if (due('dog', 40, 110)) hit('dog', s.x + r2(-60, 60), .5, s.z + r2(-60, 60), { g: .3, ref: 10, rate: r2(.85, 1.15) });
        if (due('bell', 14, 45)) { const c = pol(442, 249); if (Math.hypot(c.x - s.x, c.z - s.z) < 330) hit('bell', c.x, 6, c.z, { g: .7, ref: 34 }); } if (s.rain && due('thunder', 18, 55)) flat('thunder', .3 + R() * .25, r2(.8, 1.1), wall);
      } else if (below === 'metro') s.trains.forEach((q, i) => { const z = q.z, d = Math.abs(z), was = trains[i], moving = Math.abs(d - (was.d ?? d)) / Math.max(dt, .02), x = q.s * 13; list.push({ id: q, k: 'train', bus: near, x, y: s.y - 1, z: Math.max(-46, Math.min(46, z + (z > 0 ? -1 : 1) * Math.min(d, 40))), g: Math.min(1, moving / 9) * .9 * Math.max(0, 1 - d / 175), ref: 9, loud: moving > .1 ? 1 : 0, rate: .7 + Math.min(.5, moving / 40) }); const o = q.open; if (was.d !== undefined) { if (d < 34 && was.d >= 34 && moving > 2 && z * q.s < 0) hit('squeal', x, s.y, 0, { g: .22, ref: 9, bus: near }); if (o > 0 && !was.o || o < 1 && was.o === 1) hit('doors', x, s.y, s.z, { g: .5, ref: 6, bus: near }); } trains[i] = { d, o }; });
      if (below !== was) { was = below; at.announce = t + 4; } loops(list, dt);
      if (below === 'metro' && due('announce', 24, 34)) { flat('dingdong', .5); const line = any(['कृपया पीली रेखा के पीछे खड़े रहें।', 'कृपया यात्रियों को पहले उतरने दें।', 'यह राजीव चौक स्टेशन है। येलो लाइन और ब्लू लाइन के लिए यहाँ बदलें।', 'कृपया अपने सामान का ध्यान रखें।']); setTimeout(() => { if (speaker.speak(line, { fem: 1, vol: .8, rate: .92 })) stat.spoken++; }, 1700); } if (below === 'metro' && due('gate', 1.5, 5)) hit('gate', r2(-8, 8), s.y - .5, 26, { g: .3, ref: 4, bus: near });
      if (s.food && inside && due('clink', .7, 3.2)) hit('clink', s.x + r2(-4, 4), s.y - .6, s.z + r2(-4, 4), { g: r2(.05, .16), ref: 2, rate: r2(.8, 1.3), bus: near });
      // sellers: words close by, a call without words from further off
      if (s.play && !s.quiet && !inside && due('cry', 2.6, 6.5)) {
        if (below === 'palika') { const a = R() * 6.28, seed = Math.floor(R() * 9); stat.cries++; if (R() < .6 && speaker.speak(any(CRIES.palika), { vol: r2(.25, .6), rate: 1.12, seed })) stat.spoken++; else hit(any(['cry0', 'cry1', 'cry2']), s.x + Math.sin(a) * 14, s.y, s.z + Math.cos(a) * 14, { g: .3, ref: 4, rate: r2(.9, 1.15), bus: near }); }
        else if (!below) { const near_ = sellers.map(q => [q, Math.hypot(q.x - s.x, q.z - s.z)]).filter(q => q[1] < 48).sort((a, b) => a[1] - b[1]); const c = near_[0]?.[1] < 11 && R() < .55 ? near_[0] : any(near_); if (c) { const [q, d] = c; stat.cries++; if (d < 13 && speaker.speak(any(CRIES[q.k] || CRIES.gubbare), { fem: q.fem, vol: Math.min(.9, 3.2 / Math.max(2.5, d)), rate: 1.08, seed: q.seed })) { stat.spoken++; if (q.e) q.e.say = 2.2; } else if (!q.fem) { hit('cry' + q.seed % 3, q.x, 1.5, q.z, { g: .34, ref: 3.5, rate: .88 + q.seed * .13 % .26 }); if (q.e) q.e.say = 1.8; } } }
      }
      if (first) { px = s.x; pz = s.z; first = 0; } const went = Math.hypot(s.x - px, s.z - pz); px = s.x; pz = s.z; if (s.foot && went < 3) { walked += went; const pace = went / Math.max(dt, .02) > 3.4 ? 1.15 : .74; if (walked > pace) { walked = 0; stat.steps++; const soaked = s.wet > .4 && !below && !inside && !(r > 162.5 && r < 169); flat(soaked ? 'splash' : 'step', soaked ? .12 : .17, r2(.88, 1.14)); } }
    }
  };
}
