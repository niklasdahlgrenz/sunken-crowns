// What a campaign earns: quest order, rewards that are paid exactly once, levels, contracts, cups, shops and the
// Card-Mod Forge.

import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { CHAPTERS } from '../src/data/chapters.js';
import { CONTRACTS, VETERAN_REWARD_MULT, getContract } from '../src/data/contracts.js';
import { getUpgradeCost } from '../src/data/items.js';
import {
  CARD_MOD_ELIXIRS,
  DECK_MASTERY_TIERS,
  TRIAD_CARDS,
  TRIAD_CARD_ORDER,
  TRIAD_CHALLENGERS,
  TRIAD_TOURNAMENTS,
  getDeckStars,
  isDeckLegalForCap,
} from '../src/data/triad.js';
import { QUESTS, WORLD_CITIES, WORLD_EVENTS, WORLD_SHOPS, formatRewards } from '../src/data/worldData.js';
import { installStorage } from './helpers/browserless.mjs';

installStorage();
const { CampaignState } = await import('../src/state.js');

let camp;
beforeEach(() => {
  installStorage();
  camp = new CampaignState();
  camp.startNewGame(1);
});

const countOf = (list, id) => list.filter((entry) => entry === id).length;
const textsOf = (notes) => notes.map((note) => note.text);

/** Runs `step` and returns what it added to the purse, however many quests and feats it set off. */
function earned(step) {
  const before = { gold: camp.gold, shards: camp.world.shards, rep: camp.world.reputation };
  const result = step();
  return {
    result,
    gold: camp.gold - before.gold,
    shards: camp.world.shards - before.shards,
    rep: camp.world.reputation - before.rep,
  };
}

/** Settles all feats and quests that are already met, so that a test sees only the step it looks at. */
function settle() {
  camp.evaluateProgressionEvents();
  camp.popNotifications();
}

describe('the main quests', () => {
  const activeMain = () => camp.world.activeQuests.filter((id) => QUESTS[id].kind === 'main');

  test('follow each other in story order, up to the feast', () => {
    assert.deepEqual(activeMain(), ['mq_first_steps']);
    camp.recruitHero('kaelen');
    assert.deepEqual(activeMain(), ['mq_first_steps']);
    camp.recordTriadMatch('tomas_fisher', 'win');
    assert.deepEqual(activeMain(), ['mq_bridge_liberation']);
    camp.completeChapter(1);
    assert.deepEqual(activeMain(), ['mq_solis_leads']);
    camp.travelToCity('port_solis');
    camp.recordTriadMatch('astrid_table', 'win');
    assert.deepEqual(activeMain(), ['mq_watchtower_siege']);
    camp.completeChapter(2);
    assert.deepEqual(activeMain(), ['mq_observatory_summit']);
    camp.completeChapter(3);
    assert.deepEqual(activeMain(), ['mq_drowned_crown']);
    camp.completeChapter(7);
    assert.deepEqual(activeMain(), ['mq_lantern_feast', 'mq_stormwall_siege']);
    camp.recordTournamentWin(TRIAD_TOURNAMENTS.find((cup) => cup.id === 'sunken_crown_championship'));
    assert.deepEqual(activeMain(), ['mq_stormwall_siege']);
    camp.completeChapter(8);
    assert.deepEqual(activeMain(), ['mq_sky_vault']);
    camp.completeChapter(9);
    assert.deepEqual(activeMain(), ['mq_sovereign_dawn']);
    camp.completeChapter(10);
    const mainQuests = Object.keys(QUESTS).filter((id) => QUESTS[id].kind === 'main');
    assert.deepEqual(camp.world.completedQuests.filter((id) => mainQuests.includes(id)), mainQuests);
  });

  test('Chapter V needs Chapter IV, which whoever only follows the story can always reach', () => {
    camp.recruitHero('kaelen');
    camp.recordTriadMatch('tomas_fisher', 'win');
    camp.completeChapter(1);
    camp.recordTriadMatch('dorian_rival_1', 'lose');
    camp.completeChapter(2);
    camp.completeChapter(3);
    assert.deepEqual([camp.isChapterUnlocked(7), camp.isChapterUnlocked(8)], [true, false]);
    camp.completeChapter(7);
    const spot = WORLD_CITIES.flatMap((city) => city.spots).find(({ chapterId }) => chapterId === 8);
    assert.deepEqual([camp.isChapterUnlocked(8), spot.isUnlocked(camp)], [true, true]);
  });

  test('a save that won Chapter V when it did not need Chapter IV goes on from there', () => {
    camp.completedChapters = [1, 2, 3, 8];
    camp.save();
    const reloaded = new CampaignState();
    reloaded.load(1);
    assert.deepEqual([8, 9].map((id) => reloaded.isChapterUnlocked(id)), [true, true]);
  });

  test('the way to the Watchtower opens with a match in Port Solis, won or lost, and with nothing less', () => {
    for (const rival of ['astrid_table', 'dorian_rival_1']) {
      for (const outcome of ['win', 'draw', 'lose']) {
        camp.startNewGame(1);
        camp.recordTriadMatch(rival, outcome);
        assert.equal(camp.isCityUnlocked('watchtower_outpost'), false, 'Chapter I comes first');

        camp.startNewGame(1);
        camp.recordTriadMatch('tomas_fisher', 'win');
        camp.completeChapter(1);
        assert.equal(camp.isCityUnlocked('watchtower_outpost'), false, 'the invitation to the table stands');
        assert.ok(camp.world.activeQuests.includes('mq_solis_leads'));

        camp.recordTriadMatch(rival, outcome);
        assert.equal(camp.isCityUnlocked('watchtower_outpost'), true, `${rival}: ${outcome}`);
        assert.ok(camp.world.completedQuests.includes('mq_solis_leads'));
        assert.equal(camp.triad.beatenChallengers.includes(rival), outcome === 'win', 'a prize still takes a win');
        const reloaded = new CampaignState();
        reloaded.load(1);
        assert.equal(reloaded.isCityUnlocked('watchtower_outpost'), true, 'and it stays open');
      }
    }
  });

  test('the next one is announced after the reward of the last', () => {
    camp.recruitHero('kaelen');
    camp.popNotifications();
    camp.recordTriadMatch('tomas_fisher', 'win');
    const texts = textsOf(camp.popNotifications());
    const done = texts.findIndex((text) => text.startsWith('✓ Quest Complete: Wings Over Banaue!'));
    const next = texts.findIndex((text) => text === '📜 New Quest: Break the Border Blockade');
    assert.ok(done >= 0 && next > done, texts.join('\n'));
    assert.ok(texts[done].includes(formatRewards(QUESTS.mq_first_steps.rewards)));
  });
});

