import React from 'react';
import {AbsoluteFill, Easing, Html5Audio, Img, interpolate, OffthreadVideo, random, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {C, SANS} from './kit';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const snap = Easing.bezier(0.12, 1, 0.2, 1);
const ip = (f: number, a: number, b: number, x: number, y: number, e = snap) => interpolate(f, [a, b], [x, y], {...clamp, easing: e});

/* Hard-cut framing: [start frame, zoom at start, zoom at end] */
const CAM: [number, number, number][] = [[0, 1.03, 1.0], [45, 1.0, 1.03], [57, 1.03, 1.06], [80, 1.0, 1.05], [126, 1.22, 1.3], [162, 1.06, 1.1], [173, 1.24, 1.3], [280, 1.02, 1.07], [388, 1.24, 1.28], [406, 1.0, 1.04], [438, 1.18, 1.24], [450, 1.24, 1.24]];
const CAPY = 1665, OX = 505, PY = 1530, BASE = 1.1;

/* The take has captions baked in. These are their measured boxes; each plate is drawn just large enough to cover them. */
const OLD: [number, number, number, number][] = [[8, 61, 228, 841], [62, 120, 96, 971], [121, 157, 219, 848], [158, 203, 199, 868], [206, 263, 156, 912], [264, 392, 78, 991], [393, 437, 281, 787], [437, 470, 170, 897]];
type Chunk = [number, string, boolean?];
const CAP: Chunk[] = [[6, 'IF YOU ARE'], [27, 'WORKING'], [42, 'IN A BIG FOUR'], [57, 'IT COMPANY'], [70, 'OR A'], [80, 'GLOBAL', true], [87, 'CAPABILITY CENTRE', true], [112, 'IN INDIA'], [126, 'YOU MIGHT WANT'], [140, 'TO PAY ATTENTION', true], [156, 'TO WHAT'], [166, 'DONALD TRUMP', true], [178, 'JUST SIGNED'], [208, 'SO ON'], [217, 'DECEMBER 24TH', true], [251, 'TRUMP SIGNED A'], [269, 'PRESIDENTIAL', true], [282, 'MEMORANDUM', true], [300, 'TARGETING THE'], [321, 'OFFSHORING OF', true], [342, 'AMERICAN'], [351, 'WHITE-COLLAR JOBS', true], [388, 'अब इसका'], [406, 'मतलब'], [416, 'समझते हैं'], [439, 'FOR YEARS']];

const camScale = (f: number) => {
  let i = 0;
  while (i + 1 < CAM.length && CAM[i + 1][0] <= f) i++;
  const [s, a, b] = CAM[i], e = i + 1 < CAM.length ? CAM[i + 1][0] : 460;
  return BASE * (i === 0 ? ip(f, 8, 20, a, b) + f * 0.0006 : a + (b - a) * ((f - s) / (e - s)));
};

const Speaker: React.FC<{children?: React.ReactNode}> = ({children}) => {
  const f = useCurrentFrame();
  const S = camScale(f);
  const t = `translate(${540 - OX * S}px,${PY - CAPY * S}px) scale(${S})`;
  const layer: React.CSSProperties = {position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transformOrigin: '0 0', transform: t};
  const old = OLD.find(([p, q]) => f >= p && f <= q);
  return (
    <AbsoluteFill style={{background: '#070A12', overflow: 'hidden'}}>
      <div style={{...layer, transform: `translate(${540 - OX * (1 + S * 0.25)}px,${PY - CAPY * (1 + S * 0.25)}px) scale(${1 + S * 0.25})`}}><OffthreadVideo muted src={staticFile('v2/bg.mp4')} style={{width: 1080, height: 1920}} /></div>
      <AbsoluteFill style={{background: 'radial-gradient(75% 48% at 50% 48%,rgba(38,70,130,.42),rgba(7,10,18,0) 70%),linear-gradient(180deg,rgba(7,10,18,.72),rgba(7,10,18,.12) 45%,rgba(7,10,18,.6))'}} />
      {children}
      <div style={layer}><Img src={staticFile(`v2/fg/${String(Math.min(f, 459) + 1).padStart(4, '0')}.webp`)} style={{width: 1080, height: 1920}} /></div>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 330, background: 'linear-gradient(180deg,rgba(7,10,18,0),#070A12 65%)'}} />
      {old ? <div style={layer}><div style={{position: 'absolute', left: old[2] - 24, width: old[3] - old[2] + 48, top: 1574, height: 186, background: '#0A0B0F', borderRadius: 14}} /></div> : null}
    </AbsoluteFill>
  );
};

