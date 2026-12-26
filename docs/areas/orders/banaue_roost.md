<!-- Written by docs/areas/make-guides.mjs from order.mjs and figures.mjs: change it there. -->

# Haribon Roost

Banaue Aerie · `banaue_roost` · number 1 of 12

- Save as `assets/areas/banaue_roost.jpg`, 1344 × 756 pixels, JPEG quality 88 to 92, sRGB.
- Image 1, style: `assets/city_banaue.jpg`
- Image 2, floor plan: `docs/areas/guides/banaue_roost.png`

![Floor plan](../guides/banaue_roost.png)

Green: ground to walk on, stays empty. White dots: places for people. Yellow square: the hidden corner. Arrows: ways out. Gray figures: a grown-up at the back and at the front. Gray-green: land one cannot walk on.

## The place

The highest rock of the island. An ancient tree carries a nest as large as a cart, and falconers have come here since the first of them. Beside it stands the hut of the keeper; the poachers’ nets have become a swing.

It is the place where Tala and Haribon belong: the widest view of the game, chicks to look after, and nobody else’s noise.

| Mood |  |
| --- | --- |
| Hour | the last minutes before sunrise |
| Light | the sky is brighter than the land; soft light from the right, rose on every edge, no hard shadows |
| Palette | rose, apricot and pearl in the sky; blue-gray rock, silver-green moss, brown bark; one accent of old gold (perches, rings) |
| Different from the rest of the city | The village is a blue and green morning, the ledge a violet evening with a fire, the terraces are silver after rain. Only the roost is rose, and nearly all sky. |

## Prompt

Paste it in one piece and attach the pictures in the order above. Without room for pictures, the prompt still works; leave out the two sentences about them.

```text
Paint one wide storybook scene, 16:9. Image 1 is the style reference: use its brush, paper, ink lines and materials (thatched and red-tiled half-timbered cottages, ochre earth, flat gray fieldstones, brown cliffs with roots, brass wind-bells), as if the same painter had gone on to the next place, but none of its buildings, and not its hour or colors of the sky. Image 2 is only a floor plan: take over what lies where, never its flat colors, lines, arrows, letters or gray figures. Technique: traditional watercolor on visibly grained paper, dark sepia ink outlines of uneven width, heavier around silhouettes and thin inside, soft washes, loving handmade detail. View: looking down at about 30 degrees, as from a third-floor window, straight ahead, level horizon, mild perspective.
The highest cliff of a mountain island above the clouds, minutes before sunrise. A mighty ancient tree with an eagle’s nest as large as a cart stands on a broad rock plateau; beside it a tiny keeper’s hut. Silence, wind, enormous distance. Rose and apricot sky, blue-gray rock with silver-green moss, golden rings on the perches.
Light: the sky is brighter than the land; soft light from the right, rose on every edge, no hard shadows. Hour: the last minutes before sunrise.
Layout from back to front, in percent of the picture, x from the left, y from the top (never paint the numbers): wide dawn sky, rose and apricot, with two last pale stars and thin clouds (x 0–100, y 0–36); an endless sea of clouds far below, lit pink from underneath, a few dark peaks and small floating islands; it also shows at the right behind the cliff edge (x 0–100, y 29–100); a broad plateau of blue-gray rock that ends in a clear edge at the back and at the right (x 0–97, y 48–100); the keeper’s small round-cornered hut of fieldstone with a thick thatched roof and a brass wind-bell under the eaves (x 7–27, y 27–57); the landmark: one mighty old tree with a thick twisted trunk, few leaves and a huge nest of branches in its fork (x 42–87, y 3–63); a swing on two long ropes, made of old net, hanging from the lowest branch in front of open sky (x 46.5–51, y 34–61); three wooden perches of different height with golden rings at the cliff edge, empty (x 79–90, y 44–60).
Ground: flat pale rock with short moss and a few feathers, wide and open.
Ways out, as wide as three people and free: at the left edge, y 78: a flat stone path comes in; at the lower edge, x 50: broad worn steps cut into the rock lead down and out of the picture.
Doors: a low round-topped plank door in the hut (x 19, foot at y 58, 11.4 high).
Low details beside the ground, never in the way: a bench along the wall of the hut (31, 61); a flat boulder to sit on (22, 86).
A hidden corner: a small hollow between the roots at the back of the tree, half hidden by the trunk (76, 62).
Scale: a grown-up would be 8.5 high at y 61 and 12 high at y 92; doors clearly higher than that, railings to the hip.
Paint these whole, each with a closed ink outline before a plain calm backdrop, touching nothing else: the swing with both ropes; the brass wind-bell at the hut; three bundles of leaves at the ends of branches; one long strip of cloth on the tallest perch.
The scene is empty: no people, no animals, no writing. The ground is one large open surface, seen completely; it runs out of the picture along the lower edge. Nothing stands in the foreground, and the lower edge cuts off no railing, wall, barrel or plant. Everything that stands shows its whole foot on the ground.
```

Negative list, for generators that have a field for it (otherwise add “Avoid:” and the list to the prompt):

