// Turns order.mjs and figures.mjs into what a painter gets: the written orders and the floor plans that go with them.
//
//   node docs/areas/make-guides.mjs                 checks the plans, writes orders/*.md and guides/*.png
//   node docs/areas/make-guides.mjs --check         only checks: can one walk everywhere, is every way at an edge …
//   node docs/areas/make-guides.mjs --text          checks and writes the orders, without the pictures and the browser
//   node docs/areas/make-guides.mjs --only=<id>,<id>  draws only these floor plans
//
// A floor plan shows an image generator what lies where. It is not a picture for the game and is never shown in it. The
// pictures need an installed Chrome, Edge or Chromium, like the other tools.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CITY_LAYOUTS, findPath, groundDistance, isWalkable, nearestDoorstep } from '../../src/data/cityLayouts.js';
import { AREAS as BUILT } from '../../src/data/areas.js';
import { getWalkScene } from '../../src/data/cityScenes.js';
import { UP, groundPoint, toPainting } from '../../src/town/perspective.js';
import { launchBrowser } from '../../tests/browser/driver.mjs';
import { AREAS, CITIES } from './order.mjs';
import { FIGURES, FIGURE_NEGATIVE, FIGURE_STYLE, FIGURE_TAIL, NO_PORTRAIT, RESERVE, SHARED } from './figures.mjs';

const folder = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(folder, '../..');
const WIDTH = 1344;
const HEIGHT = 756;
const LONGEST_PROMPT = 4000; // characters: some generators cut off what comes after

// =========================================================================
// SIZES
// =========================================================================
const DOOR = 1.4; // a door is this much higher than a grown-up: people wear hats, and in Port Solis it looks right
const PEOPLE_SIZE = 5.4; // as in src/town/townEngine.js: the height of a figure's picture, in units of space
const BODY = 0.9; // the part of that picture which the figure fills

/** The height of a grown-up whose feet stand at `y`, in percent of the painting. */
function heightAt({ people: [[backY, back], [frontY, front]] }, y) {
  return back + ((front - back) * (y - backY)) / (frontY - backY);
}

/** `people` for the scene file: the factors that give figures the ordered height, rounded. */
function getPeopleFactors({ people }) {
  return people.map(([y, height]) => {
    const head = groundPoint(50, y).map((value, axis) => value + UP[axis] * PEOPLE_SIZE);
    const usual = (y - toPainting(head)[1]) * BODY;
    return [y, Math.round((height / usual) * 100) / 100];
  });
}

const round = (value) => String(Math.round(value * 10) / 10);

