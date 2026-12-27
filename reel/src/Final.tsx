import React from 'react';
import {AbsoluteFill, Easing, Html5Audio, Img, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {SANS} from './kit';
import {Flaps} from './flap';
import {Earth, Fact, io, ip, Logos, Low, Memo, Note, Photo, SCR, WH, YEL} from './V7';

/* The full reel. Times are seconds in the finished cut (pauses already removed). */
const F = (s: number) => Math.round(s * 30), clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
type Wd = [number, string];
type Cap = {w?: Wd[]; k?: Wd[]; s?: number; e?: number};
const CAP: Cap[] = [
  {w: [[0, 'If'], [0.34, 'you'], [0.46, 'are'], [0.6, 'working']]}, {w: [[0.9, 'in a']], k: [[1.12, 'Big'], [1.3, 'Four']], s: 190}, {k: [[1.84, 'IT'], [2.06, 'company']], s: 170}, {w: [[2.4, 'or a'], [2.64, 'Global']], k: [[2.9, 'Capability'], [3.4, 'Centre']], s: 134}, {w: [[3.76, 'in'], [3.98, 'India,']]},
  {w: [[4.62, 'you'], [4.82, 'might'], [5.04, 'want']]}, {w: [[5.26, 'to'], [5.42, 'pay']], k: [[5.58, 'attention']], s: 190}, {w: [[5.98, 'to'], [6.12, 'what']]}, {w: [[6.26, 'Donald'], [6.5, 'Trump']]}, {w: [[6.72, 'just']], k: [[6.88, 'signed']], s: 200},
  {w: [[7.23, 'So on'], [7.55, 'December'], [7.91, '24th,']]}, {w: [[8.73, 'Trump'], [9.43, 'signed'], [9.71, 'a']]}, {w: [[9.83, 'Presidential']], k: [[10.15, 'Memorandum']], s: 152}, {w: [[10.93, 'targeting'], [11.29, 'the']], k: [[11.57, 'offshoring']], s: 176}, {w: [[12.07, 'of'], [12.19, 'American']]}, {w: [[12.65, 'white-collar']], k: [[13.61, 'jobs']], s: 190, e: 14.05},
  {w: [[14.09, 'अब'], [14.45, 'इसका']], k: [[14.69, 'मतलब']], s: 180}, {w: [[14.99, 'समझते'], [15.43, 'हैं।']], e: 15.95},
  {w: [[16.2, 'For'], [16.65, 'years,']]}, {w: [[17.19, 'American'], [17.45, 'companies']]}, {w: [[18.01, 'have been']], k: [[18.35, 'moving'], [18.61, 'jobs']], s: 170}, {w: [[18.97, 'to countries'], [19.57, 'like']], k: [[19.81, 'India']], s: 200}, {w: [[20.31, 'primarily'], [20.79, 'to'], [21.07, 'reduce']]}, {w: [[21.35, 'their']], k: [[21.57, 'operating'], [21.93, 'costs']], s: 148},
  {w: [[22.63, "But what's"], [23.13, 'particularly']]}, {k: [[23.49, 'interesting']], s: 180}, {w: [[24.13, 'is'], [24.75, 'that'], [24.91, 'the']]}, {k: [[25.05, 'White'], [25.29, 'House']], s: 176}, {w: [[25.63, 'has'], [26.05, 'specifically']]}, {w: [[26.55, 'mentioned']], e: 27.2}, {k: [[27.23, 'accounting,']], s: 170, e: 28.3}, {k: [[28.47, 'finance,']], s: 180}, {k: [[29.13, 'engineering']], s: 170}, {w: [[29.59, 'and'], [29.87, 'even']], k: [[30.35, 'auditors']], s: 190, e: 31.02},
  {w: [[31.05, 'और'], [31.53, 'अगर'], [31.73, 'आपको']]}, {w: [[32.15, 'लगता'], [32.49, 'है'], [32.55, 'कि']]}, {w: [[32.73, 'इससे'], [32.99, 'सिर्फ']], k: [[33.19, 'outsourcing']], s: 164}, {w: [[33.71, 'companies'], [34.15, 'पर']]}, {w: [[34.39, 'असर'], [34.61, 'पड़ेगा,'], [34.91, 'तो']]}, {w: [[35.05, 'ऐसा']], k: [[35.29, 'नहीं'], [35.53, 'है']], s: 180},
  {w: [[35.78, 'Even'], [36.03, 'American'], [36.41, 'companies']]}, {w: [[36.93, 'setting up'], [37.41, 'their own']]}, {k: [[37.73, 'overseas'], [38.15, 'offices']], s: 160}, {w: [[38.67, 'commonly'], [39.27, 'known as']]}, {k: [[39.69, 'GCCs,']], s: 190}, {w: [[40.69, 'are']], k: [[40.81, 'under'], [40.95, 'review']], s: 170, e: 41.36},
  {w: [[41.4, 'So the'], [41.65, 'administration']]}, {w: [[42.21, 'has been'], [42.87, 'given']]}, {k: [[43.13, '45'], [43.59, 'days']], s: 200}, {w: [[43.97, 'to'], [44.19, 'assess the']]}, {k: [[44.69, 'economic'], [45.05, 'impact']], s: 156}, {w: [[45.53, 'and']], k: [[45.73, '90'], [46.03, 'days']], s: 200}, {w: [[46.25, 'to'], [46.37, 'examine']]}, {w: [[46.67, 'the possible']], k: [[47.19, 'restrictions']], s: 170}, {w: [[47.65, 'on'], [47.91, 'federal'], [48.21, 'contractors']]}, {w: [[48.77, 'and'], [48.97, 'subcontractors.']], e: 49.86},
  {w: [[50.0, 'Now,'], [50.89, 'what does']]}, {w: [[51.17, 'this mean for']], k: [[51.73, 'India?']], s: 200, e: 52.12}, {w: [[52.17, 'In my'], [52.53, 'opinion,']], e: 53.3}, {w: [[53.37, 'the bigger'], [53.81, 'concern is']], k: [[54.43, 'future'], [54.75, 'hiring']], s: 170}, {w: [[55.3, 'Companies'], [55.68, 'could']]}, {w: [[55.98, 'reconsider'], [56.54, 'their']]}, {k: [[56.9, 'expansion'], [57.34, 'plans,']], s: 150, e: 58.0}, {w: [[58.1, 'slow down']], k: [[58.52, 'recruitment']], s: 160}, {w: [[58.86, 'in'], [59.18, 'India,']]}, {w: [[59.62, 'or even'], [59.92, 'accelerate']]}, {k: [[60.34, 'automation']], s: 164}, {w: [[60.82, 'through']], k: [[61.04, 'AI']], s: 220, e: 61.5},
  {w: [[61.53, 'लेकिन'], [61.99, 'क्या']]}, {w: [[62.35, 'इसका'], [62.55, 'मतलब'], [62.85, 'यह है कि']]}, {k: [[63.27, 'कल'], [63.49, 'से']], s: 200}, {w: [[63.65, 'लोगों'], [63.85, 'की']], k: [[63.93, 'नौकरियाँ']], s: 176}, {w: [[64.21, 'जाने'], [64.49, 'लगेंगी?']], e: 64.88},
  {w: [[64.95, 'Well,'], [65.2, "there's"]]}, {w: [[65.36, 'no immediate']], k: [[65.78, 'ban']], s: 220}, {w: [[66.04, 'on'], [66.2, 'offshoring.']]}, {w: [[66.72, 'However,'], [67.12, 'the next']]}, {k: [[67.3, '90'], [67.62, 'days']], s: 200}, {w: [[67.88, 'could be']], k: [[68.18, 'crucial']], s: 190}, {w: [[68.52, 'for'], [68.74, 'the future of']]}, {w: [[69.12, "India's"]], k: [[69.3, 'outsourcing']], s: 164}, {w: [[69.66, 'and'], [70.14, 'GCC']], k: [[70.36, 'industry']], s: 190, e: 71.4}];
const deva = (s: string) => /[\u0900-\u097F]/.test(s);
const Captions = () => {
  const f = useCurrentFrame(), i = CAP.reduce((n, c, k) => (f >= F((c.w ?? c.k)![0][0]) ? k : n), 0), c = CAP[i], nx = CAP[i + 1], e = F(c.e ?? (nx ? (nx.w ?? nx.k)![0][0] : 71.4));
  if (f >= e) return null;
  const k0 = c.k ? F(c.k[0][0]) : 0;
  return (
    <AbsoluteFill style={{opacity: interpolate(f, [e - 2, e], [1, 0.25], clamp)}}>
      {c.w ? <div style={{position: 'absolute', left: 0, width: 1080, top: c.k ? 1398 : 1466, display: 'flex', gap: 17, justifyContent: 'center', fontFamily: SANS, fontWeight: 700, fontSize: c.k ? 60 : 78, letterSpacing: deva(c.w[0][1]) ? 0 : '-0.025em', color: WH, textShadow: '0 2px 12px rgba(0,0,0,.9), 0 0 30px rgba(0,0,0,.6)', whiteSpace: 'nowrap'}}>
        {c.w.map(([a, t]) => <span key={a} style={{opacity: ip(f, F(a) - 1, F(a) + 2, 0.42, 1)}}>{t}</span>)}
      </div> : null}
      {c.k ? <div style={{position: 'absolute', left: 0, width: 1080, top: c.w ? (deva(c.k[0][1]) ? 1492 : 1460) : 1430, height: 180, display: 'flex', gap: 28, justifyContent: 'center', alignItems: 'center', transform: `rotate(-3.5deg) scale(${1 + interpolate(f, [k0, Math.max(k0 + 1, e)], [0, 0.05], clamp)})`}}>
        {c.k.map(([a, t]) => <span key={a} style={{fontFamily: SCR, fontSize: c.s, lineHeight: 1.25, padding: '0 22px', margin: '0 -22px', color: YEL, whiteSpace: 'nowrap', filter: 'drop-shadow(0 4px 10px rgba(0,0,0,.85))', clipPath: `inset(-30% ${ip(f, F(a), F(a) + 6, 100, 0, Easing.linear)}% -30% 0)`}}>{t}</span>)}
      </div> : null}
    </AbsoluteFill>
  );
};

/* ---------- speaker: full screen (0) or lower half (1), sliding between the two ---------- */
const SPLIT: [number, number][] = [[8.7, 10.9], [15.95, 20.3], [26.5, 31.05], [35.73, 49.87], [55.2, 61.53]];
const HIDE: [number, number][] = [[6.24, 8.7], [10.9, 14.05], [24.7, 26.5], [50.85, 52.15]];
const PUNCH = [5.58, 23.49, 35.29, 54.43, 63.93, 65.78, 68.18];
const inside = (f: number, L: [number, number][]) => L.some(([a, b]) => f >= F(a) && f < F(b));
const Speaker = () => {
  const f = useCurrentFrame(), n = String(Math.min(f + 1, 2165)).padStart(4, '0');
  const m = SPLIT.reduce((v, [a, b]) => { const hidA = HIDE.some(([, y]) => y === a), hidB = HIDE.some(([x]) => x === b); return v + ip(f, F(a) - (hidA ? 1 : 0), F(a) + (hidA ? 0 : 9), 0, 1) - ip(f, F(b) - (hidB ? 1 : 0), F(b) + (hidB ? 0 : 9), 0, 1); }, 0);
  const z = PUNCH.reduce((v, a) => v + 0.07 * (ip(f, F(a), F(a) + 6, 0, 1) - ip(f, F(a) + 22, F(a) + 40, 0, 1, io)), 0), s = 1 + z * (1 - m) - 0.13 * m + ip(f, F(70.7), 2165, 0, 0.03, io), y = 270 * m;
  const mask = `linear-gradient(90deg,transparent 0,#000 ${m * 13}%,#000 ${100 - m * 13}%,transparent 100%)`;
  return <Img src={staticFile(`final/fg/${n}.webp`)} style={{position: 'absolute', width: 1080 * s, height: 1920 * s, maxWidth: 'none', left: 540 - 540 * s, top: y - (s > 1 ? (s - 1) * 1000 : 0), maskImage: m > 0.01 ? mask : undefined, WebkitMaskImage: m > 0.01 ? mask : undefined, filter: 'drop-shadow(0 0 20px rgba(70,130,255,.32))'}} />;
};

/* ---------- top-half pieces ---------- */
/* Every visual opens and closes in place, so no photo or card edge travels across the frame. */
const Top: React.FC<{a: number; b: number; children: React.ReactNode}> = ({a, b, children}) => {
  const f = useCurrentFrame(), o = ip(f, F(a), F(a) + 7, 0, 1) * interpolate(f, [F(b) - 4, F(b) + 1], [1, 0], clamp);
  return f >= F(a) && f <= F(b) ? <AbsoluteFill style={{opacity: o, transformOrigin: '50% 472px', transform: `scale(${0.94 + 0.06 * o})`}}>{children}</AbsoluteFill> : null;
};
const Pic: React.FC<{src: string; a: number; name: string; credit: string; cy?: number}> = ({src, a, name, credit, cy = 50}) => {
  const f = useCurrentFrame();
  return f < F(a) ? null : <div style={{position: 'absolute', left: 50, top: 190, width: 980, height: 565, overflow: 'hidden', borderRadius: 24, boxShadow: '0 30px 80px rgba(0,0,0,.6)', opacity: ip(f, F(a), F(a) + 7, 0, 1)}}>
    <Img src={staticFile(`final/${src}`)} style={{width: 980, height: 565, objectFit: 'cover', objectPosition: `50% ${cy}%`, transform: `scale(${1.03 + (f - F(a)) * 0.0011})`}} />
    <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg,rgba(5,8,16,.78),transparent 42%)'}} />
    <div style={{position: 'absolute', left: 34, top: 24, fontFamily: SANS, fontWeight: 800, fontSize: 56, letterSpacing: '-0.03em', color: WH}}>{name}</div>
    <div style={{position: 'absolute', left: 36, top: 94, fontFamily: SANS, fontWeight: 600, fontSize: 21, color: 'rgba(255,255,255,.8)'}}>{credit}</div>
  </div>;
};
/* Real memorandum text. `cam` = [second, css y shown at the top of the card]; marks = [second, x, y, w] */
const Doc: React.FC<{cam: [number, number][]; marks: number[][]}> = ({cam, marks}) => {
  const f = useCurrentFrame(), s = 2.28, y = cam.length > 1 ? interpolate(f, cam.flatMap(([t]) => [F(t), F(t) + 20]), cam.flatMap(([, v], i) => [i ? cam[i - 1][1] : v, v]), {...clamp, easing: io}) : cam[0][1];
  return (
    <div style={{position: 'absolute', left: 540 - 215 * s, top: 190, width: 430 * s, height: 565, overflow: 'hidden', borderRadius: 24, background: '#fff', boxShadow: '0 30px 80px rgba(0,0,0,.6)'}}>
      <div style={{position: 'absolute', transformOrigin: '0 0', transform: `translateY(${-y * s}px) scale(${s})`, width: 430, height: 3400}}>
        <Img src={staticFile('final/long.jpg')} style={{width: 430, height: 3400, display: 'block'}} />
        {marks.map(([t, x, my, w]) => <div key={t} style={{position: 'absolute', left: x - 2, top: my - 2, width: (w + 4) * ip(f, F(t), F(t) + 10, 0, 1, io), height: 23, background: YEL, mixBlendMode: 'darken'}} />)}
      </div>
      <div style={{position: 'absolute', right: 20, top: 16, padding: '6px 16px', borderRadius: 30, background: '#0C122E', fontFamily: SANS, fontWeight: 600, fontSize: 22, color: '#fff'}}>whitehouse.gov</div>
    </div>
  );
};
const Clock: React.FC<{at: number; n: string; what: string; by: string; y: number}> = ({at, n, what, by, y}) => {
  const f = useCurrentFrame();
  return f < F(at) - 3 ? null : <div style={{position: 'absolute', left: 60, top: y, width: 960, display: 'flex', gap: 34, alignItems: 'center', opacity: ip(f, F(at) - 3, F(at), 0, 1)}}>
    <Flaps text={n} from="00" at={F(at) - 3} w={140} h={210} gap={8} color={YEL} spin={5} per={1} />
    <div style={{fontFamily: SANS, color: WH, textShadow: '0 2px 14px rgba(0,0,0,.8)', opacity: ip(f, F(at) + 10, F(at) + 18, 0, 1)}}><div style={{fontWeight: 800, fontSize: 54, letterSpacing: '-0.03em', lineHeight: 1.1, whiteSpace: 'pre-line'}}>{what}</div><div style={{fontWeight: 600, fontSize: 34, color: YEL, marginTop: 10}}>{by}</div></div>
  </div>;
};
const LIST: [number, string, string][] = [[55.98, 'Expansion plans', 'rethink?'], [58.1, 'Hiring in India', 'slower?'], [59.92, 'AI automation', 'faster?']];
const Thinks = () => {
  const f = useCurrentFrame();
  return <><div style={{position: 'absolute', left: 66, top: 190, fontFamily: SANS, fontWeight: 700, fontSize: 30, color: 'rgba(255,255,255,.8)', textShadow: '0 2px 10px #000'}}>MY ANALYSIS</div>
    {LIST.map(([t, a, b], i) => <div key={a} style={{position: 'absolute', left: 60, width: 960, top: 246 + i * 168, height: 148, borderRadius: 24, background: 'rgba(12,18,34,.86)', boxShadow: '0 18px 40px rgba(0,0,0,.45)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 40px', boxSizing: 'border-box', opacity: ip(f, F(t), F(t) + 5, 0, 1), transform: `perspective(1200px) rotateX(${ip(f, F(t), F(t) + 9, -80, 0)}deg)`, transformOrigin: '50% 0'}}>
      <span style={{fontFamily: SANS, fontWeight: 800, fontSize: 58, letterSpacing: '-0.03em', color: WH}}>{a}</span><span style={{fontFamily: SCR, fontSize: 88, color: YEL, clipPath: `inset(-30% ${ip(f, F(t) + 12, F(t) + 20, 100, 0, Easing.linear)}% -30% -10%)`}}>{b}</span></div>)}</>;
};
const Board: React.FC<{a: number; b: number; rows: {t: string; at: number; from?: string; c?: string}[]; w?: number; hard?: boolean}> = ({a, b, rows, w = 115, hard}) => {
  const f = useCurrentFrame();
  return f >= F(a) && f < F(b) ? <div style={{opacity: ip(f, F(a), F(a) + 4, a && a !== 70.7 ? 0 : 1, 1) * (hard ? 1 : interpolate(f, [F(b) - 4, F(b)], [1, 0], clamp))}}>{rows.map((r, i) => <div key={r.t} style={{position: 'absolute', left: 0, width: 1080, display: 'flex', justifyContent: 'center', top: 192 + i * 184}}><Flaps text={r.t} from={r.from} at={F(r.at)} w={w} h={170} gap={7} spin={3} per={0.5} color={r.c ?? WH} /></div>)}</div> : null;
};

