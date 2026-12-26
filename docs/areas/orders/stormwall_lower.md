<!-- Written by docs/areas/make-guides.mjs from order.mjs and figures.mjs: change it there. -->

# Lower Town

Stormwall Bastion · `stormwall_lower` · number 6 of 12

- Save as `assets/areas/stormwall_lower.jpg`, 1344 × 756 pixels, JPEG quality 88 to 92, sRGB.
- Image 1, style: `assets/city_stormwall.jpg`
- Image 2, floor plan: `docs/areas/guides/stormwall_lower.png`

![Floor plan](../guides/stormwall_lower.png)

Green: ground to walk on, stays empty. White dots: places for people. Yellow square: the hidden corner. Arrows: ways out. Gray figures: a grown-up at the back and at the front. Gray-green: land one cannot walk on.

## The place

The quarter at the foot of the wall, where the wind does not reach. Families, washing lines and workshops, and in the middle the Kettle: a public kitchen under half a worn-out turbine wheel.

After all the thunder above, here is the home that the wall protects: soup, children, neighbors who know everything.

| Mood |  |
| --- | --- |
| Hour | late afternoon, the rain has just stopped |
| Light | a band of lemon-yellow light comes in from the right under dark clouds; warm windows; calm air |
| Palette | slate blue and warm gray stone, lemon light, copper and brick; colorful washing as accents |
| Different from the rest of the city | The square is violet and gold under lightning, the turbine works copper with cyan sparks, the causeway an eclipse. Only the lower town is small, sheltered and friendly. |

## Prompt

Paste it in one piece and attach the pictures in the order above. Without room for pictures, the prompt still works; leave out the two sentences about them.

```text
Paint one wide storybook scene, 16:9. Image 1 is the style reference: use its brush, paper, ink lines and materials (warm gray fortress stone, riveted brass and copper, timber houses with small panes, fire baskets, blue banners with gold), as if the same painter had gone on to the next place, but none of its buildings, and not its hour or colors of the sky. Image 2 is only a floor plan: take over what lies where, never its flat colors, lines, arrows, letters or gray figures. Technique: traditional watercolor on visibly grained paper, dark sepia ink outlines of uneven width, heavier around silhouettes and thin inside, soft washes, loving handmade detail. View: looking down at about 30 degrees, as from a third-floor window, straight ahead, level horizon, mild perspective.
A small sheltered quarter at the foot of a gigantic fortress wall, late afternoon, just after the rain. Crooked friendly houses with lit windows, washing across the lane, and in the middle a public kitchen under half an old brass turbine wheel with a huge copper kettle. Yellow light breaks in under dark clouds. Cozy, neighborly, safe.
Light: a band of lemon-yellow light comes in from the right under dark clouds; warm windows; calm air. Hour: late afternoon, the rain has just stopped.
Layout from back to front, in percent of the picture, x from the left, y from the top (never paint the numbers): a slate-blue bank of clouds, torn open low at the right, lemon-yellow behind it (x 22–80, y 0–20); the foot of the enormous fortress wall with closed arches and buttresses, paler and hazier than the houses in front of it (x 18–82, y 9–60); a crooked row of small timber and stone houses with lit windows of little panes and flower boxes (x 0–28, y 3–75); more small houses, a cobbler’s workshop on the ground floor, a stack of chimneys (x 75–100, y 3–75); the landmark: an open public kitchen under one half of a huge old brass turbine wheel that serves as its roof, below it a round copper kettle as large as a cart over a low brick hearth (x 38–64, y 16–58); a cast-iron hand pump with a stone basin (x 69–75, y 67–81).
Ground: worn gray-brown cobblestones with a few thin puddles that lie flat, wide and open.
Ways out, as wide as three people and free: at the right edge, y 91: the lane goes on, rising a little; x 33.5, foot at y 60.5: a steep stone stair in an arch of the wall, between the left houses and the kitchen.
Doors: a green door with a step (x 9, foot at y 73, 13.1 high); the split door of the cobbler (x 89, foot at y 70.5, 12.7 high).
Low details beside the ground, never in the way: a bench between two doors (18, 71); a long table with stools (22, 90).
A hidden corner: a gap between the kitchen and the right houses, half hidden behind rain barrels (67.5, 62.5).
Scale: a grown-up would be 8.5 high at y 65 and 11.5 high at y 94; doors clearly higher than that, railings to the hip.
Paint these whole, each with a closed ink outline before a plain calm backdrop, touching nothing else: two washing lines with shirts and cloths, high up across the lane in front of the plain wall; a copper lantern on a bracket; the embers under the kettle; a small tin weathercock on the right roof, in front of the sky.
The scene is empty: no people, no animals, no writing. The ground is one large open surface, seen completely; it runs out of the picture along the lower edge. Nothing stands in the foreground, and the lower edge cuts off no railing, wall, barrel or plant. Everything that stands shows its whole foot on the ground.
```

Negative list, for generators that have a field for it (otherwise add “Avoid:” and the list to the prompt):

```text
people, faces, silhouettes, animals, birds, letters, numbers, signature, watermark, arrows, grid, flat color areas, frame, white paper border, vignette, objects in the foreground, railing across the front, objects cut off by the lower edge, low angle, bird’s-eye map, fish-eye, tilted horizon, photograph, 3D render, airbrush, neon colors, heavy black shadows, depth blur, a slum, dirt, poverty as decoration, lightning and storm, a mirror-wet street that doubles everything, gears without a purpose
```

