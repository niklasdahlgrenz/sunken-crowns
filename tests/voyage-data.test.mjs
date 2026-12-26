// Everything The Endless Sky names must exist: fighters, items, cards, pictures, music. And its texts are read by everybody, so
// they are spelled the way a book spells them.

import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { installStorage } from './helpers/browserless.mjs';

installStorage();
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { createGrid } = await import('../src/battle/rules.js');
const { BATTLE_WEATHERS } = await import('../src/data/battleWeather.js');
const { ITEMS } = await import('../src/data/items.js');
const { ENEMY_ARCHETYPES, HERO_DEFS, HERO_ORDER, SKILLS } = await import('../src/data/roster.js');
const { CONSUMABLES } = await import('../src/data/runes.js');
const { CAST } = await import('../src/data/spriteCast.js');
const { ELEMENTS, TRIAD_CARDS } = await import('../src/data/triad.js');
const { ACHIEVEMENTS } = await import('../src/data/worldData.js');
const { CampaignState } = await import('../src/state.js');

const { FIELD_TILES, REGIONS } = await import('../src/data/voyage/battlefields.js');
const { BOSSES } = await import('../src/data/voyage/bosses.js');
const dials = await import('../src/data/voyage/dials.js');
const { DUEL_TIERS, VOYAGE_DUELISTS } = await import('../src/data/voyage/duelists.js');
const { PARCEL_THANKS, VOYAGE_EVENTS } = await import('../src/data/voyage/events.js');
const { DEEDS, VOYAGE_FEATS } = await import('../src/data/voyage/feats.js');
const { KEEPSAKES } = await import('../src/data/voyage/keepsakes.js');
const { LAID_CARDS } = await import('../src/data/voyage/laidCards.js');
const { MERCHANTS, PRICES } = await import('../src/data/voyage/merchants.js');
const { TRUE_PAGES } = await import('../src/data/voyage/pages.js');
const { FOE_LEVELS, ROSTERS } = await import('../src/data/voyage/rosters.js');
const tales = await import('../src/data/voyage/tales.js');
const { REGION_LEVELS, TELLERS_KIT } = await import('../src/data/voyage/tellersKit.js');
const { TWISTS } = await import('../src/data/voyage/twists.js');
const { WHIMS, WINDS } = await import('../src/data/voyage/winds.js');
const { EFFECT_NAMES } = await import('../src/voyage/effects.js');
const { meetStop } = await import('../src/voyage/run.js');
const { getBattleMap } = await import('../src/voyage/stops.js');
const { computeTellersStats, getTellersEquip, getTellersLevel } = await import('../src/voyage/tellersStats.js');
const { describeEvent } = await import('../src/voyage/telling.js');
const { getWindRules } = await import('../src/voyage/winds.js');
const { begin } = await import('./helpers/voyage.mjs');

const RARITIES = new Set(dials.RARITIES);
const known = (catalog, ids, what) => {
  for (const id of ids) assert.ok(Object.hasOwn(catalog, id), `${what}: ${id}`);
};
const isPicture = (file) => existsSync(path.join(root, file));

describe('the places', () => {
  test('are maps of the game with room for everybody', () => {
    assert.equal(REGIONS.length, 3);
    const fields = REGIONS.flatMap(({ battlefields, bossField }) => [...battlefields, bossField]);
    assert.equal(new Set(fields).size, 15);
    assert.deepEqual(Object.keys(FIELD_TILES).sort(), [...fields].sort());
    const mostFoes = Math.max(...ROSTERS.flat().map((roster) => roster.length));
    for (const id of fields) {
      const map = getBattleMap(id);
      assert.ok(map, id);
      const grid = createGrid(map);
      const { heroes, foes } = FIELD_TILES[id];
      assert.equal(heroes.length, dials.PARTY_SIZE, id);
      assert.ok(foes.length >= mostFoes, `${id} has room for ${foes.length} foes`);
      const all = [...heroes, ...foes];
      assert.equal(new Set(all.map(String)).size, all.length, `${id}: two on one tile`);
      for (const [gx, gz] of all) assert.ok(grid.isWalkable(gx, gz), `${id}: ${gx},${gz}`);
    }
    for (const { painting, boss } of REGIONS) {
      assert.ok(isPicture(painting), painting);
      assert.ok(BOSSES[boss], boss);
    }
  });

  test('sound like something', async () => {
    const source = await readFile(path.join(root, 'src/music.js'), 'utf8');
    const tracks = [...REGIONS.map((region) => region.music), ...Object.values(BOSSES).map((boss) => boss.music)];
    for (const track of new Set(tracks)) assert.ok(new RegExp(`^\\s*'?${track}'?: \\{`, 'm').test(source), track);
  });
});

