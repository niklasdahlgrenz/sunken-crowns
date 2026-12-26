// What the company has to decide before the ship sails on. `run.asks` is a list, and the first entry is asked first. Plain data,
// so a question survives a reload. `choose` in run.js answers it.
//
// kind       fields      the answer that `choose` takes
// keepsake   options     one of the ids, or null for none
// card       options     one of the ids, or null for none; then the company gets `orButtons`
// thread                 the id of a card of the hand that gets a golden thread
// lose                   the id of a card of the hand that is given away
// bond                   two heroes of the crew, as [heroId, heroId]
// double     options     the id of a card that is there twice from now on

import { addBond, canBond } from './crew.js';
import { addButtons, addCard, addKeepsake, canEmbroider, canLoseCard, embroider, removeCard, showKeepsakes } from './cargo.js';

export const ask = (run, question) => ({ ...run, asks: [...run.asks, question] });

export function askKeepsake(run, options) {
  return options.length > 0 ? ask(showKeepsakes(run, options), { kind: 'keepsake', options }) : run;
}

export function askCard(run, options, orButtons = 0) {
  return options.length > 0 ? ask(run, { kind: 'card', options, orButtons }) : run;
}

/** The page of an event stays open after a question and tells what came of it. Every other stop is left at once. */
const tellGain = (run, gain) => (run.stop?.gains ? { ...run, stop: { ...run.stop, gains: [...run.stop.gains, gain] } } : run);

/** Whether an answer is possible, and what follows from it. */
const ANSWERS = {
  keepsake: {
    fits: (run, { options }, id) => id === null || options.includes(id),
    follow: (run, question, id) => (id === null ? run : addKeepsake(run, id)),
  },
  card: {
    fits: (run, { options }, id) => id === null || options.includes(id),
    follow: (run, { orButtons }, id) => (id === null ? addButtons(run, orButtons) : addCard(run, id)),
  },
  thread: {
    fits: (run, question, id) => canEmbroider(run, id),
    follow: (run, question, id) => tellGain(embroider(run, id), { kind: 'thread', id }),
  },
  lose: { fits: (run, question, id) => canLoseCard(run) && run.hand[id] > 0, follow: (run, question, id) => removeCard(run, id) },
  bond: {
    fits: (run, question, pair) => Array.isArray(pair) && pair.length === 2 && canBond(run, ...pair),
    follow: (run, question, pair) => addBond(run, ...pair),
  },
  double: { fits: (run, { options }, id) => options.includes(id), follow: (run, question, id) => addCard(run, id) },
};

const canChoose = (run, choice) => run.asks.length > 0 && ANSWERS[run.asks[0].kind].fits(run, run.asks[0], choice);

/** The run after the first question is answered, or the same run if the answer does not fit. */
export function answerFirstAsk(run, choice) {
  if (!canChoose(run, choice)) return run;
  const [question, ...asks] = run.asks;
  return ANSWERS[question.kind].follow({ ...run, asks }, question, choice);
}
