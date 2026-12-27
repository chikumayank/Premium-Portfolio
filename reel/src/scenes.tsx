import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {box, C, cue, Doc, L, Line, SANS, SERIF, Show, Source, Under, useP, W} from './kit';
import dots from './dots.json';

const abs = (top: number, extra: React.CSSProperties = {}): React.CSSProperties => ({position: 'absolute', left: L, top, width: W, ...extra});
const serif = (size: number): React.CSSProperties => ({fontFamily: SERIF, fontWeight: 800, fontSize: size, lineHeight: 1.12, color: C.white, letterSpacing: '-0.005em'});
const sans = (size: number, w = 800): React.CSSProperties => ({fontFamily: SANS, fontWeight: w, fontSize: size, lineHeight: 1.14, color: C.white, letterSpacing: '-0.022em'});
const Full: React.FC<{children: React.ReactNode}> = ({children}) => <AbsoluteFill style={{background: C.navy}}>{children}</AbsoluteFill>;

/* 01 */
const Audience = () => {
  const f = useCurrentFrame();
  const items: [string, number, number, number][] = [['BIG FOUR', cue.bigFour, cue.it, 74], ['IT COMPANIES', cue.it, cue.gcc, 74], ['GLOBAL CAPABILITY CENTRES', cue.gcc, cue.gcc + 42, 55]];
  return (
    <div style={abs(222)}>
      {items.map(([t, a, b, s]) => <Line key={t} at={a} style={{...sans(s), color: f >= a && f < b ? C.yel : C.white}}>{t}</Line>)}
    </div>
  );
};

