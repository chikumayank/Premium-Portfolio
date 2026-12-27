import React from 'react';
import {AbsoluteFill, Easing, Html5Audio, Img, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {geoDistance, geoGraticule10, geoInterpolate, geoOrthographic, geoPath} from 'd3-geo';
import world from './world_in.json';
import {SANS} from './kit';
import {Flaps} from './flap';

/* One idea throughout: white-collar jobs as flights on an airport departure board. */
const AMB = '#FFC629', INK = '#0B0D12', PAPER = '#F6F1E4', RED = '#E5383B', OK = '#7BE0A0', WH = '#F6F3EA';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const out = Easing.bezier(0.16, 1, 0.3, 1), io = Easing.bezier(0.65, 0, 0.2, 1), back = Easing.bezier(0.3, 1.5, 0.5, 1);
const ip = (f: number, a: number, b: number, x: number, y: number, e = out) => interpolate(f, [a, b], [x, y], {...clamp, easing: e});
const txt = (size: number, weight = 700, color = WH): React.CSSProperties => ({fontFamily: SANS, fontWeight: weight, fontSize: size, color, letterSpacing: '-0.02em', whiteSpace: 'nowrap'});

/* ---------- captions: word tiles that flip in on the spoken frame and flip away as a line ---------- */
type Wd = [number, string, 1?];
const CAP: [Wd[], number][] = [
  [[[8, 'If you are'], [27, 'working']], 41], [[[41, 'in a'], [45, 'Big Four', 1]], 57], [[[57, 'IT', 1], [62, 'company']], 70], [[[70, 'or a'], [80, 'Global']], 87], [[[87, 'Capability'], [102, 'Centre', 1]], 111],
  [[[111, 'in'], [117, 'India', 1]], 124], [[[124, 'you might'], [134, 'want']], 140], [[[140, 'to pay'], [146, 'attention', 1]], 156], [[[156, 'to what']], 166], [[[166, 'Donald'], [173, 'Trump', 1]], 178], [[[178, 'just'], [186, 'signed', 1]], 205],
  [[[208, 'So on']], 217], [[[217, 'December'], [226, '24th', 1]], 249], [[[251, 'Trump'], [255, 'signed a']], 269], [[[269, 'Presidential'], [282, 'Memorandum', 1]], 299], [[[300, 'targeting the']], 321], [[[321, 'offshoring', 1], [334, 'of']], 342],
  [[[342, 'American']], 351], [[[351, 'white-collar'], [366, 'jobs', 1]], 388], [[[392, 'अब'], [401, 'इसका']], 406], [[[406, 'मतलब', 1], [416, 'समझते'], [430, 'हैं']], 438], [[[439, 'For'], [449, 'years', 1]], 470]];
const Captions = () => {
  const f = useCurrentFrame(), hit = CAP.find(([w, e]) => f >= w[0][0] && f < e);
  if (!hit) return null;
  const [w, e] = hit, x = interpolate(f, [e - 4, e], [0, 1], clamp), long = w.reduce((n, [, t]) => n + t.length, 0) > 19;
  return (
    <div style={{position: 'absolute', left: 0, width: 1080, top: 1462, height: 116, display: 'flex', gap: 18, justifyContent: 'center', alignItems: 'center', perspective: 700}}>
      {w.map(([a, t, k]) => {
        if (f < a) return null;
        const p = ip(f, a, a + 6, 0, 1, back);
        return <div key={a} style={{...txt(long ? 70 : 78, 800, k ? INK : WH), lineHeight: '104px', padding: k ? '0 24px' : 0, borderRadius: 12, background: k ? `linear-gradient(180deg,#FFD35A 0 50%,${AMB} 50% 100%)` : undefined, transformOrigin: x > 0 ? '50% 0' : '50% 100%', transform: `rotateX(${x > 0 ? -88 * x : 92 * (1 - p)}deg)`, opacity: 1 - x * 0.6}}>{t}</div>;
      })}
    </div>
  );
};

/* ---------- speaker: native-size frame, head breaking out over the top edge ---------- */
const Speaker: React.FC<{a: number; s?: number; top?: number; side?: number}> = ({a, s = 0.98, top = 880, side = 0}) => {
  const f = useCurrentFrame(), n = String(Math.min(f, 459) + 1).padStart(4, '0');
  const BOT = 1424, w = 720 * s, L = 540 - w / 2 + side, y0 = BOT - 1046 * s, rise = ip(f, a, a + 12, 60, 0), pic: React.CSSProperties = {position: 'absolute', width: w, height: 1280 * s, maxWidth: 'none'};
  return (
    <AbsoluteFill style={{transform: `translateY(${rise}px)`, opacity: ip(f, a, a + 5, 0, 1)}}>
      <div style={{position: 'absolute', left: L, top, width: w, height: BOT - top, borderRadius: 26, overflow: 'hidden', boxShadow: `0 0 0 5px ${AMB}, 0 30px 80px rgba(0,0,0,.7)`}}><Img src={staticFile(`v6/fg/r${n}.jpg`)} style={{...pic, left: 0, top: y0 - top}} /></div>
      <div style={{position: 'absolute', left: L, top: 0, width: w, height: BOT, overflow: 'hidden', borderRadius: '0 0 26px 26px'}}><Img src={staticFile(`v6/fg/${n}.webp`)} style={{...pic, left: 0, top: y0}} /></div>
    </AbsoluteFill>
  );
};

/* ---------- board ---------- */
const Head: React.FC<{y?: number; l?: string; r?: string}> = ({y = 196, l = 'DEPARTURES', r = 'USA → INDIA'}) => (
  <div style={{position: 'absolute', left: 56, width: 968, top: y, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
    <div style={{display: 'flex', gap: 14, alignItems: 'center'}}><Plane size={40} c={AMB} /><span style={txt(36, 800, AMB)}>{l}</span></div><span style={txt(36, 800)}>{r}</span>
  </div>
);
const Plane: React.FC<{size: number; c: string}> = ({size, c}) => <svg width={size} height={size} viewBox="0 0 24 24"><path fill={c} d="M23 12c0-.9-.8-1.5-1.7-1.5h-5.6L9.6 1.6H7.2l3 8.9H5L3 7.9H1.2L2.4 12l-1.2 4.1H3l2-2.6h5.2l-3 8.9h2.4l6.1-8.9h5.6c.9 0 1.7-.6 1.7-1.5z" /></svg>;
const ROWS: [number, string][] = [[45, 'BIG FOUR'], [57, 'IT JOBS'], [80, 'GCC']];
const Board = () => {
  const f = useCurrentFrame();
  return (
    <>
      <Head />
      {ROWS.map(([a, t], i) => {
        const flip = 146 + i * 3, y = 266 + i * 118, on = f >= 117 && f < 146 ? Math.floor((f - 117) / 9) % 3 === i : false;
        return (
          <div key={t} style={{position: 'absolute', left: 56, top: y, display: 'flex', alignItems: 'center', gap: 18, opacity: ip(f, a - 4, a, 0.25, 1), transform: `scale(${on ? 1.025 : 1})`, filter: on ? 'brightness(1.5)' : undefined}}>
            <span style={{...txt(44, 800, AMB), width: 30}}>{i + 1}</span>
            <Flaps text={t} at={a} cells={8} w={52} h={100} gap={4} spin={3} per={0.5} />
            <div style={{width: 22}} />
            <Flaps text={f >= flip ? 'WATCH' : 'ON TIME'} from={f >= flip ? 'ON TIME' : ''} at={f >= flip ? flip : a + 4} cells={7} w={52} h={100} gap={4} spin={3} per={0.4} color={f >= flip ? '#FF6B5E' : OK} />
          </div>
        );
      })}
      <div style={{position: 'absolute', left: 56, width: 968, top: 632, textAlign: 'center', ...txt(38, 700)}}>{f < 104 ? '' : f < 146 ? <span style={{opacity: ip(f, 104, 110, 0, 1)}}>Which row are you? <span style={{color: AMB}}>1, 2 or 3</span></span> : <span style={{opacity: ip(f, 150, 156, 0, 1)}}>Not a ban. <span style={{color: AMB}}>But keep watching.</span></span>}</div>
    </>
  );
};

const Print: React.FC<{src: string; at: number; x: number; y: number; w: number; h: number; r: number; pos?: string}> = ({src, at, x, y, w, h, r, pos}) => {
  const f = useCurrentFrame();
  if (f < at) return null;
  return <div style={{position: 'absolute', left: x, top: y, width: w, height: h, background: '#fff', padding: 14, boxShadow: '0 26px 60px rgba(0,0,0,.65)', transform: `rotate(${ip(f, at, at + 9, r * 3.2, r, back)}deg) scale(${ip(f, at, at + 8, 1.5, 1)})`, opacity: ip(f, at, at + 2, 0, 1)}}><div style={{width: '100%', height: '100%', overflow: 'hidden'}}><Img src={staticFile(`v6/${src}`)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, transform: `scale(${1.02 + (f - at) * 0.0015})`}} /></div></div>;
};

const Sheet: React.FC<{src: string; a: number; y: number; h: number; cut: number; s?: number; marks: number[][]; r?: number}> = ({src, a, y, h, cut, s = 2.2, marks, r = 0}) => {
  const f = useCurrentFrame();
  return (
    <div style={{position: 'absolute', left: 540 - 215 * s, top: y, width: 430 * s, height: h, overflow: 'hidden', borderRadius: 14, background: '#fff', boxShadow: '0 30px 80px rgba(0,0,0,.7)', transform: `translateY(${ip(f, a, a + 14, 140, 0)}px) rotate(${ip(f, a, a + 14, r - 5, r)}deg)`}}>
      <div style={{position: 'absolute', transformOrigin: '0 0', transform: `translateY(${-cut * s}px) scale(${s})`, width: 430, height: 1500}}>
        <Img src={staticFile(`v6/${src}.png`)} style={{width: 430, height: 1500, display: 'block'}} />
        {marks.map(([m, x, my, w, mh]) => <div key={m} style={{position: 'absolute', left: x - 3, top: my, width: (w + 6) * ip(f, m, m + 10, 0, 1, io), height: mh, background: AMB, mixBlendMode: 'darken'}} />)}
      </div>
    </div>
  );
};
const Src: React.FC<{y: number; children: React.ReactNode}> = ({y, children}) => <div style={{position: 'absolute', left: 0, width: 1080, top: y, textAlign: 'center', ...txt(26, 600, 'rgba(246,243,234,.82)'), letterSpacing: 0}}>{children}</div>;

const FE = (world as any).features, IND = FE.find((g: any) => g.properties.ADMIN === 'India'), USA = FE.find((g: any) => g.properties.ADMIN === 'United States of America');
const Flight = () => {
  const f = useCurrentFrame(), q = ip(f, 306, 362, 0, 1, io), it = geoInterpolate([-77, 38.9], [77.6, 13]), me = it(q);
  const R = 400, cy = 640, pr = geoOrthographic().rotate([-(-80 + 152 * q), -(32 - 8 * q) - 14 * Math.sin(Math.PI * q)]).translate([540, cy]).scale(R).clipAngle(90), path = geoPath(pr), rot = pr.rotate();
  const at = (u: number) => { const c = it(u); if (geoDistance(c, [-rot[0], -rot[1]]) > 1.52) return null; const p = pr(c)!, l = 1 + Math.sin(Math.PI * u) * 0.1; return [540 + (p[0] - 540) * l, cy + (p[1] - cy) * l]; };
  const pts = [...Array(61)].map((_, i) => at((i / 60) * q)), d = pts.reduce((s, p, i) => (p ? s + `${i && pts[i - 1] ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}` : s), '');
  const A = at(Math.max(0, q - 0.02)), B = at(q), ang = A && B && q > 0.02 ? (Math.atan2(B[1] - A[1], B[0] - A[0]) * 180) / Math.PI : -30;
  return (
    <>
      <Head l="NOW FLYING" r="USA → INDIA" />
      <svg width={1080} height={1200} style={{position: 'absolute', left: 0, top: 0}}>
        <defs><radialGradient id="sea" cx=".35" cy=".28" r=".85"><stop offset="0" stopColor="#2A3A5C" /><stop offset="1" stopColor="#0F1626" /></radialGradient></defs>
        <circle cx={540} cy={cy} r={R + 14} fill="none" stroke={AMB} strokeOpacity={0.35} strokeWidth={2} /><circle cx={540} cy={cy} r={R} fill="url(#sea)" />
        <path d={path(geoGraticule10()) ?? ''} fill="none" stroke="#ffffff14" /><path d={path({type: 'FeatureCollection', features: FE} as any) ?? ''} fill="#50658F" stroke="#1D2A45" strokeWidth={1} />
        <path d={path(USA) ?? ''} fill={WH} /><path d={path(IND) ?? ''} fill={AMB} />
        <path d={d} fill="none" stroke={RED} strokeWidth={7} strokeDasharray="20 13" strokeLinecap="round" />
        {B ? <g transform={`translate(${B[0]} ${B[1]}) rotate(${ang}) scale(4.6) translate(-12 -12)`}><path fill="#fff" stroke={INK} strokeWidth={1} d="M23 12c0-.9-.8-1.5-1.7-1.5h-5.6L9.6 1.6H7.2l3 8.9H5L3 7.9H1.2L2.4 12l-1.2 4.1H3l2-2.6h5.2l-3 8.9h2.4l6.1-8.9h5.6c.9 0 1.7-.6 1.7-1.5z" /></g> : null}
      </svg>
      <Pass />
    </>
  );
};
const Pass = () => {
  const f = useCurrentFrame(), st = ip(f, 368, 374, 2.4, 1, Easing.in(Easing.quad));
  const F: React.FC<{l: string; v: string; s?: number}> = ({l, v, s = 58}) => <div><div style={{...txt(24, 700, '#7A7466'), letterSpacing: 0}}>{l}</div><div style={{...txt(s, 900, INK), lineHeight: 1.1}}>{v}</div></div>;
  return (
    <div style={{position: 'absolute', left: 70, top: 1080, width: 940, height: 330, background: PAPER, borderRadius: 26, overflow: 'hidden', boxShadow: '0 30px 80px rgba(0,0,0,.7)', transform: `translateX(${ip(f, 314, 330, -1120, 0)}px) rotate(${ip(f, 314, 330, 5, -1.5)}deg)`}}>
      <div style={{height: 66, background: AMB, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 34px'}}><span style={txt(32, 900, INK)}>BOARDING PASS</span><Plane size={40} c={INK} /></div>
      <div style={{padding: '24px 34px', display: 'grid', gridTemplateColumns: '1fr 250px', rowGap: 16}}><F l="PASSENGER" v="WHITE-COLLAR JOBS" s={50} /><F l="STATUS" v={f < 368 ? 'BOARDING' : ''} s={42} /><F l="FROM / TO" v="USA → INDIA" /></div>
      <div style={{position: 'absolute', right: 296, top: 66, bottom: 0, borderLeft: '4px dashed #CFC6B0'}} />
      {f >= 368 ? <div style={{position: 'absolute', right: 22, top: 140, width: 250, textAlign: 'center', border: `7px solid ${RED}`, borderRadius: 14, padding: '10px 0', ...txt(46, 900, RED), lineHeight: 1.02, transform: `rotate(-9deg) scale(${st})`, opacity: ip(f, 368, 371, 0, 1)}}>UNDER<br />REVIEW</div> : null}
    </div>
  );
};

/* Scene change: the whole screen turns over like a row of flaps */
const CUTS = [162, 208, 251, 300, 392];
const Slats = () => {
  const f = useCurrentFrame(), c = CUTS.find((x) => f >= x - 5 && f < x + 10);
  if (c === undefined) return null;
  return <>{[...Array(11)].map((_, i) => { const s = f < c ? ip(f, c - 5 + i * 0.3, c - 1, 0, 1, Easing.linear) : ip(f, c + i * 0.4, c + 5 + i * 0.4, 1, 0, Easing.linear); return s > 0 ? <div key={i} style={{position: 'absolute', left: 0, width: 1080, top: i * 180, height: 181, background: 'linear-gradient(180deg,#262A33 0 49%,#07080B 49% 51%,#1B1E25 51%)', transformOrigin: f < c ? '50% 0' : '50% 100%', transform: `scaleY(${s})`}} /> : null; })}</>;
};

/* Runway lights running toward the viewer: keeps the area under the captions alive without asking to be read */
const Runway = () => {
  const f = useCurrentFrame(), Y = 1590, H = 330;
  return (
    <svg width={1080} height={H} style={{position: 'absolute', left: 0, top: Y}}>
      <defs><linearGradient id="rw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1A1F2A" stopOpacity="0" /><stop offset="1" stopColor="#252C3A" /></linearGradient></defs>
      <polygon points={`430,0 650,0 1180,${H} -100,${H}`} fill="url(#rw)" />
      {[...Array(9)].map((_, i) => {
        const u = ((i + f * 0.045) % 9) / 9, z = u ** 2.4, y = z * H, w = 110 + z * 530, r = 1.5 + z * 9;
        return <g key={i} opacity={Math.min(1, u * 2)}><circle cx={540 - w} cy={y} r={r} fill={AMB} /><circle cx={540 + w} cy={y} r={r} fill={AMB} /><rect x={540 - 2 - z * 9} y={y} width={4 + z * 18} height={3 + z * 46} fill="#F6F3EA" opacity={0.55} /></g>;
      })}
    </svg>
  );
};

const Cut = () => {
  const f = useCurrentFrame(), hook = f < 44;
  return (
    <AbsoluteFill style={{background: 'radial-gradient(80% 45% at 50% 24%,#252B38,#0B0D12 75%)'}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: 0.5, backgroundImage: 'radial-gradient(rgba(255,255,255,.11) 1.4px,transparent 1.6px)', backgroundSize: '22px 22px'}} />
      <Runway />
      {hook ? <><Head /><div style={{position: 'absolute', left: 56, top: 262}}><Flaps text="YOUR JOB" from="YOUR JOB" at={0} w={115} h={172} gap={7} /></div><div style={{position: 'absolute', left: 56, top: 448}}><Flaps text="AT RISK?" from="ON TIME " at={11} w={115} h={172} gap={7} color={AMB} spin={3} per={0.5} /></div></> : null}
      {f >= 44 && f < 162 ? <Board /> : null}
      {f < 162 ? <Speaker a={-20} s={0.97} top={890} /> : null}
      {f >= 162 && f < 208 ? <><Head l="WASHINGTON, D.C." r="" /><Print src="p1.jpg" at={164} x={60} y={280} w={780} h={600} r={-4} pos="60% 40%" /><Print src="p2.jpg" at={174} x={250} y={470} w={780} h={600} r={3.5} pos="50% 30%" /><Print src="p3.jpg" at={186} x={130} y={545} w={820} h={775} r={-1.5} pos="50% 0" /><Src y={1392}>File photos: The White House, 3 Dec 2026 (a different signing)</Src></> : null}
      {f >= 208 && f < 251 ? <><Head l="DATE" r="THE WHITE HOUSE" /><div style={{position: 'absolute', left: 83, top: 268}}><Flaps text={f < 222 ? 'DEC 23' : 'DEC 24'} from={f < 222 ? '' : 'DEC 23'} at={f < 222 ? 209 : 222} w={146} h={210} gap={8} spin={2} per={0.5} color={f >= 226 ? AMB : WH} /></div><Sheet src="memo" a={209} y={530} h={820} cut={262} marks={[[226, 153.7, 599, 122.5, 18]]} /><Src y={1378}>Source: whitehouse.gov</Src></> : null}
      {f >= 251 && f < 300 ? <><Sheet src="fact" a={251} y={196} h={590} cut={562} marks={[[256, 332.5, 695, 71, 22], [261, 17.6, 720, 171.2, 22], [272, 199, 720, 199, 22]]} /><Speaker a={251} s={0.8} top={960} /></> : null}
      {f >= 300 && f < 392 ? <Flight /> : null}
      {f >= 392 ? <><Head l={f < 438 ? 'ARRIVALS' : 'FLASHBACK'} r="INDIA" /><div style={{position: 'absolute', left: 0, width: 1080, top: 270, display: 'flex', justifyContent: 'center'}}>{f < 438 ? <WordFlap at={406} a="अब…" b="मतलब क्या?" /> : <Flaps text="FOR YEARS" at={438} w={100} h={170} gap={7} spin={3} per={0.4} color={AMB} />}</div><Speaker a={392} s={0.98 + (f - 392) * 0.0006} top={860} /></> : null}
      <Captions /><Slats />
      <Html5Audio src={staticFile('v6/audio.wav')} />
    </AbsoluteFill>
  );
};
/* Devanagari must not be split into letters, so the whole word is one flap */
const WordFlap: React.FC<{at: number; a: string; b: string}> = ({at, a, b}) => {
  const f = useCurrentFrame(), p = interpolate(f, [at, at + 7], [0, 1], clamp), H = 230;
  const half = (t: string, up: boolean, s = 1) => <div style={{position: 'absolute', left: 0, top: up ? 0 : H / 2, width: 900, height: H / 2, overflow: 'hidden', background: up ? '#242832' : '#1B1E25', borderRadius: up ? '20px 20px 0 0' : '0 0 20px 20px', transformOrigin: up ? '50% 100%' : '50% 0', transform: `scaleY(${s})`}}><div style={{position: 'absolute', left: 0, top: up ? 0 : -H / 2, width: 900, height: H, textAlign: 'center', ...txt(150, 800, t === b ? AMB : WH), letterSpacing: 0, lineHeight: `${H + 14}px`}}>{t}</div></div>;
  return <div style={{position: 'relative', width: 900, height: H, boxShadow: '0 20px 50px rgba(0,0,0,.6)', borderRadius: 20}}>{half(p > 0 ? b : a, true)}{half(p >= 1 ? b : a, false)}{p > 0 && p < 1 ? (p < 0.5 ? half(a, true, 1 - p * 2) : half(b, false, p * 2 - 1)) : null}<div style={{position: 'absolute', left: 0, right: 0, top: H / 2 - 2, height: 4, background: '#07080B'}} /></div>;
};
export const V6 = () => <Sequence from={-8}><Cut /></Sequence>;
