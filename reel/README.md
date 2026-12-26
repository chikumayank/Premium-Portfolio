# White House offshoring reel (Remotion)

1080x1920, 30 fps, 73.1 s. The recording, screenshots at 3x and renders are **not** in git because this repository is public.

## Setup
1. `npm install`
2. Put the recording at `input/take.mp4`. The screenshots are in `originals/`.
3. `npm run prepare:media` (needs ffmpeg and Python with numpy and scipy). Builds the cut, mastered audio, sound effects and `src/timing.json`.

## Preview and render
- `npm run studio` opens the live preview
- `npm run render` writes `output/Final_Reel.mp4`
- `npm run render:clean` writes the version without subtitles
- `npm run thumbnail` writes `output/Thumbnail.png` (needs `public/thumb.png`, a frame from the take at 34.05 s)
- `python3 scripts/exports.py` writes the SRT and timing file
- `node scripts/stills.mjs work/check 300 640 1300` renders single frames for a quick check

## Where to edit
- `scripts/prepare.py`: cuts (`SEG`), animation cues (`CUES`), subtitle groups, sound effects. Times are seconds in the original take.
- `src/scenes.tsx`: every graphic. `src/kit.tsx`: colours, type, document and highlighter components.
- `src/Reel.tsx`: face framing and subtitles. `CAPTION_ROW` hides the captions baked into the supplied take. With a caption-free take, raise it to show more of the shoulders.
- `src/boxes.json`: word positions measured from the screenshots.