/* 04 map */
const px = (lon: number) => (lon + 130) * 3.95 + 32;
const py = (lat: number) => 990 - (lat + 36) * 5.2;
const MapScene = () => {
  const f = useCurrentFrame();
  const us = useP(cue.map + 6, 16), ind = useP(cue.india - 4, 16), route = useP(cue.india - 14, 30);
  const A = [px(-96), py(39)], Z = [px(79), py(22)], M = [(A[0] + Z[0]) / 2, 330];
  const q = (t: number, i: number) => (1 - t) ** 2 * A[i] + 2 * t * (1 - t) * M[i] + t * t * Z[i];
  const len = 900;
  return (
    <Full>
      <div style={abs(222)}><Line at={cue.map + 22} style={sans(84)}>OFFSHORING</Line></div>
      <svg width={1080} height={1920} style={{position: 'absolute'}}>
        {(dots as number[][]).map(([lo, la, k], i) => <circle key={i} cx={px(lo)} cy={py(la)} r={k ? 3.6 : 2.8} fill={k === 1 ? C.white : k === 2 ? C.yel : '#33425f'} opacity={k === 1 ? 0.35 + 0.65 * us : k === 2 ? 0.35 + 0.65 * ind : 1} />)}
        <path d={`M${A} Q${M} ${Z}`} fill="none" stroke={C.yel} strokeWidth={4} strokeDasharray={len} strokeDashoffset={len * (1 - route)} strokeLinecap="round" />
        {[0, 1, 2].map((i) => {
          const t = interpolate(f, [cue.india + i * 13, cue.india + 34 + i * 13], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          if (t <= 0 || t >= 1) return null;
          return <g key={i} transform={`translate(${q(t, 0) - 13},${q(t, 1) - 17})`}><rect width={26} height={34} rx={3} fill={C.off} /><path d="M6 10h14M6 17h14M6 24h9" stroke={C.navy} strokeWidth={2.5} /></g>;
        })}
        <circle cx={A[0]} cy={A[1]} r={11 * us} fill={C.white} stroke={C.navy} strokeWidth={3} />
        <circle cx={Z[0]} cy={Z[1]} r={11 * ind} fill={C.yel} stroke={C.navy} strokeWidth={3} />
      </svg>
      <div style={{position: 'absolute', left: L, top: 1060}}><Line at={cue.map + 6} style={sans(50)}>UNITED STATES</Line></div>
      <div style={{position: 'absolute', left: 740, top: 1060}}><Line at={cue.india - 2} style={{...sans(50), color: C.yel}}>INDIA</Line></div>
    </Full>
  );
};

/* 07 structure */
const Paths = () => {
  const d1 = useP(cue.paths + 12, 18), d2 = useP(cue.path2, 18);
  const node = (on: boolean): React.CSSProperties => ({position: 'absolute', width: 400, height: 210, borderRadius: 6, border: `3px solid ${on ? C.yel : '#50607f'}`, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 28px', boxSizing: 'border-box'});
  return (
    <Full>
      <div style={{...abs(330), height: 130, background: C.off, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: useP(cue.paths, 10)}}><span style={{...sans(58), color: C.navy}}>US COMPANY</span></div>
      <svg width={1080} height={1920} style={{position: 'absolute'}}>
        <path d="M275 460V680" stroke="#50607f" strokeWidth={5} strokeDasharray={220} strokeDashoffset={220 * (1 - d1)} />
        <path d="M720 460V680" stroke={C.yel} strokeWidth={5} strokeDasharray={220} strokeDashoffset={220 * (1 - d2)} />
      </svg>
      <div style={{...node(false), left: L, top: 680, opacity: useP(cue.paths + 22, 12)}}><span style={{...sans(42, 700), color: C.grey}}>THIRD-PARTY<br />OUTSOURCING</span></div>
      <div style={{...node(true), left: 520, top: 680, opacity: useP(cue.path2 + 10, 12)}}><span style={sans(46)}>OWN OVERSEAS<br />OFFICE</span></div>
      <div style={{position: 'absolute', left: 520, top: 922}}>
        <Line at={cue.path2 + 22} style={{...sans(38, 700), color: C.yel}}>GLOBAL CAPABILITY</Line>
        <Line at={cue.path2 + 24} style={{...sans(38, 700), color: C.yel}}>CENTRE</Line>
        <Line at={cue.path2 + 28} style={{...sans(130), color: C.yel, marginTop: 6}}>GCC</Line>
      </div>
    </Full>
  );
};

/* 08 */
const Days45 = () => (
  <Full>
    <div style={abs(212, {display: 'flex', alignItems: 'flex-end', gap: 26})}>
      <Line at={cue.d45} style={{...sans(270, 900), lineHeight: 0.95, color: C.yel, letterSpacing: '-0.05em'}}>45</Line>
      <div style={{paddingBottom: 26}}><Line at={cue.d45 + 4} style={sans(104)}>DAYS</Line></div>
    </div>
    <div style={abs(492)}><Line at={cue.d45 + 8} style={sans(56)}>ECONOMIC ASSESSMENT</Line></div>
    <Doc name="Review" x={60} y={600} w={870} h={312} at={cue.d45 + 6}
      keys={[{f: 0, s: 1.25, x: 300, y: 125}, {f: cue.hlWage - 12, s: 2.05, x: 285, y: 190}]}
      marks={[{at: cue.hl45, b: box('Review', 0, 3, 6)}, {at: cue.hlWage + 4, b: box('Review', 7, 2, 8, 4)}]} />
    <Source y={950}>White House Memorandum, Section 2</Source>
    <div style={abs(1030, {...sans(40, 700), opacity: useP(cue.d45 + 14, 10)})}>Impact on US jobs and wages</div>
    <div style={abs(1130)}>
      <div style={{...sans(30, 700), color: C.grey, letterSpacing: '0.02em', opacity: useP(cue.hl45 + 10, 10)}}>EXPECTED ASSESSMENT DEADLINE</div>
      <Line at={cue.hl45 + 12} style={{...sans(66), marginTop: 10}}><Under at={cue.hl45 + 22}>7 FEBRUARY 2027</Under></Line>
    </div>
  </Full>
);

/* 11 analysis graphics: shapes only, no numbers */
const Expansion = () => {
  const f = useCurrentFrame();
  const slip = useP(cue.expand + 20, 24);
  const x3 = 400 + 340 * slip;
  const t = (x: number, s: string, c: string) => <text x={x} y={104} fill={c} fontFamily={SANS} fontWeight={700} fontSize={30} textAnchor={x > 700 ? 'end' : 'start'}>{s}</text>;
  return (
    <svg width={W} height={130} style={abs(1186)} opacity={interpolate(f, [cue.expand + 4, cue.expand + 12], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}>
      <line x1={14} y1={36} x2={400} y2={36} stroke={C.white} strokeWidth={5} />
      <line x1={400} y1={36} x2={x3} y2={36} stroke={C.yel} strokeWidth={5} strokeDasharray="12 12" />
      <circle cx={14} cy={36} r={13} fill={C.white} /><circle cx={210} cy={36} r={13} fill={C.white} />
      <circle cx={400} cy={36} r={12} fill={C.navy} stroke="#50607f" strokeWidth={4} />
      <circle cx={x3} cy={36} r={16} fill={C.yel} />
      {t(0, 'Plan', C.grey)}{t(170, 'Approve', C.grey)}{t(Math.min(x3 + 100, W), 'New office opens', C.yel)}
    </svg>
  );
};
const Hiring = () => {
  const f = useCurrentFrame();
  return (
    <svg width={W} height={130} style={abs(1186)}>
      {Array.from({length: 7}, (_, i) => {
        const off = i < 3 ? 0 : interpolate(f, [cue.hiring + 12 + (7 - i) * 5, cue.hiring + 22 + (7 - i) * 5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        return <g key={i} transform={`translate(${i * 121},6)`}><rect x={2} y={2} width={100} height={64} rx={5} fill="none" stroke="#50607f" strokeWidth={3} strokeDasharray="8 7" /><rect x={2} y={2 + off * 26} width={100} height={64} rx={5} fill={C.off} opacity={1 - off} /></g>;
      })}
      <text x={0} y={112} fill={C.grey} fontFamily={SANS} fontWeight={700} fontSize={30}>Open roles entering the pipeline</text>
    </svg>
  );
};
const Automation = () => {
  const f = useCurrentFrame();
  return (
    <div style={abs(1186, {display: 'flex', gap: 22})}>
      {['Data entry', 'Reconciliation', 'Reporting'].map((s, i) => {
        const p = interpolate(f, [cue.ai + 12 + i * 11, cue.ai + 28 + i * 11], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        return (
          <div key={s} style={{flex: 1, height: 112, borderRadius: 5, border: `3px solid ${p === 1 ? C.yel : '#50607f'}`, padding: '16px 18px', boxSizing: 'border-box', position: 'relative', overflow: 'hidden'}}>
            <div style={{...sans(31, 700), letterSpacing: '-0.02em'}}>{s}</div>
            <div style={{position: 'absolute', left: 18, right: 18, bottom: 20, height: 9, background: '#33425f'}}><div style={{height: 9, width: `${p * 100}%`, background: C.yel}} /></div>
          </div>
        );
      })}
    </div>
  );
};

/* 14 */
const Dates = () => {
  const p = useP(cue.dates + 4, 40);
  const pt = (x: number, at: number, d: string, s: string, i: number) => (
    <div style={{position: 'absolute', left: x, top: 1040}}>
      <Line at={cue.dates + at} style={{...sans(56), color: C.yel}}>{d}</Line>
      <div style={{...sans(30, 700), color: C.white, marginTop: 66, lineHeight: 1.25, opacity: useP(cue.dates + at + 4, 10)}}>{s.split('|').map((l) => <div key={l + i}>{l}</div>)}</div>
    </div>
  );
  return (
    <>
      <div style={abs(958)}><Line at={cue.dates} style={sans(54)}>DATES TO WATCH</Line></div>
      <svg width={1080} height={1920} style={{position: 'absolute'}}>
        <line x1={L} x2={L + 845 * p} y1={1135} y2={1135} stroke="#50607f" strokeWidth={5} />
        <circle cx={L + 14} cy={1135} r={14 * useP(cue.dates + 8, 10)} fill={C.yel} /><circle cx={514} cy={1135} r={14 * useP(cue.dates + 24, 10)} fill={C.yel} />
      </svg>
      {pt(L, 8, '7 FEB 2027', 'Economic|assessment', 0)}
      {pt(500, 24, '24 MAR 2027', 'Federal procurement|assessment', 1)}
      <div style={abs(1300, {...sans(28, 600), color: C.grey, letterSpacing: 0, opacity: useP(cue.dates + 30, 10)})}>Both are review deadlines.</div>
    </>
  );
};

const Label: React.FC<{top: number}> = ({top}) => (
  <div style={{position: 'absolute', left: L, top, display: 'flex', alignItems: 'center', gap: 14}}>
    <div style={{width: 8, height: 38, background: C.yel}} /><span style={{...sans(34), letterSpacing: '0.03em', textShadow: '0 2px 12px rgba(0,0,0,.6)'}}>MY ANALYSIS</span>
  </div>
);
const H: React.FC<{at: number; size?: number; children: React.ReactNode}> = ({at, size = 60, children}) => <div style={abs(956)}><Line at={at} style={sans(size)}>{children}</Line></div>;

export const Scenes = () => {
  const {durationInFrames: end} = useVideoConfig();
  const fnList: [string, number][] = [['ACCOUNTING', cue.hlAcc], ['FINANCE', cue.hlFin], ['ENGINEERING', cue.hlEng]];
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      {/* 01 */}
      <Show from={cue.bigFour - 1} to={cue.hook}><Audience /></Show>
      <Show from={cue.hook} to={cue.title}>
        <div style={abs(222, serif(92))}><Line at={cue.hook}>WHAT DID TRUMP</Line><Line at={cue.hook + 3}>JUST <Under at={cue.sign} h={9}>SIGN?</Under></Line></div>
      </Show>
      {/* 02 */}
      <Show from={cue.title} to={cue.signed + 4}><Full>
        <div style={abs(300)}><Line at={cue.title + 3} style={sans(66)}><Under at={cue.date}>24 DECEMBER 2026</Under></Line></div>
        <Doc name="Title" x={0} y={470} w={1080} h={430} at={cue.title} radius={0} keys={[{f: 0, s: 0.92, x: 588, y: 214}, {f: cue.title + 8, s: 1.02, x: 588, y: 235}]} />
        <div style={abs(960)}><Line at={cue.title + 8} style={sans(76)}>PRESIDENTIAL</Line><Line at={cue.title + 11} style={sans(76)}>MEMORANDUM</Line></div>
        <Source y={1170}>Source: The White House, 24 December 2026</Source>
      </Full></Show>
      <Show from={cue.signed} to={cue.talk3}>
        <Show from={cue.signed} to={cue.whiteCollar}><H at={cue.signed + 6} size={54}>PRESIDENTIAL MEMORANDUM</H></Show>
        <Show from={cue.whiteCollar} to={cue.talk3}><H at={cue.whiteCollar} size={50}>AMERICAN WHITE-COLLAR JOBS</H></Show>
        <Doc name="Signed" x={60} y={1050} w={870} h={240} at={cue.signed} keys={[{f: 0, s: 1.5, x: 300, y: 56}, {f: cue.signed + 4, s: 2.13, x: 516, y: 50}]} marks={[{at: cue.hlSigned + 8, b: box('Signed', 0, 4, 9), dur: 18}]} />
        <Source y={1312}>Source: The White House, 24 December 2026</Source>
      </Show>
      {/* 03 */}
      <Show from={cue.mean} to={cue.map}><div style={abs(222, serif(84))}><Line at={cue.mean}>WHAT DOES</Line><Line at={cue.mean + 3}><Under at={cue.mean + 12}>THIS MEAN?</Under></Line></div></Show>
      {/* 04 */}
      <Show from={cue.map} to={cue.scope + 3}><MapScene /></Show>
      <Show from={cue.scope} to={cue.talk5}>
        <div style={abs(956, {display: 'flex', alignItems: 'center', gap: 18})}>
          <Line at={cue.scope + 3} style={sans(56)}>LOWER OPERATING COSTS</Line>
          <svg width={40} height={52} style={{transform: `translateY(${interpolate(f, [cue.scope + 8, cue.scope + 24], [-14, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`, flex: 'none'}}><path d="M20 4V44M5 30L20 46L35 30" stroke={C.yel} strokeWidth={6} fill="none" /></svg>
        </div>
        <Doc name="Scope" x={60} y={1058} w={870} h={194} at={cue.scope} keys={[{f: 0, s: 1.4, x: 300, y: 60}, {f: cue.scope + 3, s: 2.13, x: 262, y: 57}]} marks={[{at: cue.hlCheap, b: box('Scope', 1, 5, 8, 4)}]} />
        <Source y={1282}>White House wording: Memorandum, Section 1</Source>
      </Show>
      {/* 05 */}
      <Show from={cue.fn} to={cue.aud + 4}>
        <div style={abs(962, {display: 'flex', justifyContent: 'space-between'})}>
          {fnList.map(([t, a]) => <Line key={t} at={a} style={{...sans(43), color: f < a + 18 ? C.yel : C.white}}>{t}</Line>)}
        </div>
        <Doc name="Scope" x={60} y={1058} w={870} h={194} at={cue.fn} keys={[{f: 0, s: 1.25, x: 410, y: 95}, {f: cue.fn + 28, s: 2.13, x: 396, y: 114}]}
          marks={[{at: cue.hlAcc, b: box('Scope', 3, 3, 4, 4), dur: 12}, {at: cue.hlFin, b: box('Scope', 3, 4, 5, 4), dur: 12}, {at: cue.hlEng, b: box('Scope', 3, 5, 6, 4), dur: 12}]} />
        <Source y={1282}>Source: White House Memorandum, Section 1</Source>
      </Show>
      <Show from={cue.aud} to={cue.talk6}><Full>
        <div style={abs(300)}><Line at={cue.aud} style={sans(96)}>EVEN</Line><Line at={cue.hlAud} style={{...sans(136), color: C.yel, letterSpacing: '-0.035em'}}>AUDITORS</Line></div>
        <Doc name="GCC" x={60} y={620} w={870} h={430} at={cue.aud} keys={[{f: 0, s: 1.06, x: 410, y: 125}, {f: cue.aud + 6, s: 1.73, x: 610, y: 125}]} marks={[{at: cue.hlAud + 6, b: box('GCC', 4, 13, 14, 4)}]} />
        <div style={abs(1080, {...sans(36, 700), letterSpacing: '-0.01em'})}>Auditors are cited in the Kroger example.</div>
        <Source y={1140}>Source: White House Memorandum, Section 1</Source>
      </Full></Show>
      {/* 06 */}
      <Show from={cue.only} to={cue.review}><div style={abs(222, serif(82))}><Line at={cue.only}>ONLY OUTSOURCING</Line><Line at={cue.only + 3}>COMPANIES?</Line></div></Show>
      <Show from={cue.review} to={cue.paths}><div style={abs(222, sans(80))}><Line at={cue.review}><Under at={cue.review + 9}>GCCs</Under> ARE ALSO</Line><Line at={cue.review + 3} style={{marginTop: 8}}>UNDER REVIEW</Line></div></Show>
      {/* 07 */}
      <Show from={cue.paths} to={cue.gccDoc + 4}><Paths /></Show>
      <Show from={cue.gccDoc} to={cue.talk8 + 14}>
        <div style={abs(944, sans(44))}><Line at={cue.gccDoc + 6}>IN-HOUSE TEAMS</Line><Line at={cue.gccDoc + 9}>ARE INCLUDED IN THE REVIEW</Line></div>
        <Doc name="GCC" x={60} y={1078} w={870} h={194} at={cue.gccDoc} keys={[{f: 0, s: 1.3, x: 300, y: 60}, {f: cue.gccDoc + 6, s: 2.13, x: 240, y: 54.5}]} marks={[{at: cue.hlGcc, b: box('GCC', 1, 2, 6, 4), dur: 18}]} />
        <Source y={1300}>Source: White House Memorandum, Section 1</Source>
      </Show>
      {/* 08 */}
      <Show from={cue.d45} to={cue.d90 + 4}><Days45 /></Show>
      {/* 09 */}
      <Show from={cue.d90} to={cue.talk10}>
        <Show from={cue.d90} to={cue.restrict + 4}><div style={abs(940, {display: 'flex', alignItems: 'center', gap: 22})}><Line at={cue.d90 + 4} style={{...sans(84, 900), color: C.yel, lineHeight: 1.05}}>90 DAYS</Line><Line at={cue.d90 + 8} style={{...sans(36, 700), lineHeight: 1.12}}>FEDERAL PROCUREMENT<br />REVIEW</Line></div></Show>
        <Show from={cue.restrict + 4} to={cue.talk10}><div style={abs(938)}><Line at={cue.restrict + 4} style={{...sans(54), color: C.white}}>POSSIBLE RESTRICTIONS</Line><Line at={cue.restrict + 8} style={{...sans(31, 700), color: C.yel, letterSpacing: '-0.015em', marginTop: 4}}>US FEDERAL CONTRACTORS AND SUBCONTRACTORS</Line></div></Show>
        <Doc name="Contract" x={60} y={1060} w={870} h={192} at={cue.d90} keys={[{f: 0, s: 1.5, x: 300, y: 50}, {f: cue.d90 + 4, s: 2.1, x: 250, y: 46}, {f: cue.restrict - 2, s: 1.68, x: 560, y: 184}, {f: cue.hlFed - 10, s: 2.1, x: 340, y: 198}]}
          marks={[{at: cue.hl90 + 6, b: box('Contract', 0, 3, 6), dur: 12}, {at: cue.hlDisc, b: box('Contract', 5, 14, 16), dur: 8}, {at: cue.hlDisc + 8, b: box('Contract', 6, 0, 2), dur: 8}, {at: cue.hlFed, b: box('Contract', 6, 3, 7, 4), dur: 18}]} />
        <Source y={1270}>White House Memorandum, Section 3</Source>
        <Show from={cue.restrict + 4} to={cue.talk10}><div style={abs(1312, {...sans(29, 700), whiteSpace: 'nowrap', letterSpacing: '-0.01em'})}>Expected assessment deadline: <span style={{color: C.yel}}>24 MARCH 2027</span></div><div style={abs(1352, {...sans(26, 600), color: C.grey, letterSpacing: 0})}>Restrictions are under consideration.</div></Show>
      </Show>
      {/* 10 */}
      <Show from={cue.indiaQ} to={cue.talk11}><div style={abs(222, serif(88))}><Line at={cue.indiaQ}>WHAT DOES THIS</Line><Line at={cue.indiaQ + 3}>MEAN FOR <span style={{color: C.yel}}>INDIA?</span></Line></div></Show>
      {/* 11 */}
      <Show from={cue.talk11 + 3} to={cue.expand - 5}><Label top={222} /></Show>
      <Show from={cue.expand} to={cue.talk12}><Label top={952} /></Show>
      <Show from={cue.concern} to={cue.expand - 6}><div style={abs(290, serif(76))}><Line at={cue.concern}>THE CONCERN:</Line><Line at={cue.concern + 14}><Under at={cue.concern + 26}>FUTURE HIRING</Under></Line></div></Show>
      <Show from={cue.expand} to={cue.hiring}><div style={abs(1024)}><Line at={cue.expand} style={sans(70)}>DELAYED EXPANSION?</Line></div><Expansion /></Show>
      <Show from={cue.hiring} to={cue.ai}><div style={abs(1024)}><Line at={cue.hiring} style={sans(76)}>SLOWER HIRING?</Line></div><Hiring /></Show>
      <Show from={cue.ai} to={cue.talk12}><div style={abs(1024)}><Line at={cue.ai} style={sans(70)}>MORE AI AUTOMATION?</Line></div><Automation /></Show>
      {/* 12 */}
      <Show from={cue.layoffs} to={cue.noBan}><div style={abs(222, serif(90))}><Line at={cue.layoffs}>IMMEDIATE</Line><Line at={cue.layoffs + 3}><span style={{color: '#FF6A66'}}>LAYOFFS?</span></Line></div></Show>
      {/* 13 */}
      <Show from={cue.noBan} to={cue.dates}><Full><div style={abs(560)}>
        <Line at={cue.noBan} style={sans(112)}>NO IMMEDIATE</Line>
        <Line at={cue.noBan + 4} style={{...sans(92), marginTop: 6}}><Under at={cue.noBan + 14} h={10}>OFFSHORING BAN</Under></Line>
        <div style={{...sans(42, 600), color: C.off, marginTop: 56, letterSpacing: '-0.01em', opacity: useP(cue.noBan + 18, 12)}}>Two assessments have been ordered.</div>
        <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 27, color: C.grey, marginTop: 22, opacity: useP(cue.noBan + 18, 12)}}>White House Memorandum, Sections 2 and 3</div>
      </div></Full></Show>
      {/* 14 */}
      <Show from={cue.dates} to={cue.next}><Dates /></Show>
      <Show from={cue.next} to={end + 10}><div style={abs(222, serif(68))}><Line at={cue.next + 3}>WHAT'S NEXT FOR</Line><Line at={cue.next + 6}>INDIA'S <span style={{color: C.yel}}>GCC</span> INDUSTRY?</Line></div></Show>
    </AbsoluteFill>
  );
};
