// Steps the browser scenarios share. Every function takes the page of tests/browser/driver.mjs.

export const onScreen = (screen) => `window.__tactics?.screen === '${screen}'`;

/** The modal of the open-world screens, or null. */
export const worldModal = `document.querySelector('#world-modal-backdrop')`;

export async function openPreview(page, url, route) {
  await page.goto(`${url}/?preview=${route}`);
  await page.waitFor(onScreen(/^world_/.test(route) ? 'camp' : 'battle'));
}

export async function closeWorldModal(page) {
  await page.press('Escape');
  await page.waitFor(`!${worldModal}`);
}

/** Waits for the title screen with its art loaded. Pass `true` when a save is expected. */
export async function openTitle(page, url, { withSave = false } = {}) {
  await page.goto(`${url}/`);
  const button = withSave ? '#btn-continue-campaign' : '#btn-new-campaign';
  await page.waitFor(`${onScreen('title')} && window.__tactics.lastFrameAt > 0 && !document.querySelector('${button}').disabled`);
}

/** Skips the talking and waits until the player may give orders. */
export async function reachPlayerTurn(page) {
  await page.waitFor(`(() => {
    const game = window.__tactics;
    if (game.dialogueActive) game.ui.skipStory();
    if (game.formationMode) game.confirmFormation();
    return !!game.getCommandableUnit();
  })()`);
}

/** Clicks a battlefield tile with the real mouse. `lift` aims that many world units above the ground. */
export async function clickTile(page, { gx, gz }, lift = 0) {
  const point = await page.eval((tile, up) => {
    const { world, stage } = window.__tactics;
    const spot = world.standPosition(tile.gx, tile.gz);
    spot.y += up;
    return stage.rig.toScreen(spot);
  }, { gx, gz }, lift);
  await page.clickAt(point.x, point.y);
}

/** Lets both sides play with the game's own planner, through the same calls a click makes. `stopAutoplay` ends it. */
export const startAutoplay = (page) =>
  page.eval(async () => {
    const { planEnemyTurn } = await import('/src/battle/ai.js');
    const game = window.__tactics;
    game.timeline.speed = 8;
    clearInterval(window.__autoplay);
    window.__autoplay = setInterval(() => {
      if (game.dialogueActive) return game.ui.skipStory();
      if (game.formationMode) return game.confirmFormation();
      const unit = game.getCommandableUnit();
      if (!unit) return undefined;
      const planned = unit.moved ? { ...unit, stats: { ...unit.stats, mov: 0 } } : unit;
      const plan = planEnemyTurn({ grid: game.world, units: game.units, unit: planned });
      const goal = plan?.path?.at(-1);
      if (goal && !unit.moved && (goal.gx !== unit.gx || goal.gz !== unit.gz)) return game.handleBoardClick(goal);
      if (plan?.skill && !unit.acted) {
        game.setCommandMode('skill', plan.skill.id);
        return game.handleBoardClick({ gx: plan.tx, gz: plan.tz });
      }
      return game.endActiveUnitTurn();
    }, 30);
  });

export const stopAutoplay = (page) => page.eval(() => clearInterval(window.__autoplay));

/** Plays the whole battle, until the result screen. */
export async function playBattle(page) {
  await startAutoplay(page);
  await page.waitFor(
    `window.__tactics.battleEnded && document.querySelector('#result-modal').classList.contains('show')`,
    { timeout: 150000 }
  );
  return page.eval(() => {
    clearInterval(window.__autoplay);
    const game = window.__tactics;
    return {
      won: document.querySelector('#result-box').classList.contains('victory'),
      heroes: game.units.filter((u) => u.team === 'player' && u.alive).length,
      foes: game.units.filter((u) => u.team !== 'player' && u.alive).length,
    };
  });
}

/** How many animation callbacks the page asks for per painted frame, averaged over 40 frames. */
export const callbacksPerFrame = (page) =>
  page.eval(
    () =>
      new Promise((resolve) => {
        const real = window.requestAnimationFrame;
        const FRAMES = 40;
        let asked = 0;
        let frame = 0;
        window.requestAnimationFrame = (callback) => {
          asked++;
          return real.call(window, callback);
        };
        const count = () => {
          if (++frame < FRAMES) return real.call(window, count);
          window.requestAnimationFrame = real;
          return resolve(asked / FRAMES);
        };
        real.call(window, count);
      })
  );

/** Gives the player the strongest card and the opponent the weakest, then plays the match to its end. */
export const winMatch = (page) =>
  page.eval(async () => {
    const { triad } = window.__tactics.ui;
    const { match } = triad;
    match.playerHand = match.playerHand.map(() => 'sky_queen_card');
    match.opponentHand = match.opponentHand.map(() => 'village_sparrow');
    match.rules = { same: false, plus: false, elemental: false };
    for (let i = 0; i < 800 && !match.finished; i++) {
      if (match.turn === 'player' && !match.busy) {
        // An opponent who begins could still reach a draw now and then, so every card on the table goes over to the player.
        match.board = match.board.map((cell) => cell && { ...cell, owner: 'player' });
        triad.playCardAt('player', 0, match.board.findIndex((cell) => !cell));
      }
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    return match.outcome;
  });
