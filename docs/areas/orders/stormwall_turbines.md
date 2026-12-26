<!-- Written by docs/areas/make-guides.mjs from order.mjs and figures.mjs: change it there. -->

# Turbine Works

Stormwall Bastion · `stormwall_turbines` · number 10 of 12

- Save as `assets/areas/stormwall_turbines.jpg`, 1344 × 756 pixels, JPEG quality 88 to 92, sRGB.
- Image 1, style: `assets/city_stormwall.jpg`
- Image 2, floor plan: `docs/areas/guides/stormwall_turbines.png`

![Floor plan](../guides/stormwall_turbines.png)

Green: ground to walk on, stays empty. White dots: places for people. Yellow square: the hidden corner. Arrows: ways out. Gray figures: a grown-up at the back and at the front. Gray-green: land one cannot walk on.

## The place

The broad deck behind the battlements where the wheels of the bastion turn. Crews oil bearings, turn valves and bet on the next lightning. The control house hums.

Whoever wondered what the big wheel in the square is for sees it here at work, from close by. It is loud, clever and a little dangerous.

| Mood |  |
| --- | --- |
| Hour | a stormy afternoon |
| Light | cool cyan light from the clouds behind, warm copper light from hatches and lamps in front; clear, never gloomy |
| Palette | copper, brass and soot blue, white steam, cyan in the sky |
| Different from the rest of the city | The square is violet and gold, the lower town sheltered with lemon light, the causeway an eclipse. Only the works are copper before cyan, and all machinery. |

## Prompt

Paste it in one piece and attach the pictures in the order above. Without room for pictures, the prompt still works; leave out the two sentences about them.

```text
Paint one wide storybook scene, 16:9. Image 1 is the style reference: use its brush, paper, ink lines and materials (warm gray fortress stone, riveted brass and copper, timber houses with small panes, fire baskets, blue banners with gold), as if the same painter had gone on to the next place, but none of its buildings, and not its hour or colors of the sky. Image 2 is only a floor plan: take over what lies where, never its flat colors, lines, arrows, letters or gray figures. Technique: traditional watercolor on visibly grained paper, dark sepia ink outlines of uneven width, heavier around silhouettes and thin inside, soft washes, loving handmade detail. View: looking down at about 30 degrees, as from a third-floor window, straight ahead, level horizon, mild perspective.
The windward deck of a storm fortress: three great brass wind wheels stand side by side behind a low wall of copper pipes, in front of a bright cyan opening in the storm clouds. A small copper-clad control house, thick pipes with red hand wheels, a wide deck of pale stone slabs. Powerful, clever, proud, with a warm copper glow at people’s height.
Light: cool cyan light from the clouds behind, warm copper light from hatches and lamps in front; clear, never gloomy. Hour: a stormy afternoon.
Layout from back to front, in percent of the picture, x from the left, y from the top (never paint the numbers): fast blue-gray storm clouds with a bright cyan opening behind the wheels, one thin distant flash (x 0–100, y 0–34); two far towers of the fortress and lower clouds, pale blue (x 22–100, y 30–54); the landmark: a huge brass wind wheel with eight broad blades, seen straight from the front, round as a coin, turning in front of the plain bright opening of the clouds (x 46–74, y 4–53.8); a smaller brass wheel of the same kind, also straight from the front, not touching the first (x 27–43, y 18–46.5); a third wheel, as large as the second (x 77–93, y 18–46.5); a low wall of stone blocks and copper pipes along the back that carries the axles (x 22–100, y 50–66); the control house: a small sturdy building of stone and copper plates with round windows and a short chimney (x 0–21, y 20–68); a group of thick copper pipes with three red hand wheels (x 84–94, y 60–77).
Ground: large pale stone slabs with flush riveted copper strips, wide and open.
Ways out, as wide as three people and free: at the left edge, y 89: the deck goes on in front of the control house; at the lower edge, x 76: a broad flight of stone steps leads down and out.
Doors: a copper door with round corners (x 14, foot at y 70.5, 12 high).
Low details beside the ground, never in the way: a workbench with an oilcan (30, 90).
A hidden corner: the corner behind the pipes with the red hand wheels (97, 72).
Scale: a grown-up would be 8.5 high at y 70 and 11.5 high at y 94; doors clearly higher than that, railings to the hip.
Paint these whole, each with a closed ink outline before a plain calm backdrop, touching nothing else: the main wheel, all eight blades alike and evenly spaced, nothing in front of it; the two smaller wheels, built in the same way; one blue pennant on the control house, in front of the sky; the round windows of the control house.
The scene is empty: no people, no animals, no writing. The ground is one large open surface, seen completely; it runs out of the picture along the lower edge. Nothing stands in the foreground, and the lower edge cuts off no railing, wall, barrel or plant. Everything that stands shows its whole foot on the ground.
```

Negative list, for generators that have a field for it (otherwise add “Avoid:” and the list to the prompt):

```text
people, faces, silhouettes, animals, birds, letters, numbers, signature, watermark, arrows, grid, flat color areas, frame, white paper border, vignette, objects in the foreground, railing across the front, objects cut off by the lower edge, low angle, bird’s-eye map, fish-eye, tilted horizon, photograph, 3D render, airbrush, neon colors, heavy black shadows, depth blur, wheels seen at an angle, cut off or overlapping each other, modern wind turbines, steam, wires or chains in front of the wheels, rain over the whole picture, pressure gauges with numbers
```

