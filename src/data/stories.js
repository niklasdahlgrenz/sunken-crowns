// The side stories: what happens between the people of a town, told in small steps by talking to them.
//
// A story is a straight list of steps. The game walks down the list; a step, a line, a change or an echo with
// `when: '<option id>'` only counts if the player chose that option earlier in the same story. That is all the branching there is.
// The stories of a city are in one file in ./stories, written with say(), choose() and on() of ./stories/cast.js.
// tests/stories.test.mjs checks every one of them, and ?preview=story&id=<id>&step=<id>&chosen=<a,b> opens any step.
//
// {
//   id, cityId, title,
//   hook,                       one sentence for the quest log until the first scene was played
//   opensWhen(campaign),        the first step appears as soon as this is true; made of the helpers in ./conditions.js
//   steps: [{
//     id,                       never rename one: saves remember it
//     objective,                one sentence for the quest log
//     onReturn,                 the same sentence as soon as the journeys of the step are made: 'See who has arrived.'
//     at,                       { person: '<id>' }, see below, or { x, y, look: 'Look at the rope' }, a place with something to see.
//                               Plus sceneId if it isn't in the story's own city (another city, or an area), or
//                               roomId: '<shopId of interiors.js>' if it is in a room. `person` is there at any hour while
//                               the step can be played, even if he sleeps at that hour otherwise
//     when,                     an option id; the step is skipped if that option was not chosen
//     hours,                    ['evening']; left out: any hour
//     afterJourneys,            how many journeys Tala has to make since the last step
//     waiting: { who, text },   what a key of CAST says while the hour or the journeys are missing. The player hears it from
//                               that person if he is in the streets, and else at the place of the step. With `people`, as below,
//                               it also says where they are until then, and with `hours` at which hours; at night they
//                               go home if they always do. `sceneId` if `who` waits in another painting than that of the step
//     people,                   where people are while this step can be played (at its hour, after its journeys):
//                               { '<id>': [x, y] | { x, y, facing } | null }. null: not in town, never for somebody who
//                               trades, plays cards, joins or gives quests. Somebody who does not belong to the town:
//                               { '<any id>': { cast: '<CAST key>', x, y, facing } }
//     arrives,                  { '<id>': { x, y } }: who walks over to the others, to this place, only when he says his first line
//     elsewhere,                { '<sceneId>': people }: the same for another painting, for whoever has left it to be here
//     needs,                    { contract } has to be won after the scene; { duel, anyResult } is played instead of a talk at `at`,
//                               and the lines from the first on('won') or on('notWon') onward are spoken after it. Without
//                               anyResult only a victory counts. A step may be nothing but `needs`, without `at` and `scene`
//     endsAt,                   'morning': the hour that has come when the scene is over, for a night that people spend together
//     shows,                    { x, y, top }: something painted that they talk about, from its foot y up to `top`. The view makes
//                               room for it
//     carries,                  a few words for the quest log about what Tala has with her: 'Lola Sabel’s rice cakes'
//     scene: [...],             say(…), at most one choose({…}), on('<option id>', […]); meanwhile({ '<id>': { x, y } }, say(…))
//                               for a line during which somebody walks away, comes up, climbs a tree (then with `feet`)
//                               or jumps off an edge (then with `drop`), until one of those who jumped speaks again.
//                               Whoever was sent somewhere goes back when the scene is over. flare([lamp, …], say(…)) for one
//                               as which lamps suddenly burn bright; a lamp is given like one of the `windows` below
//   }],
//   rewards,                    as in QUESTS: { gold, rep, shards, item, card, consumables }, or a function of the campaign
//   keepsake,                   one sentence that stays in the quest log; only if there is something to keep
//   changes: [{                 how a town looks once the story is over. Everything but one of the last lines is optional.
//                               Later entries win over earlier ones
//     when, hours, sceneId,     sceneId: a city, an area, or the `id` of a room ('interior_stormwall_inn')
//     afterJourneys,            how many journeys after the end it begins
//     isBefore,                 true: this is how it was until then, from the first visit to the end of the story
//     people,                   { '<id>': { x, y, route, job, with, leads, facing, lines, call, spriteKey, cast } }, null: gone.
//                               `route`: [[x, y], …]; the jobs are those of ../town/townLife.js, and of two who `chat` the one
//                               with `leads: true` speaks first. Whoever gets a new place without a `job` just stands there.
//                               `load: '<worker id>'` lets him carry what that worker usually carries. `lines`: ['…']; a
//                               worker says them instead of his own, anybody else before his own. Lines of several stories add up.
//                               Somebody new needs `cast`, or `name` and `spriteKey`.
//                               Without `hours` people still go home at night if they always do; an hour named wins over that
//     shouts,                   ['…'] of the children
//     call,                     { '<worker id>': '…' } what he calls out when Tala comes near
//     windows, flocks, birds,   as in the town scene. All four are added; with `off: true` in the entry those with the same
//                               text or the same x and y are taken away instead (not birds: they only ever come)
//     spots,                    places of worldData.js that are new, such as one to `rest` at
//   }],
//   echoes: [{ who | banter, sceneId, when, text }],   what people (or a companion, by hero id) say about it afterward
// }
//
// The id of a person is that of somebody who strolls (townsfolk.js, 'tf_…'), of a `worker` of the town scene, of a spot
// (worldData.js, interiors.js, 'spot_…', 'int_…'), or 'child_0' and 'child_1' for the first and the second child of the scene.

import { BANAUE_STORIES } from './stories/banaueAerie.js';
import { MIST_STORIES } from './stories/mistHollow.js';
import { OBSERVATORY_STORIES } from './stories/observatoryQuarter.js';
import { SOLIS_STORIES } from './stories/portSolis.js';
import { STORMWALL_STORIES } from './stories/stormwallBastion.js';
import { WATCHTOWER_STORIES } from './stories/watchtowerOutpost.js';

export const STORIES = [
  ...BANAUE_STORIES,
  ...SOLIS_STORIES,
  ...WATCHTOWER_STORIES,
  ...OBSERVATORY_STORIES,
  ...MIST_STORIES,
  ...STORMWALL_STORIES,
];

export function getStory(storyId) {
  return STORIES.find(({ id }) => id === storyId);
}
