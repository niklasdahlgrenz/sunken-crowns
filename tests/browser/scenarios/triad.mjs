import assert from 'node:assert/strict';
import { openPreview, winMatch } from '../steps.mjs';

export default {
  async triad({ page, url, shot }) {
    await openPreview(page, url, 'world_banaue');
    await page.click('[data-camp-tab="deck"]');
    const tabs = await page.eval(() => [...document.querySelectorAll('[data-triad-sub]')].map((b) => b.dataset.triadSub));
    for (const tab of tabs) {
      await page.click(`[data-triad-sub="${tab}"]`);
      await shot(`triad-${tab}`);
    }
    await page.click('[data-camp-tab="city"]');
    await page.eval(() => {
      const { campaign, ui } = window.__tactics;
      ui.worldUI.handleSpotInteraction(campaign.getCurrentCity().spots.find((s) => s.challengerId && s.kind === 'npc'));
    });
    await page.click('[data-duel-npc]');
    await page.waitFor(`!!window.__tactics.ui.triad.match`);
    const played = () => page.eval(() => {
      const { wins, losses, draws } = window.__tactics.campaign.triad;
      return wins + losses + draws;
    });
    const before = await played();
    while (!(await page.eval(`window.__tactics.ui.triad.match.finished`))) {
      await page.waitFor(`(() => { const m = window.__tactics.ui.triad.match; return m.finished || (m.turn === 'player' && !m.busy); })()`);
      if (await page.eval(`window.__tactics.ui.triad.match.finished`)) break;
      await page.click('[data-pick-hand]');
      await page.click('[data-place-cell]');
      await page.sleep(80);
    }
    await page.waitFor(`!!document.querySelector('[data-claim-card], #btn-triad-hall')`);
    await shot('triad-result');
    assert.equal(await played(), before + 1, 'the match is recorded once');
    if (await page.eval(`!!document.querySelector('[data-claim-card]')`)) await page.click('[data-claim-card]');
    await page.waitFor(`!!document.querySelector('#btn-triad-hall')`);
    await page.click('#btn-triad-hall');
    await page.waitFor(`!window.__tactics.ui.triad.match`);
  },

  /** A hand too heavy for a table: to the deck hall and back, out of a running match, and away on a journey. */
  async deckHall({ page, url, shot }) {
    await openPreview(page, url, 'world_solis');
    const table = await page.eval(() => {
      const { campaign, ui } = window.__tactics;
      const heavy = ['sky_queen_card', 'prince_alaric_card', 'corvus_card', 'lucian_card', 'elowen_card'];
      for (const id of heavy) if (campaign.canGainCard(id)) campaign.gainCard(id);
      campaign.selectTriadDeckSlot(0);
      campaign.setTriadDeck(heavy);
      campaign.walkToScene('solis_docks');
      ui.worldUI.render();
      const spot = campaign.getCurrentScene().spots.find((s) => s.challengerId === 'nando_pier');
      ui.worldUI.handleSpotInteraction(spot);
      return spot.name;
    });
    assert.equal(await page.eval(() => document.querySelectorAll('[data-duel-npc]').length), 0, 'no duel with a heavy hand');
    const banner = () => page.eval(() => document.querySelector('.deck-target-banner')?.className ?? null);
    await page.click('[data-edit-deck-for]');
    await page.waitFor(`!!document.querySelector('.deck-target-banner')`);
    assert.match(await banner(), /over/);
    await page.click('[data-loadout-slot="1"]');
    assert.match(await banner(), /legal/);
    await shot('deck-hall-for-a-table');
    await page.click('[data-return-table]');
    await page.waitFor(`!!document.querySelector('[data-duel-npc]')`);

    await page.click('[data-duel-npc]');
    await page.waitFor(`(() => { const m = window.__tactics.ui.triad.match; return m && m.turn === 'player' && !m.busy; })()`);
    await page.click('[data-pick-hand]');
    await page.click('[data-place-cell]');
    const losses = () => page.eval(() => window.__tactics.campaign.triad.losses);
    const before = await losses();
    await page.click('[data-camp-tab="deck"]');
    await page.waitFor(`!!document.querySelector('.deck-builder')`);
    assert.equal(await page.eval(() => window.__tactics.ui.triad.match), null, 'the deck hall opens only once the match is given up');
    assert.equal(await losses(), before + 1);

    await page.eval((id) => window.__tactics.ui.worldUI.openDeckBuilderForTable(id), 'npc:spot_nando_pier');
    assert.ok(await banner(), `a hand for ${table}`);
    await page.eval(() => window.__tactics.campaign.travelToCity('banaue_aerie'));
    await page.click('[data-camp-tab="deck"]');
    assert.equal(await banner(), null, 'nobody is sent back to a table in another town');
  },

  /** An opponent outside the town: his card on the city plan, the way there on foot, a match, and back to where he sits. */
  async triadAway({ page, url, shot }) {
    await openPreview(page, url, 'world_solis');
    const isWalking = `window.__tactics.ui.worldUI.walkEngine?.isHeld() === false`;
    const engine = (what) => `window.__tactics.ui.worldUI.walkEngine.${what}`;
    await page.waitFor(isWalking);
    const planOf = () => page.eval(() => {
      const { worldUI } = window.__tactics.ui;
      worldUI.openModal('plan');
      const text = document.querySelector('[data-walk-to="solis_docks"]').innerText;
      return text;
    });
    assert.match(await planOf(), /🃏 Nando/, 'the city plan says where he is before Tala has been there');
    await shot('triad-away-plan');
    await page.eval(() => window.__tactics.ui.worldUI.closeModal());
    await page.waitFor(isWalking);

    /** The same as a click on the badge over a spot. */
    const goUpTo = (id) => page.eval((spotId) => {
      const { walkEngine } = window.__tactics.ui.worldUI;
      walkEngine.approach(walkEngine.targets.find((target) => target.id === spotId));
    }, id);
    assert.match(await page.eval(engine(`describePin(${engine(`targets.find(({ id }) => id === 'path_solis_docks')`)}).label`)), /🃏/);
    await goUpTo('path_solis_docks');
    await page.waitFor(`window.__tactics.campaign.getCurrentScene().id === 'solis_docks' && ${isWalking}`, { timeout: 60000 });
    await goUpTo('spot_nando_pier');
    await page.waitFor(`window.__tactics.dialogueActive`, { timeout: 60000 });
    while (await page.eval(`window.__tactics.dialogueActive`)) {
      await page.press('Enter');
      await page.sleep(30);
    }
    await page.waitFor(`!!document.querySelector('[data-duel-npc]')`);
    await shot('triad-away-table');
    await page.click('[data-duel-npc]');
    await page.waitFor(`!!window.__tactics.ui.triad.match`);
    assert.equal(await winMatch(page), 'win');
    await page.eval(() => window.__tactics.ui.triad.closeMatch());
    await page.waitFor(`!!${engine('stage')} && ${isWalking}`, { timeout: 60000 });
    assert.equal(await page.eval(() => window.__tactics.campaign.getCurrentScene().id), 'solis_docks', 'after the match she stands on the docks again');
    const nando = engine(`targets.find(({ id }) => id === 'spot_nando_pier')`);
    assert.match(await page.eval(`${nando}.tag.text`), /TRIAD/, 'he is marked as beaten');
    assert.ok(await page.eval(`(() => { const { player } = window.__tactics.ui.worldUI.walkEngine; const him = ${nando}; return Math.hypot(player.x - him.x, player.y - him.y); })()`) < 15);
    await page.eval(() => window.__tactics.ui.worldUI.openModal('plan'));
    assert.doesNotMatch(await page.eval(() => document.querySelector('.city-plan').innerText), /Nando/);
  },

  /** A whole cup: entry fee, the question before forfeiting, a friendly duel in between, a reload, the title. */
  async cup({ page, url, shot }) {
    await openPreview(page, url, 'world_solis');
    const run = () => page.eval(() => window.__tactics.campaign.world.tournamentRun);
    const cup = await page.eval(() => {
      const { campaign, ui } = window.__tactics;
      campaign.gold = 500;
      campaign.world.reputation = 100;
      const spot = campaign.getCurrentCity().spots.find((s) => s.kind === 'tournament');
      ui.worldUI.handleSpotInteraction(spot);
      return spot.tournamentId;
    });
    await page.click('[data-enter-tourney]');
    await page.waitFor(`!!window.__tactics.ui.triad.match`);
    assert.ok((await page.eval(() => window.__tactics.campaign.gold)) < 500, 'the entry fee is paid');
    assert.deepEqual(await run(), { id: cup, round: 0 });

    await page.click('[data-camp-tab="map"]');
    await page.waitFor(`!!document.querySelector('dialog[open]')`);
    await shot('cup-forfeit-question');
    await page.click('dialog [value="cancel"]');
    await page.sleep(100);
    assert.ok(await page.eval(() => !!window.__tactics.ui.triad.match), 'Cancel keeps the match going');

    const leaveMatch = () => page.eval(() => window.__tactics.ui.triad.closeMatch());
    assert.equal(await winMatch(page), 'win');
    await leaveMatch();
    assert.deepEqual(await run(), { id: cup, round: 1 });

    await page.eval(() => window.__tactics.ui.worldUI.launchTriadFromWorld('astrid_table'));
    await winMatch(page);
    await leaveMatch();
    assert.deepEqual(await run(), { id: cup, round: 1 }, 'a friendly duel does not touch the cup');

    for (let round = 1; round < 3; round++) {
      await page.eval(() => window.__tactics.ui.worldUI.playCupRound());
      await page.waitFor(`!!window.__tactics.ui.triad.match`);
      assert.equal(await winMatch(page), 'win');
      await page.sleep(200);
      if (round === 2) await shot('cup-champion');
      await leaveMatch();
    }
    assert.equal(await run(), null);
    assert.deepEqual(await page.eval(() => window.__tactics.campaign.world.tournamentsWon), [cup]);
  },
};