describe('the foes', () => {
  test('are fighters of the game, with levels that rise', () => {
    known(ENEMY_ARCHETYPES, ROSTERS.flat(2), 'a roster');
    for (const rosters of ROSTERS) assert.ok(rosters.length >= 6);
    const levels = FOE_LEVELS.flatMap(({ opening, second, third, boss }) => [opening, second, third, boss]);
    assert.deepEqual(levels, [5, 6, 8, 8, 9, 10, 11, 12, 11, 12, 13, 13]);
    assert.deepEqual(REGIONS.map(({ boss }) => BOSSES[boss].level), FOE_LEVELS.map(({ boss }) => boss));
  });

  test('bosses are who they say they are', () => {
    for (const boss of Object.values(BOSSES)) {
      known(ENEMY_ARCHETYPES, [boss.archetype, ...boss.company, ...boss.guise.phases.flatMap(({ summon = [] }) => summon.map(({ archetype }) => archetype))], boss.guise.name);
      known(SKILLS, [...boss.guise.skills, ...(boss.wheel ?? []).flatMap(({ skills }) => skills)], boss.guise.name);
      known(BATTLE_WEATHERS, (boss.wheel ?? []).map(({ weather }) => weather), boss.guise.name);
      known(CAST, boss.dialogue.map(({ spriteKey }) => spriteKey), boss.guise.name);
      assert.ok(boss.beaten && boss.title.title && boss.title.subtitle);
      if (boss.duel) known(TRIAD_CARDS, boss.duel.deck, boss.guise.name);
    }
  });
});

describe('the teller’s kit', () => {
  /** The health of the heroes by region. If this changes, the whole mode has a new balance: see dials.js. */
  const EXPECTED_KIT_HP = {
    tala: [124, 144, 158], kaelen: [120, 138, 152], astrid: [190, 226, 262], lucian: [145, 168, 200],
    elowen: [114, 114, 126], corvus: [104, 102, 112], vaan: [126, 144, 158], dorian: [114, 130, 142],
  };

  test('fits everybody who wears it', () => {
    const campaign = new CampaignState();
    assert.deepEqual(Object.keys(TELLERS_KIT).sort(), [...HERO_ORDER].sort());
    for (const id of HERO_ORDER) {
      for (const region of [0, 1, 2]) {
        const items = Object.entries(getTellersEquip(id, region)).filter(([, item]) => item);
        known(ITEMS, items.map(([, item]) => item), id);
        for (const [slot, item] of items) {
          assert.equal(ITEMS[item].slot, slot, `${id}: ${item}`);
          assert.ok(campaign.canEquip(id, item), `${id} cannot wear ${item}`);
        }
        assert.equal(getTellersLevel(region), REGION_LEVELS[region]);
      }
    }
  });

  test('makes them exactly as strong as when the mode was balanced', () => {
    const table = Object.fromEntries(HERO_ORDER.map((id) => [id, [0, 1, 2].map((region) => computeTellersStats(id, region).total.maxHp)]));
    assert.deepEqual(table, EXPECTED_KIT_HP);
  });

  test('does not depend on the campaign, and nobody can change it', () => {
    const { maxHp } = computeTellersStats('tala', 0).total;
    const campaign = new CampaignState();
    campaign.heroes.tala.level = 20;
    campaign.save();
    assert.equal(computeTellersStats('tala', 0).total.maxHp, maxHp);
    assert.equal(computeTellersStats('tala', 0), computeTellersStats('tala', 0), 'computed once');
  });
});