describe('quests', () => {
  test('arriving in a city starts what waits there', () => {
    camp.completeChapter(1);
    assert.ok(!camp.hasQuest('sq_corsair_bounty'));
    camp.travelToCity('port_solis');
    assert.ok(camp.world.activeQuests.includes('sq_corsair_bounty'));
  });

  test('a quest that is already done pays as soon as it is accepted, and only then', () => {
    camp.recordTriadMatch('elowen_table', 'win');
    settle();
    const { result, gold } = earned(() => camp.acceptQuest('sq_dusk_bloom'));
    assert.equal(result, true);
    assert.equal(gold, QUESTS.sq_dusk_bloom.rewards.gold);
    assert.equal(countOf(camp.inventory, 'sky_scout_boots'), 1);
    assert.equal(earned(() => camp.acceptQuest('sq_dusk_bloom')).result, false);
    settle();
    assert.equal(countOf(camp.inventory, 'sky_scout_boots'), 1);
  });

  test('an unknown quest is refused', () => {
    assert.equal(camp.acceptQuest('sq_nothing'), false);
    assert.equal(camp.acceptQuest('toString'), false);
  });

  test('one step can set off a whole chain, and everything in it is settled at once', () => {
    camp.world.reputation = 109;
    camp.unlockedHeroes.push('kaelen');
    camp.recordTriadMatch('tomas_fisher', 'win');
    const settled = structuredClone(camp.world);
    camp.evaluateProgressionEvents();
    assert.deepEqual(camp.world, settled);
    assert.equal(camp.world.cardModUnlocked, true);
  });
});

