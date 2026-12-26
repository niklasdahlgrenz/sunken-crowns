<!-- Written by docs/areas/make-guides.mjs from order.mjs and figures.mjs: change it there. -->

# Lantern Fen

Mist-Hollow Shrine · `mist_fen` · number 3 of 12

- Save as `assets/areas/mist_fen.jpg`, 1344 × 756 pixels, JPEG quality 88 to 92, sRGB.
- Image 1, style: `assets/city_mist_hollow.jpg`
- Image 2, floor plan: `docs/areas/guides/mist_fen.png`

![Floor plan](../guides/mist_fen.png)

Green: ground to walk on, stays empty. White dots: places for people. Yellow square: the hidden corner. Arrows: ways out. Gray figures: a grown-up at the back and at the front. Gray-green: land one cannot walk on.

## The place

A shallow marsh at the foot of the shrine. Pilgrims set lanterns on the water, one for everybody who is missed, and an old willow is hung with those that came back. A ferryman lives above the reeds.

It is the gentlest place of the game, made for stories about people who are gone, and for walking slowly.

| Mood |  |
| --- | --- |
| Hour | dusk, the sun is gone, the sky still glows |
| Light | soft and even from above; warm dots of light on the water; no hard shadow anywhere |
| Palette | lilac, mauve and dusty blue; pale planks and silver-green turf; amber lanterns as the only warm color |
| Different from the rest of the city | The shrine is an aqua and peach dawn, the sanctum silver moonlight, the chapel green-gold sunbeams. Only the fen is violet with amber. |

## Prompt

Paste it in one piece and attach the pictures in the order above. Without room for pictures, the prompt still works; leave out the two sentences about them.

```text
Paint one wide storybook scene, 16:9. Image 1 is the style reference: use its brush, paper, ink lines and materials (gray-green mossy flagstones, carved round gates, celadon stone lanterns, gnarled trees, tall rock pillars in white mist), as if the same painter had gone on to the next place, but none of its buildings, and not its hour or colors of the sky. Image 2 is only a floor plan: take over what lies where, never its flat colors, lines, arrows, letters or gray figures. Technique: traditional watercolor on visibly grained paper, dark sepia ink outlines of uneven width, heavier around silhouettes and thin inside, soft washes, loving handmade detail. View: looking down at about 30 degrees, as from a third-floor window, straight ahead, level horizon, mild perspective.
A quiet, shallow marsh below a mountain shrine at dusk. Broad pale boardwalks lead to a turf island with a huge old willow hung with warm lanterns; more lanterns float on still violet water between reeds. Tender, hopeful, a place to remember somebody, never sad or spooky. Lilac and mauve with amber lights.
Light: soft and even from above; warm dots of light on the water; no hard shadow anywhere. Hour: dusk, the sun is gone, the sky still glows.
Layout from back to front, in percent of the picture, x from the left, y from the top (never paint the numbers): calm lilac and rose sky with long thin clouds and the first star (x 0–100, y 0–36); tall rock pillars with little trees on top, pale violet in the mist; far to the right the round gate of the shrine, very small (x 0–100, y 28–46); still, shallow, violet water with groups of reeds, lily pads and many small floating lanterns, calm and almost free of waves (x 0–100, y 45–100); the ferryman’s crooked wooden hut on stilts with a reed roof, right behind the boardwalk (x 14–33, y 33–66); a very broad low boardwalk of pale planks without railings, from the left edge to the island (x 0–49, y 65–87); a second broad boardwalk that leads to the front and out of the picture (x 27–68, y 76–100); the landmark: a huge old willow on a turf island, hung with some thirty warm paper lanterns; its hanging branches end above head height (x 50–89, y 4–61); a flat empty ferry boat with one lantern, moored in the water, completely visible (x 5–22, y 89–97).
Ground: short silver-green turf and wide pale planks, dry, wide and open.
Ways out, as wide as three people and free: at the right edge, y 84: the turf island runs out of the picture as a causeway with stone slabs; at the left edge, y 80.5: the boardwalk goes on into the mist; at the lower edge, x 44: the front boardwalk leads out.
Doors: a plank door with a round window (x 25, foot at y 69, 12.1 high).
Low details beside the ground, never in the way: a rack with folded lanterns beside the hut (38, 71); a stone bench under the willow (80, 64); a low stone lantern (87, 80); a post on the landing (36, 90).
A hidden corner: a dry spot behind tall reeds at the back right of the island (94, 67).
Scale: a grown-up would be 8 high at y 62 and 11 high at y 94; doors clearly higher than that, railings to the hip.
Paint these whole, each with a closed ink outline before a plain calm backdrop, touching nothing else: the hanging branches of the willow; eight of the willow’s lanterns, hanging free in front of the sky; the ferry; groups of reeds, each with a clear outline before the water.
The scene is empty: no people, no animals, no writing. The ground is one large open surface, seen completely; it runs out of the picture along the lower edge. Nothing stands in the foreground, and the lower edge cuts off no railing, wall, barrel or plant. Everything that stands shows its whole foot on the ground.
```

Negative list, for generators that have a field for it (otherwise add “Avoid:” and the list to the prompt):

```text
people, faces, silhouettes, animals, birds, letters, numbers, signature, watermark, arrows, grid, flat color areas, frame, white paper border, vignette, objects in the foreground, railing across the front, objects cut off by the lower edge, low angle, bird’s-eye map, fish-eye, tilted horizon, photograph, 3D render, airbrush, neon colors, heavy black shadows, depth blur, ghosts, skulls, dead trees, anything of a horror swamp, dark or muddy water, narrow planks, fog over the ground, letters on the lanterns
```

