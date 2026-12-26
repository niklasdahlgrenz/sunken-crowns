<!-- Written by docs/areas/make-guides.mjs from order.mjs and figures.mjs: change it there. -->

# Lighthouse Hill

Port Solis · `solis_lighthouse` · number 9 of 12

- Save as `assets/areas/solis_lighthouse.jpg`, 1344 × 756 pixels, JPEG quality 88 to 92, sRGB.
- Image 1, style: `assets/city_solis.jpg`
- Image 2, floor plan: `docs/areas/guides/solis_lighthouse.png`
- Image 3, only for the landmark: `assets/cards/card_harbor_lighthouse.jpg`

![Floor plan](../guides/solis_lighthouse.png)

Green: ground to walk on, stays empty. White dots: places for people. Yellow square: the hidden corner. Arrows: ways out. Gray figures: a grown-up at the back and at the front. Gray-green: land one cannot walk on.

## The place

A white headland at the end of the mole. The lighthouse from the Triad card stands here, with its stair around the outside, beside the keeper’s cottage and a mast for signal flags.

From here one sees every ship of the archipelago come and go. It is the best place for waiting, and for not waiting any longer.

| Mood |  |
| --- | --- |
| Hour | noon, a fresh wind |
| Light | bright sun from the upper left, crisp short shadows, everything shines |
| Palette | chalk white, cobalt blue, sea-grass green; accents of poppy red and brass |
| Different from the rest of the city | The market is golden evening, the docks a pale morning, the quarter blue with lanterns. Only the hill is white, green and blue in full sun. |

## Prompt

Paste it in one piece and attach the pictures in the order above. Without room for pictures, the prompt still works; leave out the two sentences about them.

```text
Paint one wide storybook scene, 16:9. Image 1 is the style reference: use its brush, paper, ink lines and materials (cream cobblestones, timbered houses with red tiles, blue and gold ornaments, striped awnings, honey-colored harbor stone, rope and dark wood), as if the same painter had gone on to the next place, but none of its buildings, and not its hour or colors of the sky. Image 2 is only a floor plan: take over what lies where, never its flat colors, lines, arrows, letters or gray figures. Technique: traditional watercolor on visibly grained paper, dark sepia ink outlines of uneven width, heavier around silhouettes and thin inside, soft washes, loving handmade detail. View: looking down at about 30 degrees, as from a third-floor window, straight ahead, level horizon, mild perspective.
A windy white chalk headland above a sea of clouds at noon. A tall white lighthouse with an outside winding stair and a brass lamp house, beside it a small whitewashed cottage with a red roof and a mast with signal flags. Green sea grass, red poppies, cobalt sky with big clouds. Fresh, free, full of light.
Light: bright sun from the upper left, crisp short shadows, everything shines. Hour: noon, a fresh wind.
Layout from back to front, in percent of the picture, x from the left, y from the top (never paint the numbers): cobalt sky with big white fair-weather clouds (x 0–100, y 0–40); the bright sea of clouds with three tiny sailing airships; small at the left the roofs of the harbor town (x 0–100, y 34–100); a white chalk headland with sea grass and red poppies, ending in a clear edge at the back and at the right (x 0–99, y 53–100); the keeper’s low whitewashed cottage with a red tiled roof and blue shutters (x 37–57, y 36–63); the landmark: a tall white stone lighthouse with a stair winding around the outside and a brass lamp house on top, completely in the picture (x 62–80, y 4–64); a white signal mast with a yard and ropes (x 21–29, y 30–71); an old rowboat turned upside down, nets drying on it (x 79–91, y 70–80).
Ground: short dry grass and a broad path of white gravel, wide and open.
Ways out, as wide as three people and free: at the left edge, y 91: the white path comes up from the harbor.
Doors: the arched blue door of the tower (x 71, foot at y 64.5, 11 high); the cottage door, painted red (x 47, foot at y 64, 10.9 high).
Low details beside the ground, never in the way: a bench between cottage and tower (58, 67); a brass telescope on a stand (87, 67); a low wall of white stones (56, 82); a milestone at the path (18, 84).
A hidden corner: the hidden side of the rowboat, close to the cliff edge (92, 82.5).
Scale: a grown-up would be 8 high at y 66 and 11 high at y 94; doors clearly higher than that, railings to the hip.
Paint these whole, each with a closed ink outline before a plain calm backdrop, touching nothing else: four colored signal flags on the mast, in front of the plain sky; the lamp behind the glass of the lamp house; a copper weather vane on the cottage; three groups of tall grass with poppies.
The scene is empty: no people, no animals, no writing. The ground is one large open surface, seen completely; it runs out of the picture along the lower edge. Nothing stands in the foreground, and the lower edge cuts off no railing, wall, barrel or plant. Everything that stands shows its whole foot on the ground.
```

Negative list, for generators that have a field for it (otherwise add “Avoid:” and the list to the prompt):

