import React from 'react';
import {AbsoluteFill, continueRender, delayRender, Easing, Html5Audio, Img, interpolate, OffthreadVideo, random, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {geoGraticule10, geoInterpolate, geoOrthographic, geoPath, geoDistance} from 'd3-geo';
import world from './world_in.json';
import {SANS} from './kit';

const RED = '#FF2136', DEEP = '#0A0506', WH = '#FFF', YEL = '#FFD60A';
const ANT = "'Anton Reel','Deva Reel',sans-serif", SER = "'Instrument Reel',serif";
if (typeof document !== 'undefined') {
  const h = delayRender('v4 fonts');
  Promise.all([['Anton Reel', 'Anton-Regular.ttf'], ['Instrument Reel', 'InstrumentSerif-Italic.ttf']].map(([n, u]) => new FontFace(n, `url(${staticFile('fonts/' + u)})`).load().then((x) => (document.fonts as unknown as {add: (f: FontFace) => void}).add(x)))).then(() => continueRender(h));
}
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const out = Easing.bezier(0.1, 1, 0.2, 1), io = Easing.bezier(0.7, 0, 0.15, 1);
const ip = (f: number, a: number, b: number, x: number, y: number, e = out) => interpolate(f, [a, b], [x, y], {...clamp, easing: e});
const full: React.CSSProperties = {position: 'absolute', left: 0, top: 0, width: 1080, height: 1920};
const UP = -130;

/* ---------- captions: tiny serif joins, huge condensed key words, each landing on its spoken frame ---------- */
type Wd = [number, string, ('k' | 's')?];
const CAP: {w: Wd[]; end: number; y?: number; c?: string}[] = [
  {w: [[8, 'if you are', 's'], [27, 'WORKING']], end: 42}, {w: [[41, 'in a', 's'], [45, 'BIG FOUR', 'k']], end: 57}, {w: [[57, 'IT', 'k'], [62, 'COMPANY']], end: 70},
  {w: [[70, 'or a', 's'], [80, 'GLOBAL']], end: 87}, {w: [[87, 'CAPABILITY'], [102, 'CENTRE']], end: 111}, {w: [[111, 'in', 's'], [115, 'INDIA', 'k']], end: 126},
  {w: [[126, 'you might want to', 's']], end: 143}, {w: [[143, 'PAY'], [146, 'ATTENTION', 'k']], end: 158},
  {w: [[158, 'to what', 's']], end: 166}, {w: [[166, 'DONALD'], [173, 'TRUMP', 'k']], end: 178}, {w: [[178, 'just', 's'], [186, 'SIGNED', 'k']], end: 206},
  {w: [[217, 'DECEMBER'], [226, '24TH', 'k']], end: 250}, {w: [[251, 'Trump signed a', 's']], end: 269}, {w: [[269, 'PRESIDENTIAL']], end: 282}, {w: [[282, 'MEMORANDUM', 'k']], end: 299},
  {w: [[300, 'targeting the', 's']], end: 319}, {w: [[321, 'OFFSHORING', 'k'], [334, 'of', 's']], end: 342}, {w: [[342, 'AMERICAN']], end: 351}, {w: [[351, 'WHITE-COLLAR'], [366, 'JOBS', 'k']], end: 388},
  {w: [[392, 'अब'], [401, 'इसका']], end: 406}, {w: [[406, 'मतलब', 'k'], [416, 'समझते'], [430, 'हैं']], end: 438}, {w: [[439, 'for', 's'], [449, 'YEARS…', 'k']], end: 470}];
const Captions = () => {
  const f = useCurrentFrame(), l = CAP.find((c) => f >= c.w[0][0] && f < c.end);
  if (!l) return null;
  const deva = /[\u0900-\u097F]/.test(l.w[0][1]);
  const units = l.w.reduce((n, [, t, k]) => n + t.length * (k === 's' ? 0.36 : deva ? 0.5 : 0.47) + 0.22, 0), size = Math.min(deva ? 150 : 190, 900 / units);
  return (
    <div style={{position: 'absolute', left: 0, width: 1080, top: 1392, height: 240, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: size * 0.16}}>
      {l.w.map(([a, t, k], i) => {
        if (f < a) return null;
        const s = ip(f, a, a + 6, k === 's' ? 1.15 : 1.9, 1), hit = Math.max(0, 1 - (f - a) / 4);
        return <span key={i} style={{...face(k, size, deva), color: k === 'k' ? RED : WH, transform: `scale(${s})`, opacity: ip(f, a, a + 2, 0.2, 1), filter: hit > 0 ? `blur(${hit * 7}px)` : undefined, textShadow: `${-9 * hit}px 0 0 rgba(0,220,255,.7), 0 6px 34px rgba(0,0,0,.95), 0 0 6px rgba(0,0,0,.9)`}}>{t}</span>;
      })}
    </div>
  );
};
const face = (k: string | undefined, s: number, deva: boolean): React.CSSProperties => ({display: 'inline-block', whiteSpace: 'nowrap', fontFamily: k === 's' ? SER : deva ? SANS : ANT, fontWeight: deva ? 800 : 400, fontSize: k === 's' ? Math.max(s * 0.82, 96) : s, lineHeight: 1.1});

const Shot: React.FC<{a: number; b: number; children: React.ReactNode; whip?: number}> = ({a, b, children, whip = 0}) => {
  const f = useCurrentFrame();
  if (f < a || f >= b) return null;
  const e = ip(f, a, a + 7, 1, 0), x = interpolate(f, [b - 3, b], [0, 1], clamp);
  return <AbsoluteFill style={{transform: `translateX(${whip * e * 420}px) scale(${1 + e * (whip ? 0.85 : 0.35) + x * 0.12})`, filter: e > 0.02 || x > 0 ? `blur(${e * 16 + x * 5}px)` : undefined}}>{children}</AbsoluteFill>;
};
const Man: React.FC<{dir?: 'fg' | 'red'; z?: number; children?: React.ReactNode; clip?: string}> = ({dir = 'fg', z = 1, clip}) => {
  const f = useCurrentFrame();
  return <div style={{...full, clipPath: clip}}><Img src={staticFile(`v4/${dir}/${String(Math.min(f, dir === 'red' ? 46 : 459) + 1).padStart(4, '0')}.webp`)} style={{...full, transform: `translateY(${UP}px) scale(${z})`, transformOrigin: '47% 66%', filter: 'drop-shadow(0 0 34px rgba(0,0,0,.55))'}} /></div>;
};
const Floor: React.FC<{c?: string}> = ({c = DEEP}) => <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 640, background: `linear-gradient(180deg,transparent,${c}B0 30%,${c}E8 62%,${c} 85%)`}} />;