/** The box around a zone: [left, top, right, bottom]. */
function boxOf({ box, outline }) {
  if (box) return box;
  const xs = outline.map(([x]) => x);
  const ys = outline.map(([, y]) => y);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

const cornersOf = ([left, top, right, bottom]) => [[left, top], [right, top], [right, bottom], [left, bottom]];

const ellipseIn = ([left, top, right, bottom]) =>
  Array.from({ length: 32 }, (_, i) => (i / 32) * Math.PI * 2).map((angle) => [
    (left + right + Math.cos(angle) * (right - left)) / 2, (top + bottom + Math.sin(angle) * (bottom - top)) / 2,
  ]);

/** The outline of a zone as it is drawn. */
const shapeOf = ({ box, outline, round: isRound }) => outline ?? (isRound ? ellipseIn(box) : cornersOf(box));

/** The ground of the plan as a layout of the game, so that the game's own rules check it. */
function layoutOf(area) {
  const layout = { ground: area.walk, holes: area.zones.filter(({ foot }) => foot).map(({ foot }) => cornersOf(foot)) };
  const [x, y] = area.exits[0].at;
  const inside = [[0, 0], [2, 0], [-2, 0], [0, -2], [0, 2], [0, 4]].find(([dx, dy]) => isWalkable(layout, x + dx, y + dy));
  layout.spawn = inside ? { x: x + inside[0], y: y + inside[1] } : { x, y };
  return layout;
}

function shareOfGround(layout) {
  let cells = 0;
  for (let y = 0; y < 100; y++) for (let x = 0; x < 100; x++) if (isWalkable(layout, x + 0.5, y + 0.5)) cells += 1;
  return Math.round(cells / 100);
}

// =========================================================================
// CHECKING
// =========================================================================
const EDGES = {
  left: ([x]) => x <= 3, right: ([x]) => x >= 97, bottom: ([, y]) => y >= 97, arch: ([x, y]) => x > 10 && x < 90 && y < 75,
};

/** A free spot at the height `y`, as close to the middle as possible: for the gray figure that shows the size. */
function findStand(area, layout, y) {
  const xs = Array.from({ length: 45 }, (_, i) => [50 + i, 50 - i]).flat();
  const taken = spotsOf(area).map(({ at }) => at);
  const isFree = (x, room) =>
    [-3, 0, 3].every((dx) => isWalkable(layout, x + dx, y)) && taken.every(([a, b]) => groundDistance(a, b, x, y) > room);
  return xs.find((x) => isFree(x, 11)) ?? xs.find((x) => isFree(x, 5));
}

/** Everything a plan asks for on the ground, with how far beside the ground it may lie. */
function spotsOf({ exits, doors, places, secret }) {
  return [
    ...exits.map(({ to, at }) => ({ name: `way to ${to}`, at, reach: 5 })),
    ...doors.map(({ at }, i) => ({ name: `door ${i + 1}`, at, reach: 5 })),
    ...places.map(({ at }, i) => ({ name: `place ${i + 1}`, at, reach: 1.5 })),
    { name: 'secret', at: secret.at, reach: 4 },
  ];
}

/** The other end of a way: written at the area for the city itself, and at the other area for a way between two. */
function farEnd(area, exit) {
  if (exit.there) return exit.there;
  return AREAS.find(({ id }) => id === exit.to)?.exits.find(({ to }) => to === area.id)?.at;
}

function checkHubEnd(area, { to, there }) {
  const [x, y] = there;
  const problems = [];
  const door = nearestDoorstep(CITY_LAYOUTS[to], x, y);
  if (groundDistance(door.x, door.y, x, y) >= 6) problems.push(`the way at ${there} of ${to} hangs in the air`);
  const others = [
    ...getWalkScene(to).spots.filter((spot) => spot.id !== `path_${area.id}`),
    ...AREAS.filter(({ id }) => id !== area.id).flatMap(({ id, exits }) =>
      exits.filter((exit) => exit.to === to).map((exit) => ({ id, x: exit.there[0], y: exit.there[1] }))
    ),
  ];
  for (const other of others) {
    if (groundDistance(x, y, other.x, other.y) <= 7) problems.push(`the way at ${there} of ${to} is too close to ${other.id}`);
  }
  return problems;
}

/** What would go wrong if a painter followed this plan to the letter. */
function findProblems(area) {
  const problems = [];
  const layout = layoutOf(area);
  for (const zone of area.zones) {
    for (const [x, y] of zone.outline ?? cornersOf(zone.box)) {
      if (x < 0 || x > 100 || y < 0 || y > 100) problems.push(`${zone.name} leaves the painting`);
    }
  }
  const spots = spotsOf(area);
  for (const { name, at: [x, y], reach } of spots) {
    const door = nearestDoorstep(layout, x, y);
    const beside = groundDistance(door.x, door.y, x, y);
    if (beside > reach) problems.push(`${name} is ${round(beside)} away from the ground`);
    const end = findPath(layout, layout.spawn, door).at(-1);
    if (groundDistance(end.x, end.y, door.x, door.y) > 1) problems.push(`${name} cannot be reached`);
  }
  spots.forEach((spot, i) => {
    for (const other of spots.slice(i + 1)) {
      const apart = groundDistance(...spot.at, ...other.at);
      if (apart <= 7) problems.push(`${spot.name} and ${other.name} are only ${round(apart)} apart`);
    }
  });
  for (const exit of area.exits) {
    if (!EDGES[exit.side](exit.at)) problems.push(`the way to ${exit.to} is not at its edge (${exit.side})`);
    if (!farEnd(area, exit) && !BUILT[exit.to]) problems.push(`the way to ${exit.to} has no other end`);
    if (exit.there) problems.push(...checkHubEnd(area, exit));
  }
  for (const { at: [x, y] } of area.doors) {
    const top = y - heightAt(area, y) * DOOR;
    const house = area.zones.some((zone) => {
      const [left, upper, right] = boxOf(zone);
      return x >= left && x <= right && top >= upper && ['building', 'landmark', 'land', 'thing'].includes(zone.kind);
    });
    if (!house) problems.push(`the door at ${x}, ${y} belongs to no building`);
  }
  for (const [y] of area.people) {
    if (!findStand(area, layout, y)) problems.push(`nobody can stand at y ${y}`);
  }
  const share = shareOfGround(layout);
  if (share < 26) problems.push(`only ${share} % of the painting is ground to walk on`);
  const { length } = writePrompt(area);
  if (length > LONGEST_PROMPT) problems.push(`the prompt has ${length} characters`);
  return problems;
}

// =========================================================================
// THE PROMPT
// =========================================================================
/** A negative list must hold only what is unwanted: what follows a colon or semicolon explains it to people. */
const withoutReason = (text) => text.split(/[;:]/)[0];

const STYLE = [
  'Paint one wide storybook scene, 16:9.',
  'Image 1 is the style reference: use its brush, paper, ink lines and materials ({look}), as if the same painter had gone on to the next place, but none of its buildings, and not its hour or colors of the sky.',
  'Image 2 is only a floor plan: take over what lies where, never its flat colors, lines, arrows, letters or gray figures.',
  'Technique: traditional watercolor on visibly grained paper, dark sepia ink outlines of uneven width, heavier around silhouettes and thin inside, soft washes, loving handmade detail.',
  'View: looking down at about 30 degrees, as from a third-floor window, straight ahead, level horizon, mild perspective.',
].join(' ');

const TAIL = [
  'The scene is empty: no people, no animals, no writing.',
  'The ground is one large open surface, seen completely; it runs out of the picture along the lower edge.',
  'Nothing stands in the foreground, and the lower edge cuts off no railing, wall, barrel or plant.',
  'Everything that stands shows its whole foot on the ground.',
].join(' ');

const NEGATIVE = [
  'people', 'faces', 'silhouettes', 'animals', 'birds', 'letters', 'numbers', 'signature', 'watermark', 'arrows', 'grid',
  'flat color areas', 'frame', 'white paper border', 'vignette', 'objects in the foreground', 'railing across the front',
  'objects cut off by the lower edge', 'low angle', 'bird’s-eye map', 'fish-eye', 'tilted horizon', 'photograph', '3D render',
  'airbrush', 'neon colors', 'heavy black shadows', 'depth blur',
];

/** Where a zone lies, for the text: “x 57–73, y 9–38”. */
function placeOf(zone) {
  const [left, top, right, bottom] = boxOf(zone).map(round);
  return `x ${left}–${right}, y ${top}–${bottom}`;
}

const SIDES = { left: 'at the left edge', right: 'at the right edge', bottom: 'at the lower edge', arch: 'inside the picture' };

function placeOfExit({ side, at: [x, y] }) {
  if (side === 'bottom') return `${SIDES.bottom}, x ${round(x)}`;
  return side === 'arch' ? `x ${round(x)}, foot at y ${round(y)}` : `${SIDES[side]}, y ${round(y)}`;
}

const doorHeight = (area, y) => round(heightAt(area, y) * DOOR);

function writePrompt(area) {
  const [[backY, back], [frontY, front]] = area.people;
  const layout = area.zones.map((zone) => `${zone.paint} (${placeOf(zone)})`).join('; ');
  const exits = area.exits.map((exit) => `${placeOfExit(exit)}: ${exit.paint}`).join('; ');
  const doors = area.doors.map(({ at: [x, y], paint }) => `${paint} (x ${x}, foot at y ${y}, ${doorHeight(area, y)} high)`).join('; ');
  const places = area.places.filter(({ paint }) => paint).map(({ paint, at: [x, y] }) => `${paint} (${x}, ${y})`).join('; ');
  return [
    STYLE.replace('{look}', CITIES[area.city].look),
    area.scene,
    `Light: ${area.mood.light}. Hour: ${area.mood.hour}.`,
    `Layout from back to front, in percent of the picture, x from the left, y from the top (never paint the numbers): ${layout}.`,
    `Ground: ${area.ground}, wide and open.`,
    `Ways out, as wide as three people and free: ${exits}.`,
    `Doors: ${doors}.`,
    `Low details beside the ground, never in the way: ${places}.`,
    `A hidden corner: ${area.secret.paint} (${area.secret.at.join(', ')}).`,
    `Scale: a grown-up would be ${back} high at y ${backY} and ${front} high at y ${frontY}; doors clearly higher than that, railings to the hip.`,
    `Paint these whole, each with a closed ink outline before a plain calm backdrop, touching nothing else: ${area.moves.map(({ paint }) => paint).join('; ')}.`,
    TAIL,
  ].join('\n');
}

// =========================================================================
// THE WRITTEN ORDER
// =========================================================================
const table = (head, rows) => [head, head.map(() => '---'), ...rows].map((row) => `| ${row.join(' | ')} |`).join('\n');
const block = (text, language = '') => `\`\`\`${language}\n${text}\n\`\`\``;
const list = (items) => items.map((item) => `- ${item}`).join('\n');
const tasks = (items) => items.map((item) => `- [ ] ${item}`).join('\n');
const quote = (text) => `'${text.replaceAll("'", '’')}'`;
const point = ([x, y]) => `{ x: ${x}, y: ${y} }`;

const GENERATED = '<!-- Written by docs/areas/make-guides.mjs from order.mjs and figures.mjs: change it there. -->';

/** The names of the areas on the way, for a place that the city itself has no way to. */
function needsFirst(area) {
  return area.exits.some(({ to, there }) => there || BUILT[to]) ? [] : area.exits.map(({ to }) => `\`${to}\``);
}

function writeChecklist(area) {
  const [[backY, back], [frontY, front]] = area.people;
  const share = shareOfGround(layoutOf(area));
  return tasks([
    `It is ${WIDTH} × ${HEIGHT}, or was larger in 16:9 and has been scaled down, without a border.`,
    'Beside the reference picture it looks as if the same hand had painted it: paper grain, uneven ink lines, soft washes.',
    `The hour is right at first sight: ${area.mood.hour}.`,
    `A gray figure ${back} % high at y ${backY} and one ${front} % high at y ${frontY} fit to doors, steps and railings (lay the floor plan over the picture at half strength).`,
    ...area.doors.map(({ at: [x, y], paint }) => `The door at ${x}, ${y} (${paint}) is ${round(heightAt(area, y) * 1.2)} to ${round(heightAt(area, y) * 1.7)} % high.`),
    `About ${share} % of the picture is ground to walk on (a quarter is the least), in one piece, and lighter or darker than people’s clothes in most places.`,
    ...area.exits.map((exit) => `Free way out ${placeOfExit(exit)}, wide enough for three people.`),
    'No person, animal, letter or number anywhere, also not small in the distance.',
    'Nothing is cut off by the lower edge, and nothing in front hides the ground.',
    'Everything under “What moves” is there, whole, with a plain backdrop behind it.',
    ...area.accept,
  ]);
}

function writeOrder(area, place) {
  const city = CITIES[area.city];
  const needs = needsFirst(area);
  const references = [
    `Image 1, style: \`${city.reference}\``,
    `Image 2, floor plan: \`docs/areas/guides/${area.id}.png\``,
    ...(area.extraReference ? [`Image 3, only for the landmark: \`${area.extraReference}\``] : []),
  ];
  return [
    GENERATED,
    `# ${area.name}\n\n${city.name} · \`${area.id}\` · number ${place} of ${AREAS.length}`,
    list([
      `Save as \`assets/areas/${area.id}.jpg\`, ${WIDTH} × ${HEIGHT} pixels, JPEG quality 88 to 92, sRGB.`,
      ...references,
      ...(needs.length > 0 ? [`There is no way here from the city itself: one of ${needs.join(', ')} has to be in the game first.`] : []),
    ]),
    `![Floor plan](../guides/${area.id}.png)\n\nGreen: ground to walk on, stays empty. White dots: places for people. Yellow square: the hidden corner. Arrows: ways out. Gray figures: a grown-up at the back and at the front. Gray-green: land one cannot walk on.`,
    `## The place\n\n${area.what}\n\n${area.why}`,
    table(['Mood', ''], [
      ['Hour', area.mood.hour], ['Light', area.mood.light], ['Palette', area.mood.palette], ['Different from the rest of the city', area.mood.apart],
    ]),
    `## Prompt\n\nPaste it in one piece and attach the pictures in the order above. Without room for pictures, the prompt still works; leave out the two sentences about them.\n\n${block(writePrompt(area), 'text')}`,
    `Negative list, for generators that have a field for it (otherwise add “Avoid:” and the list to the prompt):\n\n${block([...NEGATIVE, ...area.avoid.map(withoutReason)].join(', '), 'text')}`,
    `## Composition\n\nIn percent of the painting, x from the left, y from the top. From back to front:`,
    table(['What', 'Where', 'How it looks'], area.zones.map((zone) => [zone.name.toLowerCase(), placeOf(zone), zone.paint])),
    table(['Ways, doors, corners', 'Where', 'How it looks', 'In the game'], [
      ...area.exits.map((exit) => [SIDES[exit.side], exit.at.join(', '), exit.paint, `to \`${exit.to}\``]),
      ...area.doors.map(({ at, paint, room }) => ['door', `${at.join(', ')}; ${doorHeight(area, at[1])} high`, paint, room]),
      ...area.places.map(({ at, by, paint }) => ['place for somebody', at.join(', '), by ?? paint, '']),
      ['hidden corner', area.secret.at.join(', '), area.secret.paint, 'a secret'],
    ]),
    list([
      `**Ground:** ${area.ground}; about ${shareOfGround(layoutOf(area))} % of the picture.`,
      `**Far away:** ${area.far}`,
      `**Water:** ${area.water}`,
      `**Size of a grown-up:** ${area.people.map(([y, height]) => `${height} % of the picture’s height with the feet at y ${y}`).join(', ')}.`,
    ]),
    `## What moves\n\nThe game cuts these out and moves them. They need a clear outline all around and a plain backdrop, and must not touch each other.`,
    table(['What', 'Field in the scene file'], area.moves.map(({ paint, as }) => [paint, `\`${as}\``])),
    `## Not in this picture\n\n${list(area.avoid)}`,
    `## Accept or reject\n\n${writeChecklist(area)}`,
    `## Start of the area file\n\nFor \`src/data/areas/\`, see step 4 in the [README](../README.md). Move the numbers to where things really are in the finished painting.`,
    block(writeAreaStart(area), 'js'),
  ].join('\n\n') + '\n';
}

function writeAreaStart(area) {
  const ways = area.exits.map((exit) => {
    const there = farEnd(area, exit);
    const note = there ? '' : ` // set \`there\`: a free spot at an edge or arch of ${BUILT[exit.to].name}`;
    return `    { to: '${exit.to}', here: ${point(exit.at)}, there: ${there ? point(there) : '[50, 50]'} },${note}`;
  });
  return [
    `  id: '${area.id}',`,
    `  cityId: '${area.city}',`,
    `  name: ${quote(area.name)},`,
    `  subtitle: ${quote(area.subtitle)},`,
    `  summary: ${quote(area.summary)},`,
    `  plan: { x: ${area.plan.x}, y: ${area.plan.y} },`,
    '  paths: [ // each way only once: leave out those that the other area’s file has already',
    ...ways,
    '  ],',
    `  // in scene: people: ${JSON.stringify(getPeopleFactors(area)).replaceAll(',', ', ')},`,
  ].join('\n');
}

// =========================================================================
// FIGURES
// =========================================================================
function writeFigurePrompt({ look, pose }) {
  return `${FIGURE_STYLE}\n${look}\n${pose}\n${FIGURE_TAIL}`;
}

function writeFigures() {
  return [
    GENERATED,
    '# Figures that are still missing',
    'The fifteen figures that would help most, in this order. Who is listed here wears somebody else’s body today.',
    table(['', 'Who', 'Where one meets them', 'What they look like today'], FIGURES.map(({ name, where, now }, i) => [i + 1, name, where, now])),
    `## How every figure is painted\n\n${list([
      '1344 × 756 pixels, one figure, background flat pure magenta `#FF00FF`. The game cuts out what is not magenta, so nothing pink or purple-red may touch the outline, and there is no shadow on the ground.',
      'The figure is 484 pixels high: top of the hair or hat at y 152, soles at y 636, in the middle at x 672, nothing outside of x 440 to 900. A child fills the same height; the game makes it smaller.',
      'It faces right, in three-quarter view. Both legs can be seen from the knee down and stand slightly apart, with magenta between them. Nothing hangs in front of the legs: no weapon, bag, long hem or cloak. The walking legs are cut out along them.',
      'About three heads high, watercolor with a thin dark ink outline, like `assets/npc_sprite_tam.jpg` (children, townspeople) and `assets/npc_sprite_archon_valerius.jpg` (armor), which go along as image 1.',
    ])}`,
    `Negative list for all of them:\n\n${block(FIGURE_NEGATIVE, 'text')}`,
    ...FIGURES.map((figure, i) => [
      `## ${i + 1}. ${figure.name}`,
      list([
        `Save as \`assets/npc_sprite_${figure.key}.jpg\`; sprite key \`${figure.key}\`.`,
        `Image 1, style: \`assets/npc_sprite_${figure.like}.jpg\`${figure.reference ? `. Image 2, the person: \`${figure.reference}\`` : ''}.`,
        `Today: ${figure.now}.`,
        `Afterwards: ${figure.after}`,
      ]),
      block(writeFigurePrompt(figure), 'text'),
      `Reject it if: ${figure.reject}`,
    ].join('\n\n')),
    `## Accept or reject, for every figure\n\n${tasks([
      'One figure, completely in the picture, nothing else, no ground, no shadow.',
      'The magenta is the same everywhere, right up to the ink line; none of it is in the clothes.',
      'It faces right, and both feet stand on the same line, a foot’s width apart or a little more.',
      'Covering everything above the knee with a hand, one still sees two separate legs.',
      'As a black silhouette it cannot be mistaken for anybody else in the same town.',
      'Beside image 1 the head has the same size, and the ink line the same width.',
    ])}`,
    `## From picture to person\n\n${list([
      '`src/data/townspeopleArt.js` has four lists that need an entry with the new key: `TOWNSPEOPLE_SHEETS` (the file), `TOWNSPEOPLE_FIGURES` (`x0`, `x1`: the columns around the figure; `head`: left, top and size of the square around the head; `feet`: the middle between the feet), `TOWNSPEOPLE_CAST`, and `TOWNSPEOPLE_RIGS` (the outlines of both legs in percent of the cut-out picture; copy a neighbor with the same clothes and correct it).',
      'With a portrait of 512 × 512 pixels, `assets/portrait_<key>.jpg`, also `TOWNSPEOPLE_PORTRAITS`. Without one the game shows the head of the figure.',
      '`TOWNSPEOPLE_CAST` is spread into `CAST` last, so an entry there replaces an older one with the same key. A figure with a new key also has to be named where the person appears: see “Afterwards” above.',
      '`node --test tests/sprite-cast.test.mjs` checks files, keys, both legs, and that nobody in a town shares a figure.',
      'Then look at the figure walking: `node tools/look-at-town.mjs <city id> <folder> bare put,<x>,<y> wait,900 shot,a`.',
    ])}`,
    `## Who shares a figure today\n\n${table(['Figure', 'Worn by'], SHARED)}`,
    `## Who has no painted portrait\n\nThey have a figure of their own, and the game shows its head enlarged. In the order in which a portrait would help (512 × 512, cream paper, like \`assets/portrait_suri.jpg\`):\n\n${list(NO_PORTRAIT)}`,
    `## After the fifteen\n\n${list(RESERVE)}`,
  ].join('\n\n') + '\n';
}

