// Sunken Crowns — Personalized Hero Epilogue Cards & Sovereign Journey Summary
// Reflects actual player achievements at the end of Act II: Class Promotions, Squad Captaincy,
// Battle MVP tallies, and Rank-A Fellowship Bonds!

import { BOND_PAIR_LIST } from './bonds.js';
import { CHAPTERS } from './chapters.js';
import { CONTRACTS } from './contracts.js';
import { HERO_DEFS, HERO_ORDER, getHeroRole } from './roster.js';
import { TRIAD_CARD_ORDER } from './triad.js';
import { ACHIEVEMENTS, WORLD_CITIES, getReputationRank } from './worldData.js';

export const HERO_SOLO_EPILOGUES = Object.freeze({
  tala: {
    epithet: 'Wings of Banaue Aerie',
    solo:
      'Returning to the terraced waterfalls of Banaue Aerie, Tala hung her Star-Blade beside the village wind-bells only long enough to see the autumn harvest safely home. With Haribon wheeling high above the cloud-sea, she charted open sky-lanes linking all six floating islands so no borderland cliff would ever stand alone again.',
  },
  kaelen: {
    epithet: 'Trigger-Blade of the Open Wind',
    solo:
      'Kaelen traded smuggler alleys for an honest clipper license—mostly—captaining a swift supply skiff between Port Solis and the highland aeries. Tavern keepers still swear his gun-saber never misses a lantern rope, though his Triple Triad wagers remain notoriously stacked.',
  },
  astrid: {
    epithet: 'Shield of the Unbroken Rose',
    solo:
      'Refusing a seat on Aurelia’s provisional council, Astrid reforged the disgraced Imperial border garrisons into the Free Sky-Watch. Wherever thunderheads threatened a frontier bridge, her golden rose crest arrived before the storm.',
  },
  lucian: {
    epithet: 'Spear Above the Gorge',
    solo:
      'Cleared at last of the Synod’s exile decree, Lucian reopened the high wind-perches of the Weeping Watchtower to train a new generation of sky-dragoons—teaching every recruit that altitude means nothing unless it shields those below.',
  },
  elowen: {
    epithet: 'Lantern of the Cloud-Sanctuaries',
    solo:
      'Elowen carried living embers of the First Sky-Anchor back to every cracked obelisk across the archipelago. Travelers crossing Mist-Hollow at dusk still follow the warm golden lanterns she hung along the sunken stairs.',
  },
  corvus: {
    epithet: 'Keeper of the Unsealed Stars',
    solo:
      'Throwing open the bronze shutters of the Observatory Quarter, Corvus published every forbidden star-chart the Sun Crown once hoarded. Under his dry, relentless tutelage, young scholars learned to mend the sky’s weave rather than siphon it.',
  },
  vaan: {
    epithet: 'Sky-Pirate Beyond the Horizon',
    solo:
      'With a pocketful of Port Solis bounty gold and a gleaming brass Aether compass, Vaan finally christened a sky-skiff of his own—promising to return whenever the archipelago needed a daring boarding run or a fresh tall tale.',
  },
  dorian: {
    epithet: 'Grandmaster of the Gilded Table',
    solo:
      'Dorian Hale turned the Gilded Lantern salon into the beating heart of inter-island diplomacy, proving more disputes could be settled over nine squares of Aerie Triad than by cannon fire—while quietly keeping his silver-edged deck sharp.',
  },
});

export const PAIRED_BOND_EPILOGUES = Object.freeze({
  'kaelen+tala':
    'Bound by an unbreakable Rank-A fellowship, Tala and Kaelen flew every maiden sky-route wing-to-hull—Haribon diving ahead of the clouds while Kaelen’s flintlock guarded her flank from Banaue to the eastern horizon.',
  'astrid+tala':
    'Together with Astrid at her side, Tala forged the Rose-and-Falcon Pact, uniting highland rangers and former knights into an oathbound shield across all six floating islands.',
  'elowen+tala':
    'True to their campfire promise, Elowen returned to Banaue every autumn for the Lantern Feast, walking the waterfall terraces beside Tala as thousands of golden lights rose into the dawn.',
  'astrid+lucian':
    'Side by side as the famed Rose and Wyvern, Astrid and Lucian rebuilt the Watchtower’s sky-knight academy—earthbound shield and storm-diving lance guarding the frontier as one.',
  'corvus+elowen':
    'In the restored Observatory halls, Corvus and Elowen founded the Ash-and-Sanctuary Lyceum, weaving starfire and lantern grace together to heal ancient Sky-Anchors once thought lost forever.',
  'kaelen+vaan':
    'True to his word, Kaelen named Vaan first mate of his flagship clipper—until the two incorrigible sky-corsairs inevitably turned every cargo run into a friendly race across the trade winds.',
  'tala+vaan':
    'Whenever uncharted clouds parted beyond Stormwall, Vaan’s skiff was first at Banaue’s dock, inviting Tala and Haribon to race him past the edge of every old map.',
  'corvus+lucian':
    'The two former exiles of Aurelia remained lifelong confidants, Lucian scouting tempest rifts from the clouds while Corvus charted the astral currents beneath his wings.',
  'dorian+tala':
    'Between voyages across the free islands, Dorian always kept the corner table reserved for Tala—still trading nine-square gambits with the one tactician who ever matched his read of the sky.',
  'dorian+kaelen':
    'Port Solis merchants soon learned never to sit across from Dorian Hale and Kaelen Vance at the same tavern table; between gilded cards and corsair charm, the two aces never lost a purse.',
  'dorian+vaan':
    'When Vaan’s new airship finally took flight, its hull gleamed with gold leaf—and Dorian Hale presided proudly over its sky-lounge Triad table at ten thousand feet.',
});