const Caption = () => {
  const f = useCurrentFrame();
  let k = -1;
  CAP.forEach((c, i) => { if (c[0] <= f) k = i; });
  if (k < 0 || (f > 203 && f < 208) || (f > 380 && f < 388)) return null;
  const [at, text, key] = CAP[k];
  const page = (f >= 186 && f < 280) || (f >= 321 && f < 388);
  const old = OLD.find(([p, q]) => f >= p && f <= q);
  const cx = page || !old ? 540 : Math.min(600, 540 + ((old[2] + old[3]) / 2 - OX) * camScale(f));
  const deva = /[\u0900-\u097F]/.test(text);
  const p = ip(f, at, at + 5, 0.72, 1, Easing.bezier(0.3, 1.9, 0.5, 1));
  const size = Math.min(deva ? 112 : 104, 820 / (text.length * (deva ? 0.42 : 0.66)));
  return (
    <div style={{position: 'absolute', left: cx - 540, width: 1080, top: PY - 90, height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{transform: `scale(${p}) rotate(${key ? -1.2 : 0}deg)`, fontFamily: SANS, fontWeight: deva ? 800 : 900, fontSize: size, lineHeight: deva ? 1.25 : 1, letterSpacing: deva ? 0 : '-0.035em', whiteSpace: 'nowrap', color: key ? '#0A0B0F' : C.white, background: key ? C.yel : 'transparent', padding: key ? (deva ? '4px 30px 0' : '20px 28px 22px') : 0, borderRadius: 10, textShadow: key ? 'none' : '0 4px 18px rgba(0,0,0,.8)'}}>{text}</div>
    </div>
  );
};

/* Oversized type placed between the room and the speaker */
const Behind: React.FC<{from: number; to: number; lines: [string, number, string][]; top: number; deva?: boolean}> = ({from, to, lines, top, deva}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const s = ip(f, from, from + 9, 1.35, 1) + (f - from) * 0.0012;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', transform: `scale(${s})`, transformOrigin: '50% 40%', opacity: ip(f, from, from + 3, 0, 1)}}>
      {lines.map(([t, size, col]) => <div key={t} style={{fontFamily: SANS, fontWeight: deva ? 800 : 900, fontSize: size, lineHeight: deva ? 1.2 : 0.9, letterSpacing: deva ? 0 : '-0.055em', color: col, whiteSpace: 'nowrap'}}>{t}</div>)}
    </div>
  );
};

