<!-- Written by docs/areas/make-guides.mjs from order.mjs and figures.mjs: change it there. -->

# Garrison Yard

Weeping Watchtower · `watchtower_yard` · number 5 of 12

- Save as `assets/areas/watchtower_yard.jpg`, 1344 × 756 pixels, JPEG quality 88 to 92, sRGB.
- Image 1, style: `assets/city_watchtower.jpg`
- Image 2, floor plan: `docs/areas/guides/watchtower_yard.png`

![Floor plan](../guides/watchtower_yard.png)

Green: ground to walk on, stays empty. White dots: places for people. Yellow square: the hidden corner. Arrows: ways out. Gray figures: a grown-up at the back and at the front. Gray-green: land one cannot walk on.

## The place

The yard behind the barracks. Three wooden towers of growing height stand in the sand: the small one, the honest one and the Big One. Every Dragoon has jumped from them, and every Dragoon exaggerates which one.

Here the soldiers are at home: breakfast, bad jokes, training to watch, and children who practice in secret.

| Mood |  |
| --- | --- |
| Hour | an hour after sunrise |
| Light | cool and clear; low sun from the left, long soft blue shadows across pale sand |
| Palette | pale sand, cool blue shadows, faded brick and gray slate; accents of Dragoon blue on banners |
| Different from the rest of the city | The outpost is an orange dusk, the terrace a violet twilight, the market a hot noon in a gorge. Only the yard is cool and pale. |

## Prompt

Paste it in one piece and attach the pictures in the order above. Without room for pictures, the prompt still works; leave out the two sentences about them.

```text
Paint one wide storybook scene, 16:9. Image 1 is the style reference: use its brush, paper, ink lines and materials (warm sandstone blocks with battlements, red canyon rock, slate roofs on dark timber, iron braziers, old carved bronze), as if the same painter had gone on to the next place, but none of its buildings, and not its hour or colors of the sky. Image 2 is only a floor plan: take over what lies where, never its flat colors, lines, arrows, letters or gray figures. Technique: traditional watercolor on visibly grained paper, dark sepia ink outlines of uneven width, heavier around silhouettes and thin inside, soft washes, loving handmade detail. View: looking down at about 30 degrees, as from a third-floor window, straight ahead, level horizon, mild perspective.
The training yard of a canyon garrison, one hour after sunrise, still empty. Three wooden jump towers rise side by side into a pale morning sky, each higher than the last. Long low barracks at the left, a sandstone wall at the back, a wide floor of raked pale sand. Tidy, cool, cheerful, with the traces of people who train hard and joke a lot.
Light: cool and clear; low sun from the left, long soft blue shadows across pale sand. Hour: an hour after sunrise.
Layout from back to front, in percent of the picture, x from the left, y from the top (never paint the numbers): high pale blue sky with a cream and pink rim at the horizon, a few small clouds (x 0–100, y 0–34); red mesas in cool morning haze, layer behind layer, thin mist in the canyon (x 28–100, y 27–52); the long low barracks of sandstone and dark timber with a slate roof, shutters open (x 0–30, y 16–70); a chest-high sandstone wall with battlements all along the back, with racks for blunted spears (x 30–100, y 42–60); the landmark: three slender jump towers of timber beside each other, each clearly higher than the last, with ladders, small platforms and a brass bell on the tallest, against the open sky (x 60–85, y 5–62); three straw practice dummies on poles (x 41–51, y 58–71); a large ring of stones set flat into the ground, lighter sand inside, completely empty (x 32–70, y 76–93).
Ground: raked pale sand on flat sandstone, wide and open.
Ways out, as wide as three people and free: at the left edge, y 88: the yard goes on past the barracks; at the lower edge, x 82: a broad stone ramp leads down and out.
Doors: the open double door of the mess hall (x 9, foot at y 68.5, 11.9 high); the door of the armory (x 25, foot at y 63, 11 high).
Low details beside the ground, never in the way: a bench under the eaves (17, 68); a rail for saddles (89, 74); a water trough (27, 90).
A hidden corner: the corner behind the tallest tower, with a small ladder made for a child (96, 65).
Scale: a grown-up would be 8 high at y 64 and 11.5 high at y 94; doors clearly higher than that, railings to the hip.
Paint these whole, each with a closed ink outline before a plain calm backdrop, touching nothing else: two long blue banners on poles, in front of the plain sky; the brass bell on the tallest tower; a wind sock on the second tower; one straw figure.
The scene is empty: no people, no animals, no writing. The ground is one large open surface, seen completely; it runs out of the picture along the lower edge. Nothing stands in the foreground, and the lower edge cuts off no railing, wall, barrel or plant. Everything that stands shows its whole foot on the ground.
```

Negative list, for generators that have a field for it (otherwise add “Avoid:” and the list to the prompt):

```text
people, faces, silhouettes, animals, birds, letters, numbers, signature, watermark, arrows, grid, flat color areas, frame, white paper border, vignette, objects in the foreground, railing across the front, objects cut off by the lower edge, low angle, bird’s-eye map, fish-eye, tilted horizon, photograph, 3D render, airbrush, neon colors, heavy black shadows, depth blur, a prison yard, spikes, gallows, blood or weapons lying around, real writing on the banners, towers of stone, an orange evening like in the style reference
```

