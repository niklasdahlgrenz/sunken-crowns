// The side stories of Port Solis. The format is described in ../stories.js.
//
// Nine Coins: the waiting lamps are a custom of this harbor alone, and invented. Nobody can see the lamp itself until somebody
// paints it; the lines carry it, and no loose glow may hang over the pier in its place.

import { cleared } from '../conditions.js';
import { choose, meanwhile, on, say } from './cast.js';

// The stall where the two of them haggle, a step farther apart than usual so that Tala finds room between them, and the end of
// the pier, where the lamp burns in the evening.
const AT_THE_STALL = {
  solis_buyer: { x: 19.4, y: 89, facing: 'right' },
  solis_trader: { x: 28.2, y: 88.4, facing: 'left' },
};
const HAGGLING = {
  solis_buyer: { ...AT_THE_STALL.solis_buyer, job: 'haggle', with: 'solis_trader' },
  solis_trader: { ...AT_THE_STALL.solis_trader, job: 'haggle', with: 'solis_buyer' },
};
const MARISOL_ON_THE_PIER = { x: 82.4, y: 77.4, facing: 'right' };
const BENNO_BESIDE_HER = { x: 86.9, y: 78.8, facing: 'left' };
const BENNO_ON_THE_STEPS = { x: 68.8, y: 73, facing: 'right' };
const BRAM_AT_HIS_POST = { x: 63, y: 68.4, facing: 'right' }; // his round leads him behind the crates of the pier as well
const TEO_AT_THE_SHIP = { x: 78.6, y: 69.8, facing: 'left' }; // he usually sets his crates down where the lamp burns
const VEX_ASIDE = { x: 75.8, y: 72.8, facing: 'left' }; // his usual place is in the middle of everything that happens on the pier
const ROOM_ON_THE_PIER = { spot_vex: { x: 70, y: 89.6, facing: 'right' }, tf_nila: { x: 73, y: 85.2, facing: 'right' } };
const BRAM_ON_THE_STAIRS = { x: 69, y: 74.8, facing: 'left' };

const THE_PIER = {
  objective: 'Catalina’s ship sails this evening. Go to the end of the pier.',
  at: { person: 'solis_buyer' },
  hours: ['evening'],
  waiting: { who: 'marisol', text: 'She sails with the evening wind. I’ve been polishing since breakfast.' },
};

