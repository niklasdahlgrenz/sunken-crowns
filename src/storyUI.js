// Plays the scenes of the side stories in the town where they happen: the lines, the question at the end, and the talk of
// somebody who has to be told that it is not the right hour yet. What a scene changes is written down only after its last
// line, see storyProgress.js, so leaving in the middle of it leaves everything as it was.

import { getContract } from './data/contracts.js';
import { CAST } from './data/stories/cast.js';
import { getHourLook, getNextHour } from './data/townHours.js';
import { sfx } from './sfx.js';
import { finishScene, getCityOf, getStepScene, getStoryRewards, getStoryScene } from './storyProgress.js';

const QUIET = 480; // milliseconds without a key or click before an answer counts, or skipping lines would give one
const NEXT_KEYS = ['ArrowDown', 'ArrowRight'];
const LAST_KEYS = ['ArrowUp', 'ArrowLeft'];

/** The question in the dialogue box: two to four answers, and a way to put it off. Nothing is chosen in advance. */
export class ChoicePanel {
  constructor(ui) {
    this.box = ui.elDialogue;
    this.list = document.getElementById('dlg-choices');
    this.list.addEventListener('click', (e) => this.handleClick(e));
    this.handleKey = this.handleKey.bind(this);
  }

  /** `options`: [{ id, label }]; `later`: what the button says that leaves the question open, which Escape does as well. */
  ask(options, { later, onPick, onLeave }) {
    this.onPick = onPick;
    this.onLeave = onLeave;
    this.list.replaceChildren(
      ...options.map(({ id, label }, i) => this.createButton('dlg-choice', label, { option: id, number: i + 1 })),
      this.createButton('dlg-choice-later', later, {}),
    );
    this.list.hidden = false;
    this.box.classList.add('show', 'choosing');
    window.addEventListener('keydown', this.handleKey, { capture: true });
    this.waitForQuiet();
    this.list.focus({ preventScroll: true }); // on the question, not on an answer
  }

  createButton(className, label, { option, number }) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    if (option) button.dataset.option = option;
    if (number) {
      const sign = document.createElement('kbd');
      sign.textContent = number;
      sign.setAttribute('aria-hidden', 'true');
      button.append(sign);
    }
    const text = document.createElement('span');
    text.textContent = label;
    button.append(text);
    return button;
  }

  get buttons() {
    return [...this.list.children];
  }

  /** Whoever still taps or holds a key to get through the lines has not read the question. */
  waitForQuiet() {
    clearTimeout(this.quietTimer);
    this.isReady = false;
    this.list.classList.remove('ready');
    this.quietTimer = setTimeout(() => {
      this.isReady = true;
      this.list.classList.add('ready');
    }, QUIET);
  }

  handleClick(e) {
    const button = e.target.closest('button');
    e.stopPropagation();
    if (!button) return;
    if (this.isReady) this.press(button);
    else this.waitForQuiet();
  }

  press({ dataset: { option } }) {
    const { onPick, onLeave } = this;
    this.close();
    sfx.select();
    if (option) onPick(option);
    else onLeave();
  }

  /** Every key belongs to the question as long as it is open; those of the browser go on working. */
  handleKey(e) {
    if (!this.box.classList.contains('choosing')) return this.close(); // somebody else has closed the box
    if (e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(e.key)) return undefined;
    e.stopImmediatePropagation();
    e.preventDefault();
    const { buttons } = this;
    const at = buttons.indexOf(document.activeElement);
    if (NEXT_KEYS.includes(e.key) || (e.key === 'Tab' && !e.shiftKey)) return this.focus(at + 1);
    if (LAST_KEYS.includes(e.key) || e.key === 'Tab') return this.focus(at < 0 ? -1 : at - 1);
    if (e.repeat || !this.isReady) return this.waitForQuiet();
    if (e.key === 'Escape') return this.press(buttons.at(-1));
    const numbered = buttons.find((button) => button.dataset.option && button.querySelector('kbd').textContent === e.key);
    if (numbered) return this.press(numbered);
    if ((e.key === 'Enter' || e.key === ' ') && at >= 0) return this.press(buttons[at]);
    return undefined;
  }

  focus(index) {
    const { buttons } = this;
    buttons.at(index % buttons.length).focus({ preventScroll: true });
  }

  close() {
    clearTimeout(this.quietTimer);
    window.removeEventListener('keydown', this.handleKey, { capture: true });
    this.box.classList.remove('choosing', 'show');
    this.list.hidden = true;
    this.list.replaceChildren();
  }
}

export class StoryUI {
  constructor(explorer) {
    this.explorer = explorer;
    this.game = explorer.game;
    this.ui = explorer.ui;
  }

  get choices() {
    this.panel ??= new ChoicePanel(this.ui);
    return this.panel;
  }

  /**
   * Tala uses a person or a place that has a mark of a story; `mark` is an entry of getStoryMarks(), `target` what the town
   * shows for it. `goOn` is what would have happened without the story, for whoever leaves the matter for later.
   */
  start(mark, target, goOn = () => {}) {
    if (this.game.dialogueActive) return;
    if (mark.wait) this.offerToWait(mark, target, goOn);
    else this.playScene(mark, target);
  }

