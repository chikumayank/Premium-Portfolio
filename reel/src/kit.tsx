import React from 'react';
import {continueRender, delayRender, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import boxes from './boxes.json';
import timing from './timing.json';

export const C = {navy: '#0B1426', char: '#121212', off: '#F7F7F5', white: '#FFFFFF', yel: '#FFD84D', grey: '#A6AFBD', red: '#E54B4B'};
export const SANS = "'Inter Reel','Deva Reel',sans-serif";
export const SERIF = "'Playfair Reel',serif";
export const cue = timing.cues;
/** Mobile-safe text column. */
export const L = 75;
export const W = 845;

if (typeof document !== 'undefined') {
  const h = delayRender('fonts');
  const load = (fam: string, file: string, weight: string) => {
    const f = new FontFace(fam, `url(${staticFile(`fonts/${file}.woff2`)})`, {weight});
    return f.load().then((x) => (document.fonts as unknown as {add: (f: FontFace) => void}).add(x));
  };
  Promise.all([
    ...[600, 700, 800, 900].map((w) => load('Inter Reel', `inter-${w}`, `${w}`)),
    ...[700, 800, 900].map((w) => load('Playfair Reel', `playfair-${w}`, `${w}`)),
    ...[600, 700, 800].map((w) => load('Deva Reel', `deva-${w}`, `${w}`)),
  ]).then(() => continueRender(h));
}

const out = Easing.bezier(0.16, 1, 0.3, 1);
/** 0 to 1 eased progress starting at frame `at`. */
export const useP = (at: number, dur = 14, easing = out) =>
  interpolate(useCurrentFrame(), [at, at + dur], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing});

/** Mounts children between two cues with a soft entrance and exit. */
export const Show: React.FC<{from: number; to: number; rise?: number; fade?: number; children: React.ReactNode}> = ({from, to, rise = 0, fade = 5, children}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const a = interpolate(f, [from, from + fade], [0, 1], {extrapolateRight: 'clamp', easing: out});
  const b = interpolate(f, [to - 5, to], [1, 0], {extrapolateLeft: 'clamp'});
  return <div style={{position: 'absolute', inset: 0, opacity: a * b, transform: `translateY(${(1 - a) * rise}px)`}}>{children}</div>;
};

/** One line of type rising from behind a mask. */
export const Line: React.FC<{at: number; style?: React.CSSProperties; children: React.ReactNode}> = ({at, style, children}) => {
  const p = useP(at, 13);
  return (
    <div style={{overflow: 'hidden', padding: '4px 10px 12px 0', margin: '-4px 0 -12px'}}>
      <div style={{visibility: p === 0 ? 'hidden' : 'visible', transform: `translateY(${(1 - p) * 125}%)`, whiteSpace: 'nowrap', ...style}}>{children}</div>
    </div>
  );
};

export const Under: React.FC<{at: number; color?: string; h?: number; children: React.ReactNode}> = ({at, color = C.yel, h = 8, children}) => {
  const p = useP(at, 16);
  return (
    <span style={{position: 'relative', display: 'inline-block'}}>
      {children}
      <span style={{position: 'absolute', left: 0, bottom: -4, height: h, width: `${p * 100}%`, background: color}} />
    </span>
  );
};

type Row = {y0: number; y1: number; words: [string, number, number][]};
/** Box of words a..b (exclusive) on a line, measured from the pixels of the original screenshot. */
export const box = (doc: keyof typeof boxes, line: number, a: number, b: number, trimR = 0) => {
  const r = (boxes[doc] as unknown as Row[])[line];
  return {x: r.words[a][1], y: r.y0, w: r.words[b - 1][2] - r.words[a][1] - trimR, h: r.y1 - r.y0};
};
type B = ReturnType<typeof box>;
export type Key = {f: number; s: number; x: number; y: number};
const SIZE: Record<string, [number, number]> = {Title: [1176, 429], Signed: [820, 113], Scope: [820, 249], GCC: [820, 250], Review: [820, 251], Contract: [820, 276]};

/** Genuine screenshot in a window. Highlights live inside the zoomed layer so they always track the words. */
export const Doc: React.FC<{name: string; x: number; y: number; w: number; h: number; keys: Key[]; marks?: {at: number; b: B; dur?: number}[]; at: number; radius?: number}> = ({name, x, y, w, h, keys, marks = [], at, radius = 6}) => {
  const f = useCurrentFrame();
  const p = useP(at, 14);
  let cam = keys[0];
  for (const k of keys.slice(1)) {
    const t = interpolate(f, [k.f, k.f + 20], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
    cam = {f: 0, s: cam.s + (k.s - cam.s) * t, x: cam.x + (k.x - cam.x) * t, y: cam.y + (k.y - cam.y) * t};
  }
  const s = cam.s * (1 + Math.max(0, f - at) * 0.00022);
  const [iw, ih] = SIZE[name];
  const lim = (c: number, view: number, size: number) => (size * s <= view ? size / 2 : Math.min(Math.max(c, view / 2 / s), size - view / 2 / s));
  const cx = lim(cam.x, w, iw), cy = lim(cam.y, h, ih);
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: radius, overflow: 'hidden', background: name === 'Title' ? C.navy : '#fff', opacity: Math.min(1, p * 1.6), transform: `translateY(${(1 - p) * 50}px)`, boxShadow: name === 'Title' ? '0 0 0 2px #2A3A5C' : '0 18px 50px rgba(0,0,0,.45)'}}>
      <div style={{position: 'absolute', width: iw, height: ih, transformOrigin: '0 0', transform: `translate(${w / 2 - cx * s}px,${h / 2 - cy * s}px) scale(${s})`}}>
        <Img src={staticFile(`docs/${name}.png`)} style={{width: iw, height: ih, display: 'block'}} />
        {marks.map((m, i) => {
          const q = interpolate(f, [m.at, m.at + (m.dur ?? 15)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
          return <div key={i} style={{position: 'absolute', left: m.b.x - 3, top: m.b.y - 3, width: (m.b.w + 6) * q, height: m.b.h + 5, background: C.yel, opacity: 0.4, mixBlendMode: 'multiply', borderRadius: '2px 4px 3px 2px', transform: 'rotate(-0.25deg)'}} />;
        })}
      </div>
    </div>
  );
};

export const Source: React.FC<{y: number; children: React.ReactNode; x?: number}> = ({y, x = L, children}) => (
  <div style={{position: 'absolute', left: x, top: y, fontFamily: SANS, fontWeight: 600, fontSize: 27, color: C.grey, whiteSpace: 'nowrap'}}>{children}</div>
);
