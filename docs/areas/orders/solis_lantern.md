<!-- Written by docs/areas/make-guides.mjs from order.mjs and figures.mjs: change it there. -->

# Lantern Quarter

Port Solis · `solis_lantern` · number 2 of 12

- Save as `assets/areas/solis_lantern.jpg`, 1344 × 756 pixels, JPEG quality 88 to 92, sRGB.
- Image 1, style: `assets/city_solis.jpg`
- Image 2, floor plan: `docs/areas/guides/solis_lantern.png`

![Floor plan](../guides/solis_lantern.png)

Green: ground to walk on, stays empty. White dots: places for people. Yellow square: the hidden corner. Arrows: ways out. Gray figures: a grown-up at the back and at the front. Gray-green: land one cannot walk on.

## The place

The evening side of the harbor: a lane beside a canal, a lantern maker, a tea house and a playhouse with an open stage. A paper lantern as large as a house hangs over the water between the roofs.

This is where the town goes when work is done: music, cards, gossip, a play that is never the same twice.

| Mood |  |
| --- | --- |
| Hour | the blue hour, a quarter of an hour after sunset |
| Light | a clear blue sky that still gives light, warm lanterns from all sides, their pools of light on the pale stones |
| Palette | ultramarine and teal above, amber, coral and jade in the lanterns, cream stone that stays light |
| Different from the rest of the city | The market is golden and wide, the docks are pale morning, the hill is noon. Only the quarter is blue with colored lights, and close. |

## Prompt

Paste it in one piece and attach the pictures in the order above. Without room for pictures, the prompt still works; leave out the two sentences about them.

```text
Paint one wide storybook scene, 16:9. Image 1 is the style reference: use its brush, paper, ink lines and materials (cream cobblestones, timbered houses with red tiles, blue and gold ornaments, striped awnings, honey-colored harbor stone, rope and dark wood), as if the same painter had gone on to the next place, but none of its buildings, and not its hour or colors of the sky. Image 2 is only a floor plan: take over what lies where, never its flat colors, lines, arrows, letters or gray figures. Technique: traditional watercolor on visibly grained paper, dark sepia ink outlines of uneven width, heavier around silhouettes and thin inside, soft washes, loving handmade detail. View: looking down at about 30 degrees, as from a third-floor window, straight ahead, level horizon, mild perspective.
A lively old harbor lane beside a canal at the blue hour, just emptied for a moment. Hundreds of warm paper lanterns against a clear ultramarine sky; one of them is as large as a house and hangs over the water. A tea house, a tiny playhouse, a lantern maker’s shop. Cozy, musical, a little theatrical. Bright enough to read a letter in the street.
Light: a clear blue sky that still gives light, warm lanterns from all sides, their pools of light on the pale stones. Hour: the blue hour, a quarter of an hour after sunset.
Layout from back to front, in percent of the picture, x from the left, y from the top (never paint the numbers): clear evening sky, ultramarine turning to teal, one last peach-colored stripe low down, the first stars (x 22–80, y 0–26); the harbor town farther away: roofs, masts and tiny lit windows in blue haze (x 28–80, y 22–46); a leaning row of timbered houses; on the ground floor the lantern maker’s open shop front full of paper lanterns (x 0–28, y 0–75); a narrow playhouse with a painted gable (x 32–55, y 20–55); its small knee-high wooden stage with a drawn striped curtain, empty (x 34–50, y 44–60); a two-storied tea house with a red lattice front and a balcony (x 80–100, y 0–68); a canal of clear dark teal water with stone edges, full of reflected lights (x 60–84, y 52–100); a broad, almost flat wooden bridge without a roof, joining both banks (x 57–82, y 70–81); the landmark: one enormous round paper lantern, amber and coral, hanging over the canal from a rope between two roofs, with open sky behind it (x 57–73, y 9–38).
Ground: pale cream cobblestones, dry, light enough that a dark figure stands out, wide and open.
Ways out, as wide as three people and free: at the left edge, y 90: the lane goes on past the last house; x 83, foot at y 63.5: a low stone arch with steps down, beside the tea house at the canal.
Doors: the wide door of the lantern maker (x 18, foot at y 68.5, 12.5 high); the round door of the tea house (x 94, foot at y 67.5, 12.4 high).
Low details beside the ground, never in the way: a bench in front of the tea house (93, 78).
A hidden corner: a nook behind folded paper screens at the end of the right bank (96, 94).
Scale: a grown-up would be 8.5 high at y 64 and 11.5 high at y 94; doors clearly higher than that, railings to the hip.
Paint these whole, each with a closed ink outline before a plain calm backdrop, touching nothing else: the great lantern with its rope; two strings with five lanterns each, high up in front of the plain sky; the striped curtain; one hanging sign without letters at the lantern maker’s.
The scene is empty: no people, no animals, no writing. The ground is one large open surface, seen completely; it runs out of the picture along the lower edge. Nothing stands in the foreground, and the lower edge cuts off no railing, wall, barrel or plant. Everything that stands shows its whole foot on the ground.
```

Negative list, for generators that have a field for it (otherwise add “Avoid:” and the list to the prompt):

```text
people, faces, silhouettes, animals, birds, letters, numbers, signature, watermark, arrows, grid, flat color areas, frame, white paper border, vignette, objects in the foreground, railing across the front, objects cut off by the lower edge, low angle, bird’s-eye map, fish-eye, tilted horizon, photograph, 3D render, airbrush, neon colors, heavy black shadows, depth blur, black shadows or a night so dark that the ground cannot be read, letters or signs that look like writing on lanterns, East Asian temple architecture, wet mirror-like cobblestones
```

