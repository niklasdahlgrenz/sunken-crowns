// How a painted town stands in space, for the living towns (src/town). A town without an entry keeps the flat stage.
//
// All coordinates are percent of the painting, like in cityLayouts.js. Outlines that reach its edge (0 or 100) go on by
// themselves in the mirrored margin around it. Each town has its own file in ./towns, and its pictures in assets/towns
// are cut from the painting by tools/cut-town.mjs: run that again after changing `ground`, `rim`, `things`, `waters`,
// `erase` or `patches`. Everything but `ground`, `rim`, `things` and `evening` may be left out.
//
// TOWN_SCENES[cityId] = {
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
//     haze,     0..1, instead of the one that comes with its distance
//     shadow,   false for what throws none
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
//   sky,      { line, drift: [x, y], haze } clouds drift above `line` only, so mountains stay where they are
//   erase,    [outline, …] painted details that shall go: repainted from their surroundings
//   patches,  [{ at: outline, from: outline }] the empty stage in `at` is repainted with what is seen in `from`, where the
//             cutter chose something unfitting
//   mist,     [{ x, y, size, base, dense }] drifting banks of cloud; colours in `evening.mist: [top, bottom]`
//   chimneys, [{ x, y, base, size, color }] smoke out of the painted opening at x, y
//   windows,  [{ x, y, w, h, base, kind, color, glow, reach, pool }] what shines: x, y is its middle, `base` that of its
//             house or post. kind: 'window' (default), 'lantern', 'hearth' (flickers) or 'crystal'. `pool` is the radius
//             of the light on the ground below it, 5 .. 9; pale ground wants less. More in town/townGlow.js
//   air,      what floats, burns, drips and twinkles: { wind, dust, fires, steam, spray, glitter, petals, motes, fog,
//             sparkles, stars, lightning, birds }. Every field is explained at the top of town/townAir.js
//   evening,  the light of the hour. `sun` and `shade` light the figures, `shadow` (colour, strength) and `cast` (right,
//             toward the viewer) are the shadows on the ground, `haze` and `mist` colour the distance and the clouds;
//             `from`, `warm`, `cool`, `rich`, `spot`, `beams`, `bloom`, `vignette`, `grain` and `blur` belong to the
//             finished picture, see town/lens.js. Only `sun`, `shade`, `shadow` and `cast` have to be there
//   people,   [[y, factor], …] how large people are at a height of the painting, for houses of another scale: 1 is their
//             size in Banaue, where a door is a head taller than Tala; between the given heights it is interpolated
//   camera,   { near, far, wide } the zoom while Tala walks at the front (1) and at the back (1.1) of the painting: more
//             comes closer. `wide: 1` shows the whole town on arrival and at rest, 1.15 stays a little closer
//   title,    { name, line, top, x } the lettering on arrival, instead of the city's name and subtitle in worldData.js;
//             `top` is how far down the stage it stands, in percent (11), and `x` where its middle is (50): it reads best
//             above sky, beside whatever towers there
//   life,     what goes on besides the townsfolk, all optional: workers, children, birds. See town/townLife.js
// }

import { BANAUE_AERIE } from './towns/banaueAerie.js';
import { PORT_SOLIS } from './towns/portSolis.js';
import { MIST_HOLLOW } from './towns/mistHollow.js';
import { STORMWALL_BASTION } from './towns/stormwallBastion.js';
import { WATCHTOWER_OUTPOST } from './towns/watchtowerOutpost.js';
import { OBSERVATORY_QUARTER } from './towns/observatoryQuarter.js';
import { INTERIOR_MINA_CURIOS } from './towns/interiorMinaCurios.js';
import { EXTRA_INTERIOR_SCENES } from './towns/interiorsAll.js';

export const TOWN_SCENES = {
  banaue_aerie: BANAUE_AERIE,
  port_solis: PORT_SOLIS,
  mist_hollow: MIST_HOLLOW,
  stormwall_bastion: STORMWALL_BASTION,
  watchtower_outpost: WATCHTOWER_OUTPOST,
  observatory_quarter: OBSERVATORY_QUARTER,
  interior_mina_curios: INTERIOR_MINA_CURIOS,
  ...EXTRA_INTERIOR_SCENES,
};
