// How a painted town stands in space, for the living towns (src/town). A town without an entry keeps the flat stage.
//
// All coordinates are percent of the painting, like in cityLayouts.js. Outlines that reach its edge (0 or 100) go on by
// themselves in the mirrored margin around it. Each town has its own file in ./towns, and its pictures in assets/towns
// are cut from the painting by tools/cut-town.mjs: run that again after changing `ground`, `rim`, `things`, `waters`,
// `erase`, `patches` or `clouds`. Everything but `ground`, `rim`, `things` and `evening` may be left out.
//
// The scene of a town, TOWN_SCENES[cityId] = {
//   ground,   the outline of everything that is land or water; the rest is sky, far away
//   rim,      the edge of the land from left to right: what is painted below it hangs down as a cliff
//   things,   whatever stands upright, each at its own depth: [{
//     name,     for people and tools
//     base,     the height on the painting of the ground it stands on: also decides who hides whom
//     foot,     instead of standing straight across at `base`: its foot line [[x, y], …] from left to right, for walls and
//               fences that lead into the depth (`base` is then its middle)
//     shape,    a tight outline, or a list of outlines (posts and rails of a fence). The cutter looks for the true edge
//               up to `edge` pixels (9) on both sides; parts hidden behind nearer things may be drawn as they would be.
//               What is thinner than two edges needs a smaller one; 0 cuts exactly as drawn
//     fine,     true for twigs, vines, roots, blades and ropes in front of a plain backdrop: draw a generous outline, 3 to 8
//               pixels around them, and only what differs in colour from the backdrop is cut out
//     holes,    outlines inside it where one looks through
//     beyond,   { left, right: { from: [x, y], to: [x, y], scale: [across, down] } } beyond an edge of the painting a piece goes
//               on as its mirror image, and a handrail would turn back there. This shows the piece once more instead,
//               enlarged, with its spot `from` moved to `to`, a spot on that edge; `slant: 1` lets it come down one percent
//               for every percent outward
//     patches,  [{ at: outline, from: [right, down] }] what nearer things hide of it in `at` is copied from that far away in
//               the painting, where the cutter chose something unfitting
//     haze,     0..1, instead of the one that comes with its distance
//     shadow,   false for what throws none
//     rim,      false for what goes on behind something else: no low sun and no moon lights up its cut edge
//     sway,     0.2 (bush) .. 1 (tree): moves in the wind, from the foot up
//     swing,    [x, y] the point it hangs from and swings around: bells, lanterns, signs
//     rock,     { angle, at: [x, y] } radians: tilts slowly to and fro, like a ship (0.02);
//               parts with the same `at` move as one
//     float,    height or [height, speed]: bobs up and down
//     spin,     [x, y, turns per minute, narrow] around a point; with `repeat: 4` one blade is drawn four times. `narrow` is
//               width / height of a wheel that is painted at an angle (1)
//     flutter,  { pin: 'left' | 'right' | 'top', amount } waves like cloth held at that edge (0.3 .. 0.8)
//     glow,     { color: [r, g, b], amount } its own colours light up and breathe
//   }],
//   waters,   [{ shape, flow: [x, y], speed, glint }] painted water that streams along `flow` (percent per beat)
//   sky,      { line, drift: [x, y], haze, base } clouds drift above `line` only, so mountains stay where they are. With
//             `base` it hangs no farther away than what stands there: for a hall, where every star belongs to its window
//   erase,    [outline, …] painted details that shall go: repainted from their surroundings
//   patches,  [{ at: outline, from: outline }] the empty stage in `at` is repainted with what is seen in `from`, where the
//             cutter chose something unfitting
//   clouds,   [{ at: outline, from: [right, down], soft }] where the sky behind things looks patched together: a whole piece
//             of the painted sky lies over it, taken from that far away, with edges `soft` percent wide (2.5). `at` may lie
//             beyond the edge of the painting
//   mist,     [{ x, y, size, base, dense }] drifting banks of cloud; colours in `evening.mist: [top, bottom]`
//   chimneys, [{ x, y, base, size, color }] smoke out of the painted opening at x, y
//   windows,  [{ x, y, w, h, base, kind, color, glow, reach, pool, late }] what shines: x, y is its middle, `base` that of its
//             house or post. kind: 'window' (default), 'lantern', 'hearth' (flickers) or 'crystal'. `pool` is the radius
//             of the light on the ground below it, 5 .. 9; pale ground wants less. More in town/townGlow.js
//   outline,  of a room: where its walls end on the paper around it. The light of its lamps goes no further
//   air,      what floats, burns, drips and twinkles: { wind, dust, fires, steam, spray, glitter, petals, motes, fog,
//             sparkles, stars, lightning, birds }. Every field is explained at the top of town/townAir.js
//   floor,    { mirror: [[y, strength], …], veins } a polished floor that shows the people on it, with light running along
//             its painted lines; see town/polishedFloor.js. Without it no floor is a mirror
//   shallows, { shape, depth, shore, mirror } clear water over a painted ground that people wade through; see town/shallows.js
//   evening,  the light of the painted hour; the other three come from townHours.js. `sun` and `shade` light the
//             figures, `shadow` (colour, strength) and `cast` (right, toward the viewer) are the shadows on the ground,
//             `haze` and `mist` colour the distance and the clouds; `from`, `warm`, `cool`, `rich`, `spot`, `beams`,
//             `bloom`, `vignette`, `grain` and `blur` belong to the finished picture, see town/lens.js. Only `sun`, `shade`, `shadow` and `cast` have to be there
//   people,   [[y, factor], …] how large people are at a height of the painting, for houses of another scale: 1 is their
//             size in Banaue, where a door is a head taller than Tala; between the given heights it is interpolated
//   camera,   { near, far, wide } the zoom while Tala walks at the front (1) and at the back (1.1) of the painting: more
//             comes closer. `wide: 1` shows the whole town on arrival and at rest, 1.15 stays a little closer
//   title,    { name, line, top, x } the lettering on arrival, instead of the city's name and subtitle in worldData.js;
//             `top` is how far down the stage it stands, in percent (11), and `x` where its middle is (50): it reads best
//             above sky, beside whatever towers there
//   life,     what goes on besides the townsfolk, all optional: workers, children, birds. See town/townLife.js, and
//             routines.js for who is where at which hour
// }