/* Hazard tape */
const Tape: React.FC<{y: number; r: number; d: number; t: string}> = ({y, r, d, t}) => {
  const f = useCurrentFrame();
  return <div style={{position: 'absolute', left: -300, width: 1700, top: y, height: 74, transform: `rotate(${r}deg)`, background: YEL, overflow: 'hidden', whiteSpace: 'nowrap', fontFamily: ANT, fontSize: 48, lineHeight: '74px', color: '#0A0506', boxShadow: '0 10px 30px rgba(0,0,0,.5)'}}><div style={{transform: `translateX(${d * f * 7 - 400}px)`}}>{Array(14).fill(t).join('   ///   ')}</div></div>;
};

/* Wall of moving type behind the head */
const Wall: React.FC<{t: string; a: number; bg: string; ink: string; hot: string; h?: number}> = ({t, a, bg, ink, hot, h = 250}) => {
  const f = useCurrentFrame() - a, row = Array(8).fill(t).join('  '), k = h > 300 ? 1 : 2;
  return (
    <AbsoluteFill style={{background: bg, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: -500, top: -260, width: 2100, transform: `rotate(-7deg) scale(${1.25 - Math.min(0.2, f * 0.006)})`}}>
        {[...Array(9)].map((_, i) => <div key={i} style={{fontFamily: ANT, fontSize: h, lineHeight: 1.06, whiteSpace: 'nowrap', color: i === k ? hot : 'transparent', WebkitTextStroke: i === k ? undefined : `4px ${ink}`, transform: `translateX(${(i % 2 ? 1 : -1) * (f * 16 + 40) - (i % 2 ? 900 : 120)}px)`}}>{row}</div>)}
      </div>
    </AbsoluteFill>
  );
};

