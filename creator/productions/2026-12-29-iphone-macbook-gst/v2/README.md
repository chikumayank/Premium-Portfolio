# V2: 3D film source
Text and timing: `timeline.json` · shots, camera, type: `index.html` · music and effects: `audio.py`

Preview: `node render.js 3.5 8` · Full render: `node render.js --part 0 4` (also 1, 2, 3), `node render.js --join 4`, then `python3 audio.py ../out.mp4`

`iphone.glb` and `macbook.glb` are not in this public repo because they are Apple's files. Get the USDZ models from the AR view on apple.com/in/iphone-18-pro and apple.com/in/macbook-air (13-inch, sky blue), unzip them, and convert with `python usd-to-glb.py model.usdc iphone.glb` (needs `pip install bpy`).
