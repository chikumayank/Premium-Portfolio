import React from 'react';
import {AbsoluteFill, continueRender, delayRender, Easing, Html5Audio, Img, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {geoOrthographic, geoPath} from 'd3-geo';
import world from './world_in.json';
import {SANS} from './kit';
import {Flaps} from './flap';

/* Few elements, each doing a job: speaker, real logos, real photos, real document, real Earth, handwritten keywords. */
if (typeof document !== 'undefined') {
  const h = delayRender('script fonts');
  Promise.all([['Script Reel', 'kaushan-script-latin-400-normal'], ['Script Deva', 'kalam-devanagari-700-normal']].map(([n, u]) => new FontFace(n, `url(${staticFile(`fonts/${u}.woff2`)})`).load().then((x) => (document.fonts as unknown as {add: (f: FontFace) => void}).add(x)))).then(() => continueRender(h));
}
export const YEL = '#FFD23F', WH = '#FFFFFF', SCR = "'Script Reel','Script Deva',cursive";
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const out = Easing.bezier(0.16, 1, 0.3, 1);
export const io = Easing.bezier(0.65, 0, 0.2, 1);
export const ip = (f: number, a: number, b: number, x: number, y: number, e = out) => interpolate(f, [a, b], [x, y], {...clamp, easing: e});

/* ---------- captions: plain words small, the keyword big in running handwriting, written on as it is spoken ---------- */
type Wd = [number, string];
type Cap = {w?: Wd[]; k?: Wd[]; s?: number; e: number};
const CAP: Cap[] = [
  {w: [[8, 'If'], [16, 'you'], [24, 'are'], [27, 'working']], e: 41}, {w: [[41, 'in a']], k: [[45, 'Big'], [49, 'Four']], s: 190, e: 57}, {k: [[57, 'IT'], [62, 'company']], s: 170, e: 70}, {w: [[70, 'or a'], [80, 'Global']], k: [[87, 'Capability'], [102, 'Centre']], s: 134, e: 111},
  {w: [[111, 'in'], [117, 'India,']], e: 124}, {w: [[124, 'you'], [128, 'might'], [134, 'want']], e: 140}, {w: [[140, 'to'], [144, 'pay']], k: [[146, 'attention']], s: 190, e: 156}, {w: [[156, 'to what']], e: 166}, {w: [[166, 'Donald'], [173, 'Trump']], e: 178}, {w: [[178, 'just']], k: [[186, 'signed']], s: 200, e: 207},
  {w: [[208, 'So on'], [217, 'December'], [226, '24th,']], e: 250}, {w: [[251, 'Trump'], [255, 'signed'], [262, 'a']], e: 269}, {w: [[269, 'Presidential']], k: [[282, 'Memorandum']], s: 152, e: 299}, {w: [[300, 'targeting'], [312, 'the']], k: [[321, 'offshoring']], s: 176, e: 340},
  {w: [[342, 'of American']], e: 351}, {w: [[351, 'white-collar']], k: [[366, 'jobs']], s: 190, e: 390}, {w: [[392, 'अब'], [401, 'इसका']], k: [[406, 'मतलब']], s: 190, e: 416}, {w: [[416, 'समझते'], [430, 'हैं।']], e: 438}, {w: [[439, 'For']], k: [[449, 'years']], s: 200, e: 470}];
const Captions = () => {
  const f = useCurrentFrame(), c = CAP.find((x) => f >= (x.w ?? x.k)![0][0] && f < x.e);
  if (!c) return null;
  const o = interpolate(f, [c.e - 3, c.e], [1, 0], clamp);
  return (
    <AbsoluteFill style={{opacity: o}}>
      {c.w ? <div style={{position: 'absolute', left: 0, width: 1080, top: c.k ? 1414 : 1468, display: 'flex', gap: c.k ? 15 : 19, justifyContent: 'center', fontFamily: SANS, fontWeight: 700, fontSize: c.k ? 58 : 76, letterSpacing: /[\u0900-\u097F]/.test(c.w[0][1]) ? 0 : '-0.025em', color: WH, textShadow: '0 2px 14px rgba(0,0,0,.75)'}}>
        {c.w.map(([a, t]) => <span key={a} style={{opacity: ip(f, a, a + 4, 0, 1), transform: `translateY(${ip(f, a, a + 6, 16, 0)}px)`}}>{t}</span>)}
      </div> : null}
      {c.k ? <div style={{position: 'absolute', left: 0, width: 1080, top: 1474, height: 180, display: 'flex', gap: 26, justifyContent: 'center', alignItems: 'center', transform: `rotate(-3.5deg) scale(${1 + ip(f, c.k[0][0], c.e, 0, 0.05, Easing.linear)})`}}>
        {c.k.map(([a, t]) => <span key={a} style={{fontFamily: SCR, fontSize: c.s, lineHeight: 1.25, padding: '0 22px', margin: '0 -22px', color: YEL, whiteSpace: 'nowrap', filter: 'drop-shadow(0 5px 14px rgba(0,0,0,.7))', clipPath: `inset(-30% ${ip(f, a, a + 7, 100, 0, Easing.linear)}% -30% 0)`}}>{t}</span>)}
      </div> : null}
    </AbsoluteFill>
  );
};

/* ---------- speaker ---------- */
const BOT = 1390;
const Speaker: React.FC<{s: number; punch?: number[]}> = ({s, punch = []}) => {
  const f = useCurrentFrame(), n = String(Math.min(f, 459) + 1).padStart(4, '0');
  const z = punch.reduce((v, a) => v + 0.05 * (ip(f, a, a + 7, 0, 1) - ip(f, a + 16, a + 30, 0, 1, io)), 0), S = s * (1 + z), w = 720 * s, top = BOT - 520 * s;
  const pic: React.CSSProperties = {position: 'absolute', width: 720 * S, height: 1280 * S, maxWidth: 'none', left: (w - 720 * S) / 2, top: BOT - 1046 * S};
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 540 - w / 2, top, width: w, height: BOT - top, borderRadius: 34, overflow: 'hidden', boxShadow: '0 30px 80px rgba(0,0,0,.6)'}}><Img src={staticFile(`v6/fg/r${n}.jpg`)} style={{...pic, top: BOT - 1046 * S - top}} /></div>
      <div style={{position: 'absolute', left: 540 - w / 2, top: 0, width: w, height: BOT, overflow: 'hidden', borderRadius: '0 0 34px 34px'}}><Img src={staticFile(`v6/fg/${n}.webp`)} style={pic} /></div>
    </AbsoluteFill>
  );
};

