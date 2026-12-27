import React from 'react';
import {AbsoluteFill, Easing, Html5Audio, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {C, SANS} from './kit';
import {Globe} from './V4';

/* Content first: the speaker in their own room, one caption style, and a visual only where it explains the line. */
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const out = Easing.bezier(0.16, 1, 0.3, 1), io = Easing.bezier(0.6, 0, 0.2, 1);
const ip = (f: number, a: number, b: number, x: number, y: number, e = out) => interpolate(f, [a, b], [x, y], {...clamp, easing: e});
const full: React.CSSProperties = {position: 'absolute', left: 0, top: 0, width: 1080, height: 1920};

type Wd = [number, string, 1?];
const CAP: Wd[][] = [
  [[8, 'If'], [16, 'you'], [24, 'are'], [27, 'working']], [[41, 'in a'], [45, 'Big Four,', 1]], [[57, 'IT', 1], [62, 'company']], [[70, 'or a'], [80, 'Global']], [[87, 'Capability'], [102, 'Centre', 1]],
  [[112, 'in'], [117, 'India,', 1]], [[124, 'you'], [128, 'might'], [134, 'want']], [[140, 'to'], [144, 'pay'], [146, 'attention', 1]], [[156, 'to what']], [[166, 'Donald'], [173, 'Trump', 1]], [[178, 'just'], [186, 'signed.', 1]],
  [[208, 'So on']], [[217, 'December'], [226, '24th,', 1]], [[251, 'Trump'], [255, 'signed a']], [[269, 'Presidential'], [282, 'Memorandum', 1]], [[300, 'targeting the']], [[321, 'offshoring', 1], [334, 'of']],
  [[342, 'American']], [[351, 'white-collar'], [366, 'jobs.', 1]], [[392, 'अब'], [401, 'इसका']], [[406, 'मतलब', 1], [416, 'समझते'], [430, 'हैं।']], [[439, 'For'], [449, 'years,', 1]]];
const Captions = () => {
  const f = useCurrentFrame(), l = CAP.filter((c) => c[0][0] <= f).pop();
  if (!l || (f > 201 && f < 208) || (f > 384 && f < 392)) return null;
  const deva = /[\u0900-\u097F]/.test(l[0][1]);
  return (
    <div style={{position: 'absolute', left: 60, width: 960, top: 1522, height: 120, display: 'flex', gap: 20, alignItems: 'center', justifyContent: 'center', fontFamily: SANS, fontWeight: 800, fontSize: deva ? 84 : 80, letterSpacing: deva ? 0 : '-0.03em', whiteSpace: 'nowrap', textShadow: '0 3px 16px rgba(0,0,0,.75), 0 0 3px rgba(0,0,0,.6)', transform: `translateY(${ip(f, l[0][0], l[0][0] + 6, 12, 0)}px)`, opacity: ip(f, l[0][0], l[0][0] + 3, 0, 1)}}>
      {l.map(([a, t, k]) => <span key={a} style={{color: k ? C.yel : C.white}}>{t}</span>)}
    </div>
  );
};

/* One slow push per sentence, nothing else */
const Speaker = () => {
  const f = useCurrentFrame();
  const z = f < 202 ? 1.1 + f * 0.00025 : f < 436 ? 1.13 + (f - 392) * 0.0003 : 1.1;
  const t: React.CSSProperties = {...full, transform: `translateY(-90px) scale(${z})`};
  return (
    <AbsoluteFill style={{background: '#111'}}>
      <OffthreadVideo muted src={staticFile('v5/room.mp4')} style={t} />
      <Img src={staticFile(`v4/fg/${String(Math.min(f, 459) + 1).padStart(4, '0')}.webp`)} style={t} />
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 620, background: 'linear-gradient(180deg,transparent,rgba(8,10,16,.62) 45%,rgba(8,10,16,.8))'}} />
    </AbsoluteFill>
  );
};

