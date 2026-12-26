import assert from 'node:assert/strict';
import { onScreen } from '../steps.mjs';

// Different maps, weather, objectives and enemies; Chapter VI has a boss with two phases who calls for help.
const FIGHTS = ['chapter:1', 'chapter:3', 'chapter:9', 'contract:ctr_reyna'];

/**
 * Plays a fight in the lab and, order by order, in the real game, and returns the first difference or null. Nobody
 * lands a critical hit, because Math.random() also moves the leaves and the camera of the game and cannot be seeded.
 */
async function playTwice(key, player) {
  const [{ Battle }, { deploy, getFight, pickParty }, { loadCampaign, saveCampaign }, { createStrategy }] = await Promise.all(
    ['battle', 'fights', 'saves', 'strategies'].map((name) => import(`/tools/playtest/${name}.mjs`))
  );
  const { createDice } = await import('/tools/playtest/random.mjs');
  const game = window.__tactics;
  const NO_LUCK = () => 0.9999;
  Math.random = NO_LUCK;
  game.timeline.speed = 16;
  game.stage.renderer.render = () => {}; // only the numbers count here, and drawing takes most of the time

  const { campaign } = game;
  const fight = getFight(key);
  const party = pickParty(campaign, fight);
  const twin = loadCampaign(saveCampaign(campaign));
  if (fight.kind === 'contract') {
    campaign.setContractParty(party);
    game.startContract(fight.def.id, { force: true, party });
  } else game.startChapter(fight.def.id, { party });

  const lab = new Battle(twin, deploy(twin, fight, party), { dice: NO_LUCK });
  const swaps = [];
  const swap = lab.swap.bind(lab);
  lab.swap = (a, b) => {
    swaps.push([a, b]);
    swap(a, b);
  };
  const strategy = createStrategy(player, createDice(1));

  const COMPARED = ['level', 'gx', 'gz', 'dir', 'hp', 'mp', 'ct', 'alive', 'hold', 'stats', 'statuses', 'effects', 'captainAura', 'reactionId', 'supportId'];
  const describe = (units, valor, camp) => [
    ...units.flatMap((unit) => COMPARED.map((what) => `${unit.heroId || unit.archetype} ${what} ${JSON.stringify(unit[what])}`)),
    `valor ${valor}`,
    `gold ${camp.gold}`,
    `shards ${camp.world.shards}`,
  ];
  const waitUntil = async (what, isTrue) => {
    for (const until = Date.now() + 60000; !isTrue(); ) {
      if (Date.now() > until) {
        const { screen, busy, dialogueActive, formationMode, activeUnit } = game;
        throw new Error(`${key}: no ${what}. ${JSON.stringify({ screen, busy, dialogueActive, formationMode, turnOf: activeUnit?.id })}`);
      }
      if (game.dialogueActive || game.ui.cutscene.active) game.ui.skipStory();
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  };
  const waitForGame = () => waitUntil('request for orders', () => game.battleEnded || !!game.getCommandableUnit());
  const compare = (order) => {
    const [here, there] = [describe(lab.units, lab.valor, twin), describe(game.units, game.valor, campaign)];
    const lines = here.map((line, i) => [line, there[i]]).filter(([line, other]) => line !== other);
    return lines.length === 0 && here.length === there.length ? null : { key, turn: lab.turns, order, lines };
  };

  strategy.arrange?.(lab);
  await waitUntil('formation', () => game.formationMode && game.encounter.def.id === fight.def.id);
  for (const pair of swaps) {
    for (const heroId of pair) game.handleFormationClick(game.units.find((unit) => unit.heroId === heroId));
  }
  lab.begin();
  game.confirmFormation();
  await waitForGame();
  let difference = compare('the start');
  let orders = 0;
  while (!difference && !lab.result) {
    const order = strategy.decide(lab);
    lab.give(order);
    orders += 1;
    if (order.do === 'order') game.triggerValorOrder(order.orderId);
    else if (order.do === 'wait') game.endActiveUnitTurn();
    else {
      game.setCommandMode(order.do, order.skillId || order.itemId);
      game.handleBoardClick({ gx: order.gx, gz: order.gz });
    }
    await waitForGame();
    if (lab.result || game.battleEnded) break; // what a victory pays is compared below
    difference = compare(order);
  }
  if (difference) return { difference };
  if (!game.battleEnded || !lab.result) return { difference: { key, lab: lab.result, game: game.battleEnded } };
  const resultWindow = document.querySelector('#result-modal');
  await waitUntil('result window', () => resultWindow.classList.contains('show'));
  const purse = ({ gold, heroes, world }) => JSON.stringify([gold, world.shards, world.reputation, Object.values(heroes).map(({ level, exp, sp }) => [level, exp, sp])]);
  const paid = [purse(twin), purse(campaign)];
  const isWon = document.querySelector('#result-box').classList.contains('victory');
  return {
    difference: isWon === (lab.result === 'victory') && paid[0] === paid[1] ? null : { key, isWon, result: lab.result, lab: paid[0], game: paid[1] },
    orders,
    result: lab.result,
  };
}

export default {
  /** The playtest lab (tools/playtest) and the real game agree on every number of a battle after every order. */
  async playtestLab({ page, url }) {
    await page.call('Emulation.setDeviceMetricsOverride', { width: 480, height: 300, deviceScaleFactor: 1, mobile: false });
    await page.goto(`${url}/?preview=ch6`);
    await page.waitFor(onScreen('battle'), { timeout: 120000 }); // a busy computer takes its time
    for (const [i, key] of FIGHTS.entries()) {
      const { difference, orders } = await page.eval(playTwice, key, ['careful', 'expert', 'aggressive', 'beginner'][i]);
      assert.equal(difference, null, `${key}: ${JSON.stringify(difference)}`);
      assert.ok(orders > 5, `${key} was really played`);
    }
  },
};