/* Full screen: same frame at 1.5x, fading out before the recording's old burned-in captions begin */
const Full: React.FC<{a: number}> = ({a}) => {
  const f = useCurrentFrame(), n = String(Math.min(f, 459) + 1).padStart(4, '0'), S = 1.5 * (1.0 + ip(f, a, a + 9, 0.05, 0) + (f - a) * 0.0006);
  const pic: React.CSSProperties = {position: 'absolute', width: 720 * S, height: 1280 * S, maxWidth: 'none', left: 540 - 360 * S, top: BOT - 1046 * S};
  return (
    <AbsoluteFill style={{background: '#0A0D14'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: BOT, overflow: 'hidden'}}><Img src={staticFile(`v6/fg/r${n}.jpg`)} style={pic} /><Img src={staticFile(`v6/fg/${n}.webp`)} style={pic} /></div>
      <div style={{position: 'absolute', left: 0, top: BOT - 100, width: 1080, height: 102, background: 'linear-gradient(180deg,transparent,#0A0D14)'}} />
    </AbsoluteFill>
  );
};

/* ---------- logo tiles that turn over like a departure board ---------- */
export const SETS: [number, [string, number][]][] = [[45, [['deloitte', 1], ['pwc', 1], ['ey', 1.12], ['kpmg', 1.05]]], [57, [['tcs', 0.95], ['infosys', 0.95], ['wipro', 1.2], ['hcl', 0.85]]], [80, [['microsoft', 1.05], ['goldmansachs', 1.05], ['wellsfargo', 1.2], ['accenture', 1]]]];
const TW = 474, TH = 176;
const Side: React.FC<{l?: [string, number]; up: boolean; s?: number}> = ({l, up, s = 1}) => (
  <div style={{position: 'absolute', left: 0, top: up ? 0 : TH / 2, width: TW, height: TH / 2, overflow: 'hidden', borderRadius: up ? '22px 22px 0 0' : '0 0 22px 22px', background: l ? (up ? '#FFFFFF' : '#F4F5F7') : '#1C212B', transformOrigin: up ? '50% 100%' : '50% 0', transform: `scaleY(${s})`}}>
    {l ? <div style={{position: 'absolute', left: 0, top: up ? 0 : -TH / 2, width: TW, height: TH, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Img src={staticFile(`v7/logo/${l[0]}.svg`)} style={{width: 310 * l[1], height: 108 * l[1], objectFit: 'contain'}} /></div> : null}
  </div>
);
export const Logos: React.FC<{t?: number[]; x0?: number}> = ({t = [45, 57, 80], x0 = 133}) => {
  const f = useCurrentFrame(), S = SETS.map(([, l], i) => [t[i], l] as [number, [string, number][]]);
  return <>{[0, 1, 2, 3].map((i) => {
    const d = i * 1.5, k = S.filter(([a]) => f >= a + d).length, now = k ? S[k - 1][1][i] : undefined, prev = k > 1 ? S[k - 2][1][i] : undefined;
    const p = k ? interpolate(f, [S[k - 1][0] + d, S[k - 1][0] + d + 6], [0, 1], clamp) : 1, x = ip(f, x0 + i, x0 + 8 + i, 0, 1, Easing.in(Easing.cubic));
    return (
      <div key={i} style={{position: 'absolute', left: 56 + (i % 2) * (TW + 20), top: 190 + Math.floor(i / 2) * (TH + 20), width: TW, height: TH, transform: `translateY(${-x * 640}px)`, opacity: ip(f, t[0] - 4, t[0] - 1, 0, 1), borderRadius: 22, boxShadow: '0 14px 34px rgba(0,0,0,.45)'}}>
        <Side l={now} up /><Side l={p < 1 ? prev : now} up={false} />
        {p < 1 ? (p < 0.5 ? <Side l={prev} up s={1 - p * 2} /> : <Side l={now} up={false} s={p * 2 - 1} />) : null}
        <div style={{position: 'absolute', left: 0, right: 0, top: TH / 2 - 1, height: 2, background: 'rgba(12,16,24,.16)'}} />
      </div>
    );
  })}</>;
};

/* ---------- photos, document ---------- */
export const Low = () => <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 820, background: 'linear-gradient(180deg,transparent,rgba(7,9,14,.86) 52%,#07090E)'}} />;
export const Note: React.FC<{y?: number; children: React.ReactNode}> = ({y = 1722, children}) => <div style={{position: 'absolute', left: 0, width: 1080, textAlign: 'center', top: y, fontFamily: SANS, fontWeight: 600, fontSize: 25, color: 'rgba(255,255,255,.72)'}}>{children}</div>;
export const Photo: React.FC<{src: string; a: number; cx: number; cy: number; h: number; y: number}> = ({src, a, cx, cy, h, y}) => {
  const f = useCurrentFrame(), z = ip(f, a, a + 8, 1.14, 1) + (f - a) * 0.0014, w = h * 1.5;
  return <AbsoluteFill><Img src={staticFile(`v7/${src}.jpg`)} style={{position: 'absolute', width: w, height: h, maxWidth: 'none', left: 540 - (cx / 3000) * w, top: y - (cy / 2000) * h, transformOrigin: `${cx / 30}% ${cy / 20}%`, transform: `scale(${z})`}} /><Low /><Note>File photo: The White House, 3 Dec 2026 (a different signing)</Note></AbsoluteFill>;
};
const Circle: React.FC<{at: number; x: number; y: number; w: number; h: number}> = ({at, x, y, w, h}) => {
  const f = useCurrentFrame();
  return <svg width={w} height={h} viewBox="0 0 200 60" preserveAspectRatio="none" style={{position: 'absolute', left: x, top: y, overflow: 'visible'}}><path d="M150 6C90 -4 8 4 4 30C1 56 96 60 150 54C196 48 206 22 176 11C150 2 104 2 66 9" fill="none" stroke={YEL} strokeWidth={5} vectorEffect="non-scaling-stroke" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ip(f, at, at + 11, 0, 1, io)} opacity={f >= at ? 1 : 0} /></svg>;
};
export const Memo = () => {
  const f = useCurrentFrame(), q = ip(f, 212, 232, 0, 1, io), s = 2.36 + q * 0.34 + (f - 208) * 0.001, y = 470 + q * 70;
  return (
    <AbsoluteFill style={{background: '#0C122E'}}>
      <div style={{position: 'absolute', width: 430, height: 1500, transformOrigin: '0 0', transform: `translate(${540 - 215 * s}px,${770 - y * s}px) scale(${s})`}}>
        <Img src={staticFile('v6/memo.png')} style={{width: 430, height: 1500, display: 'block'}} />
        <Circle at={224} x={138} y={591} w={154} h={33} />
      </div>
      <Low /><Low /><Note>Source: whitehouse.gov</Note>
    </AbsoluteFill>
  );
};
export const Fact = () => {
  const f = useCurrentFrame(), s = 2.25;
  return (
    <div style={{position: 'absolute', left: 540 - 215 * s, top: 190, width: 430 * s, height: 470, overflow: 'hidden', borderRadius: 22, background: '#fff', boxShadow: '0 30px 80px rgba(0,0,0,.6)', transform: `translateY(${ip(f, 251, 263, -90, 0)}px)`}}>
      <div style={{position: 'absolute', transformOrigin: '0 0', transform: `translateY(${-622 * s}px) scale(${s})`, width: 430, height: 1500}}>
        <Img src={staticFile('v6/fact.png')} style={{width: 430, height: 1500, display: 'block'}} />
        {[[256, 332.5, 695, 71, 22], [261, 17.6, 720, 171.2, 22], [272, 189, 720, 209, 22]].map(([m, x, y, w, h]) => <div key={m} style={{position: 'absolute', left: x - 3, top: y, width: (w + 6) * ip(f, m, m + 9, 0, 1, io), height: h, background: YEL, mixBlendMode: 'darken'}} />)}
      </div>
    </div>
  );
};