const Fade: React.FC<{a: number; b: number; children: React.ReactNode}> = ({a, b, children}) => {
  const f = useCurrentFrame();
  return f >= a && f < b ? <AbsoluteFill style={{opacity: interpolate(f, [a, a + 5], [0, 1], clamp) * interpolate(f, [b - 5, b], [1, b === 208 || b === 251 || b === 300 ? 1 : 0], clamp)}}>{children}</AbsoluteFill> : null;
};
const Note: React.FC<{children: React.ReactNode}> = ({children}) => <div style={{position: 'absolute', left: 0, width: 1080, textAlign: 'center', top: 1640, fontFamily: SANS, fontWeight: 600, fontSize: 27, color: 'rgba(255,255,255,.88)', textShadow: '0 1px 6px #000'}}>{children}</div>;
const Shade: React.FC<{h?: number}> = ({h = 760}) => <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: h, background: 'linear-gradient(180deg,transparent,#0B1426 42%)'}} />;

const Page: React.FC<{src: string; a: number; y: [number, number]; s: [number, number]; at: number; marks: number[][]}> = ({src, a, y, s, at, marks}) => {
  const f = useCurrentFrame(), q = ip(f, at, at + 30, 0, 1, io), S = s[0] + (s[1] - s[0]) * q, Y = y[0] + (y[1] - y[0]) * q;
  return (
    <AbsoluteFill style={{background: src === 'fact' ? '#fff' : '#0C122E'}}>
      <div style={{position: 'absolute', width: 430, height: 1500, clipPath: src === 'fact' ? 'inset(0 0 685px 0)' : undefined, transformOrigin: '0 0', transform: `translate(${540 - 215 * S}px,${800 - Y * S}px) scale(${S})`}}>
        <Img src={staticFile(`v5/${src}.png`)} style={{width: 430, height: 1500, display: 'block'}} />
        {marks.map(([m, x, my, w, h]) => <div key={m} style={{position: 'absolute', left: x - 3, top: my, width: (w + 6) * ip(f, m, m + 12, 0, 1, io), height: h, background: C.yel, mixBlendMode: 'darken'}} />)}
      </div>
      <Shade h={src === 'fact' ? 1010 : 800} /><Note>Source: whitehouse.gov, 24 Dec 2026</Note>
    </AbsoluteFill>
  );
};

const Cut = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#0B1426'}}>
      <Speaker />
      {f < 62 ? <div style={{position: 'absolute', left: 0, width: 1080, top: 235, textAlign: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 104, letterSpacing: '-0.045em', lineHeight: 1.02, color: C.white, textShadow: '0 4px 26px rgba(0,0,0,.6)', opacity: interpolate(f, [54, 62], [1, 0], clamp)}}>Indian jobs<br /><span style={{color: C.yel}}>at risk?</span></div> : null}
      <Fade a={162} b={208}>
        <Img src={staticFile('v5/sign.jpg')} style={{position: 'absolute', height: 2200, width: 3300, left: 540 - 0.508 * 3300, top: -240, maxWidth: 'none', transformOrigin: '50.8% 48%', transform: `scale(${1 + (f - 162) * 0.0011})`}} />
        <Shade /><Note>File photo: The White House, 3 Dec 2026 (a different signing)</Note>
      </Fade>
      <Fade a={208} b={251}><Page src="memo" a={208} y={[470, 520]} s={[2.52, 2.75]} at={211} marks={[[219, 153.7, 599, 122.5, 18]]} /></Fade>
      <Fade a={251} b={300}><Page src="fact" a={251} y={[690, 705]} s={[2.53, 2.6]} at={251} marks={[[256, 332.5, 695, 71, 22], [262, 17.6, 720, 171.2, 22]]} /></Fade>
      <Fade a={300} b={392}><Globe a={300} calm /><Shade /></Fade>
      <Captions />
      <Html5Audio src={staticFile('v5/audio.wav')} />
    </AbsoluteFill>
  );
};
export const V5 = () => <Sequence from={-8}><Cut /></Sequence>;
