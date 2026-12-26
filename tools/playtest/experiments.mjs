// "What if": small changes to a company or a battle inside the lab, to find out where a result comes from and whether a
// proposal would help. The game itself stays as it is. Written as name or name:number, for example critCap:50.

import { SKILLS, getHeroSkills } from '../../src/data/roster.js';
import { WORLD_CITIES, WORLD_SHOPS } from '../../src/data/worldData.js';
import { startCampaign } from './saves.mjs';

const eachHero = (campaign, change) => campaign.unlockedHeroes.forEach((id) => change(campaign.heroes[id], id));

const MIST_REPUTATION = 340; // the isUnlocked() of Mist-Hollow in src/data/worldData.js

/** Changed in the data of the game itself, for journeys and battles, in every thread of the run. */
const WORLD = {
  /** Everything reputation opens needs `factor` times as much of it: goods in the shops and the way to Mist-Hollow. */
  repGates(factor) {
    for (const { items = [], cards = [], packs = [] } of Object.values(WORLD_SHOPS)) {
      for (const goods of [...items, ...cards, ...packs]) goods.minRep *= factor;
    }
    WORLD_CITIES.find(({ id }) => id === 'mist_hollow').isUnlocked = ({ world }) =>
      world.keyItems.includes('mist_hollow_chart') || world.reputation >= MIST_REPUTATION * factor;
  },
  /** Attacks that can strike several units at once, whoever uses them. */
  areaPower(factor) {
    for (const skill of Object.values(SKILLS)) if (skill.target === 'enemy' && (skill.aoe || skill.linePierce)) skill.power *= factor;
  },
};

/** Taken away from the company before the battle. */
const COMPANY = {
  starterGear(campaign) {
    const { heroes } = startCampaign();
    eachHero(campaign, (hero, id) => (hero.equip = { ...heroes[id].equip }));
  },
  noJunctions: (campaign) => eachHero(campaign, (hero) => (hero.junctionCard = null)),
  noRunes: (campaign) => eachHero(campaign, (hero) => (hero.runes = { weapon: null, armor: null })),
  noAnvil: (campaign) => (campaign.world.itemUpgrades = {}),
  noMastery: (campaign) => (campaign.getTriadMasteryBonuses = () => ({ uniqueCount: 0, unlockedTiers: [], totals: emptyBonus() })),
  noRanks: (campaign) => eachHero(campaign, (hero) => (hero.skillRanks = {})),
  noTree: (campaign) =>
    eachHero(campaign, (hero, id) => Object.assign(hero, { equippedSkills: getHeroSkills(id, hero.level).slice(0, 4), equippedReaction: null, equippedSupport: null })),
};

/** Changed when everybody stands on the board. Whoever arrives later, and stats after a level-up, are not reached. */
const BATTLE = {
  critCap: ({ units }, limit) => heroesOf(units).forEach(({ stats }) => (stats.crit = Math.min(stats.crit, limit))),
  heroPower: ({ units }, factor) => heroesOf(units).forEach(({ stats }) => scale(stats, ['atk', 'mag'], factor)),
  speedCap: ({ units }, limit) => heroesOf(units).forEach(({ stats }) => (stats.spd = Math.min(stats.spd, limit))),
  noValor: (battle) => Object.defineProperty(battle, 'valor', { get: () => 0, set() {} }),
  foeHp: ({ units }, factor) =>
    foesOf(units).forEach((unit) => {
      scale(unit.stats, ['maxHp'], factor);
      unit.hp = unit.stats.maxHp;
    }),
  foePower: ({ units }, factor) => foesOf(units).forEach(({ stats }) => scale(stats, ['atk', 'mag'], factor)),
  foeSpeed: ({ units }, extra) => foesOf(units).forEach(({ stats }) => (stats.spd += extra)),
};

const heroesOf = (units) => units.filter((unit) => unit.heroId);
const foesOf = (units) => units.filter((unit) => !unit.heroId);
const emptyBonus = () => ({ maxHp: 0, maxMp: 0, atk: 0, mag: 0, def: 0, res: 0, spd: 0, mov: 0, jmp: 0, crit: 0 });
const scale = (stats, names, factor) => names.forEach((name) => (stats[name] = Math.round(stats[name] * factor)));

/** 'critCap:50,noRunes' as [{ name, amount }]. */
export function readExperiments(text = '') {
  return text.split(',').filter(Boolean).map((word) => {
    const [name, amount] = word.split(':');
    const known = { ...WORLD, ...COMPANY, ...BATTLE, foeLevels: true };
    if (!Object.hasOwn(known, name)) throw new Error(`No such experiment: ${name}. There are: ${Object.keys(known).join(', ')}`);
    return { name, amount: Number(amount) };
  });
}

let isWorldChanged = false;

/** Changes the world once per thread: a run has one list of experiments. */
export function changeWorld(experiments = []) {
  if (isWorldChanged) return;
  isWorldChanged = true;
  for (const { name, amount } of experiments) WORLD[name]?.(amount);
}

export function changeCompany(campaign, experiments) {
  for (const { name } of experiments) COMPANY[name]?.(campaign);
}

/** The fight with stronger foes: they grow by the game's own rules. */
export function changeDefinition(def, experiments) {
  const levels = experiments.find(({ name }) => name === 'foeLevels')?.amount;
  return levels ? { ...def, enemies: def.enemies.map((enemy) => ({ ...enemy, level: enemy.level + levels })) } : def;
}

export function changeBattle(battle, experiments) {
  for (const { name, amount } of experiments) BATTLE[name]?.(battle, amount);
}