import { collectFromAreas } from './areas.js';

const TOWNS = {
  banaue_aerie: () => import('./towns/banaueAerie.js').then((file) => file.BANAUE_AERIE),
  port_solis: () => import('./towns/portSolis.js').then((file) => file.PORT_SOLIS),
  mist_hollow: () => import('./towns/mistHollow.js').then((file) => file.MIST_HOLLOW),
  stormwall_bastion: () => import('./towns/stormwallBastion.js').then((file) => file.STORMWALL_BASTION),
  watchtower_outpost: () => import('./towns/watchtowerOutpost.js').then((file) => file.WATCHTOWER_OUTPOST),
  observatory_quarter: () => import('./towns/observatoryQuarter.js').then((file) => file.OBSERVATORY_QUARTER),
  interior_mina_curios: () => import('./towns/interiorMinaCurios.js').then((file) => file.INTERIOR_MINA_CURIOS),
};
const loadRooms = () => import('./towns/interiorsAll.js').then((file) => file.EXTRA_INTERIOR_SCENES);

/** The areas, and every town and room that Tala has been in since the game was started; see loadTownScene(). */
export const TOWN_SCENES = collectFromAreas('scene');

/** The scene of a town, an area or a room. A town is loaded with the first visit: together they would be a tenth of the game's code. */
export async function loadTownScene(sceneId) {
  TOWN_SCENES[sceneId] ??= TOWNS[sceneId] ? await TOWNS[sceneId]() : (await loadRooms())[sceneId];
  return TOWN_SCENES[sceneId];
}

/** For tests and tools, which want to see them all. */
export async function loadAllTownScenes() {
  await Promise.all(Object.keys(TOWNS).map(loadTownScene));
  return Object.assign(TOWN_SCENES, await loadRooms());
}