## Composition

In percent of the painting, x from the left, y from the top. From back to front:

| What | Where | How it looks |
| --- | --- | --- |
| sky | x 22–80, y 0–20 | a slate-blue bank of clouds, torn open low at the right, lemon-yellow behind it |
| great wall | x 18–82, y 9–60 | the foot of the enormous fortress wall with closed arches and buttresses, paler and hazier than the houses in front of it |
| left houses | x 0–28, y 3–75 | a crooked row of small timber and stone houses with lit windows of little panes and flower boxes |
| right houses | x 75–100, y 3–75 | more small houses, a cobbler’s workshop on the ground floor, a stack of chimneys |
| the kettle | x 38–64, y 16–58 | the landmark: an open public kitchen under one half of a huge old brass turbine wheel that serves as its roof, below it a round copper kettle as large as a cart over a low brick hearth |
| pump | x 69–75, y 67–81 | a cast-iron hand pump with a stone basin |

| Ways, doors, corners | Where | How it looks | In the game |
| --- | --- | --- | --- |
| at the right edge | 98.5, 91 | the lane goes on, rising a little | to `stormwall_bastion` |
| inside the picture | 33.5, 60.5 | a steep stone stair in an arch of the wall, between the left houses and the kitchen | to `stormwall_turbines` |
| door | 9, 73; 13.1 high | a green door with a step | a family’s kitchen |
| door | 89, 70.5; 12.7 high | the split door of the cobbler | the cobbler’s workshop |
| place for somebody | 18, 71 | a bench between two doors |  |
| place for somebody | 45, 64 | at the counter of the kitchen |  |
| place for somebody | 57, 65 | at the hearth |  |
| place for somebody | 80, 69 | under a balcony |  |
| place for somebody | 22, 90 | a long table with stools |  |
| hidden corner | 67.5, 62.5 | a gap between the kitchen and the right houses, half hidden behind rain barrels | a secret |

- **Ground:** worn gray-brown cobblestones with a few thin puddles that lie flat; about 34 % of the picture.
- **Far away:** The wall fills the background. Above it one sees a strip of sky, and nothing else.
- **Water:** None that one could fall into; only thin puddles.
- **Size of a grown-up:** 8.5 % of the picture’s height with the feet at y 65, 11.5 % of the picture’s height with the feet at y 94.

## What moves

The game cuts these out and moves them. They need a clear outline all around and a plain backdrop, and must not touch each other.

| What | Field in the scene file |
| --- | --- |
| two washing lines with shirts and cloths, high up across the lane in front of the plain wall | `flutter` |
| a copper lantern on a bracket | `swing, glow` |
| the embers under the kettle | `glow` |
| a small tin weathercock on the right roof, in front of the sky | `spin` |

## Not in this picture

- a slum, dirt, poverty as decoration
- lightning and storm
- a mirror-wet street that doubles everything
- gears without a purpose

## Accept or reject

- [ ] It is 1344 × 756, or was larger in 16:9 and has been scaled down, without a border.
- [ ] Beside the reference picture it looks as if the same hand had painted it: paper grain, uneven ink lines, soft washes.
- [ ] The hour is right at first sight: late afternoon, the rain has just stopped.
- [ ] A gray figure 8.5 % high at y 65 and one 11.5 % high at y 94 fit to doors, steps and railings (lay the floor plan over the picture at half strength).
- [ ] The door at 9, 73 (a green door with a step) is 11.2 to 15.9 % high.
- [ ] The door at 89, 70.5 (the split door of the cobbler) is 10.9 to 15.4 % high.
- [ ] About 34 % of the picture is ground to walk on (a quarter is the least), in one piece, and lighter or darker than people’s clothes in most places.
- [ ] Free way out at the right edge, y 91, wide enough for three people.
- [ ] Free way out x 33.5, foot at y 60.5, wide enough for three people.
- [ ] No person, animal, letter or number anywhere, also not small in the distance.
- [ ] Nothing is cut off by the lower edge, and nothing in front hides the ground.
- [ ] Everything under “What moves” is there, whole, with a plain backdrop behind it.
- [ ] The wall is so high that the houses look like toys in front of it, and paler than they are.
- [ ] The lane opens into a real square in front of the kitchen.

## Start of the area file

For `src/data/areas/`, see step 4 in the [README](../README.md). Move the numbers to where things really are in the finished painting.

```js
  id: 'stormwall_lower',
  cityId: 'stormwall_bastion',
  name: 'Lower Town',
  subtitle: 'Out of the Wind',
  summary: 'Narrow lanes under the great wall, with the warmest kettle of the bastion.',
  plan: { x: 20, y: 82 },
  paths: [ // each way only once: leave out those that the other area’s file has already
    { to: 'stormwall_bastion', here: { x: 98.5, y: 91 }, there: { x: 4, y: 93 } },
    { to: 'stormwall_turbines', here: { x: 33.5, y: 60.5 }, there: { x: 76, y: 98.5 } },
  ],
  // in scene: people: [[65, 0.86], [94, 0.95]],
```
