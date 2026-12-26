import {Composition, Still} from 'remotion';
import {Reel} from './Reel';
import {Thumbnail} from './Thumbnail';
import timing from './timing.json';
export const Root = () => (
  <>
    <Composition id="Reel" component={Reel} durationInFrames={timing.total} fps={30} width={1080} height={1920} defaultProps={{subtitles: true}} />
    <Composition id="ReelClean" component={Reel} durationInFrames={timing.total} fps={30} width={1080} height={1920} defaultProps={{subtitles: false}} />
    <Still id="Thumbnail" component={Thumbnail} width={1080} height={1920} />
  </>
);
