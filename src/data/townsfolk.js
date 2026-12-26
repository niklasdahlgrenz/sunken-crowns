// The people who stroll through the walkable cities, and what the company says on the way.
//
// TOWNSFOLK[cityId] = [{
//   id,            unique across all cities (stored in the save when the player first talks to them)
//   name, role,    shown on the label above their head
//   spriteKey,     an illustrated figure that nobody else in the streets of that city wears
//   speed,         walking speed in stage % per second (4 to 8 looks natural)
//   route,         [{ x, y, wait? }] waypoints in stage % that they stroll between, in order, forever; `lights` at a stop
//                  is for whoever lights the lamps, see town/lampRound.js
//   hours,         { night: null } when they are at home, or somewhere else: see routines.js
//   lines,         [{ text, when?(campaign) }]; the lines whose `when` passes are cycled through on each chat,
//                  so news comes first and everyday talk last
// }]
//
// COMPANION_BANTER = [{
//   id, speakerId, Tala, or a hero who must be walking with her for the line to play
//   cityId?,       only in this city or area (omit for any)
//   text, when?(campaign)
// }]

import { AREAS, collectFromAreas } from './areas.js';
import { both, cleared, contractDone, eventIs, hasBeaten, hasFound, hasWon, isHour, not } from './conditions.js';
import { HOME_AT_NIGHT } from './routines.js';

