import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, SANS, SERIF} from './kit';
export const Thumbnail = () => (
  <AbsoluteFill style={{background: C.navy}}>
    <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1230, overflow: 'hidden'}}>
      <Img src={staticFile('thumb.png')} style={{position: 'absolute', left: 0, top: 1230 - 1572, width: 1080, height: 1920}} />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg,rgba(8,14,28,.85),rgba(8,14,28,.55) 330px,rgba(8,14,28,0) 520px)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 90, background: `linear-gradient(180deg,rgba(11,20,38,0),${C.navy})`}} />
    </div>
    <div style={{position: 'absolute', left: 75, top: 300, fontFamily: SANS, fontWeight: 800, fontSize: 80, color: C.yel, letterSpacing: '-0.03em', whiteSpace: 'nowrap'}}>TRUMP'S NEXT MOVE</div>
    <div style={{position: 'absolute', left: 75, top: 1235, fontFamily: SERIF, fontWeight: 900, fontSize: 138, lineHeight: 1.16, color: C.white, whiteSpace: 'nowrap'}}>INDIAN JOBS<br />AT RISK<span style={{color: C.yel, fontSize: 150, lineHeight: 0.7, marginLeft: 8}}>?</span></div>
  </AbsoluteFill>
);
