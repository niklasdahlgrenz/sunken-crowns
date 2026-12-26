<!-- Written by docs/areas/make-guides.mjs from order.mjs and figures.mjs: change it there. -->

# Old Undercity

Port Solis · `solis_undercity` · number 12 of 12

- Save as `assets/areas/solis_undercity.jpg`, 1344 × 756 pixels, JPEG quality 88 to 92, sRGB.
- Image 1, style: `assets/city_solis.jpg`
- Image 2, floor plan: `docs/areas/guides/solis_undercity.png`

![Floor plan](../guides/solis_undercity.png)

Green: ground to walk on, stays empty. White dots: places for people. Yellow square: the hidden corner. Arrows: ways out. Gray figures: a grown-up at the back and at the front. Gray-green: land one cannot walk on.

## The place

The cistern on which the harbor was built. Smugglers, night porters and card players share it peacefully. Their hall is an old ship, turned upside down and given windows and a door.

Everything that is not for sale above is for sale here: rumors, rare cards, and a hot meal without questions.

| Mood |  |
| --- | --- |
| Hour | day; two shafts of sunlight fall through gratings |
| Light | warm lamps in every arch, pale sunbeams from above, light thrown up by the water; clearly lit |
| Palette | honey-colored sandstone, amber and turquoise; brown shadows, never black |
| Different from the rest of the city | All other parts of the harbor lie under the open sky. Only the undercity has a roof, and light that comes from the water. |

## Prompt

Paste it in one piece and attach the pictures in the order above. Without room for pictures, the prompt still works; leave out the two sentences about them.

```text
Paint one wide storybook scene, 16:9. Image 1 is the style reference: use its brush, paper, ink lines and materials (cream cobblestones, timbered houses with red tiles, blue and gold ornaments, striped awnings, honey-colored harbor stone, rope and dark wood), as if the same painter had gone on to the next place, but none of its buildings, and not its hour or colors of the sky. Image 2 is only a floor plan: take over what lies where, never its flat colors, lines, arrows, letters or gray figures. Technique: traditional watercolor on visibly grained paper, dark sepia ink outlines of uneven width, heavier around silhouettes and thin inside, soft washes, loving handmade detail. View: looking down at about 30 degrees, as from a third-floor window, straight ahead, level horizon, mild perspective.
A vast old cistern under a harbor town, warm and surprisingly beautiful. Round arches of honey-colored stone, a lamp in each; sunbeams fall through gratings into a clear turquoise basin. In the middle an old wooden ship lies upside down and has become a house with lit portholes, a door and a chimney. A friendly secret place, not a sewer.
Light: warm lamps in every arch, pale sunbeams from above, light thrown up by the water; clearly lit. Hour: day; two shafts of sunlight fall through gratings.
Layout from back to front, in percent of the picture, x from the left, y from the top (never paint the numbers): round vaults of honey-colored brick, seen only as a strip (x 0–100, y 0–22); rows of round arches on thick pillars with a lamp in every arch; behind them more halls in warm haze (x 0–100, y 20–62); a broad pale sunbeam from a grating, falling on the water (x 10–30, y 0–68); a clear turquoise basin with a stone rim, light ripples on its floor (x 0–40, y 55–77); the landmark: an old wooden ship turned upside down and used as a house, with a keel as its roof ridge, lit portholes and a small chimney (x 46–89, y 19–62); one free-standing thick pillar (x 40–44.5, y 20–63).
Ground: large light sandstone slabs, dry, wide and open.
Ways out, as wide as three people and free: at the left edge, y 90: the walkway goes on under a low arch, daylight at its end; at the right edge, y 82: a broad stair begins and leads up and out.
Doors: the round-topped door in the ship’s side (x 66, foot at y 63.5, 11.5 high); an iron-bound door in the back wall (x 94, foot at y 63, 11.5 high).
Low details beside the ground, never in the way: a row of barrels along the ship (52, 68); a small stack of chests (92, 72); a round mooring stone (40, 84).
A hidden corner: the shaded side of the free-standing pillar, with a loose stone (43.5, 67).
Scale: a grown-up would be 8.5 high at y 66 and 11.5 high at y 94; doors clearly higher than that, railings to the hip.
Paint these whole, each with a closed ink outline before a plain calm backdrop, touching nothing else: five lamps hanging free in front of plain wall; a small moored barge in the basin; a hanging sign with a fish instead of letters at the ship hall.
The scene is empty: no people, no animals, no writing. The ground is one large open surface, seen completely; it runs out of the picture along the lower edge. Nothing stands in the foreground, and the lower edge cuts off no railing, wall, barrel or plant. Everything that stands shows its whole foot on the ground.
```

Negative list, for generators that have a field for it (otherwise add “Avoid:” and the list to the prompt):

```text
people, faces, silhouettes, animals, birds, letters, numbers, signature, watermark, arrows, grid, flat color areas, frame, white paper border, vignette, objects in the foreground, railing across the front, objects cut off by the lower edge, low angle, bird’s-eye map, fish-eye, tilted horizon, photograph, 3D render, airbrush, neon colors, heavy black shadows, depth blur, a sewer, slime, rats, bones, a dungeon, black corners, an evil atmosphere, pillars in the foreground
```