// =========================================================================
// THE FLOOR PLAN
// =========================================================================
const COLORS = {
  sky: '#bfe3ff', far: '#d5cff0', land: '#b9c4b0', water: '#4f9be8', building: '#e79a55', walk: '#d9ef8b', bridge: '#c3dc6c',
  landmark: '#f05a78', thing: '#b48cd9', mark: '#e9f6bd', cloth: '#f3b3e6', light: '#fff3a0',
};
const UNDER_THE_GROUND = ['sky', 'far', 'land', 'building', 'water', 'light'];

function isInside(points, x, y) {
  return isWalkable({ ground: [points], holes: [] }, x, y);
}

/** The middle of the largest part of each shape that is not hidden by the ones after it; null when nothing is left. */
function findMiddles(shapes) {
  const STEP = 2;
  const cells = [];
  for (let y = STEP / 2; y < 100; y += STEP) {
    for (let x = STEP / 2; x < 100; x += STEP) cells.push({ x, y, top: shapes.findLastIndex(({ points }) => isInside(points, x, y)) });
  }
  return shapes.map((_, index) => {
    const others = cells.filter(({ top }) => top !== index);
    let best = null;
    for (const { x, y } of cells.filter(({ top }) => top === index)) {
      const toEdge = Math.min(x / 1.6, (100 - x) / 1.6, y, 100 - y); // labels are wide, so room at the sides counts less
      const room = others.reduce((least, other) => Math.min(least, Math.hypot((other.x - x) / 1.6, other.y - y)), toEdge);
      if (!best || room > best.room) best = { x, y, room };
    }
    return best;
  });
}

