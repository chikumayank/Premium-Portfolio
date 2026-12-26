# Connaught Place 3D

Walkable browser model of Connaught Place, New Delhi. No build step.

    python3 -m http.server 8000   # then open http://localhost:8000

- `data.js`: ring sizes, road bearings, blocks, shops, gates, landmarks. Correct a shop or address here.
- `world.js`: colonnade, roads, park, landmarks. `interiors.js`: shop rooms. `stock.js`: the drawn picture sheet of book covers, boxes, posters and wall finishes, and the articles that can be picked up. `under.js`: Palika Bazaar and the metro. `goods.js`: clothes and small goods. `vehicles.js`: cars, bus, auto, two-wheelers (our own models, no maker's badges). `street.js`: hawkers between the columns, cables, posters, plants, what the player holds. `food.js`: about 35 dish models. `life.js`: traffic, people, pigeons. `main.js`: controls and interface.

Shop names are shown in ordinary typefaces, not company logos. Shop names, bearings and ring sizes come from OpenStreetMap (© OpenStreetMap contributors, ODbL). Interiors, hawkers, item lists and prices are invented; the pocket money exists only in the game. three.js is vendored under its MIT licence.

## Buildings and evening light

- `world.js` `bay()` builds a ten metre stretch: smooth white columns, lattice windows, railed roof terrace; `end` gives the taller pavilion with paired columns and an arched window that closes each block. The form follows photographs supplied by the owner; none of them is in the repository.
- `facade.js` makes the blocks look lived in: `rooms` is window glass with a room behind it (the shader follows the view ray to walls, cupboards and tube lights, with curtains, blinds, papered panes or files in front, different for every window), `clutter` adds rain pipes, cables, meter boxes, awnings and dishes, `gate` builds a metro entrance and `town` the plain blocks of flats behind the ring. It has its own dice, so nothing placed elsewhere moves.
- `OLD` and `RAISED` in `kit.js` age the lime-washed walls: runs below ledges, black mould on copings, flaked paint, hairline cracks, rising damp. `leafy` drops leaf cards seen from their edge.
- `RELIEF` in `people.js` adds creases and weave to cloth, pores to skin and strands to hair near the camera; `LEGS` says where the trousers lie in each outfit's picture, so dye stops at the waist. `sloped` in `tools/people.py` keeps the shoulders from standing up like pads.
- `fronts.js` dresses the shops: six kinds of front, name boards over the columns, wires, blinds and notices. By night it writes the light of every shop and street lamp into a small texture that the shaders in `kit.js` read, so pavement, columns and ceilings glow without extra lamps.
- The granite pavement, its cream bands and the ribbed guiding strip are drawn in the `paving` shader in `kit.js`.

- The hours of the day are the table `K` in `main.js`; towards dusk the haze turns mauve away from the sun, stars wait for full dark, and the flag is floodlit.

## The owner's dossier

A text dossier (December 2026) supplied by the owner is the source for: Snow White and Rivoli shown shut, Cafe High5, Nizam's Kathi Kabab and The Big Chill, paired columns on the Outer Circle, betel stains and the "No spitting" notices, morning yoga, guards at the flag. The dossier itself calls its dimensions and the paired columns unverified. In `data.js` the kind `closed` gives a shutter with the old name over it.

## Middle Circle

- `middle.js` builds the ring behind the shops: open small trades, shutters, back doors, stairways, wires, lamps and carts, in 24 sections that are drawn only when they can be seen. There is no photograph behind it; all its shops, tenants and prices are invented.
- `life.js` parks cars and scooters there and sends a few vehicles and walkers through.

## Weather, lamps and haze

- `ground.js` wears the ground: `ROAD` (tyre tracks, patches, cracks, oil, manholes, dust, leaves), `PAINT` (flaking markings), `LAWN` (dry places), `officeGlass` (blinds and lit rooms in far towers) and blades of grass round the camera. All of it is worked out per pixel from world position.
- `body.js` shapes the cars. `CARS` holds the measures of five kinds (saloon, hatchback, tall hatchback, SUV, people carrier); `form` turns them into a lower body with shoulder crease, bumpers and flared arches and a glasshouse set in from it, both lofted from a plan outline with rounded corners. `carPaint` draws glass, shut lines, lamps, grille and number plates on the flat plan, which also serves as relief. No car copies a real make.
- `CABIN` in `vehicles.js` follows the look through a car or bus window to seats, driver, passengers and the far windows. The people there are the street's own figures: `portraits` in `people.js` photographs fourteen of them seated, from eight sides, while the page loads. `plateSheet` holds 128 invented number plates; each vehicle picks one.
- `cabin.js`: what the driver sees. For cars it builds roof lining, dashboard, working dials, a map screen fed by the minimap, seats, bonnet and a steering wheel with two hands from the measures in `body.js`; autos and two-wheelers keep their own body and gain dials and hands. Driving starts here; C or the camera button changes to the view from behind. The mirrors reflect the sky and light only, not the traffic.
- `flow.js`: how traffic moves. Lanes on both rings, changes of lane, turns in and out along the radial roads (`ring: 'rad'`), gaps before joining, giving way to people and to the player, fewer vehicles late at night. `halt` tells walkers when to wait for a car.
- `rain.js` draws the shower and hands umbrellas to walkers. `WET` in `kit.js` makes puddles and, at night, mirrors the lit shops by following the view ray to the ring of shops.
- `kit.js` replaces three.js' fog with haze that brightens towards the sun. `Fleet.beams` in `vehicles.js` adds headlight pools and glare to vehicles with `run` set; `DUST` dirties the paint, differently on each one.
- `stout` in `people.js` varies the build of people who share a figure.

## Sound and errands

- `sound.js` computes every sound once when sound is switched on (`RECIPES`) and plays it from where it happens; `CRIES` holds what sellers shout. Hawkers further off call wordlessly; everything spoken nearby is a recorded line (`vox`, see below).
- `goers.js` moves people between shops, metro gates and the zebra crossings (`ZEBRA`). Traffic in the inner road stops for them. They restart near the player, so a few dozen are enough.
- `bustle` in `main.js` sets how busy it is by the hour.

## Guided tour and rendering

- `tour.js` lists the tour shots (camera from/to, what it looks at, Hindi caption). "सैर शुरू करें" plays them in a loop; the viewer can skip, go back or take over on foot.
- `vendor/post/` holds the three.js r170 post-processing passes (MIT, same licence as `vendor/three.module.min.js`) with import paths rewritten. `GTAOPass.js` has three local changes, marked in the file: leaves, glass and sky are skipped, and the crowd brings its own normal pass.
- Contact shadows and glow are off on touch devices and switch off by themselves when frames are slow.

## Things to do

`main.js` keeps a wallet, bargaining, held food (E to eat), replies while talking (1-3), a direction arrow, photos (P) and fourteen goals (G). In a shop E takes an article off the shelf to turn, try on in front of a mirror, buy or put back; in a restaurant E sits the player at an empty chair and a waiter brings the order. The last shirt bought is remembered. Finished goals are remembered in the browser. `people.js` dyes each person's clothes so few look alike.

## Vehicles and the first mission

- `ride.js`: F or the yellow button offers six vehicles and sets the chosen one on the road in front of you. Left alone, the steering follows the ring road (`follow`). It also holds the first driving lesson, the arrows painted along the way (`way`), the mark at the goal and the round map that turns with you (`radar`). R puts a stuck vehicle back on the road.
- `story.js`: the opening. A friend rings, an auto is waiting, you fetch the friend from Odeon and drive to Wenger's. Its lines are `STORY` in `talk.js`.
- Driving camera, wider view and blur with speed, engine sound and collisions are in `main.js` (`drive`, `engine`, `fast`).

## Talk, feelings, work and clothes

- `talk.js` holds every spoken line: `TALKS` (branching conversations with a feeling, a gesture and the player's answers), `SAYS` (reactions, shop and work remarks), `ORDERS`, `CRIES`. `{a|b}` is the wording for a man or a woman.
- `tools/voices.py` records all of it with Kokoro-82M (Apache-2.0, by hexgrad) and packs it into `voices/*.json` (32 kbit/s mp3 in base64). After changing a line, run it again, or that line is only shown. The voices are synthetic; no real person was recorded.
- `mind.js` runs talks and reactions: bumping, running past, staring, horns, cars, rain, photographs, folded hands (N), new clothes. People remember being pushed or helped. Nobody can be hit by a car; they jump aside.
- Faces: `people.py` makes five shifts (blink, open mouth, smile, frown, sorrow); `FEELS` in `people.js` mixes them, and the loudness of the recording opens the mouth. While you talk the camera moves in.
- `jobs.js`: parcels, auto rides, café orders from memory, photographs at the flag. Money, bought outfits and what is worn are kept in the browser (`cp-money`, `cp-cupboard`, `cp-wear`). Figures 15 to 17 are the player in a suit, kurta and T-shirt.

## People, trees and surfaces

- `people.js`, `people/`: fifteen figures made with MakeHuman data (CC0, from the npm package `ara3d-data`; only its data files are used). `tools/people.py` shapes and dresses them (kurtas, dupattas, sarees, spectacles), `tools/people.mjs` packs two detail levels and three face shapes (eyes shut, speaking, smiling) that `people.js` mixes while someone talks or is greeted.
- `people/motion.json`: walking, running, standing and talking come from the CMU Motion Capture Database (mocap.cs.cmu.edu, free to use; created with funding from NSF EIA-0196217). `tools/motion.py` prepares it and adds our own working, eating and sitting gestures on top.
- `props.js`, `assets/`: furniture, food, trees, plaster, paving, road, grass and sky photographs from [Poly Haven](https://polyhaven.com) (CC0). Made with `tools/props.mjs`, `tools/leaves.py` + `tools/leaves.html` (photographs twig clusters of the scanned trees) and `tools/textures.py`.
- The source files are not in the repository; each tool says at the top what folders it needs. `meshoptimizer` (MIT) is needed only to rebuild.