```text
people, faces, silhouettes, animals, birds, letters, numbers, signature, watermark, arrows, grid, flat color areas, frame, white paper border, vignette, objects in the foreground, railing across the front, objects cut off by the lower edge, low angle, bird’s-eye map, fish-eye, tilted horizon, photograph, 3D render, airbrush, neon colors, heavy black shadows, depth blur, a red-striped modern lighthouse, waves or a beach, a tower cut off at the top, gulls
```

## Composition

In percent of the painting, x from the left, y from the top. From back to front:

| What | Where | How it looks |
| --- | --- | --- |
| sky | x 0–100, y 0–40 | cobalt sky with big white fair-weather clouds |
| sea of clouds | x 0–100, y 34–100 | the bright sea of clouds with three tiny sailing airships; small at the left the roofs of the harbor town |
| headland | x 0–99, y 53–100 | a white chalk headland with sea grass and red poppies, ending in a clear edge at the back and at the right |
| keeper’s cottage | x 37–57, y 36–63 | the keeper’s low whitewashed cottage with a red tiled roof and blue shutters |
| lighthouse | x 62–80, y 4–64 | the landmark: a tall white stone lighthouse with a stair winding around the outside and a brass lamp house on top, completely in the picture |
| signal mast | x 21–29, y 30–71 | a white signal mast with a yard and ropes |
| rowboat | x 79–91, y 70–80 | an old rowboat turned upside down, nets drying on it |

| Ways, doors, corners | Where | How it looks | In the game |
| --- | --- | --- | --- |
| at the left edge | 1.5, 91 | the white path comes up from the harbor | to `solis_docks` |
| door | 71, 64.5; 11 high | the arched blue door of the tower | the lamp room at the top of the tower |
| door | 47, 64; 10.9 high | the cottage door, painted red | the keeper’s kitchen, with sixty years of logbooks |
| place for somebody | 58, 67 | a bench between cottage and tower |  |
| place for somebody | 33, 71 | at the mast |  |
| place for somebody | 87, 67 | a brass telescope on a stand |  |
| place for somebody | 56, 82 | a low wall of white stones |  |
| place for somebody | 18, 84 | a milestone at the path |  |
| hidden corner | 92, 82.5 | the hidden side of the rowboat, close to the cliff edge | a secret |

- **Ground:** short dry grass and a broad path of white gravel; about 28 % of the picture.
- **Far away:** Clouds, three small airships, the harbor roofs at the left.
- **Water:** None. The sea is made of clouds.
- **Size of a grown-up:** 8 % of the picture’s height with the feet at y 66, 11 % of the picture’s height with the feet at y 94.

## What moves

The game cuts these out and moves them. They need a clear outline all around and a plain backdrop, and must not touch each other.

| What | Field in the scene file |
| --- | --- |
| four colored signal flags on the mast, in front of the plain sky | `flutter` |
| the lamp behind the glass of the lamp house | `glow` |
| a copper weather vane on the cottage | `spin` |
| three groups of tall grass with poppies | `sway, fine` |

## Not in this picture

- a red-striped modern lighthouse
- waves or a beach; the sea is made of clouds
- a tower cut off at the top
- gulls

## Accept or reject

- [ ] It is 1344 × 756, or was larger in 16:9 and has been scaled down, without a border.
- [ ] Beside the reference picture it looks as if the same hand had painted it: paper grain, uneven ink lines, soft washes.
- [ ] The hour is right at first sight: noon, a fresh wind.
- [ ] A gray figure 8 % high at y 66 and one 11 % high at y 94 fit to doors, steps and railings (lay the floor plan over the picture at half strength).
- [ ] The door at 71, 64.5 (the arched blue door of the tower) is 9.4 to 13.3 % high.
- [ ] The door at 47, 64 (the cottage door, painted red) is 9.3 to 13.2 % high.
- [ ] About 28 % of the picture is ground to walk on (a quarter is the least), in one piece, and lighter or darker than people’s clothes in most places.
- [ ] Free way out at the left edge, y 91, wide enough for three people.
- [ ] No person, animal, letter or number anywhere, also not small in the distance.
- [ ] Nothing is cut off by the lower edge, and nothing in front hides the ground.
- [ ] Everything under “What moves” is there, whole, with a plain backdrop behind it.
- [ ] The tower resembles the one on assets/cards/card_harbor_lighthouse.jpg, in white and with daylight.
- [ ] From the left edge a broad, clear way leads to both doors.

## Start of the area file

For `src/data/areas/`, see step 4 in the [README](../README.md). Move the numbers to where things really are in the finished painting.

```js
  id: 'solis_lighthouse',
  cityId: 'port_solis',
  name: 'Lighthouse Hill',
  subtitle: 'The Last Lamp before the Clouds',
  summary: 'A windy headland with the light that brings every ship home.',
  plan: { x: 86, y: 40 },
  paths: [ // each way only once: leave out those that the other area’s file has already
    { to: 'solis_docks', here: { x: 1.5, y: 91 }, there: [50, 50] }, // set `there`: a free spot at an edge or arch of Airship Docks
  ],
  // in scene: people: [[66, 0.81], [94, 0.9]],
```
