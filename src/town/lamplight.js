import { ASPECT, toPainting, uprightPoint } from './perspective.js';

// What the lamps of a town throw on whatever is near them after dark: on the ground, on walls and on people. For
// everything that stands still it is worked out once, when the town opens, and costs nothing afterwards; the shaders
// give back so much of its painted colour. townGlow.js draws the lamps themselves.

// How far each kind of light reaches, in units of space, and how strong it is right beside it.
const KINDS = {
  window: { reach: 7, strength: 0.42, color: [1, 0.68, 0.34] },
  lantern: { reach: 12, strength: 0.85, color: [1, 0.74, 0.42] },
  hearth: { reach: 11, strength: 0.85, color: [1, 0.62, 0.32] },
  crystal: { reach: 26, strength: 0.55, color: [0.42, 0.9, 1] },
};
const IN_A_ROOM = { reach: 1.5, high: 1.8 }; // the walls throw the light back, and it hardly climbs over them
const WHOLE_PAPER = [[0, 0], [100, 0], [100, 100], [0, 100]];
const WALL = 1.6; // percent of the painting over which the light ends at the outline of a room
const FIRE_REACH = 3.4; // of a fire, per percent of its height
const BEHIND = 2.5; // units; whatever stands that far in front of a lamp shows its dark side

/** Where a lamp hangs, as a text. A story may put a brighter one there, and it is still the lamp of that place. */
export const spotOf = ({ x, y }) => `${x},${y}`;

/**
 * A painted spot in units of space, but flat. The walls of a room are layers that stand far from each other, though they
 * meet in the picture; measured like this, light goes over their edges without a break.
 */
const flatten = ([x, y]) => [x, -y / ASPECT, 0];

/** 1 inside an outline, 0 outside, and softly from one to the other along its edge. */
function insideOf(outline, [x, y]) {
  let isInside = false;
  let nearest = Infinity;
  outline.forEach(([ax, ay], i) => {
    const [bx, by] = outline[(i + 1) % outline.length];
    if (ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay)) isInside = !isInside;
    const along = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    nearest = Math.min(nearest, Math.hypot(x - ax - along * (bx - ax), y - ay - along * (by - ay)));
  });
  return Math.min(1, Math.max(0, 0.5 + (isInside ? nearest : -nearest) / WALL));
}

/**
 * Every light of a scene: { at: [x, y, z], color, reach, strength, high, outline, window, share }; `high` makes the way up so
 * much longer, `outline` is that of the room they are in. The windows of a room are none. `window` is what the scene says
 * about the lamp, and `share` how brightly it burns for people who walk past, if somebody has to light it first.
 */
export function findLamps({ windows = [], air = {}, outline = WHOLE_PAPER }, isRoom = false) {
  const shining = windows.filter(({ kind = 'window' }) => !(isRoom && kind === 'window'));
  const lamps = shining.map((window) => {
    const { x, y, base, kind = 'window', color, glow = 1, shine } = window;
    const look = KINDS[kind];
    return { at: uprightPoint(x, y, base), color: color ?? look.color, reach: shine ?? look.reach, strength: look.strength * glow ** 0.5, window };
  });
  const fires = [air.fires ?? []].flat().map(({ x, y, base, size, color }) => ({
    at: uprightPoint(x, y - size * 0.35, base), color: color ?? KINDS.hearth.color, reach: size * FIRE_REACH, strength: 1,
  }));
  const all = [...lamps, ...fires];
  return isRoom ? all.map((lamp) => ({ ...lamp, outline, at: flatten(toPainting(lamp.at)), reach: lamp.reach * IN_A_ROOM.reach, high: IN_A_ROOM.high })) : all;
}

/** The light of all lamps at a point in space. `result` spares a new list for whoever asks in every frame. */
export function lampAt(lamps, point, result = [0, 0, 0]) {
  result.fill(0);
  const outline = lamps[0]?.outline;
  const spot = outline && toPainting(point);
  const share = outline ? insideOf(outline, spot) : 1;
  if (share === 0) return result;
  const [x, y, z] = outline ? flatten(spot) : point;
  for (const { at, color, reach, strength, high = 1, share: burning = 1 } of lamps) {
    const distance = Math.hypot(x - at[0], (y - at[1]) * (y > at[1] ? high : 1), z - at[2]);
    if (distance >= reach) continue;
    const fade = (1 - distance / reach) ** 2;
    const side = Math.min(1, Math.max(0.15, 1 - (z - at[2]) / BEHIND));
    // The ground is lit from above, however far in front of the lamp it lies.
    const light = fade * strength * burning * (y < 0.5 ? 1 : side);
    for (let i = 0; i < 3; i++) result[i] += color[i] * light;
  }
  // Two lamps side by side do not burn a hole into the picture.
  for (let i = 0; i < 3; i++) result[i] = (1 - Math.exp(-1.25 * result[i])) * share;
  return result;
}
