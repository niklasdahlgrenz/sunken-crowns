// The feats of The Endless Sky, in the shape of `ACHIEVEMENTS` (src/data/worldData.js), where they are listed with all others.
// `deeds` are remembered in the records of the voyages when a tale ends, see src/voyage/results.js.

const recordsOf = (camp) => camp.world.voyage.records;
const didDeed = (deed) => (camp) => recordsOf(camp).deeds.includes(deed);

/** What a battle or a duel can report to `settleBattle` and `settleDuel` for a feat, and what a tale notes by itself. */
export const DEEDS = {
  all_equal: 'Four foes wounded by one blow through The Rule of Same. Reported by the battle.',
  sparrow_queen: 'A Terrace Sparrow turned a card of level 5. Reported by the table.',
  witness: 'Captain Reyna was beaten without taking anything back. Reported by the battle.',
  boat_grown: 'The paper boat grew up. Noted by the event.',
  real_ending: 'A victory at the strongest wind. Noted at the end.',
};

export const VOYAGE_FEATS = [
  {
    id: 'voyage_first_edge',
    name: 'The Edge of the Sky',
    desc: 'Hear a tale of The Endless Sky to its end.',
    rewardText: '+100 G',
    rewards: { gold: 100 },
    check: (camp) => recordsOf(camp).wins >= 1,
  },
  {
    id: 'voyage_home_again',
    name: 'Also a Way to End',
    desc: 'Turn for home ten times in The Endless Sky.',
    rewardText: '+1 Sky-Shard',
    rewards: { shards: 1 },
    check: (camp) => recordsOf(camp).returns >= 10,
  },
  {
    id: 'voyage_all_equal',
    name: 'Everyone Is Equal',
    desc: 'Wound four foes with one blow through The Rule of Same.',
    rewardText: '+1 Sky-Shard',
    rewards: { shards: 1 },
    check: didDeed('all_equal'),
  },
  {
    id: 'voyage_sparrow_queen',
    name: 'The Sparrow and the Queen',
    desc: 'Turn a level-5 card with a Terrace Sparrow in The Endless Sky.',
    rewardText: '+1 Sky-Shard',
    rewards: { shards: 1 },
    check: didDeed('sparrow_queen'),
  },
  {
    id: 'voyage_witness',
    name: 'Two Witnesses',
    desc: 'Beat Captain Reyna in The Endless Sky without letting her take anything back.',
    rewardText: '+100 G',
    rewards: { gold: 100 },
    check: didDeed('witness'),
  },
  {
    id: 'voyage_boat',
    name: 'Seven Times Eight',
    desc: 'See the paper boat grow up.',
    rewardText: '+100 G',
    rewards: { gold: 100 },
    check: didDeed('boat_grown'),
  },
  {
    id: 'voyage_real_ending',
    name: 'The Real Ending',
    desc: 'Hear the tale to its end at the strongest wind.',
    rewardText: '+5 Sky-Shards',
    rewards: { shards: 5 },
    check: didDeed('real_ending'),
  },
];
