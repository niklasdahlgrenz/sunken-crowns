// economy: what a journey earns and pays, how strong the company grows, and when the shops have nothing left to sell.

import { FIGHTS } from './fights.mjs';
import { drawTable, oneDecimal, percent } from './table.mjs';

const average = (list, read) => (list.length > 0 ? list.reduce((sum, entry) => sum + read(entry), 0) / list.length : null);
const sumGold = (entries) => entries.reduce((sum, { gold }) => sum + gold, 0);
const STORY = FIGHTS.filter((fight) => fight.isStory).sort((a, b) => a.def.id - b.def.id);

/** The state of one journey when it first enters each chapter. */
function readChapter({ steps, ledger }, key) {
  const index = steps.findIndex((step) => step.key === key);
  if (index < 0) return null;
  const until = ledger.filter(({ step }) => step <= index);
  const tries = steps.filter((step) => step.key === key);
  const income = until.filter(({ gold, source }) => gold > 0 && source !== 'sold gear');
  return {
    fightsBefore: index,
    level: steps[index].level,
    earned: sumGold(income),
    fromCards: sumGold(income.filter(({ source }) => source === 'duel' || source === 'cup')),
    fromFights: sumGold(income.filter(({ source }) => ['chapter', 'bounty', 'contract'].includes(source))),
    spent: -sumGold(until.filter(({ gold }) => gold < 0)),
    purse: steps[index].goldBefore,
    reputation: until.reduce((sum, { reputation }) => sum + reputation, 0),
    defeats: tries.filter(({ result }) => result !== 'victory').length,
    isForced: tries.some((step) => step.isForced),
  };
}

export function studyEconomy(journeys) {
  return Object.fromEntries(
    Object.entries(journeys).map(([from, list]) => {
      const chapters = STORY.map(({ key, code, level }) => {
        const states = list.map((journey) => readChapter(journey, key)).filter(Boolean);
        const read = (name) => average(states, (state) => Number(state[name]));
        const names = ['fightsBefore', 'level', 'earned', 'fromCards', 'fromFights', 'spent', 'purse', 'reputation', 'defeats', 'isForced'];
        return { key, code, shown: level, journeys: states.length, ...Object.fromEntries(names.map((name) => [name, read(name)])) };
      });
      const sources = {};
      for (const { ledger } of list) {
        for (const { source, gold, shards, reputation } of ledger) {
          const entry = (sources[source] ??= { earned: 0, spent: 0, shards: 0, reputation: 0 });
          entry.reputation += reputation / list.length;
          entry[gold > 0 ? 'earned' : 'spent'] += Math.abs(gold) / list.length;
          entry.shards += shards / list.length;
        }
      }
      const end = {
        gold: average(list, (j) => j.end.gold), shards: average(list, (j) => j.end.shards), reputation: average(list, (j) => j.end.reputation),
        cards: average(list, (j) => j.end.cards), unspentSp: average(list, (j) => j.end.unspentSp),
        fights: average(list, (j) => j.steps.length), highestLevel: average(list, (j) => Math.max(...Object.values(j.end.levels))),
        lowestLevel: average(list, (j) => Math.min(...Object.values(j.end.levels))),
      };
      return [from, { chapters, sources, end, duels: studyDuels(list) }];
    })
  );
}

function studyDuels(list) {
  const ids = [...new Set(list.flatMap(({ duels }) => Object.keys(duels)))];
  return Object.fromEntries(ids.map((id) => {
    const met = list.map(({ duels }) => duels[id]).filter(Boolean);
    return [id, { met: met.length, played: average(met, (d) => d.played), won: average(met, (d) => Number(d.isWon && !d.isForced)) }];
  }));
}

export function drawEconomy(study) {
  const parts = [];
  for (const [from, { chapters, sources, end }] of Object.entries(study)) {
    const total = Object.values(sources).reduce((sum, { earned }) => sum + earned, 0);
    parts.push(
      `== ${from}`,
      drawTable(
        ['chapter', 'shown', 'party', 'fights before', 'gold earned', 'by cards', 'by fights', 'spent', 'purse', 'reputation', 'defeats', 'let pass'],
        chapters.map((c) => c.journeys === 0 ? [c.code, c.shown] : [
          c.code, c.shown, oneDecimal(c.level), oneDecimal(c.fightsBefore), Math.round(c.earned), percent(c.fromCards / c.earned || 0), percent(c.fromFights / c.earned || 0),
          Math.round(c.spent), Math.round(c.purse), Math.round(c.reputation), oneDecimal(c.defeats), percent(c.isForced),
        ])
      ),
      drawTable(['source', 'earned', 'share', 'spent', 'shards', 'reputation'], Object.entries(sources).sort(([, a], [, b]) => b.earned - a.earned || b.spent - a.spent).map(([id, s]) => [id, Math.round(s.earned), percent(s.earned / total), Math.round(s.spent), Math.round(s.shards), Math.round(s.reputation)])),
      `At the end: ${Math.round(end.gold)} gold, ${Math.round(end.shards)} shards, reputation ${Math.round(end.reputation)}, ${oneDecimal(end.cards)} cards, ` +
        `${oneDecimal(end.fights)} fights, levels ${oneDecimal(end.lowestLevel)} to ${oneDecimal(end.highestLevel)}, ${Math.round(end.unspentSp)} unspent SP per hero`
    );
  }
  return parts.join('\n\n');
}

