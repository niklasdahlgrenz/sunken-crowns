// Every fight of the game under one name each: 'chapter:2', 'contract:ctr_reyna', 'veteran:ctr_reyna', 'arena:3'.

import { createArenaWave } from '../../src/data/arena.js';
import { CHAPTERS } from '../../src/data/chapters.js';
import { CONTRACTS, VETERAN_LEVELS, getContract } from '../../src/data/contracts.js';
import { WORLD_CITIES } from '../../src/data/worldData.js';
import { canHeal } from './tactics.mjs';

const CHAPTER_SPOTS = new Map(
  WORLD_CITIES.flatMap((city) => city.spots.filter((s) => s.kind === 'battle').map((spot) => [spot.chapterId, { city, spot }]))
);

function describeChapter(def) {
  const { city, spot } = CHAPTER_SPOTS.get(def.id);
  return {
    key: `chapter:${def.id}`,
    kind: 'chapter',
    def,
    code: def.code,
    title: def.title,
    cityId: city.id,
    level: def.recommendedLevel, // what the notice says
    seats: def.maxParty || def.heroSpawns.length,
    isStory: !def.isBounty,
    isOpen: (camp) => camp.isCityUnlocked(city.id) && camp.isChapterUnlocked(def.id) && (spot.isUnlocked?.(camp) ?? true),
    isWon: (camp) => camp.completedChapters.includes(def.id),
  };
}

function describeContract(def) {
  return {
    key: `contract:${def.id}`,
    kind: 'contract',
    def,
    code: def.code,
    title: def.title,
    cityId: def.cityId,
    level: def.level,
    seats: def.deploySpots.length,
    isStory: false,
    isOpen: (camp) => camp.isCityUnlocked(def.cityId) && camp.isContractUnlocked(def.id),
    isWon: (camp) => camp.isContractCleared(def.id),
  };
}

/** The ten chapters and bounties and every contract, in the order of the level their notice shows. */
export const FIGHTS = [...CHAPTERS.map(describeChapter), ...CONTRACTS.map(describeContract)].sort(
  (a, b) => a.level - b.level || Number(b.isStory) - Number(a.isStory)
);

export function getFight(key) {
  const [kind, id] = key.split(':');
  if (kind === 'veteran') {
    const fight = describeContract(getContract(id));
    return { ...fight, key, veteran: true, title: `${fight.title} (veteran)`, level: fight.level + VETERAN_LEVELS };
  }
  if (kind === 'arena') {
    const wave = Number(id);
    const def = createArenaWave(wave);
    return { key, kind, def, wave, code: def.code, title: def.title, level: def.enemies.at(-1).level, seats: def.maxParty };
  }
  const fight = FIGHTS.find((f) => f.key === key);
  if (!fight) throw new Error(`No such fight: ${key}`);
  return fight;
}

/** The highest and the average level of whoever waits there. */
export function getFoeLevels({ def, veteran }) {
  const levels = def.enemies.map((enemy) => enemy.level + (veteran ? VETERAN_LEVELS : 0));
  return { highest: Math.max(...levels), average: levels.reduce((a, b) => a + b, 0) / levels.length };
}

/** Rough strength of a hero, to fill the seats with: everything the party screen adds up. */
function ratePower(camp, heroId) {
  const { total } = camp.getHeroComputedStats(heroId);
  return total.maxHp * 0.4 + Math.max(total.atk, total.mag) * 2 + total.def + total.res + total.spd * 2;
}

/**
 * Tala leads, one healer comes along, and the strongest of the others take the remaining seats. Heroes who join as
 * the chapter starts count already; it is deploy() that lets them in.
 */
export function pickParty(camp, { def, seats, kind }) {
  const present = new Set([...camp.unlockedHeroes, ...(kind === 'chapter' ? def.unlocksOnStart : [])]);
  const byPower = [...present].sort((a, b) => ratePower(camp, b) - ratePower(camp, a));
  const healer = byPower.find((id) => id !== 'tala' && canHeal({ skills: camp.getHeroBattleLoadout(id).skills }));
  const wanted = ['tala', ...(seats > 2 && healer ? [healer] : []), ...byPower];
  return [...new Set(wanted)].slice(0, seats);
}

/** Does what the game does when the player presses Deploy, and returns the encounter to start. */
export function deploy(camp, { def, kind, veteran = false, wave }, party) {
  if (kind === 'chapter') {
    if (!def.isBounty) camp.currentChapterId = def.id;
    camp.unlockChapterHeroes(def.id);
  }
  if (kind === 'contract') camp.setContractParty(party);
  else camp.setBattleParty(party);
  return { kind, def, party, veteran, wave };
}