const At: React.FC<{a: number; b: number; as: number; children: React.ReactNode}> = ({a, b, as, children}) => { const f = useCurrentFrame(); return f >= F(a) && f < F(b) ? <Sequence from={F(a) - as} layout="none">{children}</Sequence> : null; };

export const Final = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#04060c'}}>
      <Img src={staticFile(`final/bg2/${String(Math.min(f + 1, 2165)).padStart(4, '0')}.jpg`)} style={{position: 'absolute', width: 1080, height: 1920}} />
      <Board a={0} b={1.05} rows={[{t: 'YOUR JOB', at: 0, from: 'YOUR JOB'}, {t: 'AT RISK?', at: 0.15, from: 'IS SAFE?', c: YEL}]} />
      {f >= F(1.02) && f < F(5) ? <Logos t={[F(1.12), F(1.82), F(2.62)]} x0={F(4.5)} /> : null}
      <At a={8.7} b={10.9} as={251}><Fact /></At>
      <Top a={15.95} b={20.3}><Pic src="us.jpg" a={15.95} name="USA" credit={US_CREDIT} /><Pic src="in.jpg" a={18.97} name={IN_NAME} credit={IN_CREDIT} /></Top>
      <Top a={26.5} b={31.05}><Doc cam={[[26.5, 1640], [29.6, 1862]]} marks={[[27.23, 41.7, 1742.7, 82], [28.47, 128, 1742.7, 56], [29.13, 188, 1742.7, 95], [30.3, 17.6, 2037.8, 59.8]]} /></Top>
      <Top a={35.73} b={41.33}><Pic src="in.jpg" a={35.73} name={IN_NAME} credit={IN_CREDIT} />{f >= F(37.7) ? <div style={{opacity: ip(f, F(37.7), F(37.7) + 7, 0, 1)}}><Doc cam={[[37.7, 1730]]} marks={[[38.0, 298.4, 1812.3, 89.2], [38.25, 17.6, 1837.4, 190.3], [39.69, 17.6, 1862.4, 243.3]]} /></div> : null}</Top>
      <Top a={42.4} b={47.15}><Clock at={43.13} n="45" what={'Economic impact\nreport'} by="by 7 Feb 2027" y={220} /><Clock at={45.73} n="90" what={'Federal contractor\noptions'} by="by 24 Mar 2027" y={470} /></Top>
      <Top a={47.3} b={49.87}><Doc cam={[[47.3, 2925]]} marks={[[47.5, 212, 3073.3, 158], [47.95, 17.6, 3098.3, 390]]} /></Top>
      <Top a={55.2} b={61.53}><Thinks /></Top>
      <Board a={64.95} b={66.7} rows={[{t: 'NO BAN', at: 65.2, from: 'BAN?  '}, {t: 'FOR NOW', at: 65.5, c: YEL}]} w={118} />
      <Board a={67.0} b={70.7} hard rows={[{t: '90 DAYS ', at: 67.2}, {t: 'TO WATCH', at: 67.9, c: YEL}]} />
      <Board a={70.7} b={73} hard rows={[{t: 'YOUR JOB', at: 70.7, from: '90 DAYS '}, {t: 'IS SAFE?', at: 70.8, from: 'TO WATCH', c: YEL}]} />
      {f >= F(52.17) && f < F(55.2) ? <div style={{position: 'absolute', left: 0, width: 1080, top: 300, textAlign: 'center', fontFamily: SANS, fontWeight: 700, fontSize: 40, color: WH, opacity: ip(f, F(52.17), F(52.17) + 6, 0, 0.92), textShadow: '0 2px 12px #000'}}>MY OPINION</div> : null}
      {inside(f, HIDE) ? null : <Speaker />}
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 660, background: 'linear-gradient(180deg,transparent,rgba(4,6,12,.72) 30%,rgba(4,6,12,.94) 62%,#04060c)'}} />
      <At a={6.24} b={6.72} as={162}><Photo src="a" a={162} cx={2280} cy={900} h={2150} y={700} /></At>
      <At a={6.72} b={7.23} as={178}><Photo src="b" a={178} cx={1540} cy={1000} h={2150} y={860} /></At>
      {f >= F(7.23) && f < F(8.7) ? <Sequence from={13} layout="none"><Memo /></Sequence> : null}
      <At a={10.9} b={14.05} as={298}><Earth /></At>
      {f >= F(24.7) && f < F(26.5) ? <AbsoluteFill><Img src={staticFile('final/wh.jpg')} style={{position: 'absolute', width: 1080, height: 1920, objectFit: 'cover', objectPosition: '50% 50%', transform: `scale(${1.12 - (f - F(24.7)) * 0.0016})`}} /><Low /><Note>Photo: Cezary P, CC BY-SA 4.0, via Wikimedia Commons</Note></AbsoluteFill> : null}
      <At a={50.85} b={52.15} as={353}><Earth /></At>
      <Captions />
      <Html5Audio src={staticFile('final/audio.wav')} />
    </AbsoluteFill>
  );
};
const US_CREDIT = 'Photo: MattWade, CC BY-SA 3.0', IN_NAME = 'Mumbai, India', IN_CREDIT = 'Photo: Cididity Hat, CC BY-SA 3.0';
