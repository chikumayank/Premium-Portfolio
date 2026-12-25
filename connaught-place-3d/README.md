# Connaught Place 3D

Walkable browser model of Connaught Place, New Delhi. No build step.

    python3 -m http.server 8000   # then open http://localhost:8000

- `data.js`: ring sizes, road bearings, blocks, shops, gates, landmarks. Correct a shop or address here.
- `world.js`: colonnade, roads, park, landmarks. `interiors.js`: shop rooms, Palika Bazaar, metro. `life.js`: traffic, people, pigeons. `main.js`: controls and interface.

Shop names are shown in ordinary typefaces, not company logos. Shop names, bearings and ring sizes come from OpenStreetMap (© OpenStreetMap contributors, ODbL). Interiors and item lists are invented. three.js is vendored under its MIT licence.

## Guided tour and rendering

- `tour.js` lists the tour shots (camera from/to, what it looks at, Hindi caption). "सैर शुरू करें" plays them in a loop; the viewer can skip, go back or take over on foot.
- `vendor/post/` holds the three.js r170 post-processing passes (MIT, same licence as `vendor/three.module.min.js`) with import paths rewritten. `GTAOPass.js` has one local change, marked in the file: leaves, glass and sky are skipped.
- Contact shadows and glow are off on touch devices and switch off by themselves when frames are slow.