describe('rewards are paid once', () => {
  test('secrets', () => {
    for (const city of WORLD_CITIES) {
      for (const secret of camp.getCitySecrets(city.id)) {
        assert.equal(camp.discoverSecret(city.id, secret.id), secret);
        settle();
        const again = earned(() => camp.discoverSecret(city.id, secret.id));
        assert.deepEqual(again, { result: null, gold: 0, shards: 0, rep: 0 }, secret.id);
      }
    }
    assert.equal(camp.discoverSecret('banaue_aerie', 'secret_nothing'), null);
    assert.equal(camp.discoverSecret('atlantis'), null);
  });

  test('chapters give their gear, their trophy and the full purse on the first clear only', () => {
    for (const chapter of CHAPTERS) {
      const first = camp.completeChapter(chapter.id);
      assert.equal(first.firstClear, true);
      assert.deepEqual(first.lootItems, chapter.rewards.items);
      assert.equal(first.goldEarned, chapter.rewards.gold);
      const again = camp.completeChapter(chapter.id);
      assert.equal(again.firstClear, false);
      assert.deepEqual([again.lootItems, again.trophyCard], [[], null]);
      assert.ok(again.goldEarned < first.goldEarned);
      assert.equal(countOf(camp.completedChapters, chapter.id), 1);
    }
    assert.equal(camp.completeChapter(99), null);
  });

  test('duels: the first win pays more and brings the prize', () => {
    for (const rival of TRIAD_CHALLENGERS) {
      const first = camp.recordTriadMatch(rival.id, 'win');
      assert.equal(first.firstWin, true);
      assert.equal(first.itemEarned, rival.firstWinItem ?? null);
      const again = camp.recordTriadMatch(rival.id, 'win');
      assert.deepEqual([again.firstWin, again.itemEarned], [false, null]);
      assert.equal(countOf(camp.triad.beatenChallengers, rival.id), 1);
    }
  });

  test('the first chat with someone counts once', () => {
    assert.equal(camp.meetTownsfolk('tf_ligaya'), true);
    assert.equal(camp.meetTownsfolk('tf_ligaya'), false);
    assert.equal(camp.meetTownsfolk('nobody'), false);
    assert.deepEqual(camp.world.townsfolkMet, ['tf_ligaya']);
  });

  test('a hero joins once', () => {
    assert.equal(camp.recruitHero('kaelen'), true);
    assert.equal(camp.recruitHero('kaelen'), false);
    assert.equal(camp.recruitHero('nobody'), false);
    assert.equal(countOf(camp.unlockedHeroes, 'kaelen'), 1);
  });
});

describe('duels', () => {
  test('a draw pays a little, a loss pays nothing, both are counted', () => {
    const draw = earned(() => camp.recordTriadMatch('tomas_fisher', 'draw'));
    assert.deepEqual([draw.gold, draw.rep, draw.shards], [20, 5, 0]);
    const loss = earned(() => camp.recordTriadMatch('tomas_fisher', 'lose'));
    assert.deepEqual([loss.gold, loss.rep, loss.shards], [0, 0, 0]);
    assert.deepEqual([camp.triad.wins, camp.triad.draws, camp.triad.losses], [0, 1, 1]);
    assert.ok(!camp.triad.beatenChallengers.includes('tomas_fisher'));
  });

  test('a stranger pays nothing and counts for nothing', () => {
    const { result, gold } = earned(() => camp.recordTriadMatch('nobody', 'win'));
    assert.deepEqual([result.firstWin, gold, camp.triad.wins], [false, 0, 0]);
  });

  test('a world event favours the city where the match is played', () => {
    camp.completeChapter(1);
    camp.recordTriadMatch('tomas_fisher', 'win');
    camp.world.activeEventId = 'evt_solis_trade';
    const { repeatWinGold } = TRIAD_CHALLENGERS.find((c) => c.id === 'tomas_fisher');
    const at = (cityId) => camp.recordTriadMatch('tomas_fisher', 'win', { cityId }).goldEarned;
    assert.equal(at('banaue_aerie'), repeatWinGold);
    assert.equal(at('port_solis'), Math.round(repeatWinGold * 1.4));
  });
});

describe('world events', () => {
  test('only visit cities the player can reach, and never repeat at once', () => {
    camp.completeChapter(1);
    for (let i = 0; i < 60; i++) {
      const last = camp.world.activeEventId;
      camp.rotateWorldEvent();
      const event = camp.getActiveWorldEvent();
      assert.notEqual(event.id, last);
      assert.ok(camp.isCityUnlocked(event.cityId), event.id);
    }
  });

  test('an event is still on when the player flies to it, however often they have flown', () => {
    for (const chapterId of [1, 2]) camp.completeChapter(chapterId);
    for (const cityId of ['port_solis', 'watchtower_outpost', 'port_solis']) {
      camp.world.activeEventId = WORLD_EVENTS.find((event) => event.cityId === cityId).id;
      camp.travelToCity(cityId);
      assert.equal(camp.getActiveWorldEvent().cityId, cityId);
    }
  });

  test('an event of a city that is still closed counts as the festival at home', () => {
    camp.world.activeEventId = 'evt_observatory_stars';
    assert.equal(camp.getActiveWorldEvent(), WORLD_EVENTS[0]);
  });
});

