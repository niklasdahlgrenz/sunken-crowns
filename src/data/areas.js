// The areas of a city: places beyond its first painting that Tala reaches on foot, each a painting of its own.
//
// Everything about an area is in one file in ./areas, so a new one is that file, its painting and its cut layers. To add
// one: put the painting in assets/areas, write the file, add it to PAINTED below and run tools/cut-town.mjs <area id>.
// An area without a painting has no place in the game: nothing leads there and nobody mentions it.
//
// {
//   id, cityId, name, subtitle, skyGradient,   as for a city in worldData.js
//   summary,    one sentence for the city plan
//   music,      a track of music.js that plays here instead of the city's own
//   plan,       { x, y } where it lies on the city plan, in percent; the city's first painting hangs in the middle, across from its areas
//   paths,      [{ to, here, there, when?, lockText? }] a way between this area and `to`, another area or the city itself.
//               `here` and `there` are { x, y }: where it leaves this painting and where it leaves the other one, close to
//               an edge or an archway. Whoever comes along it arrives at that same spot. While `when(campaign)` is false
//               the way is closed, and `lockText` says why
//   spots,      what can be used, as in a city: npc, shop, battle, board, examine … (see worldData.js), and `rest`, a fire or a
//               bench where everybody rests for free. `examineLines` may be a function of the campaign that returns lines,
//               and `sound` a sound of sounds.js that is heard with them; `getAside(campaign)` of a rest is one more sentence.
//               An npc who also strolls in the city names that stroller in `isAlso`, and has `hours` as in routines.js:
//               while a story needs her down there, she is not here
//   secrets,    hidden finds, as `extraSecrets` of a city
//   people,     strolling townspeople, as in townsfolk.js
//   banter,     what companions remark here, as COMPANION_BANTER in townsfolk.js
//   layout,     where one can walk, as in cityLayouts.js
//   scene,      how the painting stands in space, as in townScenes.js
//   hours,      the hour it was painted at and what its other hours look like, as in TOWN_HOURS of townHours.js. Left out, it
//               is taken for one painted by day
//   sounds,     { beds, calls } what is heard here behind the music, as for a city in surroundings.js. Left out, it is the city
//               outdoors; behind thick walls no market and no birds are heard, so a hall or a cave has sounds of its own
// }

import { BANAUE_CAMP } from './areas/banaueCamp.js';
import { BANAUE_ROOST } from './areas/banaueRoost.js';
import { STORMWALL_CAUSEWAY } from './areas/stormwallCauseway.js';
import { MIST_SANCTUM } from './areas/mistSanctum.js';
import { OBSERVATORY_STEPS } from './areas/observatorySteps.js';
import { STORMWALL_VAULT } from './areas/stormwallVault.js';
import { WATCHTOWER_ANCHOR } from './areas/watchtowerAnchor.js';
import { SOLIS_DOCKS } from './areas/solisDocks.js';
import { SOLIS_LANTERN } from './areas/solisLantern.js';
import { MIST_CHAPEL } from './areas/mistChapel.js';
import { MIST_FEN } from './areas/mistFen.js';

const PAINTED = [
  BANAUE_CAMP, BANAUE_ROOST, STORMWALL_CAUSEWAY, MIST_SANCTUM, OBSERVATORY_STEPS,
  STORMWALL_VAULT, WATCHTOWER_ANCHOR, SOLIS_DOCKS, SOLIS_LANTERN, MIST_CHAPEL, MIST_FEN,
];

export const AREAS = Object.fromEntries(PAINTED.map((area) => [area.id, area]));

/** One field of every area by area id, for the catalogs that are kept by scene: { banaue_camp: … }. */
export function collectFromAreas(field) {
  return Object.fromEntries(PAINTED.filter((area) => area[field]).map((area) => [area.id, area[field]]));
}

export function getCityAreas(cityId) {
  return PAINTED.filter((area) => area.cityId === cityId);
}

/** Every way that leaves a scene (a city or an area): { to, at, arriveAt, when, lockText }. */
export function getPaths(sceneId) {
  return PAINTED.flatMap(({ id, paths }) =>
    paths.flatMap(({ to, here, there, when, lockText }) => {
      const isKnown = Object.hasOwn(AREAS, to) || AREAS[id].cityId === to;
      if (!isKnown) return []; // a way to an area that is still to be painted
      if (id === sceneId) return [{ to, at: here, arriveAt: there, when, lockText }];
      if (to === sceneId) return [{ to: id, at: there, arriveAt: here, when, lockText }];
      return [];
    })
  );
}

const isOpen = (path, campaign) => !path.when || path.when(campaign);

/** The scenes on the way from one part of a city to another, without the first one; null when there is no open way. */
export function findWay(fromId, toId, campaign) {
  const cameFrom = new Map([[fromId, null]]);
  const waiting = [fromId];
  while (waiting.length > 0) {
    const sceneId = waiting.shift();
    if (sceneId === toId) {
      const way = [];
      for (let id = toId; id !== fromId; id = cameFrom.get(id)) way.unshift(id);
      return way;
    }
    for (const path of getPaths(sceneId)) {
      if (cameFrom.has(path.to) || !isOpen(path, campaign)) continue;
      cameFrom.set(path.to, sceneId);
      waiting.push(path.to);
    }
  }
  return null;
}