export const TOWNSFOLK = {
  ...collectFromAreas('people'),
  // =========================================================================
  // BANAUE AERIE
  // =========================================================================
  banaue_aerie: [
    {
      id: 'tf_ligaya',
      name: 'Ligaya',
      role: 'Bell Keeper',
      spriteKey: 'ligaya',
      speed: 4.5,
      hours: { evening: { route: [{ x: 13.4, y: 52.6, wait: 8 }, { x: 12.8, y: 58.2, wait: 3 }] }, night: null },
      route: [{ x: 12.8, y: 58.2, wait: 4 }, { x: 25.9, y: 50.8, wait: 3 }],
      lines: [
        {
          text: 'Festival week! Win a match today, and the whole valley will hear about it.',
          when: eventIs('evt_aerie_festival'),
        },
        {
          text: 'I have hung a lantern for every island that came back. I am running out of hooks!',
          when: cleared(7),
        },
        {
          text: 'So you found the pouch in the cedar bell. I had wondered why it sang so flat.',
          when: hasFound('secret_wind_bell'),
        },
        { text: 'I ring the small bell at sundown, so that the goats know it is late.', when: isHour('evening') },
        { text: 'How quiet it is above the clouds!' },
        { text: 'Mina has fresh Triad cards today.' },
        { text: 'Haribon is soaring high!' },
      ],
    },
    {
      id: 'tf_bantay',
      name: 'Bantay',
      role: 'Bridge Watch',
      spriteKey: 'bantay',
      speed: 5.2,
      hours: { night: { route: [{ x: 76, y: 50.2, wait: 8 }, { x: 62.3, y: 55.5, wait: 4 }] } },
      route: [{ x: 60, y: 66.5 }, { x: 59.6, y: 57.6, wait: 2 }, { x: 62.3, y: 55.5, wait: 4 }],
      lines: [
        { text: 'Lancers on the South Arch! Take a friend along before you march, Tala.', when: not(cleared(1)) },
        {
          text: 'Varo is gone, but some of his boys still creep about. There is a notice on the board.',
          when: both(cleared(1), not(contractDone('ctr_bridge_remnants'))),
        },
        {
          text: 'Not one red cloak on the bridge since you swept it. I have taken up whittling.',
          when: contractDone('ctr_bridge_remnants'),
        },
        { text: 'Mind the bridge, Tala. In the dark it looks shorter than it is.', when: isHour('night') },
        { text: 'First light, and nobody on the bridge but you and me.', when: isHour('morning') },
        { text: 'Keeping watch on the South Arch.' },
        { text: 'Stay sharp near the bridge!' },
        { text: 'The Aerie stands with you, Tala!' },
      ],
    },
    {
      id: 'tf_amihan',
      name: 'Amihan',
      role: 'Young Scout',
      spriteKey: 'amihan',
      scale: 0.78,
      speed: 6.5,
      hours: HOME_AT_NIGHT,
      route: [{ x: 62, y: 70, wait: 2 }, { x: 69, y: 73, wait: 3 }, { x: 66, y: 63.5 }, { x: 58, y: 63, wait: 1 }],
      lines: [
        {
          text: 'My red kite! It blew toward the falls, and Grandpa says that I may not go after it.',
          when: not(hasFound('secret_runaway_kite')),
        },
        {
          text: 'You found my kite! Next time I will tie it to something heavy. Grandpa, maybe.',
          when: hasFound('secret_runaway_kite'),
        },
        {
          text: 'The haribon chicks are flying again! I counted four. One of them flew into a tree.',
          when: contractDone('ctr_terrace_poachers'),
        },
        { text: 'When I am big I will have an eagle, too. A small one, to begin with.' },
        { text: 'Watch this shot! …Did you see it? Right past the target.' },
      ],
    },
    {
      id: 'tf_sabel',
      name: 'Lola Sabel',
      role: 'Terrace Farmer',
      spriteKey: 'lola_sabel',
      scale: 0.86,
      speed: 4,
      hours: { evening: null, night: null }, // she cooks for half the terrace, and then she tells it stories, see areas/banaueCamp.js
      route: [{ x: 23.4, y: 38.2, wait: 4 }, { x: 33.2, y: 38.4, wait: 4 }],
      lines: [
        {
          text: 'No ferry, no market. My rice is ripe, and the Empire is sitting on my bridge!',
          when: not(cleared(1)),
        },
        { text: 'They say you talked a prince down from his throne. Good. Have you eaten?', when: cleared(3) },
        { text: 'The ferry runs again! Port Solis pays double for mountain rice, you know.', when: cleared(1) },
        { text: 'You look thin, child. Adventures are no reason to skip breakfast.' },
        { text: 'These terraces are older than the Empire, and not once have they been late with supper.' },
      ],
    },
    {
      id: 'tf_berto',
      name: 'Berto',
      role: 'Goatherd',
      spriteKey: 'berto',
      speed: 4.4,
      hours: {
        morning: { route: [{ x: 72, y: 50.4, wait: 4 }, { x: 81, y: 49, wait: 4 }] },
        evening: { route: [{ x: 26.6, y: 50.2, wait: 6 }, { x: 19.8, y: 52.6, wait: 3 }] },
        night: null,
      },
      route: [{ x: 86, y: 50.5, wait: 3 }, { x: 91.5, y: 51.5, wait: 5 }],
      lines: [
        { text: 'The goats crossed the bridge before I had my boots on. They know the way. I follow.', when: isHour('morning') },
        { text: 'All twelve are in the barn. I only came back for my hat. …Eleven are in the barn.', when: isHour('evening') },
        {
          text: 'Soldiers on the bridge, and my supper on the far side of it. We will wait, the goats and I.',
          when: not(cleared(1)),
        },
        { text: 'The bridge is open! The goats crossed before I did. No patience at all.', when: cleared(1) },
        {
          text: 'Those poachers sold their nets as “hammocks.” One of my goats believed them.',
          when: contractDone('ctr_terrace_poachers'),
        },
        { text: 'From under this tree you can see the rain an hour before it comes.' },
        { text: 'Count them with me? One, two, three… no, that one is a rock.' },
      ],
    },
  ],

  // =========================================================================
  // PORT SOLIS
  // =========================================================================
  port_solis: [
    {
      id: 'tf_pell',
      name: 'Pell',
      role: 'Card Runner',
      spriteKey: 'pell',
      speed: 5,
      hours: HOME_AT_NIGHT,
      route: [{ x: 23.5, y: 60.6 }, { x: 36, y: 48.4, wait: 3 }, { x: 41.8, y: 49.6, wait: 3 }, { x: 36, y: 48.4 }],
      lines: [
        {
          text: 'The trade winds are up! Everybody plays for higher stakes while they blow.',
          when: eventIs('evt_solis_trade'),
        },
        {
          text: 'You won the Gilded Lantern Cup! I had a coin on you. A small one. I’m sorry I doubted you.',
          when: hasWon('solis_open'),
        },
        {
          text: 'You beat Dorian? He told the whole tavern that your cards were sticky.',
          when: hasBeaten('dorian_rival_1'),
        },
        { text: 'Watch out for Dorian’s deck!', when: not(hasBeaten('dorian_rival_1')) },
        { text: 'Up before the gulls! Whoever comes first gets the uncreased cards.', when: isHour('morning') },
        { text: 'Table four wants a judge. I only carry the cards, I said. They ordered me a cider.', when: isHour('evening') },
        { text: 'Gilded Lantern Cup is heating up!' },
        { text: 'Ever played Same + Combo?' },
      ],
    },
    {
      id: 'tf_bram',
      name: 'Bram',
      role: 'Harbor Watch',
      spriteKey: 'bram',
      speed: 4.4,
      hours: { night: { route: [{ x: 84, y: 78.6, wait: 9 }, { x: 75.6, y: 72.6, wait: 3 }] } },
      route: [{ x: 62, y: 67.6, wait: 3 }, { x: 70.5, y: 77 }, { x: 75.6, y: 72.6, wait: 4 }, { x: 70.5, y: 77 }],
      lines: [
        {
          text: 'Guild payday! Every contract on our board pays half again as much today.',
          when: eventIs('evt_solis_payday'),
        },
        { text: 'Corsair Brass is taxing the piers!', when: not(cleared(4)) },
        { text: 'Brass is gone, and the piers are free. Now the gulls are taxing us.', when: cleared(4) },
        {
          text: 'Captain Reyna pays for her drinks now. The innkeeper had to sit down.',
          when: contractDone('ctr_reyna'),
        },
        { text: 'All’s well on the piers. Only the ships are talking in their sleep.', when: isHour('night') },
        { text: 'Master Ren’s +3 anvil works wonders.' },
        { text: 'Airships inbound from Aurelia!' },
      ],
    },
    {
      id: 'tf_nila',
      name: 'Nila',
      role: 'Line Archer',
      spriteKey: 'nila_solis',
      speed: 5.6,
      hours: HOME_AT_NIGHT,
      route: [{ x: 68.2, y: 90.6, wait: 3 }, { x: 74, y: 79.6, wait: 4 }],
      lines: [
        { text: 'New islands on the chart, green ones! I’m going to need longer arrows.', when: cleared(7) },
        {
          text: 'So that is where my old captain left her spyglass. Keep it! You look farther than she did.',
          when: hasFound('secret_lookout_wall'),
        },
        {
          text: 'My old captain used to watch the harbor from the low wall behind the forge.',
          when: not(hasFound('secret_lookout_wall')),
        },
        {
          text: 'Forty-one crates, all of them signed for! I didn’t know that we could do that.',
          when: contractDone('ctr_dock_smugglers'),
        },
        { text: 'Every ship that docks here, I catch first. One arrow, one mooring line.' },
        { text: 'Mind the ropes! They are friendlier than they look, but not by much.' },
      ],
    },
    {
      id: 'tf_oriel',
      name: 'Oriel',
      role: 'Fruit Seller',
      spriteKey: 'oriel',
      speed: 4.2,
      hours: {
        morning: { route: [{ x: 49.6, y: 65.4, wait: 7 }, { x: 50, y: 70.4, wait: 4 }] },
        night: null,
      },
      route: [{ x: 36.5, y: 84.5, wait: 3 }, { x: 41.5, y: 78 }, { x: 50, y: 70, wait: 3 }, { x: 41.5, y: 78 }],
      lines: [
        { text: 'First the plums, then the pears, then one look at the sky. In that order, every morning.', when: isHour('morning') },
        { text: 'Last basket! Whatever I don’t sell I have to eat, and I am so very full.', when: isHour('evening') },
        {
          text: 'No more crown tax! So I lowered my prices. Then I raised them a little. Old habits.',
          when: cleared(3),
        },
        {
          text: 'The Crown takes a third of every basket. Never the bruised third, mind you.',
          when: not(cleared(3)),
        },
        {
          text: 'Lysa is out of Dusk-Bloom again. It only grows on the cliffs at the Watchtower.',
          when: not(hasBeaten('elowen_table')),
        },
        {
          text: 'Lysa’s shop up the steps smells of Dusk-Bloom. Even my plums caught it.',
          when: hasBeaten('elowen_table'),
        },
        { text: 'Sun-plums, three for two coins! For you, Falconer, four for three.' },
      ],
    },
    {
      id: 'tf_wick',
      name: 'Wick',
      role: 'Lamplighter',
      spriteKey: 'wick',
      speed: 4.6,
      hours: {
        day: null,
        evening: {
          speed: 6,
          route: [
            { x: 2.2, y: 67.2, wait: 3, lights: [[2.4, 52.1]] },
            { x: 17, y: 64.4, wait: 4, lights: [[16.28, 49], [10.2, 59.4], [16.8, 57.4]] },
            { x: 21.2, y: 62, wait: 3.6, lights: [[21.8, 48.2], [25.7, 54.2]] },
            { x: 31.4, y: 56.4, wait: 3, lights: [[29.55, 36.8]] },
            { x: 54.4, y: 55.8, wait: 3, lights: [[59.35, 46.1]] },
            { x: 18, y: 94, wait: 9 },
          ],
        },
      },
      route: [{ x: 18, y: 94, wait: 3 }, { x: 17, y: 82 }, { x: 11.4, y: 71.6, wait: 3 }, { x: 17, y: 82 }],
      lines: [
        { text: 'One moment, this one is shy. …There. Good evening, Falconer!', when: isHour('evening') },
        {
          text: 'Strange. Last night was an hour too long. I ran out of oil, and I never run out of oil.',
          when: both(cleared(3), not(contractDone('ctr_endless_night'))),
        },
        {
          text: 'There is one lamp behind the dock crates that I never light. Somebody else does.',
          when: not(hasFound('secret_dock_crate')),
        },
        {
          text: 'So you know the door behind the crates. Then you never heard of it from me.',
          when: hasFound('secret_dock_crate'),
        },
        { text: 'Forty lamps, and not one of them went out. Good night, Falconer!', when: isHour('night') },
        { text: 'I light forty lamps every evening. Your eagle always picks the tallest one to sit on.' },
        { text: 'Dusk is the best hour in Port Solis. Everybody looks up, if only to see whether I’m late.' },
      ],
    },
  ],

  // =========================================================================
  // WEEPING WATCHTOWER
  // =========================================================================
  watchtower_outpost: [
    {
      id: 'tf_maud',
      name: 'Maud',
      role: 'Bridge Sentry',
      spriteKey: 'maud',
      speed: 4.8,
      hours: { // has the lookout while Osk sleeps
        morning: { route: [{ x: 90, y: 51, wait: 10 }, { x: 80.4, y: 49.4, wait: 3 }] },
        day: { route: [{ x: 90, y: 51, wait: 10 }, { x: 80.4, y: 49.4, wait: 3 }] },
      },
      route: [{ x: 41, y: 59.4, wait: 3 }, { x: 57, y: 63.8 }, { x: 69.4, y: 66.4, wait: 4 }, { x: 57, y: 63.8 }],
      lines: [
        { text: 'Osk left me his stool, his blanket and half a cup of cold tea. He means well.', when: isHour('morning') },
        { text: 'My feet, on a stool, in the sun. Tell nobody. Until sundown I am a very busy woman.', when: isHour('day') },
        {
          text: 'The garrison is mustering! Every contract on our board pays half again as much.',
          when: eventIs('evt_watchtower_muster'),
        },
        {
          text: 'Malrik has the far end of the gorge. We have this end, and very strong tea.',
          when: not(cleared(2)),
        },
        { text: 'Lucian’s lance saved half the ridge.', when: cleared(2) },
        { text: 'Arch-Mage Ignis sighted on Ashen Ridge!', when: both(cleared(2), not(cleared(5))) },
        { text: 'Ashen Ridge is quiet. I can hang out the washing without it catching fire.', when: cleared(5) },
        {
          text: 'Warlord Hadrik drinks his tea with us now. He holds the cup like a halberd.',
          when: contractDone('ctr_hadrik'),
        },
        { text: 'Nothing crosses the canyon at night but owls. I count them.', when: isHour('night') },
        { text: 'The Sky-Anchor hums louder at dusk.' },
        { text: 'Eleven planks of this bridge creak. I know them all by name.' },
      ],
    },
    {
      id: 'tf_teo',
      name: 'Teo',
      role: 'Canyon Scout',
      spriteKey: 'teo',
      speed: 6,
      home: 'gate',
      hours: { morning: { route: [{ x: 18.4, y: 85, wait: 5 }] }, day: null, night: null },
      route: [{ x: 13.6, y: 49.4, wait: 4 }, { x: 17, y: 50 }, { x: 25.6, y: 58, wait: 2 }, { x: 17, y: 50 }],
      lines: [
        { text: 'Down the canyon at first light, back for supper. If I am late, start with the soup.', when: isHour('morning') },
        { text: 'Red dust up to the elbows, but I have found a new way down! It is also slow.', when: isHour('evening') },
        {
          text: 'Reavers have put a toll gate in the Red Gorge. I paid with a button.',
          when: both(cleared(2), not(contractDone('ctr_canyon_reavers'))),
        },
        {
          text: 'The toll gate is firewood now, and the farmers have their seed money back.',
          when: contractDone('ctr_canyon_reavers'),
        },
        {
          text: 'See the stacked stones at the edge of the cliff? The first Dragoons left them. Mind the wind.',
          when: not(hasFound('secret_dragoon_cairn')),
        },
        {
          text: 'You put the cairn back just as it was. They would have liked you, those old Dragoons.',
          when: hasFound('secret_dragoon_cairn'),
        },
        { text: 'I know forty ways down this canyon. Thirty-nine of them are slow.' },
        { text: 'Dust in the west means riders. Dust in the tea means that I am late again.' },
      ],
    },
    {
      id: 'tf_ilse',
      name: 'Ilse',
      role: 'Field Healer',
      spriteKey: 'ilse',
      speed: 4.2,
      hours: {
        morning: { route: [{ x: 9.4, y: 50.4, wait: 7 }, { x: 17.4, y: 48.8, wait: 4 }] },
        evening: { route: [{ x: 21, y: 81, wait: 7 }, { x: 16.6, y: 79, wait: 3 }] },
        night: null,
      },
      route: [{ x: 89, y: 86.4, wait: 4 }, { x: 93, y: 83.5, wait: 4 }],
      lines: [
        { text: 'Sage with the dew still on it. By noon it is only a smell.', when: isHour('morning') },
        { text: 'Pip! Runa! Face, hands, supper. In that order! …I have been saying it since the first star.', when: isHour('evening') },
        {
          text: 'Twelve cots and nineteen patients. Elowen sings to the ones on the floor.',
          when: not(cleared(2)),
        },
        {
          text: 'Burns, all of them, and all from Ashen Ridge. Somebody ought to have a word with that mage.',
          when: both(cleared(2), not(cleared(5))),
        },
        {
          text: 'My last patient has gone home. I don’t know what to do with my hands.',
          when: cleared(5),
        },
        { text: 'Dusk-Bloom for sleep, sage for fever, and soup for everything else.' },
        { text: 'Show me your hands. …Good. Those are the hands of somebody who climbs. Wear gloves.' },
      ],
    },
    {
      id: 'tf_garrick',
      name: 'Garrick',
      role: 'Anchor Warden',
      spriteKey: 'garrick',
      speed: 4,
      route: [{ x: 55.2, y: 32, wait: 5 }, { x: 67.5, y: 32.4, wait: 5 }],
      lines: [
        {
          text: 'Crystal surge! Win a match up here today, and the Anchor itself will pay you.',
          when: eventIs('evt_watchtower_shards'),
        },
        {
          text: 'They are bleeding the Anchor dry. Put your ear to the stone. It is afraid.',
          when: not(cleared(2)),
        },
        { text: 'It sings again! Not loudly yet. But in tune.', when: both(cleared(2), not(cleared(7))) },
        {
          text: 'Last night all the Anchors answered each other, for the first time ever. I wrote down the tune.',
          when: cleared(7),
        },
        {
          text: 'Those runes wake up for card players, of all people. Touch the foot of the crystal.',
          when: not(hasFound('secret_obelisk_vault')),
        },
        {
          text: 'Cards into elixirs! Forty years I have swept around those runes, and nobody told me.',
          when: hasFound('secret_obelisk_vault'),
        },
        { text: 'The Anchor sings a little lower after dark. I believe it is a lullaby.', when: isHour('night') },
        { text: 'Three steps to the left, please. You are standing in its light.' },
      ],
    },
  ],

  // =========================================================================
  // OBSERVATORY QUARTER
  // =========================================================================
  observatory_quarter: [
    {
      id: 'tf_thessaly',
      name: 'Thessaly',
      role: 'Star-Scholar',
      spriteKey: 'thessaly',
      speed: 4,
      hours: { day: null, evening: { route: [{ x: 41.8, y: 64.8, wait: 6 }, { x: 33.6, y: 71.6, wait: 4 }] } },
      route: [{ x: 41, y: 66, wait: 4 }, { x: 41.4, y: 75, wait: 3 }],
      lines: [
        { text: 'Nine minutes until the first star. Wick is always one lamp ahead of it.', when: isHour('evening') },
        {
          text: 'The stars are in line! On a night like this, even the salon pays better.',
          when: eventIs('evt_observatory_stars'),
        },
        {
          text: 'My clock has stopped at midnight. So have all the others. How very rude.',
          when: both(cleared(3), not(contractDone('ctr_endless_night'))),
        },
        {
          text: 'One in the morning, and then two! I had quite forgotten what comes after midnight.',
          when: contractDone('ctr_endless_night'),
        },
        { text: 'Corvus knows every flaw in the Citadel.', when: not(cleared(3)) },
        { text: 'The brass astrolabe predicts dawn.' },
        { text: 'Circle of Four meets tonight!' },
      ],
    },
    {
      id: 'tf_linus',
      name: 'Linus',
      role: 'Orrery Apprentice',
      spriteKey: 'linus',
      speed: 5,
      hours: {
        evening: { route: [{ x: 52.8, y: 73.4, wait: 4 }, { x: 59.5, y: 73.5, wait: 4 }] },
        night: { route: [{ x: 59.5, y: 73.5, wait: 11 }, { x: 60.2, y: 70.4, wait: 3 }] },
      },
      route: [{ x: 52.8, y: 73.4, wait: 4 }, { x: 60.2, y: 70.4, wait: 4 }],
      lines: [
        {
          text: 'One ring of the great orrery is out of line. I’m not allowed to touch it. Are you?',
          when: not(hasFound('secret_astrolabe')),
        },
        {
          text: 'You turned the ring! It purrs now. I told the master that it was me. Sorry.',
          when: hasFound('secret_astrolabe'),
        },
        {
          text: 'No more candles around the orrery! Scraping off the wax took me two days.',
          when: contractDone('ctr_synod_vigil'),
        },
        {
          text: 'Seven new islands, and I have to add them to the model. With a very small hammer.',
          when: cleared(7),
        },
        { text: 'Somebody has to wind the orrery before breakfast. Somebody is me.', when: isHour('morning') },
        { text: 'Four hundred and five, four hundred and six… no, that one was Wick’s lantern.', when: isHour('night') },
        { text: 'I polish nineteen planets a day. Nobody polishes me.' },
        { text: 'Careful, that moon comes around every eleven minutes. Ask me how I know.' },
      ],
    },
    {
      id: 'tf_emeric',
      name: 'Emeric',
      role: 'Palace Guard',
      spriteKey: 'emeric',
      speed: 3.8,
      hours: {
        day: { route: [{ x: 73.4, y: 49.6, wait: 9 }, { x: 73, y: 57, wait: 4 }] },
        evening: { route: [{ x: 68, y: 66.6, wait: 7 }, { x: 70.6, y: 62.6, wait: 4 }] },
      },
      route: [{ x: 73, y: 57, wait: 4 }, { x: 76, y: 54.5, wait: 5 }],
      lines: [
        {
          text: 'Nobody passes these stairs, Miss. …I’m going to look at the clouds for a while.',
          when: not(cleared(3)),
        },
        {
          text: 'The Prince has not slept in a month. Somebody ought to stop him. Kindly, if possible.',
          when: not(cleared(3)),
        },
        {
          text: 'The stairs are open to everybody now. An old lady climbed them with a picnic.',
          when: cleared(3),
        },
        { text: 'I kept the armor. My mother says that red suits me.', when: cleared(3) },
        { text: 'They call this the Blue Hour. It never gets any brighter up here.', when: isHour('day') },
        { text: 'I come down for the evening. The guests want somebody to point at the stairs.', when: isHour('evening') },
        { text: 'One hundred and twelve steps. I count them when it rains.' },
      ],
    },
    {
      id: 'tf_celestine',
      name: 'Celestine',
      role: 'Salon Regular',
      spriteKey: 'celestine',
      speed: 4.6,
      hours: {
        morning: null,
        day: { route: [{ x: 41, y: 66, wait: 6 }, { x: 41.4, y: 75, wait: 4 }] },
        evening: { route: [{ x: 71, y: 75, wait: 3 }, { x: 80.4, y: 96, wait: 5 }] },
      },
      route: [{ x: 71, y: 75, wait: 2 }, { x: 79.5, y: 88 }, { x: 80, y: 94, wait: 4 }, { x: 79.5, y: 88 }],
      lines: [
        { text: 'I came for one ribbon. Now I own a telescope. Don’t ask, darling.', when: isHour('day') },
        { text: 'No curfew, no crown guard, and dancing until dawn! Thank you, Falconer.', when: cleared(3) },
        {
          text: 'I was there when you won The Morning Star. I clapped until I lost a glove.',
          when: hasWon('observatory_invitational'),
        },
        {
          text: 'The Grand Invitational is no place for a weak corner, darling. Guard yours.',
          when: not(hasWon('observatory_invitational')),
        },
        {
          text: 'You beat Corvus at his own table? And he smiled? I want to hear everything.',
          when: hasBeaten('corvus_master'),
        },
        { text: 'I only come for the music. And the cards. And to watch Dorian lose.' },
        { text: 'Everybody who is somebody takes the stairs. The rest of us stop to enjoy the view.' },
      ],
    },
  ],

  // =========================================================================
  // MIST-HOLLOW SHRINE
  // =========================================================================
  mist_hollow: [
    {
      id: 'tf_suri',
      name: 'Suri',
      role: 'Lantern Keeper',
      spriteKey: 'suri',
      speed: 4,
      hours: {
        day: null,
        evening: {
          route: [
            { x: 51.5, y: 70.4, wait: 5, lights: [[52.1, 54], [57.4, 44.6]] },
            { x: 69.5, y: 73.8, wait: 5, lights: [[71.3, 46.6]] },
            { x: 81.8, y: 72.8, wait: 5, lights: [[88.4, 52], [92.6, 42.6]] },
          ],
        },
      },
      route: [
        { x: 69.5, y: 73.8, wait: 3 }, { x: 55, y: 70.4, wait: 3 }, { x: 40, y: 83, wait: 3 }, { x: 55, y: 70.4 },
      ],
      lines: [
        {
          text: 'Lantern Night! Tonight the shrine gives back a little of what it was given.',
          when: eventIs('evt_mist_lanterns'),
        },
        {
          text: 'At night I hear a bell below the stones. We never had a bell down there.',
          when: not(cleared(7)),
        },
        { text: 'Queen Ysolde greets every lantern by its name. She still knew them all.', when: cleared(7) },
        {
          text: 'The causeway lanterns burn warm again. Whatever you said to that old watchman, thank you.',
          when: contractDone('ctr_mist_causeway'),
        },
        { text: 'This one is Anselm. He always lets me ask twice. …Good evening, Anselm.', when: isHour('evening') },
        { text: 'Now you can see what the lanterns are for. Each of them knows a name.', when: isHour('night') },
        { text: 'Every lantern keeps a name. When one goes out, I say it aloud until it catches again.' },
        { text: 'Walk slowly. The mist only hides things from people in a hurry.' },
      ],
    },
    {
      id: 'tf_oswin',
      name: 'Oswin',
      role: 'Old Pilgrim',
      spriteKey: 'oswin',
      speed: 4,
      hours: HOME_AT_NIGHT,
      route: [{ x: 24, y: 94, wait: 4 }, { x: 36, y: 91 }, { x: 45, y: 88, wait: 4 }, { x: 36, y: 91 }],
      lines: [
        {
          text: 'Golden feathers keep falling around that statue, and there is no bird. Go and see!',
          when: not(hasFound('secret_first_falconer')),
        },
        { text: 'The First Falconer bowed to you. I saw it. I did not blink once.', when: cleared(6) },
        {
          text: 'The old knight is sitting down! I brought him a cushion. He saluted it.',
          when: contractDone('ctr_lion_oath'),
        },
        {
          text: 'There are two names at the foot of the gate. The moss has been kinder to one of them.',
          when: not(hasFound('secret_second_name')),
        },
        { text: 'Sixty years I looked for this island. It was behind a cloud. Naturally.' },
        { text: 'My knees say that it will rain. My knees have been wrong since spring.' },
        { text: 'I packed for a week, and I have been here for eleven. Best decision I ever failed to make.' },
      ],
    },
    {
      id: 'tf_wren',
      name: 'Wren',
      role: 'Skiff Pilot',
      spriteKey: 'wren',
      speed: 5.2,
      home: 'skiff',
      hours: { day: null, night: null },
      route: [{ x: 4.5, y: 79, wait: 4 }, { x: 8, y: 86 }, { x: 13.5, y: 92, wait: 3 }, { x: 8, y: 86 }],
      lines: [
        { text: 'I cast off as soon as I can see my own feet. …Left one. Almost.', when: isHour('morning') },
        { text: 'Back before the mist closed! The sandwich did not make it.', when: isHour('evening') },
        { text: 'Passage to the new islands, ten coins! Five, if you tell me what is on them.', when: cleared(7) },
        {
          text: 'You bought the smuggler’s chart? I drew that! Badly. I’m so glad you made it.',
          when: (camp) => camp.world.keyItems.includes('mist_hollow_chart'),
        },
        {
          text: 'You beat the Sky-Queen? I have lost to her every Tuesday for a year.',
          when: hasBeaten('sky_queen_boss'),
        },
        { text: 'Don’t ask me how I found this place. I was asleep at the rudder.' },
        { text: 'Fuel, rope and a sandwich. Never fly into the mist without a sandwich.' },
        { text: 'My skiff is the one that isn’t on fire. It was on fire last week, but we got over it.' },
      ],
    },
  ],

  // =========================================================================
  // STORMWALL BASTION
  // =========================================================================
  stormwall_bastion: [
    {
      id: 'tf_torin',
      name: 'Torin',
      role: 'Turbine Machinist',
      spriteKey: 'torin',
      speed: 4.5,
      hours: { day: { route: [{ x: 46.6, y: 71, wait: 6 }, { x: 53.4, y: 71, wait: 6 }] }, night: null },
      route: [{ x: 46, y: 86, wait: 3 }, { x: 54, y: 86, wait: 3 }],
      lines: [
        { text: 'One drop of oil on the left bearing, one on the right. Hear that? Now she purrs.', when: isHour('day') },
        {
          text: 'Forge Fever day! Bring Sky-Shards to the Rune-Forge—sparks are flying hot enough for relics!',
          when: eventIs('evt_stormwall_forge'),
        },
        {
          text: 'Careful by the arch—Valerius hasn’t lowered the storm-gates since the eastern gales picked up.',
          when: not(cleared(8)),
        },
        {
          text: 'You beat the Storm-Marshal in open thunder! Half the foundry has been cheering all morning!',
          when: cleared(8),
        },
        {
          text: 'Saw a gleaming brass gear loose behind the left smithy arch—someone ought to grab it!',
          when: not(hasFound('secret_turbine_gear')),
        },
        { text: 'Three hundred brass blades turning in the gale—keep your cloak tucked tight!' },
        { text: 'Nothing beats the hum of a well-oiled wind-turbine at sunrise.' },
        { text: 'If the anvil starts singing, that means a storm-front is rolling in from the east.' },
      ],
    },
    {
      id: 'tf_nora',
      name: 'Nora',
      role: 'Storm-Scout',
      spriteKey: 'nora',
      speed: 5.5,
      hours: { morning: { route: [{ x: 87.6, y: 89, wait: 8 }, { x: 92, y: 90.4, wait: 3 }] } },
      route: [{ x: 20, y: 88, wait: 2 }, { x: 24, y: 92, wait: 3 }],
      lines: [
        { text: 'East is over there. If it is black before breakfast, we all stay in and play cards.', when: isHour('morning') },
        {
          text: 'Bounty Board pays extra under Eastern Gale Watch! Good weather for brave companies.',
          when: eventIs('evt_stormwall_gale'),
        },
        {
          text: 'Sappers rigged charges on the lower catwalks! Check the Bounty Board if you want steady coin.',
          when: not(contractDone('ctr_stormwall_breach')),
        },
        {
          text: 'Thanks for clearing those sappers—our supply skiffs can dock at the anvil bridge again!',
          when: contractDone('ctr_stormwall_breach'),
        },
        {
          text: 'You really unsealed the First Sky-Vault?! The whole cloud-sea glowed golden from here!',
          when: cleared(10),
        },
        { text: 'You hear a storm before you see it. At night you hear it twice as far.', when: isHour('night') },
        { text: 'Haribon flies higher than our best lookout hawks—impressive partner you’ve got!' },
        { text: 'Keep your boots dry and your eyes on the eastern cloud-bank.' },
        { text: 'Stormwall tea is brewed twice as strong as Port Solis cider. Fair warning.' },
      ],
    },
    {
      id: 'tf_gideon',
      name: 'Gideon',
      role: 'Anvil Quartermaster',
      spriteKey: 'gideon',
      speed: 4.2,
      hours: HOME_AT_NIGHT,
      route: [{ x: 74, y: 93, wait: 3 }, { x: 79.4, y: 90.6, wait: 3 }],
      lines: [
        {
          text: 'You bested Archon Valerius at Triple Triad too? The Marshal owes me ten gold pieces!',
          when: hasBeaten('valerius_table'),
        },
        {
          text: 'A silver weather-vane fell beside the tavern steps last storm—might still be glinting there.',
          when: not(hasFound('secret_storm_vane')),
        },
        {
          text: 'Stormwall Grand Cup champion! The tavern keeper put your crest right above the hearth!',
          when: hasWon('stormwall_grand_cup'),
        },
        { text: 'Good plate, sharp runes, and a loyal squad—that is what survives the eastern wall.' },
        { text: 'Every steel beam in this square was hauled up by airship crane a century ago.' },
        { text: 'Need Battle Pouch supplies? Check the forge before marching up the arch.' },
      ],
    },
    {
      id: 'tf_lyra',
      name: 'Lyra',
      role: 'Sky-Cartographer',
      spriteKey: 'lyra',
      speed: 4.8,
      hours: { morning: null, night: { route: [{ x: 50, y: 89, wait: 12 }, { x: 56, y: 93, wait: 3 }] } },
      route: [{ x: 44, y: 93, wait: 3 }, { x: 56, y: 93, wait: 3 }],
      lines: [
        {
          text: 'High Inquisitor Vespera closed the Vault stairs to scholars—only steel will move her now.',
          when: not(cleared(9)),
        },
        {
          text: 'Vespera actually invited our archivists back into the First Vault! What did you say to her?!',
          when: cleared(9),
        },
        {
          text: 'All six floating islands singing in tune—my star-charts have never looked this bright!',
          when: cleared(10),
        },
        { text: 'Clear stars tonight! I am drawing the whole eastern sky before it moves.', when: isHour('night') },
        { text: 'Six floating islands mapped, and rumor says even more drift past the eastern storms.' },
        { text: 'Triple Triad cards carry genuine aether resonance—try Junctioning your rarest ones!' },
        { text: 'Mind the compass needles near the brass arch; the turbines pull them sideways.' },
      ],
    },
  ],
};