/** Finds a hero's strongest unlocked Rank-A bond partner, if any. */
export function getBestRankABondPartner(campaign, heroId) {
  let best = null;
  for (const pair of BOND_PAIR_LIST) {
    if (!pair.heroes.includes(heroId)) continue;
    const otherId = pair.heroes.find((id) => id !== heroId);
    if (!campaign.unlockedHeroes.includes(otherId)) continue;
    if (campaign.getBondRank(heroId, otherId) !== 'A') continue;
    const points = campaign.getBondPoints(heroId, otherId);
    if (!best || points > best.points) {
      best = { pairId: pair.id, pairTitle: pair.title, partnerId: otherId, partnerName: HERO_DEFS[otherId].name, points };
    }
  }
  return best;
}

/** Builds tailored epilogue cards for every recruited hero in the player's company. */
export function buildHeroEpilogues(campaign) {
  const captainId = campaign.getSquadCaptain();
  const mvpCounts = campaign.world.mvpCounts || {};
  return HERO_ORDER.filter((id) => campaign.unlockedHeroes.includes(id)).map((heroId) => {
    const def = HERO_DEFS[heroId];
    const progress = campaign.heroes[heroId] || { level: 1, promotionBranch: 0 };
    const classTitle = getHeroRole(heroId, progress.level, progress.promotionBranch || 0);
    const base = HERO_SOLO_EPILOGUES[heroId];
    const mvpCount = mvpCounts[heroId] || 0;
    const isCaptain = captainId === heroId;
    const bondA = getBestRankABondPartner(campaign, heroId);
    const pairedParagraph = bondA ? PAIRED_BOND_EPILOGUES[bondA.pairId] || null : null;
    const honorLine =
      mvpCount >= 3
        ? `Chroniclers recorded ${def.name.split(' ')[0]} as MVP of ${mvpCount} decisive battles across the campaign.`
        : mvpCount > 0
          ? `Remembered with honor as Battle MVP in ${mvpCount === 1 ? 'a decisive clash' : `${mvpCount} battles`} for the free skies.`
          : isCaptain
            ? 'Led the vanguard from the front as appointed Squad Captain of the Morning Star.'
            : null;
    return {
      heroId,
      name: def.name,
      spriteKey: def.spriteKey,
      level: progress.level,
      classTitle,
      epithet: base.epithet,
      isCaptain,
      mvpCount,
      bondA,
      soloText: base.solo,
      pairedText: pairedParagraph,
      honorLine,
    };
  });
}

/** Summarizes the player's complete campaign achievements for the Rolling Credits tapestry. */
export function buildJourneySummary(campaign) {
  const storyChapters = CHAPTERS.filter((c) => !c.isBounty);
  const clearedStory = storyChapters.filter((c) => campaign.completedChapters.includes(c.id)).length;
  const clearedBounties = CHAPTERS.filter((c) => c.isBounty && campaign.completedChapters.includes(c.id)).length;
  const clearedContracts = campaign.getClearedContractCount();
  const islandsOpen = WORLD_CITIES.filter((c) => campaign.isCityUnlocked(c.id)).length;
  const uniqueCards = campaign.getUniqueTriadCardCount();
  const featsEarned = campaign.world.achievements.length;
  const repRank = getReputationRank(campaign.world.reputation).current.title;
  const rankABonds = BOND_PAIR_LIST.filter(
    (p) =>
      p.heroes.every((id) => campaign.unlockedHeroes.includes(id)) &&
      campaign.getBondRank(p.heroes[0], p.heroes[1]) === 'A'
  ).length;
  const totalBonds = BOND_PAIR_LIST.filter(
    (p) =>
      p.heroes.every((id) => campaign.unlockedHeroes.includes(id)) &&
      Boolean(campaign.getBondRank(p.heroes[0], p.heroes[1]))
  ).length;
  const totalMvps = Object.values(campaign.world.mvpCounts || {}).reduce((s, n) => s + (n || 0), 0);
  return {
    heroesRecruited: `${campaign.unlockedHeroes.length} / ${HERO_ORDER.length}`,
    chaptersCleared: `${clearedStory} / ${storyChapters.length}`,
    bountiesAndContracts: `${clearedBounties + clearedContracts} / ${CHAPTERS.filter((c) => c.isBounty).length + CONTRACTS.length}`,
    islandsUnited: `${islandsOpen} / ${WORLD_CITIES.length}`,
    triadAlbum: `${uniqueCards} / ${TRIAD_CARD_ORDER.length}`,
    triadWins: String(campaign.triad.wins || 0),
    bondsForged: `${totalBonds} (${rankABonds} Rank A)`,
    featsEarned: `${featsEarned} / ${ACHIEVEMENTS.length}`,
    reputationTitle: `${repRank} (${campaign.world.reputation} Rep)`,
    totalMvps: String(totalMvps),
  };
}