const P = [215, 608, 215, 590];
/* Match cut: the real date line stays pinned while the real pages change around it */
const MatchCut = () => {
  const f = useCurrentFrame();
  const k = [208, 213, 217, 221, 225, 229], i = k.filter((x) => x <= f).length - 1;
  const [src, s0, r, red] = ([['memo', 3.1, -5, 0], ['fact', 4.4, 4, 1], ['memo', 5.6, 7, 0], ['fact', 3.4, -7, 0], ['memo', 4.8, 3, 1], ['memo', 6.6, 0, 0]] as [string, number, number, number][])[Math.max(0, i)];
  const s = i === 5 ? ip(f, 229, 236, 6.6, 7.6) + (f - 229) * 0.012 : s0, [x, y] = src === 'memo' ? [P[0], P[1]] : [P[2], P[3]];
  return (
    <AbsoluteFill style={{background: '#0B1130'}}>
      <div style={{position: 'absolute', transformOrigin: `${x}px ${y}px`, transform: `translate(${540 - x}px,${800 - y}px) rotate(${r}deg) scale(${s})`, width: 430, height: 1500}}>
        <Img src={staticFile(`v4/${src}.png`)} style={{width: 430, height: 1500, display: 'block'}} />
        <div style={{position: 'absolute', left: x - 66, top: y - 11, width: 132, height: 22, border: `1.2px solid ${RED}`, boxShadow: `0 0 8px ${RED}`}} />
      </div>
      {red ? <AbsoluteFill style={{background: RED, mixBlendMode: 'multiply', opacity: 0.6}} /> : null}
      <AbsoluteFill style={{background: 'radial-gradient(60% 30% at 50% 42%,transparent 40%,rgba(6,3,8,.86))'}} />
    </AbsoluteFill>
  );
};

/* Real fact sheet as a tilted plane rushing past behind the speaker */
const DocPlane = () => {
  const f = useCurrentFrame(), q = ip(f, 251, 300, 0, 1, Easing.out(Easing.quad));
  const mk = (a: number, x: number, y: number, w: number) => <div style={{position: 'absolute', left: x - 3, top: y, width: (w + 6) * ip(f, a, a + 8, 0, 1, io), height: 22, background: '#FF6B78', mixBlendMode: 'multiply'}} />;
  return (
    <AbsoluteFill style={{background: DEEP, perspective: 1500, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 540 - 215, top: 520 - 715, width: 430, height: 865, overflow: 'hidden', transformOrigin: '215px 715px', transform: `translateY(${40 - q * 60}px) rotateX(${26 - q * 14}deg) rotateZ(${-9 + q * 6}deg) scale(${2.5 + q * 0.2})`, boxShadow: `0 0 60px ${RED}66`}}>
        <Img src={staticFile('v4/fact.png')} style={{width: 430, height: 1500, display: 'block'}} />
        {mk(255, 332.5, 695, 71)}{mk(260, 17.6, 720, 171.2)}{mk(269, 199, 720, 199)}
      </div>
      <AbsoluteFill style={{background: 'linear-gradient(180deg,rgba(10,5,6,.72),transparent 18%,transparent 40%,rgba(10,5,6,.9) 72%)'}} />
    </AbsoluteFill>
  );
};

