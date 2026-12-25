# Connaught Place 3D

Walkable browser model of Connaught Place, New Delhi. No build step.

    python3 -m http.server 8000   # then open http://localhost:8000

- `data.js`: ring sizes, road bearings, blocks, shops, gates, landmarks. Correct a shop or address here.
- `world.js`: colonnade, roads, park, landmarks. `interiors.js`: shop rooms, Palika Bazaar, metro. `life.js`: traffic, people, pigeons. `main.js`: controls and interface.

Shop names are shown in ordinary typefaces, not company logos. Shop names, bearings and ring sizes come from OpenStreetMap (© OpenStreetMap contributors, ODbL). Interiors and item lists are invented. three.js is vendored under its MIT licence.