describe('levels', () => {
  test('EXP carries over into the next level', () => {
    const { leveledUp, newLevel } = camp.grantExp('tala', 260);
    assert.deepEqual([leveledUp, newLevel, camp.heroes.tala.exp], [true, 3, 60]);
    assert.equal(camp.grantExp('tala', 10).leveledUp, false);
  });

  test('at the cap the bar is full and stays full', () => {
    assert.equal(camp.isMaxLevel('tala'), false);
    camp.grantExp('tala', 99_999);
    assert.equal(camp.isMaxLevel('tala'), true);
    assert.equal(camp.heroes.tala.exp, 100);
    assert.equal(camp.grantExp('tala', 500).leveledUp, false);
    assert.equal(camp.heroes.tala.exp, 100);
  });

  test('an unknown hero earns nothing', () => {
    assert.equal(camp.grantExp('nobody', 50).leveledUp, false);
  });
});

describe('contracts', () => {
  beforeEach(() => {
    camp.world.activeEventId = 'evt_aerie_festival';
  });

  test('pay in full once, then a smaller purse without gear or trophy', () => {
    for (const { id, rewards, repeatRewards } of CONTRACTS) {
      camp.world.activeEventId = 'evt_aerie_festival';
      const first = camp.completeContract(id, { turns: 12 });
      assert.deepEqual(
        [first.firstClear, first.goldEarned, first.lootItems, first.trophyCard],
        [true, rewards.gold, rewards.items || [], rewards.card || null]
      );
      camp.world.activeEventId = 'evt_aerie_festival';
      const again = camp.completeContract(id, { turns: 20 });
      assert.deepEqual(
        [again.firstClear, again.goldEarned, again.lootItems, again.trophyCard],
        [false, repeatRewards.gold, [], null]
      );
      assert.deepEqual(camp.getContractRecord(id), { clears: 2, veteranClears: 0, bestTurns: 12 });
    }
    assert.equal(camp.getClearedContractCount(), CONTRACTS.length);
    assert.equal(camp.completeContract('ctr_nothing'), null);
  });

  test('the first veteran clear pays more, without a second trophy', () => {
    const { rewards } = getContract('ctr_reyna');
    camp.completeContract('ctr_reyna', { turns: 9 });
    camp.world.activeEventId = 'evt_aerie_festival';
    const veteran = camp.completeContract('ctr_reyna', { turns: 7, veteran: true });
    assert.equal(veteran.firstClear, true);
    assert.equal(veteran.goldEarned, Math.round(rewards.gold * VETERAN_REWARD_MULT));
    assert.deepEqual([veteran.lootItems, veteran.trophyCard], [[], null]);
    assert.deepEqual(camp.getContractRecord('ctr_reyna'), { clears: 1, veteranClears: 1, bestTurns: 7 });
    assert.equal(camp.completeContract('ctr_reyna', { veteran: true }).firstClear, false);
  });

  test('what the board promises is what is paid', () => {
    for (const { id } of CONTRACTS) {
      for (const veteran of [false, true, false, true]) {
        const promised = camp.getContractRewards(id, { veteran });
        const paid = camp.completeContract(id, { veteran });
        assert.deepEqual(
          [paid.firstClear, paid.goldEarned, paid.shardsEarned, paid.repEarned, paid.lootItems, paid.trophyCard],
          [promised.firstClear, promised.gold, promised.shards, promised.rep, promised.items, promised.card]
        );
      }
    }
  });

  test('open when their condition is met and stay open once cleared', () => {
    assert.equal(camp.isContractUnlocked('ctr_reyna'), false);
    assert.equal(camp.isContractUnlocked('ctr_nothing'), false);
    camp.completeContract('ctr_dock_smugglers');
    camp.completeChapter(1);
    camp.completeChapter(2);
    assert.equal(camp.isContractUnlocked('ctr_reyna'), true);
    camp.completedChapters = [];
    camp.world.contracts = { ctr_reyna: { clears: 1, veteranClears: 0, bestTurns: 9 } };
    assert.equal(camp.isContractUnlocked('ctr_reyna'), true);
  });

  test('remember a party of heroes who are really there', () => {
    camp.recruitHero('kaelen');
    camp.setContractParty(['kaelen', 'corvus', 'tala']);
    assert.deepEqual(camp.world.contractParty, ['kaelen', 'tala']);
  });
});