## Composition

In percent of the painting, x from the left, y from the top. From back to front:

| What | Where | How it looks |
| --- | --- | --- |
| sky | x 0–100, y 0–36 | calm lilac and rose sky with long thin clouds and the first star |
| rock pillars | x 0–100, y 28–46 | tall rock pillars with little trees on top, pale violet in the mist; far to the right the round gate of the shrine, very small |
| fen | x 0–100, y 45–100 | still, shallow, violet water with groups of reeds, lily pads and many small floating lanterns, calm and almost free of waves |
| ferryman’s hut | x 14–33, y 33–66 | the ferryman’s crooked wooden hut on stilts with a reed roof, right behind the boardwalk |
| boardwalk | x 0–49, y 65–87 | a very broad low boardwalk of pale planks without railings, from the left edge to the island |
| landing | x 27–68, y 76–100 | a second broad boardwalk that leads to the front and out of the picture |
| lantern willow | x 50–89, y 4–61 | the landmark: a huge old willow on a turf island, hung with some thirty warm paper lanterns; its hanging branches end above head height |
| ferry | x 5–22, y 89–97 | a flat empty ferry boat with one lantern, moored in the water, completely visible |

| Ways, doors, corners | Where | How it looks | In the game |
| --- | --- | --- | --- |
| at the right edge | 98.5, 84 | the turf island runs out of the picture as a causeway with stone slabs | to `mist_hollow` |
| at the left edge | 1.5, 80.5 | the boardwalk goes on into the mist | to `mist_chapel` |
| at the lower edge | 44, 98.5 | the front boardwalk leads out | to `mist_sanctum` |
| door | 25, 69; 12.1 high | a plank door with a round window | the ferryman’s hut, its shelves full of repaired lanterns |
| place for somebody | 12, 80 | at the edge of the boardwalk |  |
| place for somebody | 38, 71 | a rack with folded lanterns beside the hut |  |
| place for somebody | 52, 65 | at the island’s rim |  |
| place for somebody | 80, 64 | a stone bench under the willow |  |
| place for somebody | 87, 80 | a low stone lantern |  |
| place for somebody | 36, 90 | a post on the landing |  |
| hidden corner | 94, 67 | a dry spot behind tall reeds at the back right of the island | a secret |

- **Ground:** short silver-green turf and wide pale planks, dry; about 28 % of the picture.
- **Far away:** Pillars of rock in the mist and, very small, the round gate of the shrine.
- **Water:** Everything below the horizon that is not turf or planks. It lies still.
- **Size of a grown-up:** 8 % of the picture’s height with the feet at y 62, 11 % of the picture’s height with the feet at y 94.

## What moves

The game cuts these out and moves them. They need a clear outline all around and a plain backdrop, and must not touch each other.

| What | Field in the scene file |
| --- | --- |
| the hanging branches of the willow | `sway` |
| eight of the willow’s lanterns, hanging free in front of the sky | `swing, glow` |
| the ferry | `rock` |
| groups of reeds, each with a clear outline before the water | `sway, fine` |

## Not in this picture

- ghosts, skulls, dead trees, anything of a horror swamp
- dark or muddy water
- narrow planks: three people walk side by side on them
- fog over the ground
- letters on the lanterns

## Accept or reject

- [ ] It is 1344 × 756, or was larger in 16:9 and has been scaled down, without a border.
- [ ] Beside the reference picture it looks as if the same hand had painted it: paper grain, uneven ink lines, soft washes.
- [ ] The hour is right at first sight: dusk, the sun is gone, the sky still glows.
- [ ] A gray figure 8 % high at y 62 and one 11 % high at y 94 fit to doors, steps and railings (lay the floor plan over the picture at half strength).
- [ ] The door at 25, 69 (a plank door with a round window) is 10.4 to 14.7 % high.
- [ ] About 28 % of the picture is ground to walk on (a quarter is the least), in one piece, and lighter or darker than people’s clothes in most places.
- [ ] Free way out at the right edge, y 84, wide enough for three people.
- [ ] Free way out at the left edge, y 80.5, wide enough for three people.
- [ ] Free way out at the lower edge, x 44, wide enough for three people.
- [ ] No person, animal, letter or number anywhere, also not small in the distance.
- [ ] Nothing is cut off by the lower edge, and nothing in front hides the ground.
- [ ] Everything under “What moves” is there, whole, with a plain backdrop behind it.
- [ ] Boardwalks and turf touch each other: one can walk from every exit to every other one.
- [ ] The boardwalk at the left is at least twice as wide as a door.

## Start of the area file

For `src/data/areas/`, see step 4 in the [README](../README.md). Move the numbers to where things really are in the finished painting.

```js
  id: 'mist_fen',
  cityId: 'mist_hollow',
  name: 'Lantern Fen',
  subtitle: 'Every Light Has a Name',
  summary: 'Boardwalks through quiet water, where the lanterns of the lost are looked after.',
  plan: { x: 18, y: 52 },
  paths: [ // each way only once: leave out those that the other area’s file has already
    { to: 'mist_hollow', here: { x: 98.5, y: 84 }, there: { x: 0.8, y: 80 } },
    { to: 'mist_chapel', here: { x: 1.5, y: 80.5 }, there: [50, 50] }, // set `there`: a free spot at an edge or arch of Drowned Chapel
    { to: 'mist_sanctum', here: { x: 44, y: 98.5 }, there: [50, 50] }, // set `there`: a free spot at an edge or arch of Moonlit Sanctum
  ],
  // in scene: people: [[62, 0.83], [94, 0.9]],
```