```text
people, faces, silhouettes, animals, birds, letters, numbers, signature, watermark, arrows, grid, flat color areas, frame, white paper border, vignette, objects in the foreground, railing across the front, objects cut off by the lower edge, low angle, bird’s-eye map, fish-eye, tilted horizon, photograph, 3D render, airbrush, neon colors, heavy black shadows, depth blur, birds and eagles, also in the nest or the sky, eggs or chicks, a dead or creepy tree, a cliff so near the lower edge that no ground is left
```

## Composition

In percent of the painting, x from the left, y from the top. From back to front:

| What | Where | How it looks |
| --- | --- | --- |
| sky | x 0–100, y 0–36 | wide dawn sky, rose and apricot, with two last pale stars and thin clouds |
| sea of clouds | x 0–100, y 29–100 | an endless sea of clouds far below, lit pink from underneath, a few dark peaks and small floating islands; it also shows at the right behind the cliff edge |
| rock | x 0–97, y 48–100 | a broad plateau of blue-gray rock that ends in a clear edge at the back and at the right |
| keeper’s hut | x 7–27, y 27–57 | the keeper’s small round-cornered hut of fieldstone with a thick thatched roof and a brass wind-bell under the eaves |
| nesting tree | x 42–87, y 3–63 | the landmark: one mighty old tree with a thick twisted trunk, few leaves and a huge nest of branches in its fork |
| swing | x 46.5–51, y 34–61 | a swing on two long ropes, made of old net, hanging from the lowest branch in front of open sky |
| perches | x 79–90, y 44–60 | three wooden perches of different height with golden rings at the cliff edge, empty |

| Ways, doors, corners | Where | How it looks | In the game |
| --- | --- | --- | --- |
| at the left edge | 1.5, 78 | a flat stone path comes in | to `banaue_terraces` |
| at the lower edge | 50, 98.5 | broad worn steps cut into the rock lead down and out of the picture | to `banaue_aerie` |
| door | 19, 58; 11.4 high | a low round-topped plank door in the hut | the keeper’s hut, with splints, scales and a basket for sick chicks |
| place for somebody | 31, 61 | a bench along the wall of the hut |  |
| place for somebody | 40, 68 | beside the swing |  |
| place for somebody | 83, 71 | in front of the perches |  |
| place for somebody | 22, 86 | a flat boulder to sit on |  |
| hidden corner | 76, 62 | a small hollow between the roots at the back of the tree, half hidden by the trunk | a secret |

- **Ground:** flat pale rock with short moss and a few feathers; about 36 % of the picture.
- **Far away:** Clouds as far as one can see, two or three small islands and dark peaks. No village.
- **Water:** None. Clouds are not water here.
- **Size of a grown-up:** 8.5 % of the picture’s height with the feet at y 61, 12 % of the picture’s height with the feet at y 92.

## What moves

The game cuts these out and moves them. They need a clear outline all around and a plain backdrop, and must not touch each other.

| What | Field in the scene file |
| --- | --- |
| the swing with both ropes | `swing` |
| the brass wind-bell at the hut | `swing` |
| three bundles of leaves at the ends of branches | `sway` |
| one long strip of cloth on the tallest perch | `flutter` |

## Not in this picture

- birds and eagles, also in the nest or the sky
- eggs or chicks
- a dead or creepy tree
- a cliff so near the lower edge that no ground is left

## Accept or reject

- [ ] It is 1344 × 756, or was larger in 16:9 and has been scaled down, without a border.
- [ ] Beside the reference picture it looks as if the same hand had painted it: paper grain, uneven ink lines, soft washes.
- [ ] The hour is right at first sight: the last minutes before sunrise.
- [ ] A gray figure 8.5 % high at y 61 and one 12 % high at y 92 fit to doors, steps and railings (lay the floor plan over the picture at half strength).
- [ ] The door at 19, 58 (a low round-topped plank door in the hut) is 9.8 to 13.9 % high.
- [ ] About 36 % of the picture is ground to walk on (a quarter is the least), in one piece, and lighter or darker than people’s clothes in most places.
- [ ] Free way out at the left edge, y 78, wide enough for three people.
- [ ] Free way out at the lower edge, x 50, wide enough for three people.
- [ ] No person, animal, letter or number anywhere, also not small in the distance.
- [ ] Nothing is cut off by the lower edge, and nothing in front hides the ground.
- [ ] Everything under “What moves” is there, whole, with a plain backdrop behind it.
- [ ] The nest is seen from the side and slightly from above, large enough that a bird as big as a grown-up fits in.
- [ ] Behind the ropes of the swing there is nothing but sky or plain cloud.

## Start of the area file

For `src/data/areas/`, see step 4 in the [README](../README.md). Move the numbers to where things really are in the finished painting.

```js
  id: 'banaue_roost',
  cityId: 'banaue_aerie',
  name: 'Haribon Roost',
  subtitle: 'Where the Wind Learns to Fly',
  summary: 'The highest cliff of Banaue, with the old nesting tree of the haribons.',
  plan: { x: 82, y: 24 },
  paths: [ // each way only once: leave out those that the other area’s file has already
    { to: 'banaue_terraces', here: { x: 1.5, y: 78 }, there: { x: 98.5, y: 45 } },
    { to: 'banaue_aerie', here: { x: 50, y: 98.5 }, there: { x: 93.5, y: 51 } },
  ],
  // in scene: people: [[61, 0.89], [92, 1]],
```