describe('cups', () => {
  const cup = TRIAD_TOURNAMENTS.find((t) => t.id === 'solis_open');
  const other = TRIAD_TOURNAMENTS.find((t) => t.id === 'observatory_invitational');

  beforeEach(() => {
    camp.world.reputation = other.minRep;
    camp.gold = 1000;
    settle();
  });

  test('refuse those without standing, coin or access', () => {
    camp.world.reputation = cup.minRep - 1;
    assert.deepEqual(camp.enterTournament(cup.id), { ok: false, reason: 'rep' });
    camp.world.reputation = cup.minRep;
    camp.gold = cup.entryFee - 1;
    assert.deepEqual(camp.enterTournament(cup.id), { ok: false, reason: 'gold' });
    assert.deepEqual(camp.enterTournament('nothing_cup'), { ok: false, reason: 'locked' });
    assert.deepEqual(camp.enterTournament('sunken_crown_championship'), { ok: false, reason: 'locked' });
    assert.equal(camp.getTournamentRun(), null);
  });

  test('the fee is paid once, and a paid run cannot be thrown away by entering another cup', () => {
    assert.deepEqual(camp.enterTournament(cup.id), { ok: true });
    assert.deepEqual(camp.enterTournament(cup.id), { ok: true });
    assert.equal(camp.gold, 1000 - cup.entryFee);
    assert.deepEqual(camp.enterTournament(other.id), { ok: false, reason: 'busy' });
    assert.equal(camp.getTournamentRun().tournament.id, cup.id);
  });

  test('a draw is replayed, a win advances, and a reload keeps the round', () => {
    camp.enterTournament(cup.id);
    assert.equal(camp.finishTournamentRound('draw').status, 'replay');
    assert.equal(camp.finishTournamentRound('win').status, 'advanced');
    camp.recordTriadMatch('tomas_fisher', 'lose');
    const reloaded = new CampaignState();
    reloaded.load(1);
    assert.deepEqual(reloaded.getTournamentRun(), { tournament: cup, round: 1 });
  });

  test('a loss ends the run without a prize', () => {
    camp.enterTournament(cup.id);
    const { result, gold } = earned(() => camp.finishTournamentRound('lose'));
    assert.deepEqual([result.status, gold, camp.getTournamentRun()], ['eliminated', 0, null]);
    assert.equal(camp.finishTournamentRound('win'), null);
    assert.deepEqual(camp.world.tournamentsWon, []);
  });

  test('the champion gets the prize, and new cards are marked as new', () => {
    camp.enterTournament(cup.id);
    camp.finishTournamentRound('win');
    camp.finishTournamentRound('win');
    const before = { ...camp.triad.ownedCards };
    const { result, gold } = earned(() => camp.finishTournamentRound('win'));
    assert.equal(result.status, 'champion');
    assert.ok(gold >= cup.prizeGold);
    assert.ok(result.prize.packPulls.length > 0);
    assert.ok(result.prize.newCards.includes(cup.prizeCard));
    for (const id of result.prize.newCards) assert.ok(!before[id] && camp.triad.ownedCards[id] > 0, id);
    assert.deepEqual(camp.world.tournamentsWon, [cup.id]);
    assert.equal(camp.getTournamentRun(), null);
  });
});

describe('shops', () => {
  test('sell only what the purse can pay', () => {
    camp.gold = 0;
    assert.equal(camp.buyItem('iron_kampilan'), false);
    assert.equal(camp.buyCard('haribon'), false);
    assert.equal(camp.buyBoosterPack('aerie_pack'), null);
    assert.equal(camp.buyKeyItem(WORLD_SHOPS.shadow_broker.specialKeyItem), false);
    assert.equal(camp.buyItem('no_such_blade'), false);
    assert.equal(camp.gold, 0);
    assert.deepEqual(camp.inventory, []);
  });

  test('a booster pack marks each new card once', () => {
    camp.gold = 10_000;
    camp.triad.ownedCards = { village_sparrow: 5 };
    const { results } = camp.buyBoosterPack('aerie_pack');
    const newOnes = results.filter((r) => r.isNew).map((r) => r.cardId);
    assert.equal(new Set(newOnes).size, newOnes.length);
    assert.equal(camp.world.packsOpened, 1);
  });

  test('the chart to Mist-Hollow is sold once and opens the way', () => {
    const chart = WORLD_SHOPS.shadow_broker.specialKeyItem;
    camp.gold = 2 * chart.price;
    assert.equal(camp.isCityUnlocked('mist_hollow'), false);
    assert.equal(camp.buyKeyItem(chart), true);
    assert.equal(camp.buyKeyItem(chart), false);
    assert.equal(camp.gold, chart.price);
    assert.equal(camp.travelToCity('mist_hollow'), true);
  });

  test('the anvil takes gold and shards, three times at most', () => {
    camp.gold = 5000;
    camp.world.shards = 50;
    settle();
    for (const level of [0, 1, 2]) {
      const cost = getUpgradeCost(level);
      const { gold, shards } = { gold: camp.gold, shards: camp.world.shards };
      assert.equal(camp.upgradeItem('iron_kampilan'), level + 1);
      assert.ok(camp.gold >= gold - cost.gold && camp.world.shards >= shards - cost.shards);
    }
    assert.equal(camp.upgradeItem('iron_kampilan'), false);
    assert.equal(camp.upgradeItem('aegis_signet'), false);
    camp.world.shards = 0;
    assert.equal(camp.upgradeItem('flintlock_saber'), false);
  });

  test('gear changes hands without getting lost', () => {
    camp.inventory = ['iron_kampilan', 'knight_longsword', 'sky_scout_tunic'];
    assert.equal(camp.equipItem('tala', 1), false);
    assert.equal(camp.equipItem('tala', 9), false);
    assert.equal(camp.equipItem('tala', 0), true);
    assert.deepEqual([...camp.inventory].sort(), ['knight_longsword', 'sky_scout_tunic', 'worn_sky_knife']);
    assert.equal(camp.unequipSlot('tala', 'weapon'), false);
    assert.equal(camp.unequipSlot('tala', 'armor'), true);
    assert.equal(camp.unequipSlot('tala', 'armor'), false);
    assert.ok(camp.autoEquipBest('tala').length > 0);
    assert.equal(camp.heroes.tala.equip.armor, 'sky_scout_tunic');
  });
});

