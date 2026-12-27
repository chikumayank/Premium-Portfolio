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

## V3 split-screen sample

`npm run sample:v3` renders the first 15 seconds (`src/V3.tsx`): sources on top, presenter below. Media lives in `public/v3/` (not committed).

- Photos: The White House, 3 December 2026 (P20261203MR-0269, -0559, -0843), from whitehouse.gov. They show a different bill signing and are labelled on screen as file photos.
- Map: Natural Earth 1:10m, India boundary view (public domain), simplified into `src/world_in.json`.
- Sound: `scripts/v3_audio.py`.

## V4 FOMO sample

`npm run sample:v4` renders `src/V4.tsx` (media in `public/v4/`, not committed; sound from `scripts/v4_audio.py`).
The old baked-in captions are inpainted over the clothing and lower beard. The red and blue/red lighting passes come from the
cinematic-red-emergency and cinematic-split-light skills. Match cut, frame break and type behind the subject are
rebuilt in Remotion after the matching skills. Photos are the same labelled White House file photos as V3.
Fonts added: Anton and Instrument Serif (SIL OFL, licences in `public/fonts`).

## V5 content-first sample

`npm run sample:v5` renders `src/V5.tsx`: the speaker in their own room, one caption style, and a visual only where it explains the line.
It reuses the V4 cut-out frames and globe. Media in `public/v5/`, sound from `scripts/v5_audio.py`.

## V6 departure-board sample

`npm run sample:v6` renders `src/V6.tsx`. One idea throughout: white-collar jobs as flights on an airport departure board.
`src/flap.tsx` is the reusable split-flap effect (`<Flaps text at cells w h />`). Devanagari uses a whole-word flap, never split letters.
Speaker frames come from `scripts/v6_media.py` (colour correction of the skin only), sound from `scripts/v6_audio.py`, media in `public/v6/`.

## V7 sample: logos, satellite Earth, handwritten keywords

`npm run sample:v7` renders `src/V7.tsx`. Earth frames: `scripts/v7_earth.py` (NASA Blue Marble texture from the `three-globe` package).
Its camera values must match `Earth` in `src/V7.tsx`. Company logos and photos live in `public/v7/` and are not committed; logos are the owners' trademarks, used only to identify the companies.
Keyword fonts: Kaushan Script and Kalam (OFL).

## Full reel (71 s)

`npm run reel:final` renders `src/Final.tsx` to `output/Final.mp4`. Order: `scripts/final_voice.py` (joins the two takes, removes pauses, cleans the voice),
`scripts/final_cutout.py` (speaker cut-out), `scripts/final_earth_bg.py` (night Earth turning from the USA to India), `scripts/final_audio.py` (voice plus effects).
The recording's audio runs about 0.1 s late, so `final_audio.py` also writes `work/a_sync.wav` with the sound 2 frames earlier; mux that into the delivered file.
`public/final/bg2/` is `bg/` with a light blur (`gblur=sigma=2.6,eq=saturation=.82:brightness=-0.02:contrast=.92`). The last 25 frames are a silent look to camera while the board turns back to the opening question, so the reel loops. Media is in `public/final/` and is not committed.
Photo credits are not shown on screen, so they must go in the post caption. Photos: Cezary P (CC BY-SA 4.0), MattWade (CC BY-SA 3.0), Cididity Hat (CC BY-SA 3.0), via Wikimedia Commons; file photos from whitehouse.gov.
