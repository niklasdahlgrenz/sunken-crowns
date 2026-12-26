# New areas for the cities

An area is a place beyond a city's first painting that Tala reaches on foot. Each one is a painting of its own. The game can do all the rest; what is missing are the paintings. This folder orders them, and says how a finished one becomes a place.

| File | What it is |
| --- | --- |
| [orders/](orders) | one order for each painting: the place, the finished prompt, the negative list, positions in percent, a checklist |
| [guides/](guides) | the floor plan that goes with it. A guide for the image generator, not a picture: it never goes into the game |
| [figures.md](figures.md) | fifteen figures, with prompts; who shares a figure, and who has no portrait |
| [order.mjs](order.mjs), [figures.mjs](figures.mjs) | the data behind all of this. Change something here, never in the written orders |
| [make-guides.mjs](make-guides.mjs) | `node docs/areas/make-guides.mjs` checks the data with the walking rules of the game and writes orders, figures and floor plans |

## In which order

An area is there as soon as its painting is: nothing else waits for it, and a painting that is still missing is mentioned nowhere in the game. So paint from the top, and stop whenever you like.

<!-- list: start -->
|  | Area | Id | City | Hour | Note |
| --- | --- | --- | --- | --- | --- |
| 1 | [Haribon Roost](orders/banaue_roost.md) | `banaue_roost` | Banaue Aerie | the last minutes before sunrise |  |
| 2 | [Lantern Quarter](orders/solis_lantern.md) | `solis_lantern` | Port Solis | the blue hour, a quarter of an hour after sunset |  |
| 3 | [Lantern Fen](orders/mist_fen.md) | `mist_fen` | Mist-Hollow Shrine | dusk, the sun is gone, the sky still glows |  |
| 4 | [Upper Rice Terraces](orders/banaue_terraces.md) | `banaue_terraces` | Banaue Aerie | early afternoon, minutes after a summer shower |  |
| 5 | [Garrison Yard](orders/watchtower_yard.md) | `watchtower_yard` | Weeping Watchtower | an hour after sunrise |  |
| 6 | [Lower Town](orders/stormwall_lower.md) | `stormwall_lower` | Stormwall Bastion | late afternoon, the rain has just stopped |  |
| 7 | [Great Library](orders/observatory_library.md) | `observatory_library` | Observatory Quarter | evening; time hardly matters in here |  |
| 8 | [Canyon Market](orders/watchtower_market.md) | `watchtower_market` | Weeping Watchtower | high noon |  |
| 9 | [Lighthouse Hill](orders/solis_lighthouse.md) | `solis_lighthouse` | Port Solis | noon, a fresh wind |  |
| 10 | [Turbine Works](orders/stormwall_turbines.md) | `stormwall_turbines` | Stormwall Bastion | a stormy afternoon |  |
| 11 | [Star Gardens](orders/observatory_gardens.md) | `observatory_gardens` | Observatory Quarter | a clear midnight, bright with stars |  |
| 12 | [Old Undercity](orders/solis_undercity.md) | `solis_undercity` | Port Solis | day; two shafts of sunlight fall through gratings |  |
<!-- list: end -->

Why like this:

- **1 to 6** have no other picture to start from, open directly from their city, and give each of five cities something that it does not have: height, night, stillness, fields, soldiers at home, families. Banaue comes first and twice, because every player begins there.
- **7 to 12** make good cities bigger. The library and the gardens open from the Citadel Steps, the lighthouse and the undercity from the Airship Docks, which exist already.

Eight areas are built, from paintings that the game had already: Wayfarers’ Ledge (Banaue), Airship Docks (Port Solis), Citadel Steps (Observatory), Drowned Chapel and Moonlit Sanctum (Mist-Hollow), Anchor Terrace (Watchtower), Vault Causeway and Hall of the Sky-Vault (Stormwall).

One rule for the whole list: two neighbors in a city must never look alike. If a painting comes out in another light than ordered, compare it with the paintings of its neighbors before you keep it.

## How to paint one

1. Open the order. Give the image generator the style reference, the floor plan and the prompt, in this order. One painting of the same city always goes along; without it the brush drifts within a few pictures.
2. Make at least four, in 16:9 and as large as possible. Choose by the ground first and by beauty second: a wonderful picture without a place to walk is of no use here.
3. Go through the checklist. Lay the floor plan over the picture at half strength: small shifts do not matter, because outlines are drawn along the finished painting. What has to fit is the size of doors and steps, free ways out, and one connected ground.
4. Repair instead of starting again, if only a detail is wrong. What goes wrong most often:

| Fault | What helps |
| --- | --- |
| people or animals in the picture | edit: “remove the person at the left, paint the ground behind it, change nothing else” |
| railing, wall, plants or barrels along the lower edge | edit: “continue the ground down to the lower edge, remove everything in front” |
| letters, arrows or flat colors of the floor plan show | repeat with the floor plan last and the sentence “the floor plan must not be visible” |
| houses too small, people would not fit through the doors | repeat; say how high the door is compared to the whole picture (“one eighth of the picture”) |
| too dark at night | edit: “same picture, ground and walls much lighter, keep the color of the sky” |
| something that shall move touches its neighbor | edit: “leave plain sky all around the bell” |
| looks like a photograph or a render | repeat with the style reference first, and without any word such as “cinematic” or “realistic” |

