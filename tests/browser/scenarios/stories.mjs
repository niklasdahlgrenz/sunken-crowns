// The side stories in the real town: a scene from the first line to the last, the question in its middle, waiting for the
// right hour, the last page, and that whoever deals cards still does so afterward.

import assert from 'node:assert/strict';
import { onScreen, playBattle, winMatch, worldModal } from '../steps.mjs';

const engine = 'window.__tactics.ui.worldUI.walkEngine';
const isTalking = 'window.__tactics.dialogueActive';
const isAsked = 'window.__tactics.ui.isChoosing';

async function openStory(page, url, query) {
  await page.goto(`${url}/?preview=story&${query}`);
  await page.waitFor(`${onScreen('camp')} && ${engine}?.hasArrived`, { timeout: 60000 });
}

/** Tala walks over to whoever has the mark of the story and speaks to them. */
async function meet(page, storyId) {
  await page.waitFor(`${engine}?.hasArrived && ${engine}.targets.some((t) => t.story?.story.id === '${storyId}')`);
  await page.eval((id) => {
    const { walkEngine } = window.__tactics.ui.worldUI;
    walkEngine.camera?.wake();
    walkEngine.approach(walkEngine.targets.find((target) => target.story?.story.id === id));
  }, storyId);
  await page.waitFor(isTalking);
}

/** Presses Enter until the talk is over or asks something. */
async function read(page) {
  for (let i = 0; i < 90 && (await page.eval(`${isTalking} && !${isAsked}`)); i++) {
    await page.press('Enter');
    await page.sleep(30);
  }
}

const getRecord = (page, storyId) => page.eval((id) => window.__tactics.campaign.world.stories[id] ?? null, storyId);
const getShown = (page, selector) => page.eval((sel) => document.querySelector(sel)?.textContent.trim() ?? '', selector);