## Composition

In percent of the painting, x from the left, y from the top. From back to front:

| What | Where | How it looks |
| --- | --- | --- |
| vaults | x 0–100, y 0–22 | round vaults of honey-colored brick, seen only as a strip |
| arcades | x 0–100, y 20–62 | rows of round arches on thick pillars with a lamp in every arch; behind them more halls in warm haze |
| sunbeam | x 10–30, y 0–68 | a broad pale sunbeam from a grating, falling on the water |
| basin | x 0–40, y 55–77 | a clear turquoise basin with a stone rim, light ripples on its floor |
| the ship hall | x 46–89, y 19–62 | the landmark: an old wooden ship turned upside down and used as a house, with a keel as its roof ridge, lit portholes and a small chimney |
| pillar | x 40–44.5, y 20–63 | one free-standing thick pillar |

| Ways, doors, corners | Where | How it looks | In the game |
| --- | --- | --- | --- |
| at the left edge | 1.5, 90 | the walkway goes on under a low arch, daylight at its end | to `solis_docks` |
| at the right edge | 98.5, 82 | a broad stair begins and leads up and out | to `solis_lantern` |
| door | 66, 63.5; 11.5 high | the round-topped door in the ship’s side | the ship hall, a tavern with card tables |
| door | 94, 63; 11.5 high | an iron-bound door in the back wall | the archive of the harbor guild, which officially does not exist |
| place for somebody | 52, 68 | a row of barrels along the ship |  |
| place for somebody | 80, 67 | under the portholes |  |
| place for somebody | 24, 81 | at the rim of the basin |  |
| place for somebody | 92, 72 | a small stack of chests |  |
| place for somebody | 40, 84 | a round mooring stone |  |
| hidden corner | 43.5, 67 | the shaded side of the free-standing pillar, with a loose stone | a secret |

- **Ground:** large light sandstone slabs, dry; about 31 % of the picture.
- **Far away:** More arches in a warm haze. No sky, only two bright gratings.
- **Water:** The basin at the left, clear and shallow.
- **Size of a grown-up:** 8.5 % of the picture’s height with the feet at y 66, 11.5 % of the picture’s height with the feet at y 94.

## What moves

The game cuts these out and moves them. They need a clear outline all around and a plain backdrop, and must not touch each other.

| What | Field in the scene file |
| --- | --- |
| five lamps hanging free in front of plain wall | `swing, glow` |
| a small moored barge in the basin | `rock` |
| a hanging sign with a fish instead of letters at the ship hall | `swing` |

## Not in this picture

- a sewer, slime, rats, bones, a dungeon
- black corners
- an evil atmosphere
- pillars in the foreground

## Accept or reject

- [ ] It is 1344 × 756, or was larger in 16:9 and has been scaled down, without a border.
- [ ] Beside the reference picture it looks as if the same hand had painted it: paper grain, uneven ink lines, soft washes.
- [ ] The hour is right at first sight: day; two shafts of sunlight fall through gratings.
- [ ] A gray figure 8.5 % high at y 66 and one 11.5 % high at y 94 fit to doors, steps and railings (lay the floor plan over the picture at half strength).
- [ ] The door at 66, 63.5 (the round-topped door in the ship’s side) is 9.9 to 14 % high.
- [ ] The door at 94, 63 (an iron-bound door in the back wall) is 9.8 to 13.9 % high.
- [ ] About 31 % of the picture is ground to walk on (a quarter is the least), in one piece, and lighter or darker than people’s clothes in most places.
- [ ] Free way out at the left edge, y 90, wide enough for three people.
- [ ] Free way out at the right edge, y 82, wide enough for three people.
- [ ] No person, animal, letter or number anywhere, also not small in the distance.
- [ ] Nothing is cut off by the lower edge, and nothing in front hides the ground.
- [ ] Everything under “What moves” is there, whole, with a plain backdrop behind it.
- [ ] One recognizes the ship at first sight, with keel, planks and portholes.
- [ ] Nowhere is the picture so dark that a figure in dark clothes disappears.

## Start of the area file

For `src/data/areas/`, see step 4 in the [README](../README.md). Move the numbers to where things really are in the finished painting.

```js
  id: 'solis_undercity',
  cityId: 'port_solis',
  name: 'Old Undercity',
  subtitle: 'What the Harbor Forgot',
  summary: 'Vaults under the harbor, with a ship that never sailed again.',
  plan: { x: 50, y: 90 },
  paths: [ // each way only once: leave out those that the other area’s file has already
    { to: 'solis_docks', here: { x: 1.5, y: 90 }, there: [50, 50] }, // set `there`: a free spot at an edge or arch of Airship Docks
    { to: 'solis_lantern', here: { x: 98.5, y: 82 }, there: { x: 83, y: 63.5 } },
  ],
  // in scene: people: [[66, 0.86], [94, 0.95]],
```
