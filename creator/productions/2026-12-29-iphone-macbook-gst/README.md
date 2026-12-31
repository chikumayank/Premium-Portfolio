# iPhone + MacBook GST reel: editable project

- `iphone-macbook-gst_1080x1920_v1.mp4`: video without voice (music bed and effects only)
- `VOICE-SCRIPT.md`: lines to record, plus post caption · `captions.srt` · `SOURCES.xlsx`
- `assets/`: real page recordings, stills, official PDFs · `source/`: the edit

## Change something
Needs Node with Playwright, Python with numpy, and ffmpeg.
- Words or scene length: `source/timeline.json` · Look and motion: `source/index.html`
- Voice: save as `audio/voice.wav`, set each scene's `dur` to match, then:
```
cd source && node render.js && python3 audio.py ../final.mp4
```
- Preview one moment: `node render.js 12.5` · Record the pages again: `node capture.js`

Recordings are the live pages in Chromium at phone width, saved frame by frame while scrolling. Only Apple's region banner was closed. Yellow highlights and labels were added in the edit.
Product images, page content and trademarks belong to Apple. The GST documents were published by CBIC and ICAI.
