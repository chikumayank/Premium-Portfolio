import {Composition, Still} from 'remotion';
import {Reel} from './Reel';
import {Thumbnail} from './Thumbnail';
import {Final} from './Final';
import {V7} from './V7';
import {V6} from './V6';
import {V5} from './V5';
import {V4} from './V4';
import {V3} from './V3';
import {V2} from './V2';
import timing from './timing.json';
export const Root = () => (
  <>
    <Composition id="Reel" component={Reel} durationInFrames={timing.total} fps={30} width={1080} height={1920} defaultProps={{subtitles: true}} />
    <Composition id="ReelClean" component={Reel} durationInFrames={timing.total} fps={30} width={1080} height={1920} defaultProps={{subtitles: false}} />
    <Composition id="FinalReel" component={Final} durationInFrames={2140} fps={30} width={1080} height={1920} />
    <Composition id="V7Sample" component={V7} durationInFrames={450} fps={30} width={1080} height={1920} />
    <Composition id="V6Sample" component={V6} durationInFrames={450} fps={30} width={1080} height={1920} />
    <Composition id="V5Sample" component={V5} durationInFrames={450} fps={30} width={1080} height={1920} />
    <Composition id="V4Sample" component={V4} durationInFrames={450} fps={30} width={1080} height={1920} />
    <Composition id="V3Sample" component={V3} durationInFrames={450} fps={30} width={1080} height={1920} />
    <Composition id="V2Sample" component={V2} durationInFrames={450} fps={30} width={1080} height={1920} />
    <Still id="Thumbnail" component={Thumbnail} width={1080} height={1920} />
  </>
);
