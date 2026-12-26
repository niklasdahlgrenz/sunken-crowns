import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ENEMY_ARCHETYPES, HERO_DEFS, SKILLS } from '../src/data/roster.js';

const SPRITES = [
  'tala', 'kaelen', 'astrid', 'lucian', 'elowen', 'corvus', 'vaan', 'dorian', 'alaric', 'soldier', 'enemy_archer', 'enemy_mage',
  'lion_knight', 'arcanist', 'ranger', 'sorceress', 'huntress', 'halberdier', 'hooded_sage', 'pikeman',
  'drowned_queen', 'sky_queen', 'drowned_guard', 'mist_arcanist', 'poacher', 'reaver', 'storm_halberdier',
  'smuggler', 'first_falconer', 'captain_varo', 'warden_malrik',
  'archon_valerius', 'inquisitor_vespera', 'sovereign_echo', 'tempest_harpy', 'anchor_golem', 'chrono_monk',
  'sky_alchemist', 'imperial_sapper', 'aether_valkyrie', 'storm_forge_captain', 'captain_reyna', 'warlord_hadrik', 'sir_aldric',
];
const EFFECTS = [
  'slash', 'arrow', 'bolt', 'hawk', 'wind_slash', 'gunblade', 'holy_slash', 'sanctuary', 'dragoon_jump', 'flare',
  'frost', 'holy_ray', 'solar_slash', 'tide', 'chill', 'drain', 'thunder', 'shadow_slash', 'red_spiral',
  'card_flick', 'card_fan', 'card_seal', 'wild_joker', 'royal_flush', 'deck_buff', 'shield_bash', 'aegis_dome',
  'valkyrie_charge', 'wyvern_sweep', 'feather_volley', 'buckshot', 'sniper_shot', 'starfall', 'chrono_seal',
  'white_whorl', 'quake', 'alchemical',
];
const PASSIVES = Object.values(HERO_DEFS).map((hero) => hero.passive.id);

// Lowest and highest value at level 1. Those who only appear late in the campaign sit at the upper end.
const REGULAR = {
  maxHp: [56, 120], maxMp: [16, 46], atk: [8, 24], mag: [6, 25], def: [6, 16], res: [6, 15],
  spd: [10, 17], mov: [3, 4], jmp: [1, 2], crit: [5, 12],
};
const BOSS = {
  maxHp: [96, 260], maxMp: [24, 96], atk: [12, 34], mag: [10, 32], def: [10, 17], res: [8, 18],
  spd: [11, 18], mov: [3, 4], jmp: [1, 2], crit: [10, 18],
};

const within = (value, [lowest, highest]) => value >= lowest && value <= highest;
const assertPlainText = (text, where) => assert.ok(text && !/['"]/.test(text), `${where}: ${text}`);

test('every skill has a cost, a range and an effect the game knows', () => {
  for (const [id, skill] of Object.entries(SKILLS)) {
    assert.equal(skill.id, id);
    assertPlainText(skill.name, id);
    assertPlainText(skill.desc, id);
    assert.ok(['atk', 'mag'].includes(skill.scale), id);
    assert.ok(['enemy', 'ally'].includes(skill.target), id);
    assert.ok(skill.mpCost === 0 || within(skill.mpCost, [8, 20]), `${id}: ${skill.mpCost} MP`);
    assert.ok(
      within(skill.power, [0.6, 1.55]) || (skill.power === 0 && (skill.grantTaunt || skill.grantBuff)),
      `${id}: power ${skill.power}`
    );
    assert.ok(skill.minRange >= 0 && skill.minRange <= skill.maxRange && skill.maxRange <= 5, id);
    assert.ok(EFFECTS.includes(skill.vfx), `${id}: ${skill.vfx}`);
    if (skill.inflict) assert.ok(['marked', 'burn', 'chill'].includes(skill.inflict), id);
    if (skill.drain !== undefined) assert.ok(within(skill.drain, [0.1, 1]), id);
  }
});

test('every enemy has a figure, a voice, known skills and stats inside the power band', () => {
  for (const [id, enemy] of Object.entries(ENEMY_ARCHETYPES)) {
    assertPlainText(enemy.name, id);
    assertPlainText(enemy.role, id);
    assert.ok(SPRITES.includes(enemy.spriteKey), `${id}: ${enemy.spriteKey}`);
    assert.ok(enemy.barks.length >= 2, id);
    enemy.barks.forEach((bark) => assertPlainText(bark, id));
    assert.equal(SKILLS[enemy.basicSkill].mpCost, 0, `${id} needs a free attack`);
    enemy.skills.forEach((skill) => assert.ok(SKILLS[skill], `${id}: ${skill}`));
    if (enemy.passive) assert.ok(PASSIVES.includes(enemy.passive.id), `${id}: ${enemy.passive.id}`);
    for (const [stat, band] of Object.entries(enemy.isBoss ? BOSS : REGULAR)) {
      assert.ok(within(enemy.stats[stat], band), `${id}: ${stat} ${enemy.stats[stat]}`);
    }
  }
});

test('boss phases come one after the other and call regular soldiers', () => {
  for (const [id, { isBoss, phases = [] }] of Object.entries(ENEMY_ARCHETYPES)) {
    assert.ok(isBoss || phases.length === 0, id);
    let previous = 1;
    for (const phase of phases) {
      assert.ok(phase.hpBelow > 0 && phase.hpBelow < previous, `${id}: phase below ${phase.hpBelow}`);
      previous = phase.hpBelow;
      assertPlainText(phase.name, id);
      assertPlainText(phase.line, id);
      for (const stat of Object.keys(phase.stats)) assert.ok(stat in BOSS, `${id}: ${stat}`);
      for (const skill of phase.skills || []) assert.ok(SKILLS[skill], `${id}: ${skill}`);
      for (const { archetype } of phase.summon || []) {
        assert.ok(ENEMY_ARCHETYPES[archetype] && !ENEMY_ARCHETYPES[archetype].isBoss, `${id}: ${archetype}`);
      }
    }
  }
});