export const COMPANION_BANTER = [
  ...Object.values(AREAS).flatMap(({ id, banter = [] }) => banter.map((line) => ({ ...line, cityId: id }))),
  // === TALA, TO HARIBON ===
  {
    id: 'bt_tala_banaue',
    speakerId: 'tala',
    cityId: 'banaue_aerie',
    text: 'Good wind today, Haribon. Once around the valley, and then back to me!',
  },
  { id: 'bt_tala_solis', speakerId: 'tala', cityId: 'port_solis', text: 'Haribon, no. That is somebody’s hat.' },
  {
    id: 'bt_tala_watchtower',
    speakerId: 'tala',
    cityId: 'watchtower_outpost',
    text: 'Feel that? The wind comes up out of this gorge like a wall. Haribon loves it.',
  },
  {
    id: 'bt_tala_observatory',
    speakerId: 'tala',
    cityId: 'observatory_quarter',
    text: 'They have maps of the sky here, Haribon. We could just tell them what is up there.',
  },
  {
    id: 'bt_tala_mist',
    speakerId: 'tala',
    cityId: 'mist_hollow',
    text: 'You know this place, don’t you, Haribon? You have stopped looking around.',
  },

  // === KAELEN (he waits in Banaue himself) ===
  {
    id: 'bt_kaelen_solis',
    speakerId: 'kaelen',
    cityId: 'port_solis',
    text: 'I owe money in this port. If anyone asks, my name is Dorian.',
  },
  {
    id: 'bt_kaelen_reyna',
    speakerId: 'kaelen',
    cityId: 'port_solis',
    text: 'Reyna is waving at us. Smile and keep walking. No, don’t wave back!',
    when: contractDone('ctr_reyna'),
  },
  {
    id: 'bt_kaelen_watchtower',
    speakerId: 'kaelen',
    cityId: 'watchtower_outpost',
    text: 'That is a long way down. Nobody lean on anything, and nobody dare me.',
  },
  {
    id: 'bt_kaelen_observatory',
    speakerId: 'kaelen',
    cityId: 'observatory_quarter',
    text: 'All this brass, and not one lock worth picking. What a waste of brass.',
  },
  {
    id: 'bt_kaelen_mist',
    speakerId: 'kaelen',
    cityId: 'mist_hollow',
    text: 'No tavern, no dice, no creditors. I could stay here forever. For an hour.',
  },
  {
    id: 'bt_kaelen_sandwich',
    speakerId: 'kaelen',
    text: 'Haribon is staring at my sandwich again, boss. Make it stop.',
  },
  {
    id: 'bt_kaelen_prince',
    speakerId: 'kaelen',
    text: 'We beat a prince. Do you think that is worth a free drink somewhere?',
    when: cleared(3),
  },

  // === ASTRID (she waits in Port Solis herself) ===
  {
    id: 'bt_astrid_banaue',
    speakerId: 'astrid',
    cityId: 'banaue_aerie',
    text: 'So this is where you learned to fight. On stairs. That explains a great deal.',
  },
  {
    id: 'bt_astrid_watchtower',
    speakerId: 'astrid',
    cityId: 'watchtower_outpost',
    text: 'Good walls, poor sight lines. I would put a second brazier over there.',
  },
  {
    id: 'bt_astrid_observatory',
    speakerId: 'astrid',
    cityId: 'observatory_quarter',
    text: 'I stood guard on these stairs once. They seemed shorter from the top.',
  },
  {
    id: 'bt_astrid_mist',
    speakerId: 'astrid',
    cityId: 'mist_hollow',
    text: 'After three hundred years, somebody still sweeps these steps. I would like to shake that hand.',
    when: not(contractDone('ctr_lion_oath')),
  },
  {
    id: 'bt_astrid_oath',
    speakerId: 'astrid',
    cityId: 'mist_hollow',
    text: 'Sir Aldric asked me to check his straps. I have never been so nervous in my life.',
    when: contractDone('ctr_lion_oath'),
  },
  {
    id: 'bt_astrid_shoulders',
    speakerId: 'astrid',
    text: 'Shoulders back, Tala. You are carrying the sky, not a sack of rice.',
  },
  {
    id: 'bt_astrid_bandages',
    speakerId: 'astrid',
    text: 'I counted the bandages. We have eleven. Let us not need twelve.',
  },

  // === LUCIAN (he waits at the Watchtower himself) ===
  {
    id: 'bt_lucian_banaue',
    speakerId: 'lucian',
    cityId: 'banaue_aerie',
    text: 'What is that noise? …Crickets? The barracks only had snoring. I like crickets.',
  },
  {
    id: 'bt_lucian_solis',
    speakerId: 'lucian',
    cityId: 'port_solis',
    text: 'Too many people, and only two exits. Three, if you don’t mind swimming.',
  },
  {
    id: 'bt_lucian_observatory',
    speakerId: 'lucian',
    cityId: 'observatory_quarter',
    text: 'From that dome you could land right on the stairs. I’m only saying.',
  },
  {
    id: 'bt_lucian_mist',
    speakerId: 'lucian',
    cityId: 'mist_hollow',
    text: 'No wind at all. I never trust a sky that holds its breath.',
  },
  {
    id: 'bt_lucian_duck',
    speakerId: 'lucian',
    text: 'If I say “duck,” please duck. I will explain on the way down.',
  },
  {
    id: 'bt_lucian_rolls',
    speakerId: 'lucian',
    text: 'The Dragoons struck my name from the rolls. Somebody has written it back in. In pencil.',
    when: cleared(2),
  },

  // === ELOWEN (she waits at the Watchtower herself) ===
  {
    id: 'bt_elowen_banaue',
    speakerId: 'elowen',
    cityId: 'banaue_aerie',
    text: 'Listen, the wind-bells are humming the old evening hymn. Who taught them that?',
  },
  {
    id: 'bt_elowen_solis',
    speakerId: 'elowen',
    cityId: 'port_solis',
    text: 'I bought soap, candles and a very small cake. The cake is for emergencies.',
  },
  {
    id: 'bt_elowen_observatory',
    speakerId: 'elowen',
    cityId: 'observatory_quarter',
    text: 'So many stars, and somebody gave each of them a name. That is a kind of prayer.',
  },
  {
    id: 'bt_elowen_mist',
    speakerId: 'elowen',
    cityId: 'mist_hollow',
    text: 'Hush. Somebody here is sad. Not dangerous. Only very, very sad.',
    when: not(cleared(7)),
  },
  {
    id: 'bt_elowen_humming',
    speakerId: 'elowen',
    cityId: 'mist_hollow',
    text: 'Do you hear it? The mist is humming. It never did that before.',
    when: cleared(7),
  },
  {
    id: 'bt_elowen_water',
    speakerId: 'elowen',
    text: 'When did you last drink some water? Heroes always forget the water.',
  },
  {
    id: 'bt_elowen_scratch',
    speakerId: 'elowen',
    text: 'Let me see that scratch. …No? Then at least learn to hide it better.',
  },

  // === CORVUS (he waits at the Observatory himself) ===
  {
    id: 'bt_corvus_banaue',
    speakerId: 'corvus',
    cityId: 'banaue_aerie',
    text: 'Stairs, goats and more stairs. I begin to see why you never run out of breath.',
  },
  {
    id: 'bt_corvus_solis',
    speakerId: 'corvus',
    cityId: 'port_solis',
    text: 'This tea was brewed by a sailor. I can taste the anchor.',
  },
  {
    id: 'bt_corvus_watchtower',
    speakerId: 'corvus',
    cityId: 'watchtower_outpost',
    text: 'Even cracked, that obelisk is the finest thing in the whole sky. Please do not lean on it.',
  },
  {
    id: 'bt_corvus_mist',
    speakerId: 'corvus',
    cityId: 'mist_hollow',
    text: 'For twenty years I marked this island as a smudge on the lens. I owe it an apology.',
  },
  {
    id: 'bt_corvus_professors',
    speakerId: 'corvus',
    text: 'I corrected nine professors this week. It has been a very good week.',
  },
  {
    id: 'bt_corvus_fire',
    speakerId: 'corvus',
    text: 'Fire is a tool, a lesson, and an excellent way to end a discussion.',
  },

  // === VAAN (he waits in Port Solis himself) ===
  {
    id: 'bt_vaan_banaue',
    speakerId: 'vaan',
    cityId: 'banaue_aerie',
    text: 'All these terraces and not one rooftop to run on? Fine. I will race the goats.',
  },
  {
    id: 'bt_vaan_watchtower',
    speakerId: 'vaan',
    cityId: 'watchtower_outpost',
    text: 'Big ruin, no guards on the roof. Back home we would call that an invitation.',
  },
  {
    id: 'bt_vaan_observatory',
    speakerId: 'vaan',
    cityId: 'observatory_quarter',
    text: 'So you can see every ship in the sky from up there? How much for a ticket?',
  },
  {
    id: 'bt_vaan_mist',
    speakerId: 'vaan',
    cityId: 'mist_hollow',
    text: 'I am not scared. I just think we should all walk a bit closer together.',
  },

  // === DORIAN HALE (he waits in Port Solis & Observatory Quarter himself) ===
  {
    id: 'bt_dorian_banaue',
    speakerId: 'dorian',
    cityId: 'banaue_aerie',
    text: 'So this is where the undefeated falconer learned her angles. Charming—and breezy.',
  },
  {
    id: 'bt_dorian_watchtower',
    speakerId: 'dorian',
    cityId: 'watchtower_outpost',
    text: 'If one of my cards blows off this cliff, I am billing the Dragoon Corps.',
  },
  {
    id: 'bt_dorian_mist',
    speakerId: 'dorian',
    cityId: 'mist_hollow',
    text: 'A hidden sky-isle above the clouds? Wait until the Gilded Lantern hears about this.',
  },
  {
    id: 'bt_dorian_cards',
    speakerId: 'dorian',
    text: 'Never bluff a bird, and never leave a low number on an open corner.',
  },

  // === STORMWALL BASTION COMPANION BANTER (All 8 Heroes!) ===
  {
    id: 'bt_tala_stormwall',
    speakerId: 'tala',
    cityId: 'stormwall_bastion',
    text: 'Feel that updraft off the brass turbines, Haribon? We could glide all the way back to Banaue!',
  },
  {
    id: 'bt_kaelen_stormwall',
    speakerId: 'kaelen',
    cityId: 'stormwall_bastion',
    text: 'Now THAT is a smithy! Hold my coat, boss—I want a word with their gunsmith.',
  },
  {
    id: 'bt_astrid_stormwall',
    speakerId: 'astrid',
    cityId: 'stormwall_bastion',
    text: 'Stormwall’s garrison always drilled harder than the Capital’s. Keep our shields close.',
  },
  {
    id: 'bt_lucian_stormwall',
    speakerId: 'lucian',
    cityId: 'stormwall_bastion',
    text: 'Wind like this is a Dragoon’s paradise. One leap from that arch and I could clear the plaza!',
  },
  {
    id: 'bt_elowen_stormwall',
    speakerId: 'elowen',
    cityId: 'stormwall_bastion',
    text: 'The lanterns here burn bright even in thunder. Somebody cares deeply for this fortress.',
  },
  {
    id: 'bt_corvus_stormwall',
    speakerId: 'corvus',
    cityId: 'stormwall_bastion',
    text: 'Turbines harnessing raw sky-aether—fascinating engineering, if somewhat noisy.',
  },
  {
    id: 'bt_vaan_stormwall',
    speakerId: 'vaan',
    cityId: 'stormwall_bastion',
    text: 'Whoa—look at the size of that windmill tower! Imagine bolting sails like that onto an airship!',
  },
  {
    id: 'bt_dorian_stormwall',
    speakerId: 'dorian',
    cityId: 'stormwall_bastion',
    text: 'High-stakes eastern tables and a Grand Cup? Finally a fortress with proper priorities.',
  },
];

/** Every line a townsperson can say right now. */
export function getTownsfolkLines(person, campaign) {
  return person.lines.filter((l) => !l.when || l.when(campaign)).map((l) => l.text);
}

export function getAllTownsfolk() {
  return Object.values(TOWNSFOLK).flat();
}