/* ---------- Earth: camera values must match scripts/v7_earth.py ---------- */
const FE = (world as any).features, IND = FE.find((g: any) => g.properties.ADMIN === 'India'), USA = FE.find((g: any) => g.properties.ADMIN === 'United States of America');
export const Earth = () => {
  const f = useCurrentFrame(), n = Math.max(0, Math.min(93, f - 298)), u = Math.min(1, n / 66), e = u ** 3 * (u * (6 * u - 15) + 10);
  const lon = -96 + 175 * e, lat = 36 - 15 * e + 8 * Math.sin(Math.PI * e), R = 470 + 560 * e ** 1.6 - 60 * Math.sin(Math.PI * e) + n * 0.5, cy = 720;
  const pr = geoOrthographic().rotate([-lon, -lat]).translate([540, cy]).scale(R).clipAngle(90).precision(0.2), path = geoPath(pr);
  const rad = Math.PI / 180, P = (t: number) => {
    const L = (-77 + 154.6 * t - lon) * rad, B = (38.9 - 25.9 * t + 14 * Math.sin(Math.PI * t)) * rad, p = lat * rad, h = R * (1 + 0.09 * Math.sin(Math.PI * t));
    const z = Math.sin(p) * Math.sin(B) + Math.cos(p) * Math.cos(B) * Math.cos(L), x = h * Math.cos(B) * Math.sin(L), y = h * (Math.cos(p) * Math.sin(B) - Math.sin(p) * Math.cos(B) * Math.cos(L));
    return z < -0.05 ? null : [540 + x, cy - y];
  };
  const q = ip(f, 312, 366, 0, 1, io), pts = [...Array(81)].map((_, i) => P((i / 80) * q)), d = pts.reduce((s, p, i) => (p ? `${s}${i && pts[i - 1] ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}` : s), ''), H = P(q), A = P(0), pulse = ((f - 366) % 18) / 18;
  return (
    <AbsoluteFill style={{background: '#050308', opacity: ip(f, 298, 302, 0, 1, Easing.linear)}}>
      <Img src={staticFile(`v7/earth/${String(n).padStart(3, '0')}.jpg`)} style={{position: 'absolute', width: 1080, height: 1920}} />
      <svg width={1080} height={1920} style={{position: 'absolute'}}>
        <defs><filter id="g7" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" /></filter></defs>
        <path d={path(USA) ?? ''} fill="rgba(255,255,255,.10)" stroke="#fff" strokeWidth={2.5} opacity={ip(f, 300, 308, 0, 1) - ip(f, 326, 340, 0, 1)} />
        <g opacity={ip(f, 346, 362, 0, 1)}><path d={path(IND) ?? ''} fill="none" stroke={YEL} strokeWidth={9} opacity={0.55} filter="url(#g7)" /><path d={path(IND) ?? ''} fill="rgba(255,210,63,.15)" stroke={YEL} strokeWidth={3} strokeLinejoin="round" /></g>
        <path d={d} fill="none" stroke={YEL} strokeWidth={12} opacity={0.5} filter="url(#g7)" /><path d={d} fill="none" stroke="#FFF6D6" strokeWidth={4.5} strokeLinecap="round" />
        {A ? <circle cx={A[0]} cy={A[1]} r={8} fill="#fff" /> : null}
        {H && f >= 312 ? <><circle cx={H[0]} cy={H[1]} r={20} fill={YEL} filter="url(#g7)" /><circle cx={H[0]} cy={H[1]} r={9} fill="#fff" />{f >= 366 ? <circle cx={H[0]} cy={H[1]} r={12 + pulse * 60} fill="none" stroke={YEL} strokeWidth={4} opacity={1 - pulse} /> : null}</> : null}
      </svg>
      <Low />
    </AbsoluteFill>
  );
};