  // =========================================================================
  // A SCENE
  // =========================================================================
  playScene(mark, target) {
    const { story, step } = mark;
    const { before, choice, after } = getStoryScene(mark);
    const options = choice?.map(({ id }) => id) ?? [null];
    const talk = this.openTalk(mark, target, [...before, ...options.flatMap(after)]);
    const leave = () => {
      talk.close();
      this.ui.showToast(`📖 “${story.title}” waits for you here.`);
    };
    const end = (option) => {
      const rewards = getStoryRewards(story, this.game.campaign);
      const outcome = finishScene(this.game.campaign, story.id, step.id, option);
      talk.close();
      if (outcome) this.showOutcome(mark, outcome, rewards);
    };
    const answer = (option) => talk.say(after(option), () => end(option), leave, 'Done');
    talk.say(before, () => (choice ? talk.ask(choice, 'Decide later', answer, leave) : end(null)), leave, choice ? 'Answer ▸' : 'Done');
  }

  /** Everything that several people say in one go, between opening and closing the curtain of the dialogue. */
  openTalk(mark, target, beats) {
    const { game, ui, explorer } = this;
    const engine = explorer.walkEngine;
    game.dialogueActive = true;
    engine.beginStory(mark, target, new Set(beats.map(({ spriteKey }) => spriteKey)));
    const talk = {
      say: (lines, onComplete, onLeave, lastLabel) => {
        ui.playDialogue(lines, onComplete, { isInTown: true, lastLabel, onLeave, onBeat: (beat) => engine.playBeat(beat) });
        engine.reframeStory(); // now the box has its size
      },
      ask: (options, later, onPick, onLeave) => {
        this.choices.ask(options, { later, onPick, onLeave });
        engine.reframeStory();
      },
      close: () => {
        if (this.talk === talk) this.talk = null;
        game.dialogueActive = false;
        if (!engine.isDestroyed) engine.endStory();
      },
    };
    this.talk = talk;
    return talk;
  }

  /** The player has gone somewhere else in the middle of a scene, with a tab or a button of the town: nothing has happened. */
  breakOff() {
    if (!this.talk) return;
    this.choices.close();
    this.ui.dialogueCallback = null;
    this.ui.skipDialogue(true);
    this.talk.close();
  }

  showOutcome({ story, step }, { isDone, needs }, rewards) {
    const { explorer } = this;
    if (isDone) {
      const { campaign } = this.game;
      explorer.notify(campaign.popNotifications().filter(({ text }) => !text.startsWith('📖 Story Complete'))); // the last page says it
      explorer.openModal('story', { story, rewards }, 'quest');
      return;
    }
    if (needs?.contract) {
      explorer.notify([{ kind: 'quest', text: `📖 ${story.title}: Win “${getContract(needs.contract).title}” on the bounty board.` }]);
    } else if (needs) {
      explorer.notify([{ kind: 'quest', text: `📖 ${story.title}: ${step.objective}` }]);
    }
    explorer.render();
  }

  // =========================================================================
  // NOT YET
  // =========================================================================
  /** Somebody says what is missing. An hour can be waited for on the spot; for a journey Tala has to fly somewhere first. */
  offerToWait(mark, target, goOn) {
    const { story, step, wait } = mark;
    const { campaign } = this.game;
    const line = { ...CAST[step.waiting.who], who: step.waiting.who, mood: 'neutral', line: step.waiting.text };
    const talk = this.openTalk(mark, target, [line]);
    const leave = () => {
      talk.close();
      goOn();
    };
    const hour = wait.journeys > 0 ? null : this.findNextHour(wait.hours);
    const cityId = getCityOf(getStepScene(story, step));
    const offer = hour
      ? { id: 'wait', label: `Wait here until it is ${getHourLook(cityId, hour).name.toLowerCase()}` }
      : { id: 'map', label: wait.journeys > 1 ? `Open the sky map (${wait.journeys} journeys)` : 'Open the sky map' };
    const pick = () => {
      talk.close();
      if (!hour) return this.explorer.openMap();
      campaign.passTime(hour);
      return this.explorer.render(); // and the light wanders over the town
    };
    talk.say([line], () => talk.ask([offer], 'Not now', pick, leave), leave, 'Next ▸');
  }

  /** The first of these hours that comes. */
  findNextHour(hours) {
    let hour = getNextHour(this.game.campaign.world.hour);
    while (!hours.includes(hour)) hour = getNextHour(hour);
    return hour;
  }

  // =========================================================================
  // COMING BACK
  // =========================================================================
  /** After a duel at the table of somebody's story he has something to say about it before anything else happens. */
  resume(engine) {
    const { campaign } = this.game;
    if (this.game.dialogueActive || this.explorer.modal || !campaign) return;
    const target = engine.findStoryTarget(({ result }) => result);
    if (target) engine.interact(target);
  }
}
