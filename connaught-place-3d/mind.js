// What goes on in people: how they talk with you, what they feel about it, and how they react to what you do around them.
import { folk, kinds } from './people.js';
import { TALKS, SAYS, FEEL, MINE, said } from './talk.js';
import { vox } from './sound.js';
const any = L => L[Math.floor(Math.random() * L.length)], SEATED = ['sit', 'eat', 'chat', 'grass', 'ride'], AT_WORK = ['serve', 'cook', 'till', 'fold', 'wipe'];
export const fem = e => e.i > 8 && e.i < 14;
/** c: P (the player's place), me, choose, hush, now(), town(), and act(what, e), which carries out what an answer brings */
export function mind(c) {
  const { P, me } = c, box = document.getElementById('say'), told = new Set(); let turn = 0, free = 0, shown = 0, still = 0, wet = false, seen = 0;
  const memo = e => e.mem ||= { like: 0, sore: 0, met: 0, last: -99 };
  const caption = (t, sec) => { const k = ++shown; box.textContent = t; box.classList.add('on'); setTimeout(() => { if (k === shown) box.classList.remove('on'); }, sec * 1000); };
  /** somebody says something: recorded voice, moving mouth, feeling, gesture. Resolves when they have finished */
  const tell = (e, text, { feel = 'smile', act = '', far = 0, show = 1 } = {}) => {
    const t = said(text, fem(e)), q = e.m.elements, v = vox.play(t, e === me ? 'player' : fem(e) ? 'women' : 'men', { at: e === me ? null : [q[12], q[13] + 1.5, q[14]], rate: e === me ? 1 : e.i === 7 ? .92 : (fem(e) ? .96 : .93) + e.seed * .37 % .11, vol: far ? .8 : 1, main: 1 }), sec = v ? v.dur : 1 + t.length * .062;
    e.voice?.stop?.(); e.voice = v; e.say = sec; e.feel = feel; e.felt = sec + 3.5; e.listen = 0; if (show) caption(t, sec + (far ? .6 : 60)); free = c.now() + sec;
    if (e !== me && !SEATED.includes(e.kind) && !AT_WORK.includes(e.kind) && !e.led) { if (act && act !== 'talk' && kinds[act]) { e.act(act, Math.min(sec + .3, act === 'scared' ? 1.6 : 9)); e.back = 'talk'; } else e.play('talk'); }
    return new Promise(r => setTimeout(r, sec * 1000 + 120));
  };
  const remark = (e, key, o = {}) => tell(e, any(SAYS[key]), { feel: FEEL[key], ...o });
  /** the player answers aloud, then f runs, unless the talk was broken off meanwhile */
  const reply = (e, text, f) => { const k = ++turn; c.choose([]); if (e) e.listen = 1; if (e && !SEATED.includes(e.kind) && !AT_WORK.includes(e.kind) && !e.led) e.play('wait'); tell(me, text, { feel: 'smile' }).then(() => { if (k === turn) f(); }); };
  const bye = (e, wait = 0) => { const k = turn; setTimeout(() => { if (k === turn) c.hush(e); }, wait); };
  const node = (e, q, id) => {
    const s = q.n[id], k = ++turn; if (e.walker) e.walker.rest = 90; tell(e, s.say, { feel: s.feel, act: s.do }).then(() => { if (k === turn) { e.listen = 1; if (e.back) { e.acting = 0; e.back = null; } e.play('wait'); } });
    c.choose(s.opts.map(([t, to, act]) => [t, () => reply(e, t, () => { const m = memo(e); if (act === 'like') m.like++; if (act === 'hurt') { m.like--; m.sore = m.like < -1 ? 1 : 0; } if (act && act !== 'like' && act !== 'hurt') { if (act.startsWith('pay')) m.like += 2; if (c.act(act, e) === false) return bye(e); } if (to) node(e, q, to); else { e.feel = m.like >= 0 ? 'happy' : 'angry'; e.felt = 5; if (m.like > 0 && !e.led) e.act(any(['wave', 'namaste']), 1.8); bye(e, 1500); } })]));
  };
  const talks = e => { const old = e.i === 7 ? 'uncle' : e.i === 11 || e.i === 13 ? 'aunty' : '', L = TALKS.filter(q => (q.old ? q.id === old : 1) && (q.id !== 'earn' || !fem(e))); let N = L.filter(q => !told.has(q.id)); if (!N.length) { L.forEach(q => told.delete(q.id)); N = L; } return N.find(q => q.id === old) || (c.money() < 150 && N.find(q => q.id === 'earn')) || any(N); };
  /** the player speaks to somebody */
  const start = e => {
    const m = memo(e), k = ++turn; m.met++;
    const go = [['नमस्ते!', () => reply(e, MINE.hello, () => remark(e, 'hello', { act: 'namaste' }).then(() => bye(e, 400)))]];
    if (e.guard) { remark(e, 'welcome', { act: 'namaste' }); return c.choose([...go, ['यहाँ क्या अच्छा है?', () => { ++turn; c.choose([]); c.act('best', e); }]]); }
    if (SEATED.includes(e.kind) || AT_WORK.includes(e.kind) || !c.town()) { const w = AT_WORK.includes(e.kind); remark(e, w ? 'work' : 'seat').then(() => k === turn && (e.listen = 1)); return c.choose(w ? [...go, ['काम मिलेगा?', () => reply(e, MINE.work, () => { c.hush(e); c.act('job:any', e); })]] : go); }
    if (m.sore) { remark(e, 'grudge', { act: 'cross' }); return c.choose([[MINE.sorry, () => reply(e, MINE.sorry, () => { m.sore = 0; m.like = 0; remark(e, 'forgive', { act: 'shrug' }).then(() => bye(e, 500)); })], ['ठीक है, चलता हूँ', () => { ++turn; c.hush(e); }]]); }
    const q = talks(e); told.add(q.id); if (m.met > 1 && m.like > 0) remark(e, 'friend', { act: 'namaste' }).then(() => k === turn && node(e, q, 'a')); else node(e, q, 'a');
  };
  const near = (r, f = () => 1) => folk.all.filter(e => e !== me && !e.hide && !e.doll && !e.star && e.tag === me.tag && Math.hypot(e.m.elements[12] - P.x, e.m.elements[14] - P.z) < r && f(e)).sort((a, b) => a.d - b.d);
  const up = e => !SEATED.includes(e.kind) && !AT_WORK.includes(e.kind) && !e.owner, face = e => Math.atan2(P.x - e.m.elements[12], P.z - e.m.elements[14]);
  /** stop, turn to the player, show it on face and body; the words only if nobody else is speaking */
  const react = (e, key, act, sec = 2, chance = 1) => {
    const m = memo(e), t = c.now(); if (t - m.last < 3.5) return false; m.last = t; e.feel = FEEL[key]; e.felt = sec + 1.5; e.look = P; setTimeout(() => { if (e.look === P) e.look = null; }, sec * 1000 + 1200);
    if (e.walker) { e.walker.rest = Math.max(e.walker.rest, sec); e.walker.to = face(e); e.led = 0; } if (act && up(e)) e.act(act, sec);
    if (t > free + .4 && !c.talking() && Math.random() < chance) { const line = any(SAYS[key]), L = tell(e, line, { feel: FEEL[key], act, far: 1 }); if (e.walker) e.walker.rest = Math.max(e.walker.rest, e.say); L.then(() => { if (e.back === 'talk') e.back = null; if (!e.walker && !e.acting && e.home) e.play(e.home); }); } return true;
  };
  return {
    tell, remark, reply, start, at: (e, id, k) => node(e, TALKS.find(q => q.id === id), k), react, near, caption, memo, vary: () => ++turn, get free() { return free; },
    /** a photograph was taken nearby */
    flash() { near(7, up).slice(0, 5).forEach((e, i) => react(e, 'camera', i % 2 ? 'wave' : 'laugh', 2.4, i ? 0 : .8)); },
    horn() { near(13, up).slice(0, 7).forEach((e, i) => react(e, 'horn', i ? '' : 'angry', 1.6, i ? 0 : .7)); },
    /** the player folds hands: whoever is near does the same */
    greet() { const L = near(4.5, up).slice(0, 3); L.forEach((e, i) => { memo(e).last = -99; memo(e).sore = 0; setTimeout(() => react(e, 'hello', 'namaste', 2.6, i ? 0 : 1), 900 + i * 350); }); return L.length; },
    /** once a frame. s: v (walking pace), car (its speed) or null, rain, fresh (seconds since new clothes), room */
    tick(dt, s) {
      const t = c.now(); if (s.talking || !s.on) { still = 0; return; } const L = near(s.car !== null ? 7 : 5, e => !e.owner);
      for (const e of L) { const q = e.m.elements, dx = q[12] - P.x, dz = q[14] - P.z, d = Math.hypot(dx, dz) || .01;
        if (s.car !== null) { // nobody is ever hit: they see the car and jump aside
          const v = Math.abs(s.car); if (!e.job && v > 1.5 && d < 2.2 + v * .28 && up(e)) { const k = dt * 7 / d; if (e.walker) { if (e.walker.x !== undefined) { e.walker.x += dx * k; e.walker.z += dz * k; } else { const r = Math.hypot(q[12], q[14]), o = (dx * q[12] + dz * q[14]) / r; e.walker.r += Math.sign(o || 1) * dt * 7; } } else { q[12] += dx * k; q[14] += dz * k; } react(e, 'car', 'scared', 1.7, .8); } continue; }
        if (!up(e)) continue; const m = memo(e);
        if (d < .78 && s.v > 1.2 && t - m.last > 3.5) { m.bump = (m.bump || 0) + 1; const again = m.bump > 1; if (again) m.sore = 1; if (!e.walker) { q[12] += dx / d * .22; q[14] += dz / d * .22; } if (react(e, again ? 'bump2' : 'bump', again ? 'angry' : 'shrug', 2.6)) { P.v *= .2; c.choose([[MINE.sorry, () => { c.choose([]); m.sore = 0; tell(me, MINE.sorry, { feel: 'worry', far: 1 }).then(() => { m.last = -99; react(e, 'sorry', 'wave', 1.8); }); }]]); setTimeout(() => c.unask(MINE.sorry), 5000); } break; }
        if (s.v > 4.4 && d < 2.6) react(e, 'run', '', 1.1, .22);
        else if (s.fresh < 240 && d < 2.8 && s.v < 3 && t - seen > 22 && Math.random() < dt * .5) { seen = t; react(e, me.i === 15 ? 'suit' : me.i === 16 ? 'kurta' : 'dress', any(['clap', 'point']), 2.6); } }
      // staring at somebody
      const w = L.find(e => up(e) && Math.hypot(e.m.elements[12] - P.x, e.m.elements[14] - P.z) < 1.9 && Math.cos(face(e) + Math.PI - P.face) > .8); if (w && s.v < .1 && s.car === null) { still += dt; if (still > 6) { still = -14; react(w, 'stare', 'shrug', 2.4); } } else still = Math.min(still, 0) + (still < 0 ? dt : 0);
      if (s.rain && !wet) near(12, up).slice(0, 5).forEach((e, i) => setTimeout(() => react(e, 'rain', i % 2 ? 'scared' : 'shrug', 2, i ? 0 : 1), 1500 + i * 400)); wet = s.rain;
      // those standing together laugh, clap, argue
      if (Math.random() < dt * .7) { const G = folk.all.filter(e => e.d < 26 && !e.hide && !e.walker && !e.owner && !e.guard && !e.trade && e.tag === me.tag && e.kind === 'talk' && !(e.acting > 0) && !e.say); const e = G.length && any(G); if (e) { const [k, f] = any([['laugh', 'laugh'], ['laugh', 'laugh'], ['shrug', 'surprise'], ['point', 'happy'], ['clap', 'happy'], ['angry', 'angry'], ['think', 'worry']]); e.act(k, 2.8); e.feel = f; e.felt = 3; } }
    }
  };
}