## Composition

In percent of the painting, x from the left, y from the top. From back to front:

| What | Where | How it looks |
| --- | --- | --- |
| sky | x 0–100, y 0–34 | fast blue-gray storm clouds with a bright cyan opening behind the wheels, one thin distant flash |
| bastion towers | x 22–100, y 30–54 | two far towers of the fortress and lower clouds, pale blue |
| main wheel | x 46–74, y 4–53.8 | the landmark: a huge brass wind wheel with eight broad blades, seen straight from the front, round as a coin, turning in front of the plain bright opening of the clouds |
| wheel | x 27–43, y 18–46.5 | a smaller brass wheel of the same kind, also straight from the front, not touching the first |
| wheel | x 77–93, y 18–46.5 | a third wheel, as large as the second |
| bearing blocks | x 22–100, y 50–66 | a low wall of stone blocks and copper pipes along the back that carries the axles |
| control house | x 0–21, y 20–68 | the control house: a small sturdy building of stone and copper plates with round windows and a short chimney |
| valves | x 84–94, y 60–77 | a group of thick copper pipes with three red hand wheels |

| Ways, doors, corners | Where | How it looks | In the game |
| --- | --- | --- | --- |
| at the left edge | 1.5, 89 | the deck goes on in front of the control house | to `stormwall_bastion` |
| at the lower edge | 76, 98.5 | a broad flight of stone steps leads down and out | to `stormwall_lower` |
| door | 14, 70.5; 12 high | a copper door with round corners | the control room, with a hundred needles |
| place for somebody | 25, 71 | at the wall of the control house |  |
| place for somebody | 42, 70 | at the pipes |  |
| place for somebody | 62, 70 | below the main wheel |  |
| place for somebody | 77, 73 | beside the valves |  |
| place for somebody | 30, 90 | a workbench with an oilcan |  |
| hidden corner | 97, 72 | the corner behind the pipes with the red hand wheels | a secret |

- **Ground:** large pale stone slabs with flush riveted copper strips; about 31 % of the picture.
- **Far away:** Storm clouds and two pale towers of the fortress.
- **Water:** None.
- **Size of a grown-up:** 8.5 % of the picture’s height with the feet at y 70, 11.5 % of the picture’s height with the feet at y 94.

## What moves

The game cuts these out and moves them. They need a clear outline all around and a plain backdrop, and must not touch each other.

| What | Field in the scene file |
| --- | --- |
| the main wheel, all eight blades alike and evenly spaced, nothing in front of it | `spin with repeat` |
| the two smaller wheels, built in the same way | `spin with repeat` |
| one blue pennant on the control house, in front of the sky | `flutter` |
| the round windows of the control house | `windows` |

## Not in this picture

- wheels seen at an angle, cut off or overlapping each other
- modern wind turbines
- steam, wires or chains in front of the wheels
- rain over the whole picture
- pressure gauges with numbers

## Accept or reject

- [ ] It is 1344 × 756, or was larger in 16:9 and has been scaled down, without a border.
- [ ] Beside the reference picture it looks as if the same hand had painted it: paper grain, uneven ink lines, soft washes.
- [ ] The hour is right at first sight: a stormy afternoon.
- [ ] A gray figure 8.5 % high at y 70 and one 11.5 % high at y 94 fit to doors, steps and railings (lay the floor plan over the picture at half strength).
- [ ] The door at 14, 70.5 (a copper door with round corners) is 10.3 to 14.6 % high.
- [ ] About 31 % of the picture is ground to walk on (a quarter is the least), in one piece, and lighter or darker than people’s clothes in most places.
- [ ] Free way out at the left edge, y 89, wide enough for three people.
- [ ] Free way out at the lower edge, x 76, wide enough for three people.
- [ ] No person, animal, letter or number anywhere, also not small in the distance.
- [ ] Nothing is cut off by the lower edge, and nothing in front hides the ground.
- [ ] Everything under “What moves” is there, whole, with a plain backdrop behind it.
- [ ] Each wheel is a full circle: measure width and height of the main wheel in pixels, they differ by less than a tenth.
- [ ] Between two blades one sees only plain sky.

## Start of the area file

For `src/data/areas/`, see step 4 in the [README](../README.md). Move the numbers to where things really are in the finished painting.

```js
  id: 'stormwall_turbines',
  cityId: 'stormwall_bastion',
  name: 'Turbine Works',
  subtitle: 'Three Hundred Blades and One Oilcan',
  summary: 'The windward side of the wall, where three great wheels catch the storm.',
  plan: { x: 86, y: 58 },
  paths: [ // each way only once: leave out those that the other area’s file has already
    { to: 'stormwall_bastion', here: { x: 1.5, y: 89 }, there: { x: 95, y: 74 } },
    { to: 'stormwall_lower', here: { x: 76, y: 98.5 }, there: { x: 33.5, y: 60.5 } },
  ],
  // in scene: people: [[70, 0.83], [94, 0.95]],
```
