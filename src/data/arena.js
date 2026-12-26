// The Endless Sky-Arena: who waits in each wave and on which battlefield. The waves repeat their line-ups and maps
// for ever, only the level of the challengers keeps climbing.

import { CHAPTERS } from './chapters.js';

const ARENA_ROSTERS = [
  ['crimson_lancer', 'imperial_archer', 'imperial_mage', 'crimson_lancer'],
  ['storm_halberdier', 'imperial_archer', 'synod_acolyte', 'dock_reaver', 'imperial_mage'],
  ['imperial_captain', 'storm_halberdier', 'imperial_archer', 'synod_acolyte', 'tempest_harpy'],
  ['watchtower_warden', 'anchor_golem', 'aether_valkyrie', 'sky_alchemist', 'chrono_monk'],
  ['archon_valerius', 'aether_valkyrie', 'storm_forge_captain', 'imperial_sapper', 'chrono_monk'],
  ['inquisitor_vespera', 'anchor_golem', 'chrono_monk', 'aether_valkyrie', 'sky_alchemist', 'tempest_harpy'],
];

const SEARCH_RADIUS = 6; // tiles around a taken starting place

/**
 * Hands out starting places on a map that was drawn for fewer foes. The tile that was asked for when it is free, else
 * the nearest one that somebody can stand on, and never where a hero starts.
 */
function createPlaces({ map, heroSpawns }) {
  const taken = new Set((heroSpawns || []).map(({ gx, gz }) => `${gx},${gz}`));
  const isFree = (gx, gz) => {
    const cell = map.cells[gz]?.[gx];
    return Boolean(cell) && cell.t !== 'void' && cell.t !== 'water' && !cell.blocked && !taken.has(`${gx},${gz}`);
  };
  const findFree = ({ gx, gz }) => {
    for (let radius = 0; radius <= SEARCH_RADIUS; radius++) {
      for (let dz = -radius; dz <= radius; dz++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (Math.abs(dx) + Math.abs(dz) === radius && isFree(gx + dx, gz + dz)) return { gx: gx + dx, gz: gz + dz };
        }
      }
    }
    return { gx, gz };
  };
  return (wanted) => {
    const place = findFree(wanted);
    taken.add(`${place.gx},${place.gz}`);
    return place;
  };
}

/** The battle of a wave, with the same fields as a chapter. Every third wave has a champion in front. */
export function createArenaWave(wave) {
  const arenaMaps = [CHAPTERS[0], CHAPTERS[1], CHAPTERS[2], CHAPTERS[5]].filter(Boolean);
  const template = arenaMaps[(wave - 1) % arenaMaps.length];
  const pool = ARENA_ROSTERS[(wave - 1) % ARENA_ROSTERS.length];
  const baseLevel = 4 + Math.floor(wave * 1.3);
  const takePlace = createPlaces(template);
  const enemies = pool.map((archetype, i) => {
    const { gx, gz } = takePlace(template.enemies[i % template.enemies.length]);
    return { archetype, gx, gz, level: baseLevel + (i === 0 && wave % 3 === 0 ? 1 : 0) };
  });
  return {
    id: `arena_wave_${wave}`,
    code: `SKY-ARENA · WAVE ${wave}`,
    title: wave % 3 === 0 ? `Champion Wave ${wave}` : `Sky-Arena Trial — Wave ${wave}`,
    subtitle: `Escalating Gauntlet · Enemy Lv. ${baseLevel}`,
    objective: `Defeat all ${enemies.length} arena challengers to advance to Wave ${wave + 1}`,
    map: template.map,
    heroSpawns: template.heroSpawns,
    maxParty: Math.min(5, template.heroSpawns.length),
    enemies,
    introDialogue: [],
    victoryDialogue: [],
  };
}