describe('reputation', () => {
  test('a new rank is announced with its perk, and Silver Tacticians may refine cards', () => {
    camp.addReputation(44);
    assert.deepEqual(camp.popNotifications(), []);
    camp.addReputation(1);
    assert.match(camp.popNotifications()[0].text, /Aerie Scout/);
    assert.equal(camp.world.cardModUnlocked, false);
    camp.addReputation(65);
    assert.equal(camp.world.cardModUnlocked, true);
    assert.deepEqual(camp.popNotifications().map((note) => note.kind), ['rank', 'unlock']);
  });

  test('opens Mist-Hollow for a Sky-Marshal', () => {
    camp.world.reputation = 339;
    assert.equal(camp.travelToCity('mist_hollow'), false);
    camp.world.reputation = 340;
    assert.equal(camp.travelToCity('mist_hollow'), true);
    assert.equal(camp.world.travelCount, 1);
    assert.equal(camp.travelToCity('mist_hollow'), true);
    assert.equal(camp.world.travelCount, 1);
  });
});

describe('cards', () => {
  test('a Deck Mastery is announced wherever the card came from', () => {
    const [tier] = DECK_MASTERY_TIERS;
    const missing = TRIAD_CARD_ORDER.filter((id) => !camp.triad.ownedCards[id]);
    while (camp.getUniqueTriadCardCount() < tier.needed - 1) camp.gainCard(missing.pop());
    settle();
    camp.gold = 10_000;
    camp.buyCard(missing.find((id) => TRIAD_CARDS[id].price));
    assert.equal(textsOf(camp.popNotifications()).filter((text) => text.includes(tier.name)).length, 1);
    camp.buyCard('haribon');
    assert.ok(!textsOf(camp.popNotifications()).some((text) => text.includes(tier.name)));
  });

  test('a deck needs five cards the player owns', () => {
    assert.equal(camp.setTriadDeck(['village_sparrow']), false);
    assert.equal(camp.setTriadDeck(Array(5).fill('village_sparrow')), false);
    assert.equal(camp.setTriadDeck(['haribon', ...camp.triad.deck.slice(1)]), false);
    camp.gainCard('haribon');
    assert.equal(camp.setTriadDeck(['haribon', ...camp.triad.deck.slice(1)]), true);
  });

  test('three manual deck loadouts save independently and Star-Capped cups enforce their cap', () => {
    for (const id of ['haribon', 'astrid_card', 'lucian_card', 'corvus_card', 'prince_alaric_card']) {
      camp.gainCard(id);
    }
    const heavy = ['prince_alaric_card', 'corvus_card', 'lucian_card', 'astrid_card', 'haribon']; // 5+4+4+3+2 = 18★
    assert.equal(camp.setTriadDeck(heavy), true);
    assert.equal(camp.selectTriadDeckSlot(1), true);
    assert.deepEqual(camp.triad.deck, ['village_sparrow', 'militia_spear', 'terrace_hound', 'wood_buckler', 'lantern_moth']);

    camp.gold = 400;
    camp.world.reputation = 120;
    assert.equal(camp.selectTriadDeckSlot(0), true);
    const blocked = camp.enterTournament('solis_open');
    assert.equal(blocked.ok, false);
    assert.equal(blocked.reason, 'star_cap');
    assert.equal(blocked.maxStars, 12);

    assert.equal(camp.selectTriadDeckSlot(1), true);
    assert.equal(camp.enterTournament('solis_open').ok, true);

    const reloaded = new CampaignState();
    assert.equal(reloaded.load(1), true);
    assert.equal(reloaded.triad.activeDeckSlot, 1);
    assert.deepEqual(reloaded.triad.deckSlots[0].cards, heavy);
    assert.deepEqual(reloaded.triad.deckSlots[1].cards, camp.triad.deck);
  });

  test('the forge is locked at first and never takes the last copy', () => {
    camp.gainCard('haribon');
    camp.gainCard('haribon');
    assert.equal(camp.modCardToGold('haribon'), false);
    camp.world.cardModUnlocked = true;
    settle();
    assert.equal(camp.modCardToGold('haribon'), TRIAD_CARDS.haribon.modGold);
    assert.equal(camp.modCardToGold('haribon'), false);
    assert.equal(camp.modCardToElixir('haribon', 'tala'), null);
    assert.equal(camp.modCardToGold('no_such_card'), false);
    assert.equal(camp.triad.ownedCards.haribon, 1);
  });

  test('a refined card leaves the deck to the strongest spare card of its weight, with a notice', () => {
    camp.world.cardModUnlocked = true;
    const spares = { haribon: 2, dock_reaver: 1, crimson_lancer: 1, kaelen_card: 1 }; // Kaelen’s card weighs more
    camp.triad.ownedCards = { ...camp.triad.ownedCards, ...spares };
    camp.setTriadDeck(['haribon', 'haribon', 'village_sparrow', 'militia_spear', 'terrace_hound']);
    settle();
    camp.modCardToGold('haribon');
    assert.deepEqual(camp.triad.deck, [
      'haribon',
      'dock_reaver',
      'village_sparrow',
      'militia_spear',
      'terrace_hound',
    ]);
    assert.ok(textsOf(camp.popNotifications()).some((text) => text.includes(TRIAD_CARDS.dock_reaver.name)));
    camp.gainCard('dusk_owl');
    camp.gainCard('dusk_owl');
    settle();
    camp.modCardToGold('dusk_owl');
    assert.ok(!textsOf(camp.popNotifications()).some((text) => text.includes('in your deck')));
  });

  test('the forge never makes a hand too heavy for its table, and says which hand it changed', () => {
    camp.world.cardModUnlocked = true;
    for (const id of ['haribon', 'haribon', 'banaue_arch', 'sky_queen_card', 'prince_alaric_card']) camp.gainCard(id);
    camp.selectTriadDeckSlot(1);
    const light = ['haribon', 'haribon', 'banaue_arch', 'village_sparrow', 'militia_spear'];
    assert.equal(camp.setTriadDeck(light), true);
    assert.equal(getDeckStars(light), 8);
    camp.selectTriadDeckSlot(0);
    settle();

    camp.modCardToGold('haribon');
    const [open, commoner] = camp.triad.deckSlots;
    assert.ok(isDeckLegalForCap(commoner.cards, 8), `now ${getDeckStars(commoner.cards)} stars`);
    assert.deepEqual(camp.triad.deck, open.cards, 'the hand in use had none of it and stays as it is');
    assert.ok(textsOf(camp.popNotifications()).some((text) => text.endsWith(`in your ${commoner.name}.`)));
  });

  test('whatever is refined, every hand stays complete and some hand fits the tightest table', () => {
    camp.world.cardModUnlocked = true;
    for (const id of TRIAD_CARD_ORDER) for (let i = 0; i < 3; i++) camp.gainCard(id);
    const heavy = TRIAD_CARD_ORDER.filter((id) => TRIAD_CARDS[id].level >= 4);
    camp.setTriadDeck(heavy.slice(-5));
    for (const id of [...TRIAD_CARD_ORDER].reverse()) while (camp.modCardToGold(id));
    const { ownedCards, deckSlots } = camp.triad;
    assert.ok(TRIAD_CARD_ORDER.every((id) => ownedCards[id] === 1), 'one copy of every card is left');
    for (const { cards } of deckSlots) {
      assert.equal(new Set(cards).size, 5);
      assert.ok(cards.every((id) => ownedCards[id] > 0));
    }
    const tightest = Math.min(...TRIAD_CHALLENGERS.map(({ maxStars }) => maxStars || Infinity));
    const lightest = TRIAD_CARD_ORDER.filter((id) => ownedCards[id] > 0).slice(0, 5);
    assert.ok(isDeckLegalForCap(lightest, tightest));
    assert.equal(camp.setTriadDeck(lightest), true);
  });

  test('elixirs strengthen a hero up to a limit, and a refused dose costs nothing', () => {
    camp.world.cardModUnlocked = true;
    const cardId = TRIAD_CARD_ORDER.find((id) => TRIAD_CARDS[id].modElixir === 'swift_tonic');
    const { stat, amount } = CARD_MOD_ELIXIRS.swift_tonic;
    camp.triad.ownedCards[cardId] = 50;
    const speed = camp.getHeroComputedStats('tala').total[stat];
    const doses = camp.getElixirDosesLeft('tala', 'swift_tonic');
    for (let i = 0; i < doses; i++) assert.equal(camp.modCardToElixir(cardId, 'tala').stat, stat);
    assert.equal(camp.getElixirDosesLeft('tala', 'swift_tonic'), 0);
    const copies = camp.triad.ownedCards[cardId];
    assert.equal(camp.modCardToElixir(cardId, 'tala'), null);
    assert.equal(camp.triad.ownedCards[cardId], copies);
    assert.equal(camp.triad.heroStatBonuses.tala[stat], doses * amount);
    assert.ok(camp.getHeroComputedStats('tala').total[stat] >= speed + doses * amount);
    assert.equal(camp.getElixirDosesLeft('kaelen', 'swift_tonic'), doses);
  });

  test('what a hero already drank is never taken away', () => {
    camp.triad.heroStatBonuses = { tala: { spd: 200 } };
    camp.save();
    const reloaded = new CampaignState();
    reloaded.load(1);
    assert.equal(reloaded.triad.heroStatBonuses.tala.spd, 200);
    assert.equal(reloaded.getElixirDosesLeft('tala', 'swift_tonic'), 0);
  });
});


