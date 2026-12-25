# Connaught Place 3D

Walkable browser model of Connaught Place, New Delhi. No build step.

    python3 -m http.server 8000   # then open http://localhost:8000

- `data.js`: ring sizes, road bearings, blocks, shops, gates, landmarks. Correct a shop or address here.
- `world.js`: colonnade, roads, park, landmarks. `interiors.js`: shop rooms. `under.js`: Palika Bazaar and the metro. `goods.js`: clothes and small goods. `vehicles.js`: cars, bus, auto, two-wheelers (our own models, no maker's badges). `life.js`: traffic, people, pigeons. `main.js`: controls and interface.

Shop names are shown in ordinary typefaces, not company logos. Shop names, bearings and ring sizes come from OpenStreetMap (© OpenStreetMap contributors, ODbL). Interiors and item lists are invented. three.js is vendored under its MIT licence.

## Guided tour and rendering

- `tour.js` lists the tour shots (camera from/to, what it looks at, Hindi caption). "सैर शुरू करें" plays them in a loop; the viewer can skip, go back or take over on foot.
- `vendor/post/` holds the three.js r170 post-processing passes (MIT, same licence as `vendor/three.module.min.js`) with import paths rewritten. `GTAOPass.js` has one local change, marked in the file: leaves, glass and sky are skipped.
- Contact shadows and glow are off on touch devices and switch off by themselves when frames are slow.

## People, trees and surfaces

- `people.js`, `people/`: fifteen figures made with MakeHuman data (CC0, from the npm package `ara3d-data`; only its data files are used). `tools/people.py` shapes and dresses them, `tools/people.mjs` packs two detail levels.
- `people/motion.json`: walking, running, standing and talking come from the CMU Motion Capture Database (mocap.cs.cmu.edu, free to use; created with funding from NSF EIA-0196217). `tools/motion.py` prepares it and adds our own working, eating and sitting gestures on top.
- `props.js`, `assets/`: furniture, food, trees, plaster, paving, road, grass and sky photographs from [Poly Haven](https://polyhaven.com) (CC0). Made with `tools/props.mjs`, `tools/leaves.py` + `tools/leaves.html` (photographs twig clusters of the scanned trees) and `tools/textures.py`.
- The source files are not in the repository; each tool says at the top what folders it needs. `meshoptimizer` (MIT) is needed only to rebuild.