/* Official page. x, y are page CSS pixels to centre on, s is output pixels per CSS pixel. */
type K = [number, number, number, number, number?]; // frame, x, y, s, move length
const Page: React.FC<{src: string; w: number; h: number; keys: K[]; tilt?: number; marks: {at: number; x: number; y: number; w: number; h: number}[]; from: number; to: number; cy?: number; bg: string}> = ({src, w, h, keys, marks, from, to, tilt = 0, cy = 780, bg}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  let [, x, y, s] = keys[0];
  for (const [a, nx, ny, ns, d = 14] of keys.slice(1)) { const q = ip(f, a, a + d, 0, 1, Easing.bezier(0.6, 0, 0.1, 1)); x += (nx - x) * q; y += (ny - y) * q; s += (ns - s) * q; }
  s *= 1 + (f - from) * 0.0007;
  const enter = ip(f, from, from + 9, 0, 1);
  return (
    <AbsoluteFill style={{background: bg, overflow: 'hidden', perspective: 1600}}>
      <AbsoluteFill style={{transform: `scale(${1.4 - 0.4 * enter}) rotateX(${tilt * (1 - enter * 0.6)}deg)`, filter: `blur(${(1 - enter) * 12}px)`}}>
        <div style={{position: 'absolute', transformOrigin: '0 0', transform: `translate(${540 - x * s}px,${cy - y * s}px) scale(${s})`, width: w, height: h}}>
          <Img src={staticFile(src)} style={{width: w, height: h, display: 'block'}} />
          {marks.map((m, i) => <div key={i} style={{position: 'absolute', left: m.x - 4, top: m.y, width: (m.w + 8) * ip(f, m.at, m.at + 11, 0, 1, Easing.inOut(Easing.quad)), height: m.h, background: C.yel, mixBlendMode: 'darken'}} />)}
        </div>
      </AbsoluteFill>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 850, background: 'linear-gradient(180deg,rgba(7,10,18,0),#070A12 24%)'}} />
      <div style={{position: 'absolute', left: 0, width: 1080, top: 1330, textAlign: 'center', fontFamily: SANS, fontWeight: 700, fontSize: 30, color: C.white}}>Source: whitehouse.gov, 24 December 2026</div>
    </AbsoluteFill>
  );
};

const FW = 900, FX = 398.8, FY = 582, FL = 265;
/* Skips the camera shake before the first word. */
export const V2 = () => <Sequence from={-8}><Cut /></Sequence>;
const Cut = () => {
  const f = useCurrentFrame();
  const amp = f >= 186 && f < 196 ? (196 - f) * 1.8 : f >= 45 && f < 100 ? Math.max(0, 4 - ([80, 57, 45].map((c) => f - c).find((d) => d >= 0) ?? 9)) * 2.5 : 0;
  const Y = C.yel, Wh = C.white;
  return (
    <AbsoluteFill style={{background: '#070A12'}}>
      <AbsoluteFill style={{transform: `translate(${(random(`x${f}`) - 0.5) * amp * 2}px,${(random(`y${f}`) - 0.5) * amp * 2}px) scale(${1 + amp * 0.002})`}}>
        <Speaker>
          <Behind from={3} to={45} top={78} lines={[['INDIAN JOBS', 134, Wh], ['AT RISK?', 158, Y]]} />
          <Behind from={45} to={57} top={120} lines={[['BIG FOUR', 206, Wh]]} />
          <Behind from={57} to={80} top={95} lines={[['IT', 262, Wh]]} />
          <Behind from={80} to={126} top={110} lines={[['GCC', 340, Y]]} />
          <Behind from={280} to={321} top={140} lines={[['MEMO', 285, Wh]]} />
          <Behind from={406} to={438} top={90} deva lines={[['मतलब?', 270, Y]]} />
        </Speaker>
        <Page src="v2/memo.png" w={430} h={1500} bg="#0B1530" from={186} to={251} tilt={14} keys={[[0, 215, 400, 2.51], [212, 215, 590, 4.6, 12]]} marks={[{at: 219, x: 153.7, y: 599, w: 122.5, h: 18}]} />
        <FactPage />
        <Page src="v2/memo.png" w={430} h={1500} bg="#0B1530" from={321} to={388} tilt={-10} keys={[[0, 215, 420, 2.6], [340, 237, 450, 3.05, 14]]} marks={[{at: 349, x: 86.4, y: 474, w: 301.4, h: 52}]} />
      </AbsoluteFill>
      <Caption />
      {[186, 251, 321].map((c) => (f >= c && f < c + 3 ? <AbsoluteFill key={c} style={{background: '#fff', opacity: 0.55 - (f - c) * 0.2}} /> : null))}
      <Html5Audio src={staticFile('v2/audio.wav')} />
    </AbsoluteFill>
  );
};
const FactPage = () => <Page src="v2/fact2.png" w={FW} h={900} bg="#ffffff" from={251} to={280} tilt={10} keys={[[0, FX + 138, FY + 9, 2.2], [251, FX + 138, FY + 9, 3.5, 10]]} marks={[{at: 257, x: FX, y: FY - 1, w: FL, h: 21}]} />;
