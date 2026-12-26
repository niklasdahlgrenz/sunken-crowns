<!-- Written by docs/areas/make-guides.mjs from order.mjs and figures.mjs: change it there. -->

# Great Library

Observatory Quarter · `observatory_library` · number 7 of 12

- Save as `assets/areas/observatory_library.jpg`, 1344 × 756 pixels, JPEG quality 88 to 92, sRGB.
- Image 1, style: `assets/city_observatory.jpg`
- Image 2, floor plan: `docs/areas/guides/observatory_library.png`

![Floor plan](../guides/observatory_library.png)

Green: ground to walk on, stays empty. White dots: places for people. Yellow square: the hidden corner. Arrows: ways out. Gray figures: a grown-up at the back and at the front. Gray-green: land one cannot walk on.

## The place

One great hall, two stories of books, a round window as high as a house and a brass sky that turns in front of it. Scholars sleep on tables, ladders run on rails, and the catalog has been wrong for sixty years.

Here the riddles of the world get their answers. It is the only large indoor place of the game, and it smells of paper and adventure.

| Mood |  |
| --- | --- |
| Hour | evening; time hardly matters in here |
| Light | warm light from many green-shaded lamps, a cool blue glow through the round window, a light floor |
| Palette | walnut brown, amber, bottle green and cream marble; the window in clear evening blue |
| Different from the rest of the city | The terrace is indigo with pink, the steps cream and rose, the gardens blue-green with white. Only the library is brown and amber, and has a roof. |

## Prompt

Paste it in one piece and attach the pictures in the order above. Without room for pictures, the prompt still works; leave out the two sentences about them.

```text
Paint one wide storybook scene, 16:9. Image 1 is the style reference: use its brush, paper, ink lines and materials (cream marble with fine carving, blue slate roofs with brass ribs, balustrades, brass armillary spheres, brass lamps), as if the same painter had gone on to the next place, but none of its buildings, and not its hour or colors of the sky. Image 2 is only a floor plan: take over what lies where, never its flat colors, lines, arrows, letters or gray figures. Technique: traditional watercolor on visibly grained paper, dark sepia ink outlines of uneven width, heavier around silhouettes and thin inside, soft washes, loving handmade detail. View: looking down at about 30 degrees, as from a third-floor window, straight ahead, level horizon, mild perspective.
The great hall of an old star observatory’s library, in the evening. Two stories of books on three sides, ladders on brass rails, a gallery; in the middle of the back wall a huge round window of evening-blue glass, and in front of it a turning globe of brass rings. A wide light marble floor, green reading lamps. Majestic and cozy at once, a hall one wants to spend a winter in.
Light: warm light from many green-shaded lamps, a cool blue glow through the round window, a light floor. Hour: evening; time hardly matters in here.
Layout from back to front, in percent of the picture, x from the left, y from the top (never paint the numbers): the back wall with two stories of bookshelves, a gallery with a brass railing and slim marble pillars, seen up to the start of the ceiling (x 18–82, y 0–56); tall shelves along the left wall, running toward us, with niches between them (x 0–19, y 0–79); the same along the right wall, with a narrow spiral stair to the gallery (x 81–100, y 0–79); a huge round window with thin brass ribs and plain evening-blue glass (x 38.5–61.5, y 3–43); the landmark: a hollow globe of brass rings with small stars, hanging from a chain in front of the plain blue glass (x 42–58, y 9–36); the librarian’s curved walnut desk with a green lamp and piles of books (x 41–59, y 49–62); a reading table with stools, open charts and a lamp (x 18–34, y 68–81); a second reading table with a small telescope (x 66–82, y 68–81).
Ground: cream marble with a large star inlaid flat in brass and blue stone, wide and open.
Ways out, as wide as three people and free: at the lower edge, x 50: the marble floor runs out toward the entrance, with a long blue carpet that lies flat; at the left edge, y 88: an open glass door in the left wall lets in cool light.
Doors: a narrow door with a brass star under the gallery (x 72, foot at y 57.5, 11.2 high).
Low details beside the ground, never in the way: a rolling ladder at the shelves (31, 61); a globe on a stand (87, 90).
A hidden corner: a dark gap between the back shelves and the left shelves (19.5, 62).
Scale: a grown-up would be 8.5 high at y 62 and 12 high at y 94; doors clearly higher than that, railings to the hip.
Paint these whole, each with a closed ink outline before a plain calm backdrop, touching nothing else: the globe of brass rings with its chain; two long blue pennants beside the window; four hanging brass lamps in front of the dark shelves.
The scene is empty: no people, no animals, no writing. The ground is one large open surface, seen completely; it runs out of the picture along the lower edge. Nothing stands in the foreground, and the lower edge cuts off no railing, wall, barrel or plant. Everything that stands shows its whole foot on the ground.
```

Negative list, for generators that have a field for it (otherwise add “Avoid:” and the list to the prompt):

```text
people, faces, silhouettes, animals, birds, letters, numbers, signature, watermark, arrows, grid, flat color areas, frame, white paper border, vignette, objects in the foreground, railing across the front, objects cut off by the lower edge, low angle, bird’s-eye map, fish-eye, tilted horizon, photograph, 3D render, airbrush, neon colors, heavy black shadows, depth blur, a cut-away room floating on paper, a view from the floor or a fish-eye, readable titles or writing, a floor dark as the shelves, candles near books
```