const NINE_COINS = {
  id: 'st_nine_coins',
  cityId: 'port_solis',
  title: 'Nine Coins',
  hook: 'Every market day Marisol tries to buy back her grandmother’s lamp from the man who got it for three coins in a hungry winter. He wants nine. The wick is extra.',
  opensWhen: cleared(1),
  steps: [
    {
      id: 'argument',
      objective: 'Marisol and Old Benno need somebody with an honest face.',
      at: { person: 'solis_buyer' },
      people: HAGGLING,
      scene: [
        say('marisol', 'fierce', 'You, with the eagle! You have an honest face. What is this lamp worth?'),
        say('benno', 'neutral', 'Nine coins. The wick is extra.'),
        say('marisol', 'fierce', 'Nine! He gave my grandmother three for it. Three coins, in the worst winter that this harbor ever had!'),
        say('tala', 'thoughtful', 'Is that true, sir?'),
        say('benno', 'thoughtful', 'That is what she always said.'),
        say('marisol', 'neutral', 'I was a girl then. When I had my own purse, I came back. Thirty, he wanted! I’ve had him down to nine for years now, on principle.'),
        say('benno', 'happy', 'She’s very good.'),
        say('marisol', 'thoughtful', 'But my Catalina goes to sea this week. Her first ship. I want that lamp lit when she sails, and that isn’t principle.'),
        say('marisol', 'fierce', 'So somebody has to tell me what it’s worth. Ask Bram, on the harbor side. That man writes everything down.'),
        say('benno', 'thoughtful', '…Does he?'),
      ],
    },
    {
      id: 'harbor_book',
      objective: 'Ask Bram of the Harbor Watch what Marisol’s lamp is worth.',
      at: { person: 'tf_bram' },
      people: { tf_bram: BRAM_AT_HIS_POST },
      scene: [
        say('bram_h', 'neutral', 'Brass. Blue glass on one side. A hook where the foot should be. Then it’s no house lamp, Miss Tala. It’s a waiting lamp.'),
        say('tala', 'neutral', 'A waiting lamp?'),
        say('bram_h', 'thoughtful', 'When a ship was late, the family hung one at the end of the pier. So that the crew could see that somebody was still up.'),
        say('bram_h', 'neutral', 'They’re all in the old harbor book. Here: “Estrella, for the Heron. Lamp lit.” Lamp lit. Lamp lit. That goes on for two years and a half.'),
        say('tala', 'thoughtful', 'And then?'),
        say('bram_h', 'thoughtful', '“Lamp dark.” And in the margin: “Bought by Benno. Sixty coins.”'),
        say('tala', 'surprised', 'Sixty? You’re sure?'),
        say('bram_h', 'neutral', 'You could have had a rowboat for that. I always took it for a slip of the pen. But my predecessor didn’t slip.'),
      ],
    },
    {
      id: 'sixty_coins',
      objective: 'Ask Old Benno about sixty coins. Go in the evening, when Marisol has gone home.',
      at: { person: 'solis_trader' },
      hours: ['evening'],
      waiting: { who: 'benno', text: 'Not while she’s here. Come by when the lamps are lit.' },
      // Dorian usually stands between the two of them, and this is not for his ears.
      people: { solis_trader: AT_THE_STALL.solis_trader, solis_buyer: null, spot_dorian_1: { x: 20.6, y: 63.6, facing: 'left' } },
      scene: [
        say('benno', 'neutral', 'We’re closed. …Ah. You’ve been reading.'),
        say('tala', 'thoughtful', 'Sixty coins, Benno.'),
        say('benno', 'thoughtful', 'It was a cold winter. There were three children in that house, and Estrella burned their oil for a ship that wasn’t coming.'),
        say('benno', 'thoughtful', 'I brought her a basket. She shut the door on it. Quite right. One didn’t give things to Estrella.'),
        say('benno', 'happy', 'So I bought the lamp. I said that it was very rare. I said that a collector was after it.'),
        say('tala', 'neutral', 'Did she believe you?'),
        say('benno', 'happy', 'Not a word. But she took the money. And at home she said “three.” Sixty would have sounded like pity. Three sounds like a cheat.'),
        say('tala', 'thoughtful', 'And you let them think so.'),
        say('benno', 'neutral', 'I’ve been a cheat in that house for thirty-one years. It’s a good house. There are worse ones to be a cheat in.'),
        say('benno', 'happy', 'They come by every market day to tell me so.'),
        say('tala', 'thoughtful', 'You could just give Marisol the lamp.'),
        say('benno', 'surprised', 'Give it! She’d know in a heartbeat. I can’t even let it go for eight. She would ask me if I was ill.'),
        choose({ told: 'Marisol should know', kept: 'I will keep your secret' }),
        ...on('told', [
          say('benno', 'thoughtful', 'Should she? …Estrella made me promise. But Estrella never had to stand here and say “nine” to that child.'),
          say('benno', 'neutral', 'You tell her, then. But not in front of me. I’ll be busy with the teapots.'),
        ]),
        ...on('kept', [
          say('benno', 'happy', 'Thank you. Then I have to lose, and she has to win it fairly. And I have never known how to lose to her.'),
          say('tala', 'neutral', 'What’s your weakest point?'),
          say('benno', 'thoughtful', 'The wick. I’ve been standing on that wick for years. If she had one of her own, I wouldn’t have a leg left.'),
          say('benno', 'neutral', 'Lysa braids them, for her burners. Up the steps. You didn’t hear it from me.'),
        ]),
      ],
    },
    {
      id: 'tell_marisol',
      when: 'told',
      objective: 'Tell Marisol what is written in the harbor book.',
      at: { person: 'solis_buyer' },
      people: { solis_buyer: { x: 15.2, y: 92.4, facing: 'right' }, solis_trader: AT_THE_STALL.solis_trader },
      scene: [
        say('tala', 'thoughtful', 'Marisol. He paid your grandmother sixty.'),
        say('marisol', 'fierce', 'Three.'),
        say('tala', 'neutral', 'It’s in the harbor book. The winter after the Heron. Sixty coins.'),
        say('marisol', 'fierce', 'It was three, she told us at the table, we all…'),
        say('marisol', 'thoughtful', '…We had new boots that winter. All three of us. She said that they’d been a mistake in the shop.'),
        say('marisol', 'thoughtful', 'I’ve called that man a thief in front of the whole market. With my hands on my hips.'),
        say('marisol', 'thoughtful', 'And he said, “The wick is extra.”'),
        say('marisol', 'fierce', 'Where is he? No, don’t tell me. He’s busy with the teapots.'),
      ],
    },
    {
      id: 'wick',
      when: 'kept',
      objective: 'Ask Lysa for a wick that fits a very old lamp.',
      at: { person: 'int_lysa_keeper', roomId: 'lysa_specialty' },
      scene: [
        say('lysa', 'surprised', 'A flat wick, two fingers wide? Nobody has wanted one of those since my aunt had this shop.'),
        say('lysa', 'neutral', 'Is it for a ship?'),
        say('tala', 'happy', 'For a daughter on a ship. And for an argument.'),
        say('lysa', 'happy', 'Then I’ll braid it double. Arguments burn longer.'),
        say('lysa', 'neutral', 'Put your purse away. You can pay me by telling me who won.'),
      ],
    },
    {
      id: 'eight',
      when: 'told',
      objective: 'Marisol wants to talk to Old Benno. She would like you to stand nearby.',
      at: { person: 'solis_buyer' },
      people: HAGGLING,
      scene: [
        say('benno', 'neutral', 'Before you say anything: the teapots are not for sale.'),
        say('marisol', 'thoughtful', 'What do I owe you, Benno?'),
        say('benno', 'neutral', 'Nine coins.'),
        say('marisol', 'fierce', 'Don’t you dare. I can count. What do I owe you?'),
        say('benno', 'thoughtful', 'It says nine on the ticket, child. I can’t change the ticket. I wrote it in ink.'),
        say('marisol', 'thoughtful', '…'),
        say('marisol', 'thoughtful', 'Seven.'),
        say('benno', 'happy', 'Eight and a half.'),
        say('marisol', 'happy', 'Eight. With the wick.'),
        say('benno', 'neutral', 'The wick is extra.'),
        say('marisol', 'thoughtful', 'Thief.'),
        say('benno', 'happy', 'Yes.'),
      ],
    },
    {
      id: 'six',
      when: 'kept',
      objective: 'Slip Marisol the wick, and stay to watch.',
      at: { person: 'solis_buyer' },
      carries: 'Lysa’s braided wick',
      people: HAGGLING,
      scene: [
        say('marisol', 'fierce', 'Nine coins, for a lamp without a wick? Look here, Benno. I’ve brought my own.'),
        say('benno', 'surprised', 'Where did you get that? Nobody has those!'),
        say('marisol', 'happy', 'So the wick isn’t extra. So we’re at eight.'),
        say('benno', 'fierce', 'Eight! With blue glass? Eight and a half, and you’re robbing me!'),
        say('marisol', 'fierce', 'Seven. The hook is bent.'),
        say('benno', 'fierce', 'The hook is historical!'),
        say('marisol', 'happy', 'Six, or I’ll tell the whole market that you once said eight and a half.'),
        say('benno', 'thoughtful', '…Six. You’re ruining me.'),
        meanwhile({ solis_buyer: { x: 16.6, y: 80 } }, say('marisol', 'happy', 'Six! Did you hear that? Grandmother! Six!')),
        say('benno', 'thoughtful', 'Look at her walk, Falconer. Estrella walked just like that. As if the ground owed her something.'),
      ],
    },
    {
      id: 'pier_together',
      when: 'told',
      ...THE_PIER,
      people: {
        solis_buyer: MARISOL_ON_THE_PIER,
        solis_trader: BENNO_BESIDE_HER,
        tf_bram: { x: 84.9, y: 82.8, facing: 'left' },
        solis_porter: TEO_AT_THE_SHIP,
        ...ROOM_ON_THE_PIER,
      },
      scene: [
        say('marisol', 'happy', 'There she goes. She’s waving with both arms. She’ll be overboard before Aurelia, that girl.'),
        say('benno', 'thoughtful', 'It burns well.'),
        say('marisol', 'thoughtful', 'It burns well. …Stand on the left. That was Grandmother’s side.'),
        say('benno', 'surprised', 'Is that allowed? For a cheat?'),
        say('marisol', 'neutral', 'You’ve paid for it.'),
        say('bram_h', 'neutral', 'I need to enter it in the book. “Lamp lit.” For whom, please?'),
        say('marisol', 'thoughtful', 'Write: “For whoever is late.”'),
      ],
    },
    {
      id: 'pier_apart',
      when: 'kept',
      ...THE_PIER,
      people: {
        solis_buyer: MARISOL_ON_THE_PIER,
        solis_trader: BENNO_ON_THE_STEPS,
        tf_bram: { x: 86.9, y: 78.8, facing: 'left' },
        solis_porter: TEO_AT_THE_SHIP,
        ...ROOM_ON_THE_PIER,
      },
      scene: [
        say('marisol', 'happy', 'There she goes. She’s waving with both arms. She’ll be overboard before Aurelia, that girl.'),
        say('bram_h', 'neutral', 'I need to enter it in the book. “Lamp lit.” For whom, please?'),
        say('marisol', 'thoughtful', 'Write: “For whoever is late.” And next to it, “six coins.”'),
        say('bram_h', 'thoughtful', 'Six. …I’ll put it in the same column as the other one.'),
        say('marisol', 'neutral', 'What is that old thief doing up there on the steps? He’ll catch cold.'),
        say('tala', 'neutral', 'Maybe he wants to look at his lamp.'),
        say('marisol', 'fierce', 'His lamp! …Oh, for heaven’s sake. Tell him that there’s room down here. He can have a crate to sit on.'),
        say('marisol', 'happy', 'The crate is extra.'),
      ],
    },
  ],
  rewards: ({ triad }) => ({
    gold: 95, rep: 45, shards: 1, card: triad.ownedCards.harbor_lighthouse > 0 ? 'solis_skiff' : 'harbor_lighthouse',
  }),
  changes: [
    {
      when: 'told',
      hours: ['morning', 'day'],
      people: {
        solis_buyer: { lines: ['Twelve coins, for a teapot without a lid?', 'Thief.'] },
        solis_trader: { lines: ['The lid is extra.', 'Good morning to you, too.'] },
      },
    },
    {
      when: 'kept',
      hours: ['morning', 'day'],
      people: {
        solis_buyer: { lines: ['Twelve coins, for a teapot without a lid?'] },
        solis_trader: { lines: ['The lid is extra.'] },
      },
    },
    // Every evening the lamp burns again. What they mutter there, they said on the first evening.
    {
      when: 'told',
      hours: ['evening'],
      people: {
        solis_buyer: { ...MARISOL_ON_THE_PIER, job: 'chat', with: 'solis_trader', leads: true, lines: ['For whoever is late.'] },
        solis_trader: { ...BENNO_BESIDE_HER, job: 'chat', with: 'solis_buyer', lines: ['It burns well.'] },
      },
    },
    {
      when: 'kept',
      hours: ['evening'],
      people: {
        solis_buyer: { ...MARISOL_ON_THE_PIER, lines: ['For whoever is late.', 'The crate is extra.'] },
        solis_trader: { ...BENNO_ON_THE_STEPS, lines: ['Estrella walked just like that. As if the ground owed her something.'] },
      },
    },
    { hours: ['evening'], people: { solis_porter: { route: [[71.4, 82], [78.6, 69.8]], load: 'solis_porter' } } },
  ],
  echoes: [
    { who: 'tf_bram', text: 'A skipper came in two days late last night. He saw a blue light and thought, “Good, somebody’s up.”' },
    { who: 'tf_oriel', when: 'told', text: 'Marisol called Benno a thief again this morning. She had brought him soup.' },
    { who: 'tf_oriel', when: 'kept', text: 'Benno lost! At haggling! He has been humming for two days. I’m worried about him.' },
    { banter: 'kaelen', sceneId: 'port_solis', when: 'told', text: 'Nobody has ever called me a thief that nicely, boss. And plenty have tried.' },
  ],
};