describe('resting & vitals', () => {
  test('post-battle fatigue persists until rested at a city hearth or inn', () => {
    const { total } = camp.getHeroComputedStats('tala');
    assert.equal(camp.needsRest(), false);
    camp.recordBattleVitals([{ heroId: 'tala', hp: 0, mp: 4 }]);
    const fatigued = camp.getHeroVitals('tala');
    assert.equal(camp.needsRest(), true);
    assert.equal(fatigued.hp, Math.ceil(total.maxHp * 0.35), 'KO’d heroes recover to 35% HP floor');
    assert.equal(fatigued.mp, 4 + Math.ceil(total.maxMp * 0.15), 'post-battle +15% MP breather');

    // Banaue Hearth is always free
    const goldBefore = camp.gold;
    const rested = camp.restAtCity('banaue_aerie');
    assert.equal(rested.ok, true);
    assert.equal(rested.cost, 0);
    assert.equal(camp.gold, goldBefore);
    assert.equal(camp.needsRest(), false);
    assert.deepEqual(camp.getHeroVitals('tala'), {
      hp: total.maxHp,
      maxHp: total.maxHp,
      mp: total.maxMp,
      maxMp: total.maxMp,
    });
  });

  test('city inns charge their fee and refuse when short on gold', () => {
    camp.recordBattleVitals([{ heroId: 'tala', hp: 20, mp: 0 }]);
    camp.gold = 10;
    assert.equal(camp.restAtCity('port_solis').ok, false);
    assert.equal(camp.needsRest(), true);
    camp.gold = 100;
    const paid = camp.restAtCity('port_solis');
    assert.equal(paid.ok, true);
    assert.equal(paid.cost, 25);
    assert.equal(camp.gold, 75);
    assert.equal(camp.needsRest(), false);
  });

  test('benched reserve heroes recover vitals and earn passive reserve EXP after battle', () => {
    const camp = new CampaignState();
    camp.unlockedHeroes = ['tala', 'kaelen', 'astrid', 'lucian', 'elowen', 'corvus'];
    const kaelenMax = camp.getHeroComputedStats('kaelen').total;
    camp.world.heroVitals = { kaelen: { hp: 20, mp: 2 } };
    camp.recordBattleVitals([
      { heroId: 'tala', hp: 50, mp: 10 },
      { heroId: 'astrid', hp: 60, mp: 8 },
    ]);
    const afterBench = camp.getHeroVitals('kaelen');
    assert.ok(afterBench.hp > 20, 'benched hero recovers HP while sitting out');
    assert.ok(afterBench.mp > 2, 'benched hero recovers MP while sitting out');
    assert.ok(afterBench.hp <= kaelenMax.maxHp);

    const expBefore = camp.heroes.kaelen.exp;
    const updates = camp.grantReserveExp(['tala', 'astrid'], 25);
    assert.ok(updates.some((u) => u.heroId === 'kaelen' && u.exp === 25));
    assert.equal(camp.heroes.kaelen.exp, expBefore + 25);
    assert.equal(updates.some((u) => u.heroId === 'tala'), false, 'deployed heroes do not double-dip reserve EXP');

    const ch3 = camp.getChapter(3);
    const defaultSquad = camp.getDefaultBattleParty(ch3);
    assert.equal(defaultSquad.length, ch3.maxParty, 'default battle party respects chapter maxParty cap');
    assert.ok(defaultSquad.includes('tala') && defaultSquad.includes('corvus'), 'keeps Tala and debuting recruit');
  });
});