/** Everything on a floor plan as plain shapes and labels, so that the page only has to draw them. */
function planGuide(area) {
  const isUnder = ({ kind, foot }) => UNDER_THE_GROUND.includes(kind) && !foot;
  const layout = layoutOf(area);
  const shapes = [
    ...area.zones.filter(isUnder).map((zone) => ({ zone, points: shapeOf(zone) })),
    ...area.walk.map((points) => ({ points })),
    ...area.zones.filter((zone) => !isUnder(zone)).map((zone) => ({ zone, points: shapeOf(zone) })),
  ];
  const middles = findMiddles(shapes);
  return {
    title: `FLOOR PLAN, NOT ART: ${area.name}`,
    backdrop: COLORS.land,
    shapes: shapes.map(({ zone, points }) => ({ points, fill: COLORS[zone?.kind ?? 'walk'], clear: zone?.kind === 'light' })),
    names: shapes.flatMap(({ zone }, i) => (zone && middles[i] ? [{ text: zone.name, ...middles[i], strong: zone.kind === 'landmark' }] : [])),
    doors: area.doors.map(({ at: [x, y] }) => ({ x, y, height: heightAt(area, y) * DOOR })),
    exits: area.exits.map(({ to, side, at: [x, y] }) => ({ side, x, y, text: `WAY TO ${(AREAS.find(({ id }) => id === to)?.name ?? BUILT[to]?.name ?? CITIES[to].name).toUpperCase()}` })),
    places: area.places.map(({ at }) => at),
    secret: area.secret.at,
    figures: area.people.map(([y, height]) => ({ x: findStand(area, layout, y) ?? 50, y, height })),
  };
}

