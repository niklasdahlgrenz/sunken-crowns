// How strong the heroes of a tale are: the same for every player. The numbers come from the campaign's own rules, asked of a
// campaign that nobody plays, so items and growth mean the same here and there.

import { CampaignState } from '../state.js';
import { REGION_LEVELS, TELLERS_KIT } from '../data/voyage/tellersKit.js';
import { hasKeepsake } from './cargo.js';

const known = new Map(); // 'tala/0' -> stats; they never change while the game runs

export const getTellersLevel = (region) => REGION_LEVELS[region];

export function getTellersEquip(heroId, region) {
  const [weapon, armor, accessory] = TELLERS_KIT[heroId][region];
  return { weapon, armor, accessory };
}

/** What `getHeroComputedStats` returns for a hero of the tale. Nothing of the real campaign counts. */
export function computeTellersStats(heroId, region) {
  const key = `${heroId}/${region}`;
  if (!known.has(key)) {
    const nobodys = new CampaignState();
    nobodys.awaitAdventure();
    Object.assign(nobodys.heroes[heroId], { level: getTellersLevel(region), equip: getTellersEquip(heroId, region) });
    known.set(key, nobodys.getHeroComputedStats(heroId));
  }
  return known.get(key);
}

/** The same for somebody of a crew, on the pages as in battle: The Glass Kampilan leaves everybody a quarter less health. */
export function getSailorStats(run, heroId) {
  const stats = computeTellersStats(heroId, run.region);
  if (!hasKeepsake(run, 'glass_kampilan')) return stats;
  return { ...stats, total: { ...stats.total, maxHp: Math.round(stats.total.maxHp * 0.75) } };
}

/** Health and MP in points. The voyage keeps shares, and an aura that gives more health gives a share of that as well. */
export function getSailorVitals(run, heroId, captainAura = null) {
  const { total } = getSailorStats(run, heroId);
  const maxHp = total.maxHp + (captainAura?.statBonus?.maxHp ?? 0);
  const maxMp = total.maxMp + (captainAura?.statBonus?.maxMp ?? 0);
  const { hp, mp } = run.vitals[heroId];
  return { hp: Math.max(1, Math.round(hp * maxHp)), maxHp, mp: Math.round(mp * maxMp), maxMp };
}
