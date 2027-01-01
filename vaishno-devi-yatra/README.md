# माता वैष्णो देवी 3D यात्रा

Interactive 3D yatra: Katra railway station → Katra → Banganga → Charan Paduka → Adhkuwari → (Himkoti or Hathimatha route) → Bhawan → holy cave → Bhairon Ghati.

**Run:** `cd vaishno-devi-yatra && python3 -m http.server 8000`, then open http://localhost:8000. No build step (three.js r180 is vendored).

| File | What it does |
|---|---|
| `js/terrain.js` | Streamed quadtree terrain, real colour + scanned rock/soil detail, carved track and river |
| `js/trees.js` | Scanned trees baked to 8-view sprites, grass |
| `js/world.js` | Track, sheds, temples, Katra, station and train, ropeway, helicopter |
| `js/crowd.js` | GPU-skinned pilgrims, ponies and dogs with motion-capture clips |
| `js/bazaar.js` | Shops, vendors, screens, vehicles, palkis, street furniture |
| `js/experience.js` | Opening film, devotional music, tea, diyas, rest, photographs |
| `js/post.js` | Ambient occlusion and depth of field |
| `js/cave.js` | Cave, pindis, aarti |
| `js/sky.js` | Sun, moon, clouds, weather light, mountain shadows |
| `js/main.js` | Camera modes, interface, post-processing |
| `tools/` | One-off Python scripts that produced `assets/` (kept for reference; they expect downloaded source data) |

**Real:** relief, ground colour, tree cover, track, rail lines, platforms, ropeway and helipad positions.
**Artistic:** buildings, temples, pilgrims, stalls and the cave interior. Altitudes are read from the elevation model and can differ from published figures.

**Sources:** Copernicus DEM GLO-30 (© DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA); contains modified Copernicus Sentinel-2 data 2025–2026; track and map data © OpenStreetMap contributors (ODbL); trees and surfaces from Poly Haven (CC0); people and animals from Microsoft Rocketbox (MIT, © 2020 Microsoft, see `vendor/ROCKETBOX-LICENSE.md`); three.js (MIT).

**Music:** `bhajan_dhun.mp3` is an original instrumental (`tools/tune.py`). `bhajan_aarti.mp3`: "Aarti Puja, deity Santoshi", Shri Hari Om Sharan, CC0, via Wikimedia Commons. `bhajan_kirtan.mp3`: "Local musicians singing bhajan at Kamakhya temple", Subhashish Panigrahi, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), via Wikimedia Commons, level-adjusted and re-encoded; this file stays under CC BY-SA 3.0.