describe('the cards', () => {
  const FIELDS = {
    figure: ['archetype'], weather: ['weather'], aura: ['heroId'], lend: ['skill'], opening: [],
  };
  const OPENING = new Set(['ct', 'foeCt', 'aegis', 'heal', 'mp', 'mark', 'foeMov', 'jmp', 'crit', 'valor', 'foeHurt', 'rise', 'risesAll', 'late', 'equalHp', 'buttonsAfter']);

  test('do something, every single one of the game', () => {
    assert.deepEqual(Object.keys(LAID_CARDS).sort(), Object.keys(TRIAD_CARDS).sort());
    for (const [id, { kind, line, ...fields }] of Object.entries(LAID_CARDS)) {
      assert.ok(FIELDS[kind], `${id}: ${kind}`);
      for (const field of FIELDS[kind]) assert.ok(fields[field], `${id} needs ${field}`);
      const extra = Object.keys(fields).filter((field) => !FIELDS[kind].includes(field) && !OPENING.has(field));
      assert.deepEqual(extra, [], id);
      assert.ok(kind !== 'opening' || Object.keys(fields).length > 0, `${id} does nothing`);
      assert.match(line, /^“/, id);
    }
    const all = Object.values(LAID_CARDS);
    const pick = (kind, field) => all.filter((card) => card.kind === kind).map((card) => card[field]);
    known(ENEMY_ARCHETYPES, pick('figure', 'archetype'), 'a figure');
    known(BATTLE_WEATHERS, pick('weather', 'weather'), 'a weather');
    known(HERO_DEFS, pick('aura', 'heroId'), 'an aura');
    known(SKILLS, pick('lend', 'skill'), 'a lent skill');
  });

  test('of the start are seven different ones of level 1', () => {
    assert.equal(new Set(dials.START_HAND).size, 7);
    for (const id of dials.START_HAND) assert.equal(TRIAD_CARDS[id].level, 1, id);
    known(CONSUMABLES, [...Object.keys(dials.START_SUPPLIES), ...Object.keys(PRICES.supply)], 'the pouch');
  });

  test('are enough on every level for a table, an offer and a shelf', () => {
    const count = (level) => Object.values(TRIAD_CARDS).filter((card) => card.level === level).length;
    for (const { levels, rules } of DUEL_TIERS) {
      for (const level of new Set(levels)) assert.ok(count(level) >= levels.filter((other) => other === level).length);
      assert.ok(Object.keys(rules).every((rule) => ['same', 'plus', 'elemental', 'tide'].includes(rule)));
    }
    assert.ok(Object.keys(ELEMENTS).length > 0);
  });
});

describe('the people', () => {
  test('have a face', () => {
    known(CAST, [...VOYAGE_DUELISTS.map(({ speaker }) => speaker), ...VOYAGE_EVENTS.map(({ speaker }) => speaker), ...MERCHANTS.map(({ id }) => id)], 'a face');
    for (const list of [VOYAGE_DUELISTS, MERCHANTS, VOYAGE_EVENTS, WHIMS]) assert.equal(new Set(list.map(({ id }) => id)).size, list.length);
  });
});

/** Every effect of an event, also the ones inside of chances and riddles. */
function listEffects(event) {
  const open = (effects) => effects.flatMap((effect) => [effect, ...(effect.oneOf ?? []).flatMap(([, , inner]) => open(inner))]);
  return [...event.answers.flatMap(({ effects }) => open(effects)), ...open(event.right?.effects ?? []), ...open(event.wrong?.effects ?? [])];
}

describe('the events', () => {
  test('only use effects that exist, with things that exist', () => {
    for (const event of [...VOYAGE_EVENTS, { id: 'thanks', answers: [PARCEL_THANKS] }]) {
      for (const effect of listEffects(event)) {
        const place = `${event.id}: ${JSON.stringify(effect)}`;
        assert.equal(EFFECT_NAMES.filter((name) => name in effect).length, 1, place);
        if (effect.keepsake) assert.ok(KEEPSAKES[effect.keepsake] || RARITIES.has(effect.keepsake) || effect.keepsake === '{lastKeepsake}', place);
        if (effect.orRarity || effect.rarity) assert.ok(RARITIES.has(effect.orRarity ?? effect.rarity), place);
        if (effect.keepsake && !RARITIES.has(effect.keepsake)) assert.ok(effect.orRarity, `${place} needs something for a company that has it`);
        if (effect.card) known(TRIAD_CARDS, [effect.card], place);
        if (effect.supply) known(CONSUMABLES, [effect.supply], place);
        if (effect.next?.twist) known(TWISTS, [effect.next.twist], place);
        if (effect.next?.weather) known(BATTLE_WEATHERS, [effect.next.weather], place);
        for (const share of [effect.heal, effect.hurt, effect.share].filter((value) => value !== undefined)) assert.ok(share > 0 && share <= 1, place);
        if (effect.oneOf) assert.ok(effect.oneOf.every(([weight, text]) => weight > 0 && text), place);
      }
    }
  });

  test('can be answered by somebody without a single button, with five cards', () => {
    const poor = { ...begin(1), buttons: 0, hand: { village_sparrow: 5 }, keepsakes: [], step: 'chart', stop: null, asks: [], regions: Array(3).fill({ kinds: 'vbdemtbvb', links: [0, 0] }) };
    for (const event of VOYAGE_EVENTS) {
      const run = meetStop({ ...poor, region: event.regions[0] - 1, column: 1, lane: 0, flags: event.needs ?? [] });
      const { answers } = describeEvent({ ...run, stop: { ...run.stop, event: event.id } });
      assert.ok(answers.some(({ bar }) => bar === null), event.id);
      assert.ok(answers.length >= 2 && answers.length <= 4, event.id);
    }
  });

  test('ask for a price that is also taken', () => {
    for (const { id, answers } of VOYAGE_EVENTS) {
      for (const { price = 0, effects } of answers) {
        const paid = effects.reduce((sum, { buttons = 0 }) => sum - Math.min(0, buttons), 0);
        assert.equal(paid, price, id);
      }
    }
  });

  test('have a painting and a place', () => {
    for (const { id, painting, regions, needs = [], text, title } of VOYAGE_EVENTS) {
      assert.ok(isPicture(`assets/${painting}.jpg`), `${id}: ${painting}`);
      assert.ok(regions.length > 0 && regions.every((region) => [1, 2, 3].includes(region)), id);
      assert.ok(text.length >= 1 && title, id);
      const flags = VOYAGE_EVENTS.flatMap(listEffects).map(({ flag }) => flag);
      for (const flag of needs) assert.ok(flags.includes(flag), `${id} waits for ${flag} for ever`);
    }
  });
});

