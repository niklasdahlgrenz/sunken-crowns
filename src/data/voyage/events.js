// What the company meets between the battles of The Endless Sky. Lola Sabel tells it; what stands in single quotes inside her words
// is said in the tale. The effects are explained in src/voyage/effects.js.
//
// regions   where it can happen, 1 to 3
// needs     only if one of these flags was set earlier in the voyage
// hint      what the answer does, for answers whose words do not say it
// price     buttons the company must have to choose the answer
// {claims} and {letter} are filled in by src/voyage/telling.js, {lastKeepsake} by src/voyage/effects.js

export const VOYAGE_EVENTS = [
  {
    id: 'paper_boat', title: 'A Very Small Boat', speaker: 'amihan', painting: 'cg_banaue_dawn', regions: [1],
    text: [
      'Something bumped against the hull. It was very polite about it. It was a boat, folded out of a page of arithmetic, and it was as long as Tala’s hand.',
      '“Was somebody in it?” Amihan asks. Lola Sabel thinks about it. “Not yet,” she says.',
    ],
    answers: [
      { label: 'Take it aboard and dry it', result: 'They hung it by the galley fire. In the morning it was as long as an arm. Nobody said anything about it.', effects: [{ flag: 'boat_dried' }] },
      { label: 'Give it a passenger: one card', result: 'They set a card at the helm. The little boat sat up straighter at once and sailed off ahead of them.', effects: [{ loseCard: 'choice' }, { flag: 'boat_manned' }] },
      { label: 'Give it a push and wish it luck', result: 'It wobbled, found the wind and left a button behind. Several buttons.', effects: [{ buttons: 12 }] },
    ],
  },
  {
    id: 'paper_boat_grown', title: 'A Boat, Not So Small', speaker: 'amihan', painting: 'cg_corsair_docks', regions: [2], needs: ['boat_dried', 'boat_manned'],
    text: [
      '“And the boat?” says Amihan. “I was coming to the boat,” says Lola Sabel.',
      'It lay across their bow, as big as a rowing boat now, still made of arithmetic. Somebody had solved the sums on its side. All but one. Seven times eight.',
    ],
    answers: [
      { label: '“Fifty-six.”', result: 'The boat shook with joy from stem to stern and grew by a whole mast. It has followed them ever since, a little behind, like a duck.', effects: [{ flag: 'boat_grown' }, { heal: 0.1 }] },
      { label: '“Fifty-four?”', result: 'The boat thought about it for a long time. Then it gave them a button for trying, and one for each year it had waited.', effects: [{ buttons: 25 }] },
    ],
  },
  {
    id: 'paper_boat_ship', title: 'The Ship Made of Arithmetic', speaker: 'amihan', painting: 'cg_ch7_sovereign_dawn', regions: [3], needs: ['boat_grown'],
    text: [
      'At the painted edge, where even the wind stops to read the signs, a ship lay waiting. It had three masts and forty paper cannons, and it was as tall as the Watchtower. On its side stood: seven times eight is fifty-six.',
      '“It had come for them,” says Lola Sabel. “They had been kind to it when it was small. People forget that small things remember.”',
    ],
    answers: [
      { label: 'Ask it to come to the next battle', result: '‘Forty cannons,’ said the ship, in a voice like turning pages. ‘Paper ones. But they do not know that.’', effects: [{ next: { opening: { foeHurt: 0.35 }, valor: 60 } }, { heal: 0.2 }] },
      { label: 'Ask it for a page out of itself', result: 'It tore one out without hesitating. It was the page with the answer on it.', effects: [{ offerKeepsakes: 3, rarity: 'rare' }] },
    ],
  },
  {
    id: 'berto_goats', title: 'Eleven Goats, and One Who Was Not', speaker: 'berto', painting: 'city_banaue', regions: [1, 2],
    text: [
      'On an island no bigger than a kitchen stood twelve goats and one goatherd. ‘I have eleven goats,’ said the goatherd. ‘I have counted them many times. One of these is something else, and it knows that I know.’',
      'All twelve looked at the company. One of them chewed a little too carefully.',
    ],
    answers: [
      { label: 'Bow to the one that chews', result: 'It stopped chewing. ‘At last,’ it said, ‘manners,’ and handed over something from under its beard. Then it went back to being a goat, for reasons of its own.', effects: [{ keepsake: 'common' }] },
      { label: 'Count them again, slowly', result: 'It took until evening. There were thirteen. Nobody liked that. They slept very well there, however, between so much warm wool.', effects: [{ heal: 0.35 }] },
      { label: 'Buy a goat (15 buttons)', price: 15, result: 'They bought one at random. It was the wrong one, or the right one. It fights beside you like a hound with opinions.', effects: [{ buttons: -15 }, { card: 'terrace_hound' }, { thread: 'weakest' }] },
    ],
  },
  {
    id: 'toll_bridge', title: 'The Bridge That Did Not Take Money', speaker: 'bantay', painting: 'cg_bridge_standoff', regions: [1, 2],
    text: [
      '‘Halt,’ said the bridge. It was the bridge who said it; the guard beside it only moved his lips. ‘I do not take money. Everybody has money. I take something you will miss.’',
      '“What would you have given it?” Lola Sabel asks around the fire. Nobody wants to say.',
    ],
    answers: [
      { label: 'Your best card, for one day', result: 'The bridge read it with great interest, all four numbers, and lowered itself. On the other side lay what the last traveler had given.', effects: [{ sleep: 'strongest' }, { keepsake: 'uncommon' }] },
      { label: 'The captain’s good night’s sleep', result: 'The captain lay awake and counted planks. The bridge slept beautifully, for the first time in a hundred years, and snored buttons.', effects: [{ hurtWho: 'captain', share: 0.4 }, { buttons: 30 }] },
      { label: 'Walk around it', result: 'There was no around. There was a great deal of down. But they got across in the end, dusty and very proud.', effects: [{ hurt: 0.12 }] },
    ],
  },
  {
    id: 'snoring_island', title: 'The Island That Snored', speaker: 'lola_sabel', painting: 'world_map_sky', regions: [1, 2, 3],
    text: [
      'They made camp on a round green hill and lit a fire. The hill said ‘mmmf’ and turned over.',
      '“They had put the kettle on somebody,” says Lola Sabel. “It happens. The question is what you do next.”',
    ],
    answers: [
      { label: 'Tuck it in', result: 'It took every blanket they had. The island sighed, and the sigh smelled of clover, and everybody who breathed it felt nine years old.', effects: [{ heal: 0.3 }, { next: { foeLevel: 1 } }], hint: 'Everyone heals. The next foes had a better night too.' },
      { label: 'Whisper a question in its ear', result: '‘Left pocket,’ mumbled the island. None of them had a left pocket with anything in it. Now one of them did.', effects: [{ keepsake: 'uncommon' }, { hurt: 0.1 }] },
      { label: 'Put out the fire and tiptoe', result: 'They did not breathe for a whole mile. At the end of the mile they found that they had become very, very quiet people.', effects: [{ next: { opening: { ct: 30 } } }] },
    ],
  },
  {
    id: 'early_echo', title: 'The Echo That Came First', speaker: 'orin', painting: 'city_observatory', regions: [2, 3],
    text: [
      '‘Oh, thank you, that is very kind,’ said the valley. ‘What a strange valley,’ said Tala, and then heard that she had already been thanked for something.',
      'The echo there comes before the call. If you listen well you learn what you are about to say.',
    ],
    answers: [
      { label: 'Listen: ‘…we lay down our arms!’', result: 'They wondered who would say that. In the next battle they found out. It was a very embarrassed lancer.', effects: [{ next: { opening: { foeCt: -40 } } }] },
      { label: 'Listen: ‘…it was under the hat!’', result: 'They looked under every hat they owned. It was under the last one, and then they said it.', effects: [{ keepsake: 'common' }] },
      { label: 'Say nothing at all, out of spite', result: 'The valley waited. It waited for an hour. Then, for the first time in its life, it had to think of something itself, and was so grateful that it paid them.', effects: [{ buttons: 28 }] },
    ],
  },
  {
    id: 'lost_cloud', title: 'A Cloud Without Its Mother', speaker: 'pell', painting: 'cg_mist_sanctum', regions: [1, 2],
    text: [
      'It was a very young cloud. It had followed the ship since breakfast, and whenever somebody looked at it, it pretended to be fog.',
      '“They are like that at that age,” says Lola Sabel. “They rain when they are happy, and they rain when they are not.”',
    ],
    answers: [
      { label: 'Let it sleep in the crow’s nest', result: 'It rained on them for two days, from sheer happiness. It never went away again.', effects: [{ card: 'cloud_koi' }, { card: 'cloud_koi' }, { next: { weather: 'rain' } }] },
      { label: 'Help it look for its mother', result: 'She was enormous, and she had been worried. She thanked them with a small, exact flash of lightning, which they still have.', effects: [{ hurt: 0.08 }, { keepsake: 'thunder_in_a_jar', orRarity: 'uncommon' }] },
    ],
  },
  {
    id: 'door_no_house', title: 'A Door Without a House', speaker: 'oriel', painting: 'cg_stormwall_vault_reveal', regions: [1, 2, 3],
    text: [
      'It stood in the open sky with its frame and its mat. There was nothing behind it: they sailed around it twice to make sure. On the mat stood WELCOME, and below, smaller: WIPE YOUR FEET.',
      'Astrid wiped her feet. “Of course she did,” says somebody at the fire.',
    ],
    answers: [
      { label: 'Knock', result: 'Somebody inside called: ‘One moment!’ They waited. After an hour a hand came out through the letter slot with a card, and a voice said that it was a bad time.', effects: [{ cardOfLevel: 3 }] },
      { label: 'Go in', result: 'They were in a corridor for some time. It smelled of polish. Then they were outside again, further along, at a fire that somebody had just lit for them.', effects: [{ skipTo: 'campfire' }], hint: 'Leads straight to the campfire. What lies between is lost.' },
      { label: 'Take the door along', result: 'It is heavier than it looks, but a door is a wonderful thing to stand behind.', effects: [{ card: 'wood_buckler' }, { card: 'sky_vault_gate_card' }, { hurt: 0.15 }] },
    ],
  },
  {
    id: 'yesterday_shop', title: 'The Shop That Sold Yesterdays', speaker: 'shadow_broker', painting: 'interior_shadow_broker', regions: [2, 3],
    text: [
      '‘Slightly used,’ said the shopkeeper, and dusted one off. ‘Nice weather, one good meal, a small argument at about four o’clock. You may have it back for twenty.’',
      'In the window hung their own last Tuesday. It looked better from outside.',
    ],
    answers: [
      { label: 'Buy yesterday back (20 buttons)', price: 20, result: 'They had been so much less tired yesterday. They put it on and it still fitted.', effects: [{ buttons: -20 }, { heal: 0.5 }, { wake: true }] },
      { label: 'Sell him a yesterday', result: 'They sold the day on which it had rained and everybody was cross. Afterward none of them could say why they had been cross with each other. They were not anymore.', effects: [{ buttons: 15 }, { bond: 'choice' }] },
      { label: 'Ask for tomorrow', result: '‘Not in yet,’ he said, but he let them look at the label.', effects: [{ next: { opening: { ct: 25, crit: 10 } } }] },
    ],
  },
  {
    id: 'button_rain', title: 'The Day It Rained Buttons', speaker: 'teo', painting: 'cg_lantern_feast', regions: [1, 2],
    text: [
      '“I paid with a button once,” says Teo. “I know,” says Lola Sabel. “This is where it came from.”',
      'First there was one. Then there were a dozen, and then all the shirts in heaven must have burst at once. It rattled on the deck so loudly that they had to shout. Some of the buttons were coat buttons. Those hurt.',
    ],
    answers: [
      { label: 'Hold out your hats', result: 'They caught a great many, mostly with the hats.', effects: [{ buttons: 30 }] },
      { label: 'Hold out everything, including your arms', result: 'They caught more than anyone ever has, and were covered in small round bruises with four holes each.', effects: [{ buttons: 60 }, { hurt: 0.25 }] },
      { label: 'Look up, to see whose they are', result: 'Very far up, somebody large was looking down at his shirt in dismay. They threw him a needle. He threw back something nice.', effects: [{ keepsake: 'misers_bell', orRarity: 'common' }] },
    ],
  },
  {
    id: 'mapmaker', title: 'The Woman Who Was Drawing This', speaker: 'lyra', painting: 'world_map_sky', regions: [3],
    text: [
      'She sat on the edge of the sky with her feet hanging out, and drew. She drew the bow of a ship. They felt their bow become a little sharper.',
      '‘Do not joggle,’ she said. ‘I am at the difficult part. I can put in one more thing. It has to be small, and it cannot be an ending.’',
    ],
    answers: [
      { label: '‘A bit more light, please.’', result: 'She licked her finger and rubbed at a corner of the sky. It was suddenly much later in the morning.', effects: [{ card: 'morning_star_relic' }] },
      { label: '‘Stronger arms.’', result: 'She was not very good at arms. But they were stronger, and one of the sparrows looked like an eagle now.', effects: [{ thread: 'choice' }, { thread: 'choice' }] },
      { label: '‘Could you take something out?’', result: 'She turned her pencil around. It was one of the people waiting for them further on. He is all right. He is in another story now.', effects: [{ next: { opening: { late: 9 } } }], hint: 'The strongest regular foe is missing from the next battle.' },
    ],
  },
  {
    id: 'curtsy', title: 'How to Curtsy to a Queen', speaker: 'ysolde', painting: 'cg_ch4_drowned_crown', regions: [2, 3],
    text: [
      'She was no taller than the railing, she wore a crown cut from a biscuit tin, and she said she was the Queen of This Bit. Behind her stood somebody much taller, who shook her head at them very slightly: please.',
      '‘You may curtsy,’ said the Queen of This Bit.',
    ],
    answers: [
      { label: 'Curtsy, all of you, properly', result: 'Lucian did it best. The Queen of This Bit made them knights of This Bit, which is a real thing to be if everybody says so.', effects: [{ next: { opening: { aegis: 'all', ct: 15 } } }, { heal: 0.15 }] },
      { label: 'Ask to be appointed Court Fool', result: 'It was the best afternoon anyone there had had in years. The tall one laughed so hard that she lost a comb, and would not take it back.', effects: [{ offerCards: 3, level: 3 }] },
      { label: '‘I only curtsy to taller people.’', result: 'She climbed onto the tall one’s shoulders. They curtsied. She fined them anyway, and then gave the money back with interest, because she could not count yet.', effects: [{ buttons: 22 }] },
    ],
  },
  {
    id: 'supper', title: 'Supper Is Ready', speaker: 'lola_sabel', painting: 'cg_campfire_bonds', regions: [1, 2, 3],
    text: [
      'On the next island stood a table with a white cloth, and an old woman was ladling soup. ‘Have you eaten?’ she asked.',
      '“That was you!” says Amihan. “Nonsense,” says Lola Sabel. “I was never there. I only know what the soup tasted like.”',
    ],
    answers: [
      { label: 'Eat', result: 'They ate until the spoons were warm all the way up. Nobody has ever been able to say what was in it. Ginger. There was ginger in it.', effects: [{ heal: 0.6 }] },
      { label: 'Eat, and do the dishes', result: 'There were a great many dishes. There seemed to be dishes from other people’s suppers as well. Under the last plate lay a present, with a string around it.', effects: [{ heal: 0.25 }, { keepsake: 'common' }] },
      { label: 'Ask for the recipe', result: '‘Write this down,’ she said, and then told them something else entirely. But the flask she gave them was real.', effects: [{ supply: 'starlight_elixir', n: 1 }, { supply: 'remedy_herb', n: 2 }] },
    ],
  },
  {
    id: 'big_kite', title: 'The Kite That Was Winning', speaker: 'amihan', painting: 'city_solis', regions: [1, 2],
    text: [
      'A boy held a string. At the other end of the string was a kite the size of a barn, and it was clear which of the two was flying the other.',
      '‘I am fine!’ the boy called down, from about forty feet. ‘Could you hold this for a moment?’',
    ],
    answers: [
      { label: 'All hold the string together', result: 'It pulled all five of them off their feet, and it was wonderful. They came down three islands later with their hair standing up.', effects: [{ bond: 'choice' }, { hurt: 0.1 }] },
      { label: 'Let the kite have the boy, and the boy the ship', result: 'They towed each other home. His mother paid them. She paid like somebody who had done this before.', effects: [{ buttons: 26 }] },
      { label: 'Ask the kite what it wants', result: 'Nobody had ever asked. It wanted to be let go of. They let go. The wind has been on their side ever since, in a rude sort of way.', effects: [{ keepsake: 'rude_wind', orRarity: 'uncommon' }] },
    ],
  },
  {
    id: 'mirror_duel', title: 'The Table with One Chair', speaker: 'dorian', painting: 'interior_sable_cards', regions: [2, 3],
    text: [
      'There was a card table, and one chair, and a tall mirror where the other chair should have been. A hand of cards lay on their side. The same hand lay on the other side.',
      '‘I never lose to him,’ said a voice. It was not clear which of them had said it.',
    ],
    answers: [
      { label: 'Sit down and play against yourself', result: null, effects: [{ duel: { stars: 'mirror', stake: 'any_card_twice' } }], hint: 'A duel against your own five cards. Win, and any one of them doubles.' },
      { label: 'Turn the mirror to the wall', result: 'Behind it somebody had hidden what he owed. Quite a lot of it was theirs, technically.', effects: [{ buttons: 24 }] },
    ],
  },
  {
    id: 'sneeze', title: 'The Statue That Had to Sneeze', speaker: 'thessaly', painting: 'interior_mina_curios', regions: [2, 3],
    text: [
      'It had been trying not to for four hundred years. They could see it in the eyes. All around stood porcelain: vases, plates, a very large porcelain dog.',
      '‘Pleathe,’ said the statue, without moving its lips. ‘Thomebody. My nothe.’',
    ],
    answers: [
      { label: 'Climb up and scratch its nose', result: 'It was the greatest kindness in four hundred years. The statue said that it would come if they called. It asked them not to call during porcelain.', effects: [{ card: 'anchor_golem_card' }] },
      { label: '‘Bless you!’', result: 'That did it. When the dust had settled there was no porcelain at all, but in the middle of the pieces lay something that had been inside the dog.', effects: [{ hurt: 0.18 }, { offerKeepsakes: 2, rarity: 'uncommon' }] },
      { label: 'Carry the porcelain out first', result: 'It took all day. Then the statue sneezed for as long as it liked. The owner of the dog cried a little, and paid well.', effects: [{ buttons: 34 }] },
    ],
  },
  {
    id: 'lending_library', title: 'Due Back Before the Dragon', speaker: 'veiled_archivist', painting: 'interior_veiled_archivist', regions: [1, 2, 3],
    text: [
      '‘We do not sell,’ whispered the librarian. ‘We lend. You may have the best thing in the house. It is due back when you have beaten whoever is waiting at the end of this sky.’',
      '‘And if we are late?’ asked Kaelen. The librarian looked at him over her glasses until he put his hat straight.',
    ],
    answers: [
      { label: 'Borrow the best thing in the house', result: 'She stamped it. She stamped Kaelen, too, to be on the safe side.', effects: [{ loan: 'great' }], hint: 'A great keepsake until the next boss is beaten.' },
      { label: 'Donate a card you no longer read', result: 'She pressed it to her heart. ‘Nobody ever donates,’ she whispered, and forgave them a fine they had not known about.', effects: [{ loseCard: 'choice' }, { buttons: 20 }, { thread: 'choice' }] },
    ],
  },
  {
    id: 'fallen_star', title: 'The Star with a Complaint', speaker: 'nila_solis', painting: 'cg_ch6_sky_vault', regions: [2, 3],
    text: [
      'It sat in its crater with folded arms. ‘Everybody wishes,’ it said. ‘Nobody asks how the landing was.’',
      '“And how was it?” asks Teo. “Bad,” says Lola Sabel. “Thank you for asking.”',
    ],
    answers: [
      { label: 'Ask how the landing was', result: 'It told them. It took a long time and it was very interesting. At the end it glowed again a little, and so did they.', effects: [{ heal: 0.2 }, { thread: 'choice' }] },
      { label: 'Wish for something anyway', result: 'The star sighed. ‘Fine. But you get what I have on me.’', effects: [{ oneOf: [[4, 'It had a very good thing on it.', [{ offerKeepsakes: 2, rarity: 'rare' }]], [6, 'It had a button on it. It was a nice button.', [{ buttons: 1 }]]] }], hint: 'Four times out of ten a rare keepsake. Otherwise one button.' },
      { label: 'Throw it back up (everyone together)', result: 'On three. It went up like a star. You can see it from here; it is the one that looks pleased.', effects: [{ hurt: 0.15 }, { next: { opening: { mp: 'full', crit: 20 } } }] },
    ],
  },
  {
    id: 'lamplighter', title: 'Somebody Has to Light the Stars', speaker: 'wick', painting: 'cg_lantern_feast', regions: [1, 3],
    text: [
      'He had a ladder, a very long pole, and a list. ‘Four thousand and twelve,’ he said, ‘and my knee hurts. I am as far as four thousand and six.’',
      '“Is that why some of them flicker?” asks a very small voice at the fire. “That is his knee,” says Lola Sabel.',
    ],
    answers: [
      { label: 'Light the last six for him', result: 'They were warm as bread. When they had finished he crossed something off the list that they had not seen, and it had their names on it.', effects: [{ offerCards: 3, level: 2 }, { buttons: 6 }] },
      { label: 'Leave them dark, just tonight', result: 'It was a very dark night, and very quiet. The owls thanked them. The foes ahead bumped into things.', effects: [{ card: 'dusk_owl' }, { next: { weather: 'eclipse', opening: { foeCt: -20 } } }] },
    ],
  },
  {
    id: 'shadow_tailor', title: 'The Tailor Who Took In Shadows', speaker: 'marta', painting: 'interior_astral_boutique', regions: [2, 3],
    text: [
      '‘Yours is much too long,’ said the tailor, with pins in her mouth. ‘Look, you are treading on it. I could take off a piece. You would hardly miss it. I would give you a very good price for the piece.’',
    ],
    answers: [
      { label: 'Let her cut a piece off everybody’s', result: 'They felt a little lighter afterward, and a little less. Out of the pieces she sewed them something that stands up on its own.', effects: [{ hurt: 0.3 }, { offerKeepsakes: 3, rarity: 'rare' }] },
      { label: 'Have a hole mended instead (12 buttons)', price: 12, result: 'It was an old hole, from a day they never talk about. She mended it so well that you would have to know.', effects: [{ buttons: -12 }, { healWho: 'weakest', share: 1 }] },
      { label: 'Hold the pins for her', result: 'She talked the whole time, about shadows she had known. They left with a pocketful of leftovers.', effects: [{ keepsake: 'obliging_shadow', orRarity: 'common' }] },
    ],
  },
  {
    id: 'two_doors', title: 'Two Doors and One Liar', speaker: 'oriel', painting: 'city_mist_hollow', regions: [1, 2, 3], puzzle: 'two_doors',
    text: [
      'Two sisters sat before two doors, one on the left and one on the right. Between them hung a sign: ONE OF US ALWAYS LIES. Somebody had crossed out ONE and then, after some thought, written it in again.',
      '{claims}',
      'Behind one door lay a treasure. Behind the other lay the weather.',
    ],
    answers: [
      { label: 'Open the left door', result: null, effects: [{ puzzle: 'left' }] },
      { label: 'Open the right door', result: null, effects: [{ puzzle: 'right' }] },
      { label: 'Say that you like the hallway', result: 'The sisters looked at each other. Nobody had ever liked the hallway. They let them sit in it for as long as they wanted, and brought tea.', effects: [{ heal: 0.15 }] },
    ],
    right: { result: '‘Correct,’ said both sisters, and one of them was lying about being pleased.', effects: [{ offerKeepsakes: 2, rarity: 'uncommon' }] },
    wrong: { result: 'It was the weather. All of it.', effects: [{ hurt: 0.15 }, { next: { weather: 'gale' } }] },
  },
  {
    id: 'letter_from_you', title: 'A Bottle with Your Handwriting', speaker: 'wren', painting: 'cg_corsair_docks', regions: [1],
    text: [
      'It bobbed in the clouds, corked and sealed. The letter inside was in Tala’s own hand, and she was quite sure that she had not written it.',
      '{letter}',
      'Something had been rolled up in the letter. It was still warm.',
    ],
    answers: [
      { label: 'Keep what was in it', result: 'It fitted into her hand as if it had been there before.', effects: [{ keepsake: '{lastKeepsake}', orRarity: 'uncommon' }] },
      { label: 'Write back, and cork it again', result: 'She wrote: ‘Thank you. We are eating better now.’ Then she put in a few buttons, for whoever would need them. When she looked again there were more than she had put in.', effects: [{ buttons: 24 }, { heal: 0.1 }] },
    ],
  },
  {
    id: 'children_vote', title: 'The Listeners Decide', speaker: 'amihan', painting: 'cg_campfire_bonds', regions: [2, 3],
    text: [
      'Lola Sabel stops to put a log on the fire. “I have told this so often,” she says. “You tell me. What was waiting for them on the next island?”',
      'Everybody shouts at once.',
    ],
    answers: [
      { label: '“Barrels! And they all blew up!”', result: '“Very well,” says Lola Sabel. “There were barrels.”', effects: [{ next: { twist: 'powder_day' } }, { buttons: 15 }] },
      { label: '“They were all exactly the same!”', result: '“How odd that you should know that,” says Lola Sabel.', effects: [{ next: { twist: 'all_the_same' } }, { buttons: 15 }] },
      { label: '“A giant! But a tired one!”', result: '“A tired giant,” Lola Sabel agrees, “who had got up on the wrong side of the mountain.”', effects: [{ next: { twist: 'giant', opening: { foeCt: -30 } } }, { cardOfLevel: 3 }] },
    ],
  },
  {
    id: 'quiet_island', title: 'The Island Where Nothing Happened', speaker: 'ligaya', painting: 'city_mist_hollow', regions: [2, 3], repeats: 3,
    text: [
      'There was grass. There was a tree. Nobody wanted anything from them.',
      '“And then?” says Amihan. “Nothing,” says Lola Sabel. “That was what was so nice about it.”',
    ],
    answers: [
      { label: 'Stay a little longer', stays: true, result: 'The shadow of the tree moved by one hand. Somewhere behind them, the people who were waiting for them sharpened something.', effects: [{ heal: 0.2 }, { next: { foeLevel: 1 } }], hint: 'Heals 20%. The next foes get one level more. Up to three times.' },
      { label: 'Get up', result: 'They took a blade of grass along. It is still green.', effects: [{ buttons: 5 }] },
    ],
  },
  {
    id: 'postman', title: 'The Postman of the Upper Air', speaker: 'linus', painting: 'world_map_sky', regions: [1, 2, 3],
    text: [
      '‘Parcel for the ship behind you,’ said the postman. ‘They are not in. Would you take it?’ There was no ship behind them. He had already gone.',
      'The parcel was the size of a loaf. It ticked. Then it purred. Then it was quiet in a listening sort of way.',
    ],
    answers: [
      { label: 'Open it', result: 'You should not open other people’s post.', effects: [{ oneOf: [[5, 'It was exactly what they needed, and they felt terrible about it.', [{ offerKeepsakes: 2, rarity: 'uncommon' }]], [5, 'It was a harpy. She was furious. Then she had a biscuit, and stayed.', [{ hurt: 0.15 }, { card: 'tempest_harpy_card' }]]] }], hint: 'Half and half: a keepsake, or something with feathers.' },
      { label: 'Keep it safe for the ship behind you', result: 'They kept it warm and dry. It weighed a little more every day.', effects: [{ flag: 'parcel_kept' }], hint: 'Somebody will be grateful at the end of this region.' },
      { label: 'Send it back', result: 'The postman was so relieved that anybody had filled in the form that he gave them the postage.', effects: [{ buttons: 18 }] },
    ],
  },
];

/** What a kept parcel turns into after the next boss, together with that boss's reward. */
export const PARCEL_THANKS = {
  text: 'In the evening there was a ship behind them after all. ‘You kept it!’ somebody called across. ‘Nobody ever keeps it! Have the inside. I only wanted the paper.’',
  effects: [{ offerKeepsakes: 3, rarity: 'rare' }, { buttons: 20 }],
};