/** Runs in the page: draws a plan and returns it as a PNG. */
function drawGuide(plan, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const px = (x) => (x / 100) * width;
  const py = (y) => (y / 100) * height;
  const trace = (points) => {
    ctx.beginPath();
    points.forEach(([x, y]) => ctx.lineTo(px(x), py(y)));
    ctx.closePath();
  };
  ctx.fillStyle = plan.backdrop;
  ctx.fillRect(0, 0, width, height);
  for (const { fill, points, clear } of plan.shapes) {
    trace(points);
    ctx.globalAlpha = clear ? 0.55 : 1;
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.stroke();
  }

  // Ten-percent lines: obviously a drawing board, and handy to read positions from.
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
  for (let i = 10; i < 100; i += 10) {
    ctx.beginPath();
    ctx.moveTo(px(i), 0);
    ctx.lineTo(px(i), height);
    ctx.moveTo(0, py(i));
    ctx.lineTo(width, py(i));
    ctx.stroke();
  }

  for (const { x, y, height: tall } of plan.doors) {
    const h = py(tall);
    ctx.fillStyle = '#5a2f10';
    ctx.fillRect(px(x) - h * 0.27, py(y) - h, h * 0.54, h);
  }
  for (const [x, y] of plan.places) {
    ctx.beginPath();
    ctx.arc(px(x), py(y), 8, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#222222';
    ctx.stroke();
  }
  const [sx, sy] = plan.secret;
  ctx.fillStyle = '#111111';
  ctx.fillRect(px(sx) - 9, py(sy) - 9, 18, 18);
  ctx.fillStyle = '#ffd400';
  ctx.fillRect(px(sx) - 5, py(sy) - 5, 10, 10);

  for (const { x, y, height: tall } of plan.figures) {
    const h = py(tall);
    ctx.fillStyle = '#6b6b6b';
    ctx.beginPath();
    ctx.arc(px(x), py(y) - h * 0.84, h * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(px(x) - h * 0.17, py(y) - h * 0.68, h * 0.34, h * 0.4, h * 0.08);
    ctx.fill();
    ctx.fillRect(px(x) - h * 0.14, py(y) - h * 0.3, h * 0.11, h * 0.3);
    ctx.fillRect(px(x) + h * 0.03, py(y) - h * 0.3, h * 0.11, h * 0.3);
  }

  const ARROWS = { left: [-1, 0], right: [1, 0], bottom: [0, 1], arch: [0, -1] };
  for (const { side, x, y } of plan.exits) {
    const [ax, ay] = ARROWS[side];
    const [tx, ty] = side === 'arch' ? [px(x), py(y) - 26] : [px(x) + ax * 14, py(y) + ay * 6];
    const at = (forward, across) => ctx.lineTo(tx - ax * forward - ay * across, ty - ay * forward + ax * across);
    ctx.beginPath();
    [[0, 0], [26, 22], [26, 9], [58, 9], [58, -9], [26, -9], [26, -22]].forEach(([forward, across]) => at(forward, across));
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#d00000';
    ctx.stroke();
  }

  // Labels look for a free place near where they belong.
  const placed = [];
  const keepFree = (x, y, w, h) => placed.push({ x, y, w, h });
  plan.figures.forEach(({ x, y, height: tall }) => keepFree(px(x) - 22, py(y - tall), 44, py(tall)));
  plan.doors.forEach(({ x, y, height: tall }) => keepFree(px(x) - 20, py(y - tall), 40, py(tall)));
  plan.places.forEach(([x, y]) => keepFree(px(x) - 10, py(y) - 10, 20, 20));
  plan.exits.forEach(({ side, x, y }) => {
    const [ax, ay] = ARROWS[side];
    keepFree(px(x) - ax * 24 - 34, py(y) - ay * 24 - 26 + (side === 'arch' ? -8 : 0), 68, 52);
  });
  keepFree(px(sx) - 10, py(sy) - 10, 20, 20);
  const write = (text, x, y, { size = 15, color = '#111111', paper = 'rgba(255, 255, 255, 0.86)' } = {}) => {
    ctx.font = `700 ${size}px Consolas, Menlo, monospace`;
    const w = ctx.measureText(text).width + 10;
    const h = size + 7;
    const near = [];
    for (let ring = 0; ring < 9; ring++) {
      for (let turn = 0; turn < (ring ? 12 : 1); turn++) {
        const angle = (turn / 12) * Math.PI * 2 + Math.PI / 2;
        near.push([Math.cos(angle) * ring * 26, Math.sin(angle) * ring * 15]);
      }
    }
    const spots = near.map(([dx, dy]) => ({
      x: Math.min(width - w - 2, Math.max(2, x + dx - w / 2)), y: Math.min(height - h - 2, Math.max(2, y + dy - h / 2)), w, h,
    }));
    const isFree = (a) => placed.every((b) => a.x + a.w < b.x || b.x + b.w < a.x || a.y + a.h < b.y || b.y + b.h < a.y);
    const spot = spots.find(isFree) ?? spots[0];
    placed.push(spot);
    ctx.fillStyle = paper;
    ctx.fillRect(spot.x, spot.y, w, h);
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(text, spot.x + 5, spot.y + h / 2 + 1);
  };
  write(plan.title, width / 2, 16, { size: 17, color: '#ffffff', paper: '#111111' });
  plan.exits.forEach(({ text, side, x, y }) => {
    const [ax, ay] = ARROWS[side];
    write(text, px(x) - ax * 90, py(y) - ay * 62 + (side === 'bottom' ? 0 : 36), { color: '#ffffff', paper: '#d00000' });
  });
  plan.names.forEach(({ text, x, y, strong }) => write(strong ? `LANDMARK: ${text}` : text, px(x), py(y), strong ? { size: 17, color: '#ffffff', paper: '#a8123a' } : {}));
  plan.doors.forEach(({ x, y }) => write('DOOR', px(x), py(y) + 12, { size: 13 }));
  write('SECRET', px(sx), py(sy) + 20, { size: 13, color: '#ffd400', paper: '#111111' });
  write('WALK HERE, KEEP EMPTY', width / 2, py(87), { size: 17, color: '#111111', paper: '#ffffff' });
  plan.figures.forEach(({ x, y, height: tall }) => write(`GROWN-UP ${tall} %`, px(x) + 70, py(y) - py(tall) / 2, { size: 13, paper: '#dddddd' }));
  return canvas.toDataURL('image/png');
}

async function makeGuides(areas) {
  // Ends by itself and closes its browser; an outside `timeout` would leave the browser running.
  setTimeout(() => {
    console.log('Gave up: this took too long.');
    process.exit(1);
  }, 240_000).unref();
  await mkdir(path.join(folder, 'guides'), { recursive: true });
  const browser = await launchBrowser({ width: 900, height: 600 });
  try {
    const page = await browser.newPage();
    for (const area of areas) {
      const picture = await page.eval(drawGuide, planGuide(area), WIDTH, HEIGHT);
      await writeFile(path.join(folder, 'guides', `${area.id}.png`), Buffer.from(picture.split(',')[1], 'base64'));
      console.log(`guides/${area.id}.png`);
    }
  } finally {
    await browser.close();
  }
}

// =========================================================================
// THE LIST IN THE README
// =========================================================================
const LIST = /<!-- list: start -->[\s\S]*<!-- list: end -->/;

function writeList() {
  const rows = AREAS.map((area, i) => [
    i + 1, `[${area.name}](orders/${area.id}.md)`, `\`${area.id}\``, CITIES[area.city].name, area.mood.hour,
    needsFirst(area).length > 0 ? `only with ${needsFirst(area).join(' or ')}` : '',
  ]);
  return `<!-- list: start -->\n${table(['', 'Area', 'Id', 'City', 'Hour', 'Note'], rows)}\n<!-- list: end -->`;
}

async function writeTexts() {
  await mkdir(path.join(folder, 'orders'), { recursive: true });
  await Promise.all(AREAS.map((area, i) => writeFile(path.join(folder, 'orders', `${area.id}.md`), writeOrder(area, i + 1))));
  await writeFile(path.join(folder, 'figures.md'), writeFigures());
  const readme = path.join(folder, 'README.md');
  if (existsSync(readme)) await writeFile(readme, (await readFile(readme, 'utf8')).replace(LIST, writeList));
}

const options = process.argv.slice(2);
const only = options.find((option) => option.startsWith('--only='))?.slice(7).split(',');
let hasProblems = false;
for (const area of AREAS) {
  const problems = findProblems(area);
  hasProblems ||= problems.length > 0;
  const state = existsSync(path.join(root, 'assets/areas', `${area.id}.jpg`)) ? ', painting exists' : '';
  console.log(`${area.id}: ${shareOfGround(layoutOf(area))} % ground, prompt ${writePrompt(area).length} characters${state}`);
  problems.forEach((problem) => console.log(`  ! ${problem}`));
}
for (const figure of FIGURES) {
  for (const file of [`assets/npc_sprite_${figure.like}.jpg`, figure.reference].filter(Boolean)) {
    if (!existsSync(path.join(root, file))) console.log(`  ! ${figure.name}: ${file} does not exist`);
  }
}
if (hasProblems) process.exitCode = 1;
if (!options.includes('--check')) {
  await writeTexts();
  if (!options.includes('--text')) await makeGuides(AREAS.filter(({ id }) => !only || only.includes(id)));
}
process.exit(); // without waiting for connections that the browser left open