describe('the rest', () => {
  test('nine winds, nine pages, ten whims, seven feats', () => {
    assert.deepEqual([WINDS.length, TRUE_PAGES.length, WHIMS.length, VOYAGE_FEATS.length], [9, 9, 10, 7]);
    const names = Object.keys(getWindRules(0)).sort();
    for (const wind of WINDS.keys()) assert.deepEqual(Object.keys(getWindRules(wind)).sort(), names);
    known(KEEPSAKES, WHIMS.map(({ keepsake }) => keepsake), 'a whim');
    known(TWISTS, WHIMS.map(({ twist }) => twist).filter(Boolean), 'a whim');
    const taken = new Set(ACHIEVEMENTS.filter(({ id }) => !id.startsWith('voyage_')).map(({ name }) => name));
    for (const { id, name, desc, rewardText, check } of VOYAGE_FEATS) assert.ok(id && name && desc && rewardText && check && !taken.has(name), id);
    assert.equal(Object.keys(DEEDS).length, 5);
  });

  test('there is a line for every place, boss and rarity', () => {
    const fields = REGIONS.flatMap(({ battlefields }) => battlefields);
    assert.deepEqual(Object.keys(tales.FIELD_TALES).sort(), [...fields].sort());
    known(tales.REGION_LINES, REGIONS.map(({ id }) => id), 'a region');
    known(tales.LETTER_TRICKS, Object.keys(BOSSES), 'a letter');
    for (const weights of [...dials.KEEPSAKE_WEIGHTS.region, dials.KEEPSAKE_WEIGHTS.elite, dials.KEEPSAKE_WEIGHTS.boss]) {
      assert.deepEqual(Object.keys(weights), dials.RARITIES);
      assert.equal(Object.values(weights).reduce((a, b) => a + b, 0), 100);
    }
  });
});

test('every text is spelled like a book', async () => {
  const files = (await readdir(path.join(root, 'src/data/voyage'))).filter((file) => file.endsWith('.js'));
  const problems = [];
  const read = (value, place) => {
    if (typeof value === 'string') {
      const isText = /\s/.test(value) && !value.startsWith('./');
      if (!isText) return;
      if (/['"]/.test(value)) problems.push(`${place}: straight quotes in ${value}`);
      if (/\.\.\.|\s-\s|--|\s{2}|\s$/.test(value)) problems.push(`${place}: ${value}`);
      if ((value.match(/“/g) ?? []).length !== (value.match(/”/g) ?? []).length) problems.push(`${place}: a quote is never closed: ${value}`);
      if (/\b(colour|favourite|grey|harbour|honour|neighbour|centre|travell|realis|recognis|practis|theatre)/i.test(value)) problems.push(`${place}: British spelling: ${value}`);
    } else if (value && typeof value === 'object') {
      for (const [key, inner] of Object.entries(value)) read(inner, `${place}.${key}`);
    }
  };
  for (const file of files) read({ ...(await import(`../src/data/voyage/${file}`)) }, file);
  assert.deepEqual(problems, []);
});
