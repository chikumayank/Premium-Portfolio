import React from 'react';
import {AbsoluteFill, Easing, Html5Audio, interpolate, OffthreadVideo, staticFile, useCurrentFrame} from 'remotion';
import {C, cue, SANS} from './kit';
import {Scenes} from './scenes';
import timing from './timing.json';

/** The supplied take has older captions baked in below this source row (at 1080x1920). The panel edge sits on it. */
const CAPTION_ROW = 1572;
export const A = 1400; // Mode A panel edge
const B = 930; // Mode B panel edge
const MOVES: [number, number][] = [[0, A], [cue.signed, B], [cue.talk3, A], [cue.scope, B], [cue.talk5, A], [cue.fn, B], [cue.talk6 - 4, A], [cue.gccDoc, B], [cue.talk8 + 10, A], [cue.d90, B], [cue.talk10, A], [cue.expand - 6, B], [cue.talk12, A], [cue.dates - 6, B], [cue.next - 4, A]];
// [frame, scale from, scale to]: slow pushes, with a framing change on each cut
const ZOOM: [number, number, number][] = [[0, 1, 1.06], [cue.talk3 - 10, 1.0, 1.02], [cue.talk3, 1.09, 1.11], [timing.segments[3].start, 1, 1.03], [cue.talk5, 1.07, 1.1], [cue.fn, 1, 1.03], [cue.talk6 - 4, 1.05, 1.09], [cue.gccDoc, 1, 1.02], [timing.segments[7].start, 1.03, 1.05], [cue.d90, 1, 1.03], [cue.talk10, 1.06, 1.09], [timing.segments[8].start, 1, 1.05], [cue.expand, 1, 1.05], [cue.talk12, 1.07, 1.11], [cue.dates - 6, 1, 1.02], [cue.next - 4, 1.02, 1.05]];

const Talking = () => {
  const f = useCurrentFrame();
  let y = MOVES[0][1];
  for (const [cueAt, to] of MOVES.slice(1)) {
    const at = to === B ? cueAt - 9 : cueAt; // face clears the area before a document arrives
    y += (to - y) * interpolate(f, [at, at + 13], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.3, 0, 0.1, 1)});
  }
  let i = 0;
  while (i + 1 < ZOOM.length && ZOOM[i + 1][0] <= f) i++;
  const [s0, a, b] = ZOOM[i], s1 = i + 1 < ZOOM.length ? ZOOM[i + 1][0] : timing.total;
  const scale = a + (b - a) * ((f - s0) / (s1 - s0));
  y = Math.round(y);
  const scrim = interpolate(y, [B, A], [0, 1]);
  return (
    <AbsoluteFill style={{background: C.navy}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: y, overflow: 'hidden'}}>
        <div style={{position: 'absolute', left: 0, top: y - CAPTION_ROW, width: 1080, height: 1920, transformOrigin: `480px ${CAPTION_ROW}px`, transform: `scale(${scale})`}}>
          <OffthreadVideo muted src={staticFile('cut.mp4')} style={{width: 1080, height: 1920}} />
        </div>
        <div style={{position: 'absolute', inset: 0, opacity: scrim, background: 'linear-gradient(180deg,rgba(8,14,28,.84) 0px,rgba(8,14,28,.76) 380px,rgba(8,14,28,.42) 490px,rgba(8,14,28,0) 640px)'}} />
        <div style={{position: 'absolute', left: 0, right: 0, bottom: -1, height: 71, background: `linear-gradient(180deg,rgba(11,20,38,0),${C.navy})`}} />
      </div>
    </AbsoluteFill>
  );
};

const Subs = () => {
  const f = useCurrentFrame();
  const g = timing.subs.find((s) => f >= s.start && f < s.end);
  if (!g) return null;
  const o = interpolate(f, [g.start, g.start + 3], [0.4, 1], {extrapolateRight: 'clamp'});
  const col: Record<string, string> = {w: C.white, y: C.yel, r: '#F08A86'};
  return (
    <div style={{position: 'absolute', left: 130, width: 790, top: 1412, height: 144, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: o}}>
      <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 56, lineHeight: 1.26, letterSpacing: '-0.015em', textAlign: 'center', textWrap: 'balance', textShadow: '0 2px 10px rgba(0,0,0,.55)'} as React.CSSProperties}>
        {g.words.map((w, i) => {
          const p = interpolate(f, [w.f - 2, w.f + 2], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          return <span key={i} style={{color: col[w.c], opacity: 0.32 + 0.68 * p}}>{w.t}{i < g.words.length - 1 ? ' ' : ''}</span>;
        })}
      </div>
    </div>
  );
};

export const Reel: React.FC<{subtitles: boolean}> = ({subtitles}) => (
  <AbsoluteFill style={{background: C.navy}}>
    <Talking />
    <Scenes />
    {subtitles ? <Subs /> : null}
    <Html5Audio src={staticFile('voice.wav')} />
  </AbsoluteFill>
);