const LAND = {type: 'FeatureCollection', features: (world as any).features} as any;
const IND = (world as any).features.find((g: any) => g.properties.ADMIN === 'India'), USA = (world as any).features.find((g: any) => g.properties.ADMIN === 'United States of America');
export const Globe: React.FC<{a: number; calm?: boolean}> = ({a, calm}) => {
  const f = useCurrentFrame(), q = ip(f, a + 14, a + 62, 0, 1, io), zoom = ip(f, a + 54, a + 88, 1, 1.45, io);
  const R = 455 * ip(f, a, a + 14, 0.6, 1) * zoom, cy = 790 - (zoom - 1) * 60;
  const pr = geoOrthographic().rotate([95 - 173 * q - 3, -34 + 16 * q]).translate([540, cy]).scale(R).clipAngle(90), path = geoPath(pr), rot = pr.rotate();
  const vis = (p: [number, number]) => geoDistance(p, [-rot[0], -rot[1]]) < 1.55;
  const A: [number, number][] = [[-74, 40.7], [-87.6, 41.9], [-122.4, 37.7], [-96.8, 32.8], [-77, 38.9]], B: [number, number][] = [[77.6, 13], [78.5, 17.4], [77.1, 28.5], [72.9, 19], [80.3, 13.1]];
  return (
    <AbsoluteFill style={{background: calm ? 'radial-gradient(70% 45% at 50% 41%,#1B2B4C,#0B1426)' : `radial-gradient(60% 40% at 50% 41%,#4a0a14,${DEEP})`}}>
      {calm ? null : <div style={{position: 'absolute', left: -40, width: 1160, top: 190, textAlign: 'center', fontFamily: ANT, fontSize: 232, lineHeight: 1, color: 'transparent', WebkitTextStroke: `4px ${RED}`, opacity: 0.75 * ip(f, a + 18, a + 26, 0, 1), transform: `translateX(${-(f - a) * 1.4 + 60}px)`}}>OFFSHORING</div>}
      <svg width={1080} height={1920} style={full}>
        <defs><radialGradient id="g" cx=".36" cy=".3" r=".8"><stop offset="0" stopColor={calm ? '#223A63' : '#3a1018'} /><stop offset="1" stopColor={calm ? '#0E1A33' : '#0d0407'} /></radialGradient><filter id="gl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
        <circle cx={540} cy={cy} r={R + 5} fill="none" stroke={calm ? '#5D7BB0' : RED} strokeWidth={calm ? 2 : 5} filter={calm ? undefined : 'url(#gl)'} /><circle cx={540} cy={cy} r={R} fill="url(#g)" />
        <path d={path(geoGraticule10()) ?? ''} fill="none" stroke={calm ? '#ffffff12' : '#ff213622'} strokeWidth={1.4} />
        <path d={path(LAND) ?? ''} fill={calm ? '#3B5486' : '#6b1d29'} stroke={calm ? '#16284A' : '#1a070b'} strokeWidth={1} />
        <path d={path(USA) ?? ''} fill={WH} />
        <path d={path(IND) ?? ''} fill={calm ? '#FFD84D' : RED} filter={calm ? undefined : 'url(#gl)'} />
        {A.map((p, i) => {
          const it = geoInterpolate(p, B[i]), g = ip(f, a + 16 + i * 3, a + 58 + i * 3, 0, 1, io), N = 60;
          const pts = [...Array(N + 1)].map((_, n) => { const u = (n / N) * g, c = it(u); if (!vis(c)) return null; const xy = pr(c)!, lift = 1 + Math.sin(Math.PI * u) * 0.13; return [540 + (xy[0] - 540) * lift, cy + (xy[1] - cy) * lift]; });
          const d = pts.reduce((s, q2, n) => q2 ? s + `${n && pts[n - 1] ? 'L' : 'M'}${q2[0].toFixed(1)},${q2[1].toFixed(1)}` : s, ''), head = pts[N];
          return <g key={i} filter={calm ? undefined : 'url(#gl)'}><path d={d} fill="none" stroke={calm ? '#FFFFFF' : YEL} strokeWidth={calm ? 4 : 6} strokeLinecap="round" />{head ? <circle cx={head[0]} cy={head[1]} r={calm ? 8 : 12} fill={WH} /> : null}</g>;
        })}
      </svg>
      {calm ? null : <Floor />}
    </AbsoluteFill>
  );
};

const HITS: [number, number][] = [[8, 16], [45, 14], [57, 14], [80, 14], [115, 8], [146, 10], [173, 14], [186, 20], [229, 18], [282, 12], [351, 12], [366, 10], [406, 16], [449, 12]];
const FILE: React.CSSProperties = {position: 'absolute', left: 0, width: 1080, textAlign: 'center', top: 1630, fontFamily: SANS, fontWeight: 600, fontSize: 25, color: 'rgba(255,255,255,.85)', textShadow: '0 1px 6px #000'};

