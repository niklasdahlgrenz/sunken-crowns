<!-- Written by docs/areas/make-guides.mjs from order.mjs and figures.mjs: change it there. -->

# Star Gardens

Observatory Quarter · `observatory_gardens` · number 11 of 12

- Save as `assets/areas/observatory_gardens.jpg`, 1344 × 756 pixels, JPEG quality 88 to 92, sRGB.
- Image 1, style: `assets/city_observatory.jpg`
- Image 2, floor plan: `docs/areas/guides/observatory_gardens.png`

![Floor plan](../guides/observatory_gardens.png)

Green: ground to walk on, stays empty. White dots: places for people. Yellow square: the hidden corner. Arrows: ways out. Gray figures: a grown-up at the back and at the front. Gray-green: land one cannot walk on.

## The place

A garden laid out like a chart of the stars. White flowers open at night, a still pool shows the constellations, and in the glass house grow plants from islands that nobody finds anymore.

It is where scholars go when they have thought enough: for a walk, a letter, or a secret meeting.

| Mood |  |
| --- | --- |
| Hour | a clear midnight, bright with stars |
| Light | silver from above, soft light from the glass house and from low lamps; pale paths that shine |
| Palette | teal and blue-green, moon-white flowers and gravel, a touch of violet; pale gold in the glass house |
| Different from the rest of the city | The terrace is indigo with pink, the steps are cream and rose, the library is brown and amber. Only the gardens are green-blue and white. |

## Prompt

Paste it in one piece and attach the pictures in the order above. Without room for pictures, the prompt still works; leave out the two sentences about them.

```text
Paint one wide storybook scene, 16:9. Image 1 is the style reference: use its brush, paper, ink lines and materials (cream marble with fine carving, blue slate roofs with brass ribs, balustrades, brass armillary spheres, brass lamps), as if the same painter had gone on to the next place, but none of its buildings, and not its hour or colors of the sky. Image 2 is only a floor plan: take over what lies where, never its flat colors, lines, arrows, letters or gray figures. Technique: traditional watercolor on visibly grained paper, dark sepia ink outlines of uneven width, heavier around silhouettes and thin inside, soft washes, loving handmade detail. View: looking down at about 30 degrees, as from a third-floor window, straight ahead, level horizon, mild perspective.
A walled garden of an old observatory at a clear, star-bright midnight. White flowers glow along pale gravel paths, a round pool mirrors the stars, a high domed glass house shines softly from inside. Teal and blue-green with moon-white. Romantic, precise, magical. The night is bright: every path can be read at a glance.
Light: silver from above, soft light from the glass house and from low lamps; pale paths that shine. Hour: a clear midnight, bright with stars.
Layout from back to front, in percent of the picture, x from the left, y from the top (never paint the numbers): a deep teal-blue night sky, bright with stars and a broad soft milky way (x 0–100, y 0–32); the domes of the observatory with a few lit windows, blue and hazy (x 0–54, y 24–50); clipped hedges and slim cypresses that close the garden at the back (x 0–100, y 44–67); a small round marble pavilion with a blue slate dome and a brass star (x 4–21, y 30–61); the landmark: a high glass house with a domed roof on brass ribs, softly lit from inside, dark shapes of large leaves behind the panes (x 54–88, y 10–58); a round still pool with a low marble rim that mirrors the stars (x 16–51, y 66–79); a brass moon dial on a marble pedestal (x 59–66, y 64–76); a bed of moon-white flowers that seem to glow, knee-high (x 75–92, y 67–78).
Ground: pale, almost white gravel, the lightest thing in the picture, wide and open.
Ways out, as wide as three people and free: at the right edge, y 88: the gravel path leads out; x 36, foot at y 60.5: an open wrought-brass gate in the hedge.
Doors: a glass double door (x 71, foot at y 60, 10.9 high); the open arch of the pavilion (x 13, foot at y 63.5, 11.4 high).
Low details beside the ground, never in the way: a marble bench at the hedge (25, 63); a small flowering arbor (10, 78); a stone bench at the path (32, 86).
A hidden corner: a niche in the hedge behind the white flowers (96, 68).
Scale: a grown-up would be 8 high at y 62 and 11.5 high at y 94; doors clearly higher than that, railings to the hip.
Paint these whole, each with a closed ink outline before a plain calm backdrop, touching nothing else: the tips of two cypresses in front of the sky; the white flowers in three groups; three hanging brass lamps on tall curved stands; the panes of the glass house.
The scene is empty: no people, no animals, no writing. The ground is one large open surface, seen completely; it runs out of the picture along the lower edge. Nothing stands in the foreground, and the lower edge cuts off no railing, wall, barrel or plant. Everything that stands shows its whole foot on the ground.
```

Negative list, for generators that have a field for it (otherwise add “Avoid:” and the list to the prompt):

```text
people, faces, silhouettes, animals, birds, letters, numbers, signature, watermark, arrows, grid, flat color areas, frame, white paper border, vignette, objects in the foreground, railing across the front, objects cut off by the lower edge, low angle, bird’s-eye map, fish-eye, tilted horizon, photograph, 3D render, airbrush, neon colors, heavy black shadows, depth blur, black shadows or a dark ground, a maze of narrow paths, colorful flowers, statues of people
```