// One behind the other along the rowboat, with Bram above them. Nobody stands on the last planks, where the text of the scene
// would cover them. Rosa has left the inn to somebody else for an hour.
const THE_LOWER_PIER = {
  at: { person: 'tf_bram' },
  hours: ['evening'],
  people: {
    tf_bram: { x: 77.4, y: 79.6, facing: 'left' },
    rosa_outside: { cast: 'rosa', x: 73.4, y: 84.2, facing: 'right' },
    solis_porter: { x: 71.6, y: 87, facing: 'right' },
    tf_nila: { x: 69.6, y: 89.4, facing: 'right' },
    solis_smith: { x: 67.6, y: 91.8, facing: 'right' },
    spot_vex: VEX_ASIDE,
  },
};

const FEATHERS = {
  id: 'st_feathers',
  cityId: 'port_solis',
  title: 'Feathers Do Not Rattle',
  hook: 'Forty crates marked “feathers,” a harbor full of people who stop talking when he comes around the corner, and Bram has nobody left whom he can ask. Except for a falconer.',
  opensWhen: cleared(4),
  steps: [
    {
      id: 'recruited',
      objective: 'Bram of the Harbor Watch wants a word. Behind the clipboard.',
      at: { person: 'tf_bram' },
      people: { tf_bram: BRAM_AT_HIS_POST },
      scene: [
        say('bram_h', 'neutral', 'Miss Tala. A word. Stand behind the clipboard, please.'),
        say('bram_h', 'thoughtful', 'Since Brass is gone, the harbor is quiet. It’s too quiet. I’ve made a list.'),
        say('bram_h', 'neutral', 'Item one. Forty crates, marked “feathers.” They rattle.'),
        say('bram_h', 'neutral', 'Item two. When I come around a corner, everybody stops talking. The porters. The smith. On Monday it was the gulls.'),
        say('tala', 'happy', 'Maybe they’re being polite.'),
        say('bram_h', 'surprised', 'In Port Solis?'),
        say('bram_h', 'fierce', 'It’s a ring, Miss Tala. And I can’t question anybody. They know my hat. But nobody suspects a falconer.'),
        say('bram_h', 'neutral', 'Begin with Teo. He can carry anything in the world, except a secret.'),
      ],
    },
    {
      id: 'teo',
      objective: 'Ask Teo the porter what is in the crates.',
      at: { person: 'solis_porter' },
      // Bram's round would lead him right past the two while Teo tells what Bram must not hear, and Nila's in front of Tala.
      people: { solis_porter: TEO_AT_THE_SHIP, tf_bram: BRAM_AT_HIS_POST, tf_nila: { x: 70.6, y: 87, facing: 'right' } },
      scene: [
        say('teo_p', 'neutral', 'Feathers.'),
        say('tala', 'neutral', 'They rattle, Teo.'),
        say('teo_p', 'neutral', 'Big feathers.'),
        say('tala', 'happy', 'Teo.'),
        say('teo_p', 'thoughtful', 'From a goose. A… metal goose.'),
        say('tala', 'surprised', 'A metal goose?!'),
        say('teo_p', 'thoughtful', 'It was very old. Please ask Hanna. Hanna is better at this than I am.'),
      ],
    },
    {
      id: 'hanna',
      objective: 'Ask Hanna, the harbor smith, about a metal goose.',
      at: { person: 'solis_smith' },
      scene: [
        say('hanna', 'surprised', 'What goose? …Oh, no. He didn’t. He said goose?'),
        say('hanna', 'fierce', 'Fine. Yes. There’s a goose. I’m making the hinges for it.'),
        say('tala', 'neutral', 'Hinges, for a goose.'),
        say('hanna', 'thoughtful', 'For the wings. So that they don’t squeak. Everything squeaks here.'),
        say('hanna', 'fierce', 'Look, Falconer, I hit things until they’re straight. That’s all I can do. I can’t do crooked.'),
        say('hanna', 'neutral', 'Go to Rosa at the inn and say, “The goose is nearly cooked.” She thought of that. I told her that it was silly.'),
      ],
    },
    {
      id: 'password',
      objective: 'Tell Innkeeper Rosa that the goose is nearly cooked.',
      at: { person: 'int_rosa_keeper', roomId: 'solis_inn' },
      scene: [
        say('tala', 'neutral', 'The goose is nearly cooked.'),
        say('rosa', 'happy', 'Oh, good, they’ve told you! Shut the door, dear. Does he suspect anything?'),
        say('tala', 'happy', 'Everything. Everybody. And the gulls.'),
        say('rosa', 'thoughtful', 'Twenty-five years, this week. He has stood on that pier and waved other people off for twenty-five years. He’s never been past the last post himself.'),
        say('rosa', 'thoughtful', 'He has one picture on the wall of his room. It’s a timetable.'),
        say('rosa', 'happy', 'So we wrote to every ship that he ever logged, and asked for one little piece. A cleat, a hook, a nail. We’d thought that it might fill a box!'),
        say('rosa', 'neutral', 'It’s down at the end of the lower pier, under the old canvas. Go and look, dear. And then tell me how we keep that man busy until tonight.'),
      ],
    },
    {
      id: 'canvas',
      objective: 'Look under the canvas at the end of the lower pier.',
      at: { x: 70.4, y: 89.6, look: 'Look under the canvas' },
      people: { tf_nila: { x: 68.6, y: 92.6, facing: 'right' }, tf_bram: BRAM_AT_HIS_POST, solis_porter: TEO_AT_THE_SHIP },
      scene: [
        say('tala', 'surprised', 'A rowboat… No. She’s old on the outside, and new on the inside. And no two of her cleats match.'),
        say('tala', 'thoughtful', 'There’s a name scratched into every piece, very small. Merrow. Second Heron. Patience. Patience, again.'),
        say('tala', 'neutral', 'But nothing on the stern. Somebody has written there in chalk: “NAME???”'),
        say('nila_s', 'happy', 'Careful, the paint is wet! Isn’t she lovely? She floats and everything. We were all rather surprised.'),
        meanwhile({ tf_bram: BRAM_ON_THE_STAIRS }, say('nila_s', 'surprised', 'Oh, no. Up there, on the stairs. The hat! He has followed the crates, the clever old thing.')),
        say('nila_s', 'fierce', 'Quick, Falconer, you’re the only one he believes. What do we tell him?'),
        choose({ goose: 'Send him after the Goose', told: 'Tell him the truth' }),
        ...on('goose', [
          say('nila_s', 'surprised', 'The Goose? Who’s the Goose?'),
          say('tala', 'happy', 'By tonight, the most wanted bird in the harbor.'),
        ]),
        ...on('told', [
          say('nila_s', 'thoughtful', 'Tell him? …Yes. He’d hate to be the last one to know something.'),
          say('nila_s', 'neutral', 'Be gentle. And stand between him and the canvas.'),
        ]),
      ],
    },
    {
      id: 'report',
      when: 'goose',
      objective: 'Make your report to Bram. Leave nothing in.',
      at: { person: 'tf_bram' },
      people: { tf_bram: BRAM_ON_THE_STAIRS, solis_porter: TEO_AT_THE_SHIP, tf_nila: { x: 70.6, y: 87, facing: 'right' }, spot_vex: { x: 82.4, y: 80.6, facing: 'right' } },
      scene: [
        say('tala', 'neutral', 'You were right, Bram. It’s a ring. And at the head of it there’s a master criminal. They only call him the Goose.'),
        say('bram_h', 'surprised', 'The Goose! …I knew it. I had “duck” written down.'),
        say('tala', 'thoughtful', 'He’ll be at the end of the lower pier tonight. Alone. With all forty crates.'),
        say('bram_h', 'fierce', 'We’ll need a plan, then. I’ve had one for twenty-five years, Miss Tala. I only never had a criminal to go with it.'),
        say('bram_h', 'neutral', 'Once it’s dark, we creep. I know every plank. You take the eagle and keep low.'),
      ],
    },
    {
      id: 'practice',
      when: 'told',
      objective: 'Tell Bram the truth. Stand between him and the canvas.',
      at: { person: 'tf_bram' },
      people: { tf_bram: BRAM_ON_THE_STAIRS, solis_porter: TEO_AT_THE_SHIP, tf_nila: { x: 70.6, y: 87, facing: 'right' }, spot_vex: { x: 82.4, y: 80.6, facing: 'right' } },
      scene: [
        say('tala', 'thoughtful', 'Bram, there isn’t any ring. It’s for you.'),
        say('bram_h', 'neutral', 'What is for me?'),
        say('tala', 'happy', 'All of it. Twenty-five years this week. They wanted to surprise you.'),
        say('bram_h', 'thoughtful', '…Nobody surprises me, Miss Tala. It’s what I’m for.'),
        say('bram_h', 'thoughtful', 'Is it a cake?'),
        say('tala', 'neutral', 'There’s also a cake.'),
        say('bram_h', 'surprised', 'Also?!'),
        say('bram_h', 'fierce', 'Right. They’ve gone to a great deal of trouble, so they shall have a surprise. I can look surprised. Watch.'),
        say('tala', 'happy', 'That’s how you look at smugglers.'),
        say('bram_h', 'fierce', 'And this?'),
        say('tala', 'thoughtful', 'That’s how the smugglers look back.'),
        say('bram_h', 'neutral', 'I’ll practice until tonight.'),
      ],
    },
    {
      id: 'arrest',
      when: 'goose',
      objective: 'Catch the Goose with Bram, at the end of the lower pier, after dark.',
      ...THE_LOWER_PIER,
      waiting: { who: 'bram_h', text: 'Not in daylight, Miss Tala. Geese see everything.' },
      scene: [
        say('bram_h', 'fierce', 'In the name of the Harbor Watch! Come out, Goose! The pier is surrounded!'),
        say('rosa', 'happy', 'Surprise!'),
        say('bram_h', 'surprised', 'Rosa? You’re the Goose?!'),
        say('teo_p', 'neutral', 'We’re all the Goose.'),
        say('hanna', 'neutral', 'I said that it was silly.'),
        say('bram_h', 'thoughtful', 'What is this? That’s a cleat from the Merrow. I logged the Merrow. That was my first night.'),
        say('rosa', 'happy', 'Every ship that you ever wrote down, dear. They’ve each given a little back.'),
        say('bram_h', 'thoughtful', '…I see. Are there papers for this boat?'),
        say('nila_s', 'happy', 'One. You have to sign for her here. And over there she needs a name.'),
        say('bram_h', 'thoughtful', 'I came here tonight to bring in the Goose.'),
        say('bram_h', 'happy', 'I believe that I’ll take her out instead.'),
      ],
    },
    {
      id: 'surprise',
      when: 'told',
      objective: 'Go to the end of the lower pier in the evening, and act natural.',
      ...THE_LOWER_PIER,
      waiting: { who: 'bram_h', text: 'This evening. I have three faces ready. Would you like to see them? …No?' },
      scene: [
        say('rosa', 'happy', 'Surprise!'),
        say('bram_h', 'surprised', 'Goodness. What a surprise. I am surprised. Is it a boat?'),
        say('hanna', 'neutral', 'The canvas is still on, Bram.'),
        say('bram_h', 'thoughtful', '…Ah.'),
        say('rosa', 'happy', 'Oh, pull it off, Teo. He’ll burst.'),
        say('bram_h', 'thoughtful', 'That’s a cleat from the Merrow.'),
        say('bram_h', 'thoughtful', 'I logged the Merrow. That was my first night. It rained, and I wrote it down twice, because I was so…'),
        say('nila_s', 'happy', 'That’s the face! That one! He never practiced that one!'),
        say('teo_p', 'neutral', 'She has no name yet.'),
        say('bram_h', 'thoughtful', 'Off Duty.'),
        say('hanna', 'neutral', 'You, or the boat?'),
        say('bram_h', 'happy', 'Both of us. From six until nine.'),
      ],
    },
  ],
  rewards: { gold: 130, rep: 55, shards: 1, card: 'solis_skiff' },
  changes: [
    // Until noon he is off duty beside his boat, and Nila has his post and his clipboard.
    {
      hours: ['morning'],
      people: {
        tf_bram: { x: 70.4, y: 89.6, facing: 'right', route: null },
        solis_porter: { route: [[73.4, 82.6], [86.2, 79.6]], load: 'solis_porter' }, // not behind Bram’s back
        tf_nila: { x: 62, y: 67.6, facing: 'right', route: null, lines: ['I have the clipboard. The power is going to my head.'] },
      },
    },
    { flocks: [{ x: 66, y: 94.4, count: 3, spread: 1.6, kind: 'gull' }] },
    { when: 'goose', shouts: ['I’m the Goose! Catch me!', 'The Goose was here!'] },
  ],
  // The last line belongs to Astrid where she stands: she is at home in this city, so she never walks through it with Tala.
  echoes: [
    { who: 'tf_bram', text: 'I’ve been out past the last post. You can see the whole harbor from there. It’s rather well kept.' },
    { who: 'tf_pell', when: 'goose', text: 'The Goose struck again last night! Two pies and a ladder. Don’t tell Bram that it was me.' },
    { who: 'tf_wick', when: 'goose', text: 'Somebody has chalked a goose on every one of my lamps. All forty. They’re quite good, too.' },
    { who: 'int_rosa_keeper', when: 'told', text: '“He still does the surprised face for me, dear, if I ask him nicely. It gets worse every time.”' },
    { who: 'spot_astrid_solis', sceneId: 'port_solis', text: 'He showed me his plan for storming the pier. It is twenty-five years old, and better than most of ours.' },
  ],
};

export const SOLIS_STORIES = [NINE_COINS, FEATHERS];