const Cut = () => {
  const f = useCurrentFrame();
  const amp = HITS.reduce((m, [a, v]) => (f >= a && f < a + 7 ? Math.max(m, v * (1 - (f - a) / 7)) : m), 0);
  const punch = 1 + amp * 0.0035;
  return (
    <AbsoluteFill style={{background: DEEP, overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `translate(${(random('x' + f) - 0.5) * amp * 2}px,${(random('y' + f) - 0.5) * amp * 2}px) scale(${punch + 0.012})`}}>
        <Shot a={0} b={45}>
          <AbsoluteFill style={{background: 'radial-gradient(70% 46% at 50% 36%,#d3091f,#3b0209 60%,#0A0506)'}} />
          <div style={{position: 'absolute', left: 0, width: 1080, top: 120, textAlign: 'center', fontFamily: ANT, color: WH, lineHeight: 1.0, transform: `scale(${ip(f, 8, 18, 1.5, 1) + (f - 8) * 0.0018})`}}><div style={{fontSize: 178, whiteSpace: 'nowrap'}}>YOUR JOB</div><div style={{fontSize: 250, whiteSpace: 'nowrap', color: YEL, letterSpacing: 8, marginTop: 14}}>NEXT?</div></div>
          <Tape y={690} r={-9} d={1} t="INDIAN JOBS AT RISK?" />
          <Man dir="red" z={ip(f, 8, 20, 1.3, 0.93) + (f - 8) * 0.0012} /><Floor />
        </Shot>
        <Shot a={45} b={57} whip={1}><Wall t="BIG FOUR" a={45} bg="#E3122A" ink="rgba(255,255,255,.55)" hot={WH} /><Man z={1.06} /><Floor /></Shot>
        <Shot a={57} b={80} whip={-1}><Wall t="IT" a={57} bg={YEL} ink="rgba(10,5,6,.5)" hot="#0A0506" h={330} /><Man z={1.14 + (f - 57) * 0.002} /><Floor /></Shot>
        <Shot a={80} b={111} whip={1}><Wall t="GCC" a={80} bg="#0A0506" ink="rgba(255,33,54,.75)" hot={RED} h={330} /><Man z={1.02 + (f - 80) * 0.002} /><Floor /></Shot>
        <Shot a={111} b={126}><IndiaBack /><Man z={1.0 + (f - 111) * 0.004} /><Floor /></Shot>
        <Shot a={126} b={162}><Sequence from={126} layout="none"><OffthreadVideo muted src={staticFile('v4/split.mp4')} style={{...full, transform: `translate(95px,-90px) scale(${1.12 + ip(f, 143, 151, 0, 0.16) + (f - 126) * 0.0012})`, transformOrigin: '47% 58%'}} /></Sequence><Floor /></Shot>
        <Shot a={162} b={186} whip={-1}><TrumpPop /></Shot>
        <Shot a={186} b={208}>
          <Img src={staticFile('v4/sign.jpg')} style={{position: 'absolute', height: 2300, width: 3450, left: 540 - 0.508 * 3450, top: -330, maxWidth: 'none', transformOrigin: '50.8% 45%', transform: `scale(${1.02 + (f - 186) * 0.006})`, filter: 'grayscale(1) contrast(1.3) brightness(.85)'}} />
          <AbsoluteFill style={{background: RED, mixBlendMode: 'multiply', opacity: ip(f, 186, 200, 1, 0.45)}} /><Floor /><div style={FILE}>File photo: The White House, 3 Dec 2026 (a different signing)</div>
        </Shot>
        {f >= 208 && f < 251 ? <><MatchCut /><Floor /><div style={FILE}>Source: whitehouse.gov</div></> : null}
        <Shot a={251} b={300}><DocPlane /><Man z={0.98 + (f - 251) * 0.0012} /><Floor /></Shot>
        <Shot a={300} b={392}><Globe a={300} /></Shot>
        <Shot a={392} b={438}>
          <AbsoluteFill style={{background: 'radial-gradient(70% 45% at 50% 40%,#5d0713,#0A0506)'}} />
          <div style={{position: 'absolute', left: 0, width: 1080, top: 150, textAlign: 'center', fontFamily: SANS, fontWeight: 800, fontSize: 262, lineHeight: 1.3, color: f >= 406 ? RED : 'transparent', WebkitTextStroke: f >= 406 ? undefined : '3px rgba(255,255,255,.3)', transform: `scale(${f >= 406 ? ip(f, 406, 414, 1.35, 1) : 1})`}}>मतलब?</div>
          <div style={{position: 'absolute', left: 90, top: 640, width: 900, height: 940, overflow: 'hidden', border: `10px solid ${WH}`, boxShadow: '0 30px 90px #000'}}><OffthreadVideo muted src={staticFile('v4/room.mp4')} style={{position: 'absolute', left: -100, top: -650 + UP, width: 1080, height: 1920}} /></div>
          <Man z={0.98 + (f - 392) * 0.001} clip="polygon(0 0,1080px 0,1080px 1000px,980px 1000px,980px 1570px,100px 1570px,100px 1000px,0 1000px)" /><Floor />
        </Shot>
        <Shot a={438} b={470} whip={1}><Wall t="FOR YEARS" a={438} bg="#0A0506" ink="rgba(255,255,255,.35)" hot={RED} /><Man z={1.08 + (f - 438) * 0.004} /><Floor /></Shot>
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(85% 70% at 50% 45%,transparent 55%,rgba(0,0,0,.55))'}} />
      <Img src={staticFile('v4/grain.png')} style={{...full, width: 1180, height: 2020, left: -Math.floor(random('g' + f) * 90), top: -Math.floor(random('h' + f) * 90), opacity: 0.16, mixBlendMode: 'overlay'}} />
      <Captions />
      <Html5Audio src={staticFile('v4/audio.wav')} />
    </AbsoluteFill>
  );
};
const IndiaBack = () => {
  const f = useCurrentFrame(), pr = geoOrthographic().rotate([-81, -22]).fitExtent([[40, 170], [1040, 1230]], IND);
  return <AbsoluteFill style={{background: 'radial-gradient(60% 45% at 50% 38%,#7a0615,#0A0506)'}}><svg width={1080} height={1920} style={{...full, transform: `scale(${1.05 + (f - 111) * 0.006})`}}><path d={geoPath(pr)(IND) ?? ''} fill={RED} stroke={WH} strokeWidth={5} /></svg></AbsoluteFill>;
};
const TrumpPop = () => {
  const f = useCurrentFrame(), p = (f - 162) / 24, w = 2600, h = 2294, pos = (z: number): React.CSSProperties => ({position: 'absolute', width: w, height: h, left: 540 - 0.536 * w, top: 910 - 0.34 * h, maxWidth: 'none', transformOrigin: '53.6% 40%', transform: `scale(${z})`});
  return (
    <AbsoluteFill style={{background: DEEP, overflow: 'hidden'}}>
      <Img src={staticFile('v4/trumpbg.jpg')} style={pos(1.05 + p * 0.03)} /><AbsoluteFill style={{background: RED, mixBlendMode: 'multiply', opacity: 0.85}} />
      <div style={{position: 'absolute', left: -100, width: 1280, top: 215, textAlign: 'center', fontFamily: ANT, fontSize: 400, lineHeight: 1, color: WH, transform: `scale(${f < 173 ? 0.9 : ip(f, 173, 180, 1.3, 1)})`, opacity: f < 173 ? 0.18 : 1}}>TRUMP</div>
      <Img src={staticFile('v4/trump.webp')} style={{...pos(1.08 + p * 0.12), filter: 'contrast(1.12) drop-shadow(0 0 40px rgba(0,0,0,.7))'}} />
      <Floor /><div style={FILE}>File photo: The White House, 3 Dec 2026</div>
    </AbsoluteFill>
  );
};
export const V4 = () => <Sequence from={-8}><Cut /></Sequence>;