## Composition

In percent of the painting, x from the left, y from the top. From back to front:

| What | Where | How it looks |
| --- | --- | --- |
| back wall: books | x 18–82, y 0–56 | the back wall with two stories of bookshelves, a gallery with a brass railing and slim marble pillars, seen up to the start of the ceiling |
| left shelves | x 0–19, y 0–79 | tall shelves along the left wall, running toward us, with niches between them |
| right shelves | x 81–100, y 0–79 | the same along the right wall, with a narrow spiral stair to the gallery |
| round window | x 38.5–61.5, y 3–43 | a huge round window with thin brass ribs and plain evening-blue glass |
| brass sky | x 42–58, y 9–36 | the landmark: a hollow globe of brass rings with small stars, hanging from a chain in front of the plain blue glass |
| desk | x 41–59, y 49–62 | the librarian’s curved walnut desk with a green lamp and piles of books |
| table | x 18–34, y 68–81 | a reading table with stools, open charts and a lamp |
| table | x 66–82, y 68–81 | a second reading table with a small telescope |

| Ways, doors, corners | Where | How it looks | In the game |
| --- | --- | --- | --- |
| at the lower edge | 50, 98.5 | the marble floor runs out toward the entrance, with a long blue carpet that lies flat | to `observatory_steps` |
| at the left edge | 1.5, 88 | an open glass door in the left wall lets in cool light | to `observatory_gardens` |
| door | 72, 57.5; 11.2 high | a narrow door with a brass star under the gallery | the closed room with the forbidden charts |
| place for somebody | 31, 61 | a rolling ladder at the shelves |  |
| place for somebody | 63, 63 | at the end of the desk |  |
| place for somebody | 38, 72 | at the reading table |  |
| place for somebody | 90, 77 | at the foot of the spiral stair |  |
| place for somebody | 87, 90 | a globe on a stand |  |
| hidden corner | 19.5, 62 | a dark gap between the back shelves and the left shelves | a secret |

- **Ground:** cream marble with a large star inlaid flat in brass and blue stone; about 34 % of the picture.
- **Far away:** Nothing but the plain blue of the window, with a few stars.
- **Water:** None.
- **Size of a grown-up:** 8.5 % of the picture’s height with the feet at y 62, 12 % of the picture’s height with the feet at y 94.

## What moves

The game cuts these out and moves them. They need a clear outline all around and a plain backdrop, and must not touch each other.

| What | Field in the scene file |
| --- | --- |
| the globe of brass rings with its chain | `spin or float, glow` |
| two long blue pennants beside the window | `flutter` |
| four hanging brass lamps in front of the dark shelves | `swing, glow` |

## Not in this picture

- a cut-away room floating on paper; the hall fills the whole picture up to all four edges
- a view from the floor or a fish-eye
- readable titles or writing
- a floor dark as the shelves
- candles near books

## Accept or reject

- [ ] It is 1344 × 756, or was larger in 16:9 and has been scaled down, without a border.
- [ ] Beside the reference picture it looks as if the same hand had painted it: paper grain, uneven ink lines, soft washes.
- [ ] The hour is right at first sight: evening; time hardly matters in here.
- [ ] A gray figure 8.5 % high at y 62 and one 12 % high at y 94 fit to doors, steps and railings (lay the floor plan over the picture at half strength).
- [ ] The door at 72, 57.5 (a narrow door with a brass star under the gallery) is 9.6 to 13.6 % high.
- [ ] About 34 % of the picture is ground to walk on (a quarter is the least), in one piece, and lighter or darker than people’s clothes in most places.
- [ ] Free way out at the lower edge, x 50, wide enough for three people.
- [ ] Free way out at the left edge, y 88, wide enough for three people.
- [ ] No person, animal, letter or number anywhere, also not small in the distance.
- [ ] Nothing is cut off by the lower edge, and nothing in front hides the ground.
- [ ] Everything under “What moves” is there, whole, with a plain backdrop behind it.
- [ ] There is no paper border and no outer wall seen from outside, unlike in the small rooms of the game.
- [ ] The floor is much lighter than the shelves.
- [ ] The globe hangs completely inside the plain blue of the window.

## Start of the area file

For `src/data/areas/`, see step 4 in the [README](../README.md). Move the numbers to where things really are in the finished painting.

```js
  id: 'observatory_library',
  cityId: 'observatory_quarter',
  name: 'Great Library',
  subtitle: 'Quiet, the Books Are Thinking',
  summary: 'The hall behind the citadel gate, with every sky that was ever drawn.',
  plan: { x: 60, y: 18 },
  paths: [ // each way only once: leave out those that the other area’s file has already
    { to: 'observatory_steps', here: { x: 50, y: 98.5 }, there: [50, 50] }, // set `there`: a free spot at an edge or arch of Citadel Steps
    { to: 'observatory_gardens', here: { x: 1.5, y: 88 }, there: { x: 36, y: 60.5 } },
  ],
  // in scene: people: [[62, 0.89], [94, 0.99]],
```
