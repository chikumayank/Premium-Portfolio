import React from 'react';
import {random, useCurrentFrame} from 'remotion';
import {SANS} from './kit';

/** Split-flap ("departure board") cell row. Letters riffle, then land left to right starting at frame `at`. */
const POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ';
type Props = {text: string; at: number; cells?: number; w: number; h: number; gap?: number; color?: string; tile?: string; from?: string; spin?: number; per?: number};
export const Flaps: React.FC<Props> = ({text, at, cells = text.length, w, h, gap = 6, color = '#F6F3EA', tile = '#1B1E25', from = '', spin = 5, per = 0.7}) => {
  const f = useCurrentFrame() - at, to = text.padEnd(cells), fr = from.padEnd(cells);
  return (
    <div style={{display: 'flex', gap}}>
      {[...Array(cells)].map((_, i) => {
        const same = fr[i] === to[i], n = same ? 0 : spin + Math.round(i * per), t = f / 2, k = Math.floor(t);
        const ch = (j: number) => (j <= 0 ? fr[i] : j >= n ? to[i] : POOL[Math.floor(random(`${text}${i}${j}`) * POOL.length)]);
        const live = f >= 0 && k < n, p = live ? t - k : 1, now = ch(f < 0 ? 0 : k), next = ch(f < 0 ? 0 : Math.min(n, k + 1));
        return <Cell key={i} {...{w, h, color, tile}} top={live ? next : f < 0 ? fr[i] : to[i]} bottom={live ? now : f < 0 ? fr[i] : to[i]} flap={live ? (p < 0.5 ? {c: now, up: true, s: 1 - p * 2} : {c: next, up: false, s: p * 2}) : undefined} />;
      })}
    </div>
  );
};
const Half: React.FC<{c: string; up: boolean; w: number; h: number; color: string; tile: string; s?: number}> = ({c, up, w, h, color, tile, s = 1}) => (
  <div style={{position: 'absolute', left: 0, top: up ? 0 : h / 2, width: w, height: h / 2, overflow: 'hidden', transformOrigin: up ? '50% 100%' : '50% 0', transform: `scaleY(${Math.max(0.04, s)})`, borderRadius: up ? `${w * 0.09}px ${w * 0.09}px 0 0` : `0 0 ${w * 0.09}px ${w * 0.09}px`, background: up ? `linear-gradient(180deg,${tile},${tile})` : tile, filter: s < 1 ? 'brightness(1.25)' : up ? 'brightness(1.12)' : undefined}}>
    <div style={{position: 'absolute', left: -w * 0.25, top: up ? 0 : -h / 2, width: w * 1.5, transform: c === 'W' || c === 'M' ? 'scaleX(.8)' : undefined, height: h, lineHeight: `${h}px`, textAlign: 'center', fontFamily: SANS, fontWeight: 800, fontSize: Math.min(h * 0.74, w * 1.16), color}}>{c}</div>
  </div>
);
const Cell: React.FC<{w: number; h: number; color: string; tile: string; top: string; bottom: string; flap?: {c: string; up: boolean; s: number}}> = ({w, h, color, tile, top, bottom, flap}) => (
  <div style={{position: 'relative', width: w, height: h, boxShadow: '0 5px 12px rgba(0,0,0,.55)', borderRadius: w * 0.09}}>
    <Half c={top} up {...{w, h, color, tile}} /><Half c={bottom} up={false} {...{w, h, color, tile}} />
    {flap ? <Half c={flap.c} up={flap.up} s={flap.s} {...{w, h, color, tile}} /> : null}
    <div style={{position: 'absolute', left: 0, right: 0, top: h / 2 - 1, height: 2, background: 'rgba(7,8,11,.8)'}} />
  </div>
);