## Composition

In percent of the painting, x from the left, y from the top. From back to front:

| What | Where | How it looks |
| --- | --- | --- |
| sky | x 0–100, y 0–34 | high pale blue sky with a cream and pink rim at the horizon, a few small clouds |
| canyon | x 28–100, y 27–52 | red mesas in cool morning haze, layer behind layer, thin mist in the canyon |
| barracks | x 0–30, y 16–70 | the long low barracks of sandstone and dark timber with a slate roof, shutters open |
| wall | x 30–100, y 42–60 | a chest-high sandstone wall with battlements all along the back, with racks for blunted spears |
| jump towers | x 60–85, y 5–62 | the landmark: three slender jump towers of timber beside each other, each clearly higher than the last, with ladders, small platforms and a brass bell on the tallest, against the open sky |
| straw figures | x 41–51, y 58–71 | three straw practice dummies on poles |
| sand ring | x 32–70, y 76–93 | a large ring of stones set flat into the ground, lighter sand inside, completely empty |

| Ways, doors, corners | Where | How it looks | In the game |
| --- | --- | --- | --- |
| at the left edge | 1.5, 88 | the yard goes on past the barracks | to `watchtower_outpost` |
| at the lower edge | 82, 98.5 | a broad stone ramp leads down and out | to `watchtower_market` |
| door | 9, 68.5; 11.9 high | the open double door of the mess hall | the mess hall, one long table |
| door | 25, 63; 11 high | the door of the armory | the armory |
| place for somebody | 17, 68 | a bench under the eaves |  |
| place for somebody | 35, 65 | at the wall, beside the spears |  |
| place for somebody | 55, 65 | between the straw figures and the first tower |  |
| place for somebody | 89, 74 | a rail for saddles |  |
| place for somebody | 27, 90 | a water trough |  |
| hidden corner | 96, 65 | the corner behind the tallest tower, with a small ladder made for a child | a secret |

- **Ground:** raked pale sand on flat sandstone; about 36 % of the picture.
- **Far away:** The red canyon in the morning haze. No river to see.
- **Water:** None, except in a small trough.
- **Size of a grown-up:** 8 % of the picture’s height with the feet at y 64, 11.5 % of the picture’s height with the feet at y 94.

## What moves

The game cuts these out and moves them. They need a clear outline all around and a plain backdrop, and must not touch each other.

| What | Field in the scene file |
| --- | --- |
| two long blue banners on poles, in front of the plain sky | `flutter` |
| the brass bell on the tallest tower | `swing` |
| a wind sock on the second tower | `flutter` |
| one straw figure | `sway` |

## Not in this picture

- a prison yard, spikes, gallows, blood or weapons lying around
- real writing on the banners; one simple wing emblem is enough
- towers of stone
- an orange evening like in the style reference

## Accept or reject

- [ ] It is 1344 × 756, or was larger in 16:9 and has been scaled down, without a border.
- [ ] Beside the reference picture it looks as if the same hand had painted it: paper grain, uneven ink lines, soft washes.
- [ ] The hour is right at first sight: an hour after sunrise.
- [ ] A gray figure 8 % high at y 64 and one 11.5 % high at y 94 fit to doors, steps and railings (lay the floor plan over the picture at half strength).
- [ ] The door at 9, 68.5 (the open double door of the mess hall) is 10.2 to 14.5 % high.
- [ ] The door at 25, 63 (the door of the armory) is 9.5 to 13.4 % high.
- [ ] About 36 % of the picture is ground to walk on (a quarter is the least), in one piece, and lighter or darker than people’s clothes in most places.
- [ ] Free way out at the left edge, y 88, wide enough for three people.
- [ ] Free way out at the lower edge, x 82, wide enough for three people.
- [ ] No person, animal, letter or number anywhere, also not small in the distance.
- [ ] Nothing is cut off by the lower edge, and nothing in front hides the ground.
- [ ] Everything under “What moves” is there, whole, with a plain backdrop behind it.
- [ ] All three towers stand completely in the picture, with sky between them.
- [ ] The sand is empty over at least half of the picture’s width.

## Start of the area file

For `src/data/areas/`, see step 4 in the [README](../README.md). Move the numbers to where things really are in the finished painting.

```js
  id: 'watchtower_yard',
  cityId: 'watchtower_outpost',
  name: 'Garrison Yard',
  subtitle: 'Mind the Landing',
  summary: 'The training yard of the Dragoons, with three towers to jump from.',
  plan: { x: 84, y: 72 },
  paths: [ // each way only once: leave out those that the other area’s file has already
    { to: 'watchtower_outpost', here: { x: 1.5, y: 88 }, there: { x: 93, y: 84 } },
    { to: 'watchtower_market', here: { x: 82, y: 98.5 }, there: { x: 50.5, y: 58.5 } },
  ],
  // in scene: people: [[64, 0.82], [94, 0.95]],
```