const Cut = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: 'radial-gradient(90% 50% at 50% 40%,#2A3344,#0C1018 80%)'}}>
      {f < 42 ? <div style={{opacity: interpolate(f, [39, 42], [1, 0], clamp)}}><div style={{position: 'absolute', left: 56, top: 196}}><Flaps text="YOUR JOB" from="YOUR JOB" at={0} w={115} h={172} gap={7} /></div><div style={{position: 'absolute', left: 56, top: 382}}><Flaps text="AT RISK?" from="IS SAFE " at={11} w={115} h={172} gap={7} color={YEL} spin={3} per={0.5} /></div></div> : null}
      {f >= 41 && f < 144 ? <Logos /> : null}
      {f < 144 ? <Speaker s={1.2} punch={[45, 102]} /> : f < 162 ? <Full a={144} /> : null}
      {f >= 162 && f < 178 ? <Photo src="a" a={162} cx={2280} cy={900} h={2150} y={700} /> : null}
      {f >= 178 && f < 208 ? <Photo src="b" a={178} cx={1540} cy={1000} h={2150} y={860} /> : null}
      {f >= 208 && f < 251 ? <Memo /> : null}
      {f >= 251 && f < 302 ? <><Fact /><Speaker s={0.98} /></> : null}
      {f >= 298 && f < 392 ? <Earth /> : null}
      {f >= 392 ? <Full a={f < 436 ? 392 : 436} /> : null}
      <Captions />
      <Html5Audio src={staticFile('v7/audio.wav')} />
    </AbsoluteFill>
  );
};
export const V7 = () => <Sequence from={-8}><Cut /></Sequence>;