export default {
  async storyScene({ page, url, shot }) {
    const id = 'st_crooked_stripe';
    await openStory(page, url, `id=${id}&step=well`);
    assert.equal(await getRecord(page, id), null, 'nothing is written down before the first scene');

    // Escape in the middle leaves the step open.
    await meet(page, id);
    await page.press('Enter');
    await page.press('Enter');
    await page.press('Escape');
    await page.waitFor(`!${isTalking}`);
    assert.equal(await getRecord(page, id), null);
    assert.equal(await page.eval(`${engine}.isHeld()`), false, 'Tala can walk on');

    // So does another tab.
    await meet(page, id);
    await page.press('Enter');
    await page.click('[data-camp-tab="party"]');
    assert.equal(await page.eval(`${isTalking} || document.querySelector('#story-dialogue').classList.contains('show')`), false);
    await page.click('[data-camp-tab="city"]');
    assert.equal(await getRecord(page, id), null);

    await meet(page, id);
    await page.sleep(1500);
    await shot('story-scene');
    await read(page);
    await page.waitFor(`!${isTalking}`);
    assert.equal((await getRecord(page, id)).step, 'goat_path');
    await page.waitFor(`document.querySelector('.world-notice.kind-quest')`);

    // The quest log has the new objective.
    await page.click('#btn-open-quests');
    await page.waitFor(worldModal);
    assert.match(await getShown(page, '.world-modal, #world-modal-backdrop'), /The Crooked Stripe/);
    await shot('story-log');
    await page.press('Escape');
  },

  async storyChoice({ page, url, shot }) {
    await openStory(page, url, 'id=st_one_goat&step=knees');
    await meet(page, 'st_one_goat');
    await read(page);
    await page.waitFor(isAsked);

    // Whoever goes on pressing Enter has not read the question, and gives no answer.
    for (let i = 0; i < 25; i++) {
      await page.press('Enter');
      await page.sleep(40);
    }
    assert.ok(await page.eval(isAsked), 'skipping lines never answers');
    await page.sleep(700);
    await page.press('Enter');
    assert.ok(await page.eval(isAsked), 'nothing is chosen in advance');
    await page.sleep(700);
    await shot('story-choice');

    // Escape picks nothing.
    await page.press('Escape');
    await page.waitFor(`!${isTalking}`);
    assert.deepEqual((await getRecord(page, 'st_one_goat')).chosen, []);

    await meet(page, 'st_one_goat');
    await read(page);
    await page.waitFor(isAsked);
    await page.sleep(700);
    await page.press('ArrowDown');
    await page.press('ArrowDown');
    assert.equal(await page.eval(() => document.activeElement.dataset.option), 'birds');
    await page.press('Enter');
    await page.waitFor(`!${isAsked}`);
    await read(page);
    await page.waitFor(`!${isTalking}`);
    const record = await getRecord(page, 'st_one_goat');
    assert.deepEqual([record.chosen, record.step], [['birds'], 'railing']);
  },

  /** A step that is a game of cards: the usual duel, and afterward the rest of the scene. */
  async storyDuel({ page, url, shot }) {
    const id = 'st_free_day';
    await openStory(page, url, `id=${id}&step=cards`);
    await meet(page, id);
    await read(page);
    await page.click('[data-duel-npc]');
    await page.waitFor('!!window.__tactics.ui.triad.match');
    assert.equal(await winMatch(page), 'win');
    await page.waitFor(`!!document.querySelector('[data-claim-card], #btn-triad-hall')`);
    if (await page.eval(`!!document.querySelector('[data-claim-card]')`)) await page.click('[data-claim-card]');
    await page.waitFor(`!!document.querySelector('#btn-triad-hall')`);
    assert.equal((await getRecord(page, id)).step, 'cards', 'the step ends with what is said about the game');
    await page.click('[data-camp-tab="city"]');
    await page.waitFor(isTalking, { timeout: 60000 });
    await page.sleep(1500);
    await shot('story-duel');
    await read(page);
    await page.waitFor(`!${isTalking}`);
    assert.equal((await getRecord(page, id)).step, 'oswin');
  },

  /** A step that is a contract: the sign hangs over the board, and the story goes on after the victory. */
  async storyBattle({ page, url, shot }) {
    const id = 'st_empty_cots';
    await openStory(page, url, `id=${id}&step=toll_gate&chosen=guests`);
    await page.sleep(700);
    const board = await page.eval(() => {
      const { walkEngine } = window.__tactics.ui.worldUI;
      const target = walkEngine.targets.find(({ leadsTo }) => leadsTo?.id === 'st_empty_cots');
      walkEngine.camera?.wake();
      walkEngine.approach(target);
      return target.data.kind;
    });
    assert.equal(board, 'board', 'the sign of the story hangs over the bounty board');
    await page.waitFor(`document.querySelector('[data-open-contract="ctr_canyon_reavers"]')`, { timeout: 30000 });
    await shot('story-board');
    await page.click('[data-open-contract="ctr_canyon_reavers"]');
    await page.waitFor(`document.querySelector('[data-start-contract="ctr_canyon_reavers"]')`);
    await page.click('[data-start-contract="ctr_canyon_reavers"]');
    await page.waitFor(onScreen('battle'), { timeout: 60000 });
    assert.equal((await playBattle(page)).won, true, 'a company of this strength wins');
    await page.click('#btn-res-camp');
    await page.waitFor(`${onScreen('camp')} && ${engine}?.hasArrived`, { timeout: 60000 });
    assert.equal((await getRecord(page, id)).step, 'no_vacancies');

    // The guests are only just unpacking: Ilse says so, and sends Tala traveling.
    await page.sleep(700);
    await meet(page, id);
    await read(page);
    await page.waitFor(isAsked);
    assert.match(await getShown(page, '.dlg-choice'), /map/i);
    await page.sleep(700); // a key that comes too early is not meant as an answer
    await page.press('Escape');
    await page.waitFor(`!${isTalking}`);
  },

  async storyEnd({ page, url, shot }) {
    await openStory(page, url, 'id=st_one_goat&step=lift&chosen=lift&hour=evening');
    const { gold } = await page.eval(() => ({ gold: window.__tactics.campaign.gold }));

    // It is the wrong hour: somebody says so, and Tala waits right there.
    await meet(page, 'st_one_goat');
    await read(page);
    await page.waitFor(isAsked);
    assert.match(await getShown(page, '.dlg-choice'), /morning/i);
    await page.sleep(700);
    await shot('story-waiting');
    await page.press('1');
    await page.waitFor(`!${isTalking} && window.__tactics.campaign.world.hour === 'morning'`);

    await meet(page, 'st_one_goat');
    await read(page);
    await page.waitFor(`document.querySelector('.story-end')`);
    await page.sleep(500);
    await shot('story-end');
    const paid = await page.eval(() => window.__tactics.campaign.gold);
    assert.ok(paid > gold, 'the story pays');
    await page.press('Enter');
    await page.waitFor(`!${worldModal}`);
    assert.equal((await getRecord(page, 'st_one_goat')).done, true);
    assert.equal(await page.eval(() => window.__tactics.campaign.gold), paid, 'and only once');

    // Old Tomas has taken his card table along into the tree.
    await page.eval(() => {
      const { walkEngine } = window.__tactics.ui.worldUI;
      walkEngine.approach(walkEngine.targets.find(({ id }) => id === 'spot_tomas'));
    });
    await page.waitFor(isTalking);
    await read(page);
    await page.waitFor(`document.querySelector('[data-duel-npc="tomas_fisher"], [data-edit-deck-for]')`);
    await shot('story-afterward');
  },
};