5. Scale it down to exactly 1344 × 756 and save it as `assets/areas/<id>.jpg`, JPEG quality 88 to 92. Between 200 and 450 KB is normal for the paintings in this game.

## From painting to place

All positions are percent of the painting, x from the left and y from the top. Fields are explained in the head of the file where they belong: `src/data/areas.js` (the area), `src/data/cityLayouts.js` (`layout`), `src/data/townScenes.js` (`scene`), `src/town/townAir.js` (steam, petals, fog …), `src/town/townLife.js` (workers, children, birds), `src/data/townsfolk.js` (`people`, `banter`). The model to copy from is `src/data/areas/banaueCamp.js`; for a large scene look at `src/data/towns/portSolis.js`.

1. **Painting.** Put it at `assets/areas/<id>.jpg`, 1344 × 756. Look at it enlarged, part by part.
2. **File.** Write `src/data/areas/<name>.js` with the start block from the order, a rough `layout` (image, spawn, ground, `holes: []`, `covers: []`, …) and a rough `scene` (`ground`, `rim`, `things: []`, `evening`). Then import it in `src/data/areas.js` and add it to `PAINTED`. That is all it takes to be found by the city plan, the ways, the saves and the tests.
3. **Coordinates.** `node tools/cut-town.mjs <id> --crop=0,50,25,75 --look=<folder>` saves a part of the painting, enlarged, with a grid in percent and your outlines on top. Go over the whole painting like this. The floor plan was only a wish: from here on, only the painting counts.
4. **Layout.** `ground`: generous outlines along the real edges. `holes`: the feet of solid things, not their whole height. `paths`: each way is written once, in one of the two files, and works in both directions; `here` and `there` lie at an edge or in an archway, less than 6 beside the ground, and more than 7 away from every other spot. A way to an area that does not exist yet does no harm, it is left out until that area is there. `spawn` is where Tala stands when nothing else is known. `lamps`, `fires`, `covers` and `glows` are for the flat stage without WebGL 2.
5. **Scene.** `ground` is everything that is not sky. `rim` is the front edge of the land; without a cliff in front it runs along below the painting: `[[-8, 108], [108, 108]]`. `things` are all that stand upright, from the front to the back, each with a tight outline and `base`, the height at which it touches the ground. What moves gets `sway`, `swing`, `rock`, `float`, `spin` or `flutter`. Then `waters`, `windows`, `air`, `mist`, `chimneys`, `evening` (light and shadow of this hour), `camera`.
6. **Size.** `people` in the scene file sets how large a figure is at which height of the painting. The start block has values for a painting that follows the order. They count for the painted body, about nine tenths of a figure's picture: check them against a door, not by calculation.
7. **Cut.** `node tools/cut-town.mjs <id> --look=<folder>`, about half a minute, writes `assets/towns/<id>.json` and three pictures. Look at `<id>_land.webp` and `<id>_sky.webp`: nothing may be left of a thing that was cut out, no smear, no double. `erase` and `patches` repair it. Cut again after every change of `ground`, `rim`, `things`, `waters`, `erase`, `patches` or `clouds`; a test reminds you.
8. **Look.** `node tools/look-at-town.mjs <id> <folder> bare put,30,85 wait,600 shot,a` takes pictures in the real game, and `?preview=area&id=<id>` opens the area in the browser. Put Tala in front of and behind every thing, at every way out, and at the front and back edge. Nobody may float, sink or disappear; no holes, halos or seams. `fps` as a step shows the time for a frame: 16.7 ms is the limit.
9. **People.** `people` stroll, `scene.life.workers` work, `spots` are used with E. Everybody wears a figure that nobody else in this city wears, and nobody is in the city's first painting at the same time. If nobody is free, leave the area emptier rather than doubling somebody. `figures.md` lists who is missing. A card opponent may sit in an area as well: move the whole spot with its `challengerId` over from the city, every opponent has one seat only. The city plan and the sign over the way there show 🃏 until he is beaten. The area has to be open by the time he appears.
10. **Finds.** `secrets` like `extraSecrets` in `src/data/worldData.js`: `id`, `name`, `x`, `y`, `hint`, `discoveryTitle`, `discoveryText`, `rewards`. Something to examine at two or three spots, and one or two remarks of companions in `banter`. Every id is new in the whole game and stays what it is, because saves keep it.
11. **Check.** `node --test tests/city-areas.test.mjs tests/town-cut.test.mjs tests/city-layouts.test.mjs tests/world-townsfolk.test.mjs tests/references.test.mjs tests/sprite-cast.test.mjs`, then walk through it once by hand, from the city and back.

A room behind one of the doors is a separate matter: rooms are in `src/data/interiors.js`, with a painting as `assets/interior_*.jpg`, most of them 1408 × 792. Until there is one, a door can be a `spots` entry of kind `examine`, or simply stay closed.

## What nobody has checked yet

- No painting has been made from these prompts. They are written after the existing paintings and checked for length (under 4000 characters) and for walkable plans, but the first two or three pictures will show what a generator misunderstands. Change `STYLE`, `TAIL` or `NEGATIVE` in `make-guides.mjs` then: that corrects all orders at once.
- The large outlines in the plans are simple on purpose. Trees, ships and rocks should not become as angular as they are drawn there.
- The Great Library is meant as a hall that fills the painting. The Hall of the Sky-Vault and the Drowned Chapel show how that works, but both have a window or a gap to the sky; a hall that is closed on all sides has not been tried.