## Composition

In percent of the painting, x from the left, y from the top. From back to front:

| What | Where | How it looks |
| --- | --- | --- |
| sky | x 22–80, y 0–26 | clear evening sky, ultramarine turning to teal, one last peach-colored stripe low down, the first stars |
| harbor roofs | x 28–80, y 22–46 | the harbor town farther away: roofs, masts and tiny lit windows in blue haze |
| lantern maker | x 0–28, y 0–75 | a leaning row of timbered houses; on the ground floor the lantern maker’s open shop front full of paper lanterns |
| playhouse | x 32–55, y 20–55 | a narrow playhouse with a painted gable |
| stage | x 34–50, y 44–60 | its small knee-high wooden stage with a drawn striped curtain, empty |
| tea house | x 80–100, y 0–68 | a two-storied tea house with a red lattice front and a balcony |
| canal | x 60–84, y 52–100 | a canal of clear dark teal water with stone edges, full of reflected lights |
| bridge | x 57–82, y 70–81 | a broad, almost flat wooden bridge without a roof, joining both banks |
| great lantern | x 57–73, y 9–38 | the landmark: one enormous round paper lantern, amber and coral, hanging over the canal from a rope between two roofs, with open sky behind it |

| Ways, doors, corners | Where | How it looks | In the game |
| --- | --- | --- | --- |
| at the left edge | 1.5, 90 | the lane goes on past the last house | to `port_solis` |
| inside the picture | 83, 63.5 | a low stone arch with steps down, beside the tea house at the canal | to `solis_undercity` |
| door | 18, 68.5; 12.5 high | the wide door of the lantern maker | the lantern maker’s workshop |
| door | 94, 67.5; 12.4 high | the round door of the tea house | the tea house, with card tables |
| place for somebody | 29, 65 | at the side of the stage |  |
| place for somebody | 53, 62 | in front of the playhouse wall |  |
| place for somebody | 8, 78 | under the eaves of the first house |  |
| place for somebody | 75, 61 | at the canal wall |  |
| place for somebody | 93, 78 | a bench in front of the tea house |  |
| hidden corner | 96, 94 | a nook behind folded paper screens at the end of the right bank | a secret |

- **Ground:** pale cream cobblestones, dry, light enough that a dark figure stands out; about 31 % of the picture.
- **Far away:** Roofs, masts and small lit windows of the harbor in the haze, stars above. No moon.
- **Water:** The canal, seen well enough to put reflections and floating lanterns on it.
- **Size of a grown-up:** 8.5 % of the picture’s height with the feet at y 64, 11.5 % of the picture’s height with the feet at y 94.

## What moves

The game cuts these out and moves them. They need a clear outline all around and a plain backdrop, and must not touch each other.

| What | Field in the scene file |
| --- | --- |
| the great lantern with its rope | `float, glow` |
| two strings with five lanterns each, high up in front of the plain sky | `swing, glow` |
| the striped curtain | `flutter` |
| one hanging sign without letters at the lantern maker’s | `swing` |

## Not in this picture

- black shadows or a night so dark that the ground cannot be read
- letters or signs that look like writing on lanterns
- East Asian temple architecture; these are the timbered houses of the harbor
- wet mirror-like cobblestones

## Accept or reject

- [ ] It is 1344 × 756, or was larger in 16:9 and has been scaled down, without a border.
- [ ] Beside the reference picture it looks as if the same hand had painted it: paper grain, uneven ink lines, soft washes.
- [ ] The hour is right at first sight: the blue hour, a quarter of an hour after sunset.
- [ ] A gray figure 8.5 % high at y 64 and one 11.5 % high at y 94 fit to doors, steps and railings (lay the floor plan over the picture at half strength).
- [ ] The door at 18, 68.5 (the wide door of the lantern maker) is 10.7 to 15.2 % high.
- [ ] The door at 94, 67.5 (the round door of the tea house) is 10.6 to 15 % high.
- [ ] About 31 % of the picture is ground to walk on (a quarter is the least), in one piece, and lighter or darker than people’s clothes in most places.
- [ ] Free way out at the left edge, y 90, wide enough for three people.
- [ ] Free way out x 83, foot at y 63.5, wide enough for three people.
- [ ] No person, animal, letter or number anywhere, also not small in the distance.
- [ ] Nothing is cut off by the lower edge, and nothing in front hides the ground.
- [ ] Everything under “What moves” is there, whole, with a plain backdrop behind it.
- [ ] Squint: the ground is still one of the lightest areas of the picture.
- [ ] The bridge joins both banks without steps higher than a knee.

## Start of the area file

For `src/data/areas/`, see step 4 in the [README](../README.md). Move the numbers to where things really are in the finished painting.

```js
  id: 'solis_lantern',
  cityId: 'port_solis',
  name: 'Lantern Quarter',
  subtitle: 'Forty Lamps and One Too Many',
  summary: 'Tea houses, a small stage and a canal full of lights, below the harbor.',
  plan: { x: 22, y: 78 },
  paths: [ // each way only once: leave out those that the other area’s file has already
    { to: 'port_solis', here: { x: 1.5, y: 90 }, there: { x: 20, y: 97 } },
    { to: 'solis_undercity', here: { x: 83, y: 63.5 }, there: { x: 98.5, y: 82 } },
  ],
  // in scene: people: [[64, 0.87], [94, 0.95]],
```
