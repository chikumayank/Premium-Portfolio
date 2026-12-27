import React from 'react';
import {AbsoluteFill, Easing, Html5Audio, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {geoNaturalEarth1, geoPath} from 'd3-geo';
import world from './world_in.json';
import {C, SANS} from './kit';

/* Split screen: evidence on top, the presenter in their real room below. The face crop ends above the captions baked into the take. */
const TOP = 840;
const NAVY = '#0B1426';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const out = Easing.bezier(0.16, 1, 0.3, 1), io = Easing.bezier(0.65, 0, 0.2, 1);
const ip = (f: number, a: number, b: number, x: number, y: number, e = out) => interpolate(f, [a, b], [x, y], {...clamp, easing: e});

const W: [number, string][][] = [
  [[8, 'If'], [16, 'you'], [24, 'are'], [27, 'working']], [[36, 'in'], [41, 'a'], [45, 'Big'], [49, 'Four,']], [[57, 'IT'], [62, 'company']],
  [[70, 'or'], [76, 'a'], [80, 'Global']], [[87, 'Capability'], [102, 'Centre']], [[112, 'in'], [117, 'India,']], [[124, 'you'], [128, 'might'], [134, 'want']], [[140, 'to'], [144, 'pay'], [146, 'attention']],
  [[156, 'to'], [162, 'what']], [[166, 'Donald'], [173, 'Trump']], [[178, 'just'], [186, 'signed.']], [[208, 'So'], [212, 'on']], [[217, 'December'], [226, '24th,']],
  [[251, 'Trump'], [255, 'signed'], [262, 'a']], [[269, 'Presidential'], [282, 'Memorandum']], [[300, 'targeting'], [312, 'the']], [[321, 'offshoring'], [334, 'of']],
  [[342, 'American'], [351, 'white-collar'], [366, 'jobs.']], [[392, 'अब'], [401, 'इसका']], [[406, 'मतलब'], [416, 'समझते'], [430, 'हैं।']], [[439, 'For'], [449, 'years,']]];

const Captions = () => {
  const f = useCurrentFrame();
  const l = W.filter((c) => c[0][0] <= f).pop();
  if (!l || (f > 201 && f < 208) || (f > 384 && f < 392)) return null;
  const deva = /[\u0900-\u097F]/.test(l[0][1]), last = l.filter((w) => w[0] <= f).length - 1;
  return (
    <div style={{position: 'absolute', left: 60, width: 960, top: TOP - 122, height: 92, display: 'flex', gap: 17, alignItems: 'center', justifyContent: 'center', fontFamily: SANS, fontWeight: 800, fontSize: deva ? 72 : 68, letterSpacing: deva ? 0 : '-0.025em', textShadow: '0 2px 14px rgba(0,0,0,.65)', opacity: ip(f, l[0][0], l[0][0] + 3, 0, 1)}}>
      {l.map(([, w], i) => <span key={i} style={{color: i === last ? C.yel : C.white}}>{w}</span>)}
    </div>
  );
};

const Shot: React.FC<{from: number; to: number; children: React.ReactNode}> = ({from, to, children}) => {
  const f = useCurrentFrame();
  return f >= from && f < to ? <AbsoluteFill>{children}</AbsoluteFill> : null;
};

/* Photo framed on a point (x, y in 0..1 of the picture); w is its rendered width */
const Photo: React.FC<{src: string; from: number; to: number; x: number; y: number; w: [number, number]; note: string}> = ({src, from, to, x, y, w, note}) => {
  const f = useCurrentFrame(), width = interpolate(f, [from, to], w), h = (width * 2) / 3;
  const left = Math.min(0, Math.max(1080 - width, 540 - x * width)), top = Math.min(0, Math.max(TOP - h, 400 - y * h));
  return (
    <AbsoluteFill>
      <Img src={staticFile(`v3/${src}`)} style={{position: 'absolute', left, top, width, height: h}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg,rgba(11,20,38,.5),rgba(11,20,38,0) 32%,rgba(11,20,38,0) 55%,rgba(11,20,38,.92) 92%)'}} />
      <Note>{note}</Note>
    </AbsoluteFill>
  );
};
const Note: React.FC<{children: React.ReactNode}> = ({children}) => <div style={{position: 'absolute', left: 0, width: 1080, textAlign: 'center', top: 668, fontFamily: SANS, fontWeight: 600, fontSize: 25, color: 'rgba(255,255,255,.9)', textShadow: '0 1px 6px rgba(0,0,0,.9)'}}>{children}</div>;

/* World map drawn with the Government of India boundary view */
const proj = geoNaturalEarth1().rotate([-10, 0]).fitExtent([[-60, 100], [1140, 760]], world as any);
const path = geoPath(proj);
const LAND = (world as any).features.map((g: any) => ({id: g.properties.ADMIN as string, d: path(g) ?? ''}));
const IN = proj([78.5, 21.5])!, US = proj([-90, 39])!;
const Map: React.FC<{cam: [number, number, number, number][]; india?: number; us?: number; arcs?: number; children?: (P: (p: [number, number]) => [number, number]) => React.ReactNode}> = ({cam, india = -99, us = -99, arcs, children}) => {
  const f = useCurrentFrame();
  let [, x, y, s] = cam[0];
  for (const [a, nx, ny, ns] of cam.slice(1)) { const q = ip(f, a, a + 26, 0, 1, io); x += (nx - x) * q; y += (ny - y) * q; s += (ns - s) * q; }
  const P = ([a, b]: [number, number]): [number, number] => [540 + (a - x) * s, 440 + (b - y) * s];
  const FROM: [number, number][] = [[-74, 40.7], [-87.6, 41.9], [-122, 37.5], [-97, 32.8]], TO: [number, number][] = [[77.6, 13], [78.4, 17.4], [77.1, 28.5], [72.9, 19]];
  return (
    <AbsoluteFill style={{background: 'radial-gradient(90% 80% at 50% 50%,#152442,#0B1426)'}}>
      <svg width={1080} height={TOP} style={{position: 'absolute'}}>
        <g transform={`translate(${540 - x * s} ${440 - y * s}) scale(${s})`}>
          {LAND.map((l: any, i: number) => {
            const hot = l.id === 'India' ? ip(f, india, india + 8, 0, 1) : l.id === 'United States of America' ? ip(f, us, us + 8, 0, 1) : 0;
            return <g key={i}><path d={l.d} fill="#2A3B5E" stroke="#16243F" strokeWidth={0.6 / s} />{hot > 0 ? <path d={l.d} fill={l.id === 'India' ? C.yel : C.white} opacity={hot} /> : null}</g>;
          })}
        </g>
        {arcs !== undefined ? FROM.map((a, i) => {
          const A = P(proj(a)!), B = P(proj(TO[i])!), g = Math.min(1, ip(f, arcs + i * 4, arcs + i * 4 + 24, 0, 1, io));
          const cx = (A[0] + B[0]) / 2, cy = Math.min(A[1], B[1]) - 150 - i * 34, d = `M${A} Q${cx},${cy} ${B}`;
          return <g key={i}><path d={d} pathLength={1} fill="none" stroke={C.yel} strokeWidth={4} strokeDasharray={`${g} 1`} strokeLinecap="round" />
            {[0, 0.33, 0.66].map((o) => { const t = (((f - arcs) / 46 + o + i * 0.11) % 1); if (t > g || f < arcs) return null; const u = 1 - t; return <circle key={o} cx={u * u * A[0] + 2 * u * t * cx + t * t * B[0]} cy={u * u * A[1] + 2 * u * t * cy + t * t * B[1]} r={9} fill={C.white} />; })}</g>;
        }) : null}
      </svg>
      <AbsoluteFill style={{background: 'linear-gradient(180deg,rgba(11,20,38,0) 72%,rgba(11,20,38,.9) 94%)'}} />
      {children?.(P)}
    </AbsoluteFill>
  );
};

const Rows = () => {
  const f = useCurrentFrame();
  return (
    <div style={{position: 'absolute', left: 60, top: 236, fontFamily: SANS, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1}}>
      {([[45, 'Big Four'], [57, 'IT services'], [80, 'GCCs']] as [number, string][]).map(([a, t]) => <div key={t} style={{fontSize: 92, marginBottom: 34, color: C.white, opacity: ip(f, a, a + 5, 0, 1), transform: `translateX(${ip(f, a, a + 12, -50, 0)}px)`}}>{t}</div>)}
    </div>
  );
};

/* Crisp capture of the official page: x, y centre in page pixels, s scale */
const Page: React.FC<{src: string; w: number; h: number; from: number; bg: string; a: [number, number, number]; b: [number, number, number]; at: number; marks: [number, number, number, number, number][]}> = ({src, w, h, from, bg, a, b, at, marks}) => {
  const f = useCurrentFrame(), q = ip(f, at, at + 34, 0, 1, io), [x, y, s] = a.map((v, i) => v + (b[i] - v) * q);
  return (
    <AbsoluteFill style={{background: bg}}>
      <div style={{position: 'absolute', width: w, height: h, transformOrigin: '0 0', transform: `translate(${540 - x * s}px,${450 - y * s + ip(f, from, from + 12, 70, 0)}px) scale(${s})`}}>
        <Img src={staticFile(src)} style={{width: w, height: h, display: 'block'}} />
        {marks.map(([m, mx, my, mw, mh]) => <div key={m} style={{position: 'absolute', left: mx - 3, top: my, width: (mw + 6) * ip(f, m, m + 12, 0, 1, io), height: mh, background: C.yel, mixBlendMode: 'darken'}} />)}
      </div>
      <AbsoluteFill style={{background: 'linear-gradient(180deg,#0B1530 0%,rgba(11,21,48,0) 16%,rgba(11,20,38,0) 69%,#0B1426 78%)'}} />
    </AbsoluteFill>
  );
};

const Face = () => {
  const f = useCurrentFrame();
  const z = f < 126 ? 1 : f < 202 ? 1.07 : f < 394 ? 1 : f < 436 ? 1.07 : 1;
  return (
    <div style={{position: 'absolute', left: 0, top: TOP, width: 1080, height: 1920 - TOP, overflow: 'hidden', background: '#111'}}>
      <OffthreadVideo muted src={staticFile('v3/face.mp4')} style={{position: 'absolute', left: 0, bottom: 0, width: 1080, height: 1100, transform: `scale(${z})`, transformOrigin: '46% 100%'}} />
    </div>
  );
};

const FILE = 'File photo: The White House, 3 Dec 2026';
const Cut = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: NAVY}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: TOP, overflow: 'hidden'}}>
        <Shot from={0} to={44}>
          <Photo src="0269.jpg" from={8} to={44} x={0.6} y={0.62} w={[1750, 1850]} note={FILE} />
          <div style={{position: 'absolute', left: 60, top: 360, fontFamily: SANS, fontWeight: 900, fontSize: 124, lineHeight: 0.98, letterSpacing: '-0.045em', color: C.white, textShadow: '0 4px 30px rgba(0,0,0,.75)'}}>Indian jobs<br /><span style={{color: C.yel}}>at risk?</span></div>
        </Shot>
        <Shot from={44} to={126}><Map cam={[[0, IN[0] - 40, IN[1], 3.2], [44, IN[0] - 44, IN[1] + 6, 4.9]]} india={46}>{() => <Rows />}</Map></Shot>
        <Shot from={126} to={162}><Photo src="0559.jpg" from={126} to={162} x={0.5} y={0.5} w={[1300, 1420]} note={FILE} /></Shot>
        <Shot from={162} to={208}><Photo src="0843_eee4de.jpg" from={162} to={208} x={0.51} y={0.56} w={[2250, 2450]} note={FILE + ', signing a different bill'} /></Shot>
        <Shot from={208} to={251}><Page src="v3/memo.png" w={430} h={1500} from={208} bg="#0B1530" at={208} a={[215, 482, 2.05]} b={[215, 570, 3]} marks={[[219, 153.7, 599, 122.5, 18]]} /></Shot>
        <Shot from={251} to={300}><Page src="v3/fact.png" w={430} h={1500} from={251} bg="#fff" at={251} a={[215, 700, 2.53]} b={[215, 712, 2.6]} marks={[[256, 332.5, 695, 71, 22], [263, 17.6, 720, 171.2, 22]]} /></Shot>
        <Shot from={300} to={388}><Map cam={[[0, (IN[0] + US[0]) / 2, 330, 1.18], [300, (IN[0] + US[0]) / 2, 345, 1.24]]} us={300} india={330} arcs={318}>{(P) => <>
          <Tag p={P([US[0], US[1]])} dy={74} at={302}>US</Tag><Tag p={P([IN[0], IN[1]])} dy={74} at={332}>India</Tag></>}</Map></Shot>
        <Shot from={388} to={438}><Page src="v3/memo.png" w={430} h={1500} from={388} bg="#0B1530" at={388} a={[215, 470, 2.2]} b={[215, 462, 2.4]} marks={[[394, 86.4, 474, 301.4, 52]]} /></Shot>
        <Shot from={438} to={470}><Map cam={[[0, US[0] + 20, US[1] + 12, 2.2], [438, US[0] + 4, US[1] + 8, 2.6]]} us={430} /></Shot>
        {(f >= 208 && f < 300) || (f >= 388 && f < 438) ? <div style={{position: 'absolute', left: 0, width: 1080, textAlign: 'center', top: 668, fontFamily: SANS, fontWeight: 600, fontSize: 25, color: 'rgba(255,255,255,.86)'}}>Source: whitehouse.gov, 24 Dec 2026</div> : null}
        <Captions />
      </div>
      <Face />
      <Html5Audio src={staticFile('v3/audio.wav')} />
    </AbsoluteFill>
  );
};
const Tag: React.FC<{p: [number, number]; dy: number; at: number; children: React.ReactNode}> = ({p, dy, at, children}) => {
  const f = useCurrentFrame();
  return <div style={{position: 'absolute', left: p[0] - 150, width: 300, top: p[1] + dy, textAlign: 'center', fontFamily: SANS, fontWeight: 800, fontSize: 50, color: C.white, textShadow: '0 2px 12px rgba(0,0,0,.8)', opacity: ip(f, at, at + 8, 0, 1)}}>{children}</div>;
};
export const V3 = () => <Sequence from={-8}><Cut /></Sequence>;
