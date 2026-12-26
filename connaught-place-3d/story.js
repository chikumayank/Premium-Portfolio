// The first few minutes: a friend rings, there is an auto waiting, and the town opens up from there.
import { T, D, pol, bearing } from './kit.js';
import { folk } from './people.js';
import { STORY } from './talk.js';
import { vox } from './sound.js';
const $ = i => document.getElementById(i), pause = s => new Promise(r => setTimeout(r, s * 1000));
/** c: P, me, mind, cars, car(), go, guide, toast, earn, choose, now(), ring(), job(id), unit(name), hits */
export function story(c) {
  const { P, mind } = c; let S = null, run = 0; const bar = t => { $('job').hidden = !t; if (t) $('jobT').textContent = t; }, dist = q => Math.hypot(q.x - P.x, q.z - P.z);
  const phone = async (t, me) => { const v = vox.play(t, me ? 'player' : 'men', { main: 1 }), s = v ? v.dur : 1.2 + t.length * .06; mind.caption((me ? '' : 'Bunty (phone): ') + t, s + .3); await pause(s + .15); };
  const kill = () => { if (S?.pal) { folk.all = folk.all.filter(q => q !== S.pal); } const e = S?.auto; if (e?.on) e.on = e.on.filter(q => q[0] !== S.pal); };
  const stop = () => { if (!S) return; run++; kill(); S = null; bar(''); c.guide(null); $('call').hidden = true; };
  const begin = async () => {
    const k = ++run, b = 352, A = pol(138, b), seat = pol(140.4, b - 1.25), e = c.cars.parked.filter(e => e.k === 'auto')[0]; for (const o of c.cars.parked) if (o !== e) { const q = o.m.elements; if (Math.hypot(q[12] - A.x, q[14] - A.z) < 8.6) { const p = pol(145.6, b + 14 + Math.random() * 8); o.m.setPosition(p.x, q[13], p.z); o.solid[0] = p.x; o.solid[1] = p.z; } }
    e.m.makeRotationY(Math.PI / 2 - b * D).setPosition(A.x, .01, A.z); e.solid[0] = A.x; e.solid[1] = A.z; c.go({ x: seat.x, z: seat.z }, A.x, A.z); S = { step: 'call', auto: e }; c.intro();
    await pause(3.4); if (k !== run) return; $('call').hidden = false; c.ring(); await pause(1.5); if (k !== run) return;
    await phone(STORY.call); if (k !== run) return; await phone(STORY.coming, 1); if (k !== run) return; S.step = S.step === 'call' ? 'auto' : S.step; bar('सामने खड़ी auto में बैठें'); c.guide({ x: A.x, z: A.z, name: 'Bunty के मामा की auto', near: 1 }); await phone(STORY.uncle); $('call').hidden = true;
  };
  const wait = () => { const u = c.unit('Odeon'), b = (u ? u.b : 47) - 1, p = pol(142.6, b, .01), e = folk.add(new T.Matrix4().setPosition(p.x, .01, p.z), 'wave', 2, 'city'); e.home = 'wave'; e.job = 1; S.pal = e; S.at = p; S.step = 'fetch'; c.guide({ x: p.x, z: p.z, name: 'Bunty, Odeon के सामने' }); bar('Bunty को Odeon से उठाएँ'); };
  const sit = () => { const car = c.car(), e = S.pal, q = c.cars.fleet.G[car.k].seats?.[0] || [0, .5]; e.owner = car; e.job = 0; e.home = null; e.play('sit'); (car.on ||= []).push([e, new T.Matrix4().makeScale(.92, .92, .92).setPosition(q[0], .3, q[1])]); if (!folk.all.includes(e)) folk.all.push(e); S.auto = car; };
  const board = () => { const e = S.pal; sit(); S.step = 'ride'; S.say = 0; S.next = c.now() + 9; const u = c.unit("Wenger's"), p = pol(146.5, u.b); S.at = p; c.guide({ x: p.x, z: p.z, name: "Wenger's, A Block" }); bar("Bunty को Wenger's ले चलें"); mind.tell(e, STORY.in, { feel: 'happy', far: 1 }); };
  const end = async () => { const k = run, car = c.car(), e = S.pal; S.step = 'over'; bar(''); c.guide(null); car.on = car.on.filter(q => q[0] !== e); e.owner = undefined; const p = pol(142.2, bearing(P.x, P.z), .01); e.m.makeRotationY(0).setPosition(p.x, .01, p.z); e.turnTo(Math.atan2(P.x - p.x, P.z - p.z)); e.play('wait'); await mind.tell(e, STORY.here, { feel: 'laugh', act: 'give', far: 1 }); if (k !== run) return; c.earn(300, 'Bunty ने तेल के पैसे दिए'); await mind.tell(e, STORY.free, { feel: 'happy', act: 'wave', far: 1 }); if (k !== run) return; mind.caption('', 0); try { localStorage['cp-story'] = 1; } catch { }
    const pal = S.pal; S = null; setTimeout(() => { folk.all = folk.all.filter(q => q !== pal); }, 40000); c.choose([['सवारी उठाकर पैसे कमाऊँ', () => { c.choose([]); c.job('auto'); }], ['पैकेट पहुँचाकर कमाऊँ', () => { c.choose([]); c.job('parcel'); }], ['बस घूमूँगा', () => c.choose([])]]); };
  $('jobX').addEventListener('click', () => stop());
  return { begin, stop, get now() { return S; }, crash() { if (S?.step === 'ride') mind.tell(S.pal, STORY.crash, { feel: 'scared', far: 1 }); },
    tick() { if (!S) return; const car = c.car(); if ((S.step === 'auto' || S.step === 'call') && car) { $('call').hidden = true; S.auto = car; return wait(); } if (S.step === 'fetch') { if (S.pal) { const q = S.pal.m.elements; S.pal.turnTo(Math.atan2(P.x - q[12], P.z - q[14])); } if (car && dist(S.at) < 13 && Math.abs(car.v) < 1.4) board(); else if (car && dist(S.at) < 22) bar('Bunty के पास रुकें: ↓ brake'); }
      if (S?.step === 'ride') { if (!car) { bar('Auto में वापस बैठें'); return; } if (!car.on?.some(q => q[0] === S.pal)) sit(); bar(`Bunty को Wenger's ले चलें · ${Math.round(dist(S.at))} मीटर`); if (c.now() > S.next && S.say < STORY.chat.length) { mind.tell(S.pal, STORY.chat[S.say++], { feel: 'smile', far: 1 }); S.next = c.now() + 13; } if (dist(S.at) < 34) bar('Wenger\'s आ गया, रोकें: ↓ brake'); if (dist(S.at) < 17) { bar('यहीं रोकें: ↓ brake'); if (Math.abs(car.v) < 1.4) end(); } } } };
}