## Composition

In percent of the painting, x from the left, y from the top. From back to front:

| What | Where | How it looks |
| --- | --- | --- |
| sky | x 0–100, y 0–32 | a deep teal-blue night sky, bright with stars and a broad soft milky way |
| citadel | x 0–54, y 24–50 | the domes of the observatory with a few lit windows, blue and hazy |
| hedges | x 0–100, y 44–67 | clipped hedges and slim cypresses that close the garden at the back |
| pavilion | x 4–21, y 30–61 | a small round marble pavilion with a blue slate dome and a brass star |
| glass house | x 54–88, y 10–58 | the landmark: a high glass house with a domed roof on brass ribs, softly lit from inside, dark shapes of large leaves behind the panes |
| pool | x 16–51, y 66–79 | a round still pool with a low marble rim that mirrors the stars |
| moon dial | x 59–66, y 64–76 | a brass moon dial on a marble pedestal |
| white flowers | x 75–92, y 67–78 | a bed of moon-white flowers that seem to glow, knee-high |

| Ways, doors, corners | Where | How it looks | In the game |
| --- | --- | --- | --- |
| at the right edge | 98.5, 88 | the gravel path leads out | to `observatory_steps` |
| inside the picture | 36, 60.5 | an open wrought-brass gate in the hedge | to `observatory_library` |
| door | 71, 60; 10.9 high | a glass double door | the glass house |
| door | 13, 63.5; 11.4 high | the open arch of the pavilion | the pavilion |
| place for somebody | 25, 63 | a marble bench at the hedge |  |
| place for somebody | 49, 63.5 | beside the gate |  |
| place for somebody | 84, 64 | at the wall of the glass house |  |
| place for somebody | 55, 82 | near the pool |  |
| place for somebody | 10, 78 | a small flowering arbor |  |
| place for somebody | 32, 86 | a stone bench at the path |  |
| hidden corner | 96, 68 | a niche in the hedge behind the white flowers | a secret |

- **Ground:** pale, almost white gravel, the lightest thing in the picture; about 33 % of the picture.
- **Far away:** The domes of the observatory at the left, a sky full of stars. No moon.
- **Water:** The round pool, flat as glass.
- **Size of a grown-up:** 8 % of the picture’s height with the feet at y 62, 11.5 % of the picture’s height with the feet at y 94.

## What moves

The game cuts these out and moves them. They need a clear outline all around and a plain backdrop, and must not touch each other.

| What | Field in the scene file |
| --- | --- |
| the tips of two cypresses in front of the sky | `sway` |
| the white flowers in three groups | `sway, glow` |
| three hanging brass lamps on tall curved stands | `swing, glow` |
| the panes of the glass house | `windows` |

## Not in this picture

- black shadows or a dark ground
- a maze of narrow paths
- colorful flowers
- statues of people

## Accept or reject

- [ ] It is 1344 × 756, or was larger in 16:9 and has been scaled down, without a border.
- [ ] Beside the reference picture it looks as if the same hand had painted it: paper grain, uneven ink lines, soft washes.
- [ ] The hour is right at first sight: a clear midnight, bright with stars.
- [ ] A gray figure 8 % high at y 62 and one 11.5 % high at y 94 fit to doors, steps and railings (lay the floor plan over the picture at half strength).
- [ ] The door at 71, 60 (a glass double door) is 9.3 to 13.2 % high.
- [ ] The door at 13, 63.5 (the open arch of the pavilion) is 9.8 to 13.9 % high.
- [ ] About 33 % of the picture is ground to walk on (a quarter is the least), in one piece, and lighter or darker than people’s clothes in most places.
- [ ] Free way out at the right edge, y 88, wide enough for three people.
- [ ] Free way out x 36, foot at y 60.5, wide enough for three people.
- [ ] No person, animal, letter or number anywhere, also not small in the distance.
- [ ] Nothing is cut off by the lower edge, and nothing in front hides the ground.
- [ ] Everything under “What moves” is there, whole, with a plain backdrop behind it.
- [ ] Turn the picture into grays: the paths are still the lightest large area.
- [ ] Between pool and flower bed there is room for five people side by side.

## Start of the area file

For `src/data/areas/`, see step 4 in the [README](../README.md). Move the numbers to where things really are in the finished painting.

```js
  id: 'observatory_gardens',
  cityId: 'observatory_quarter',
  name: 'Star Gardens',
  subtitle: 'Flowers That Open at Midnight',
  summary: 'White flowers, a round pool and a glass house, planted after the map of the sky.',
  plan: { x: 88, y: 64 },
  paths: [ // each way only once: leave out those that the other area’s file has already
    { to: 'observatory_steps', here: { x: 98.5, y: 88 }, there: [50, 50] }, // set `there`: a free spot at an edge or arch of Citadel Steps
    { to: 'observatory_library', here: { x: 36, y: 60.5 }, there: { x: 1.5, y: 88 } },
  ],
  // in scene: people: [[62, 0.83], [94, 0.95]],
```
