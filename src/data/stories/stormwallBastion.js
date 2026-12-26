// The side stories of Stormwall Bastion. The format is described in ../stories.js.

import { cleared, hasVisited } from '../conditions.js';
import { choose, on, say } from './cast.js';

const GOLDEN_ARCH = { x: 49.9, y: 69, top: 39 }; // as far as the shield above it
const TAM_ON_HIS_WAY = { sb_tam: { x: 69, y: 75.2, facing: 'left' } };
const TOO_COLD = ['Too cold.', 'Pass me the bread.', '…It hangs like a summer evening, that bread.'];
const TOO_HOT = ['Too hot.', 'Say please.'];

const TELL_HIM = {
  id: 'st_tell_him',
  cityId: 'stormwall_bastion',
  title: 'Tell Him Yourself',
  hook: 'Osric and Orin work back to back, with one wall between them, and have not spoken for seven years. The baker’s boy carries their messages. He has been improving them.',
  opensWhen: hasVisited('stormwall_bastion'),
  steps: [
    {
      id: 'raisins',
      objective: 'The baker’s boy looks as if he has dropped more than a loaf.',
      at: { person: 'sb_tam' },
      people: TAM_ON_HIS_WAY,
      scene: [
        say('tam', 'surprised', 'You’re Tala! You talk to princes! Can you talk to blacksmiths?'),
        say('tam', 'neutral', 'Osric works at the front of the forge, and Orin works at the back. And they haven’t said one word to each other in seven years.'),
        say('tam', 'neutral', 'I bring them their bread. So I bring the messages, too. “Tell him that his rivets look like raisins.” That was the first one.'),
        say('tam', 'thoughtful', 'And Orin had just given me an apple. So I said, “Osric likes your rivets. They’re as neat as raisins in a bun.”'),
        say('tala', 'thoughtful', 'Oh, Tam.'),
        say('tam', 'thoughtful', 'And he went all quiet. And then he said, “Tell him that his hinges hang.” So I made that a bit nicer, too.'),
        say('tam', 'surprised', 'That was in spring! They’ve been so happy! And now Orin wants to go over there and say thank you! In person! Tomorrow!'),
        say('tala', 'neutral', 'And Osric doesn’t know that he ever said anything nice.'),
        say('tam', 'fierce', 'He didn’t ever say anything nice!'),
      ],
    },
    {
      id: 'osric',
      objective: 'Listen to what Osric really says about Orin.',
      at: { person: 'sb_osric' },
      people: TAM_ON_HIS_WAY, // he is not meant to hear it
      scene: [
        say('osric', 'happy', 'Hear that? The steel sings back. There’s one note in this town that’s always in tune, and I’ve built everything around it.'),
        say('tala', 'neutral', 'You know Orin, behind that wall?'),
        say('osric', 'fierce', 'Know him! We had one bench between us for twenty years! He hammers like a man who’s looking for his keys.'),
        say('osric', 'thoughtful', 'He has gone soft, though. In spring he sent me word that my hinges “hang like a summer evening.” Orin! I had to sit down.'),
        say('tala', 'happy', 'And what did you say to that?'),
        say('osric', 'thoughtful', 'That he should see a doctor. …And then I made twenty more of those hinges. Nobody had ordered any.'),
        say('osric', 'neutral', 'You’re going in there? Tell him something from me. His quench is too cold. It’s been too cold since the big hail.'),
      ],
    },
    {
      id: 'orin',
      objective: 'Bring Osric’s message to Orin, inside the Rune-Forge.',
      at: { person: 'int_orin_keeper', roomId: 'stormwall_foundry' },
      carries: 'A message from Osric. His quench is too cold.',
      scene: [
        say('orin', 'neutral', 'Mind the blue flame, Falconer. It’s twice as hot as the orange one, and it doesn’t warn you.'),
        say('tala', 'neutral', 'I have a message from Osric.'),
        say('orin', 'surprised', 'From Osric! Wait. Let me put the tongs down. …Yes?'),
        choose({ blunt: 'Say it word for word', kind: 'Say it the way Tam would' }),
        ...on('blunt', [
          say('tala', 'thoughtful', 'He says that your quench is too cold.'),
          say('orin', 'thoughtful', '…Did he say since when?'),
          say('tala', 'neutral', 'Since the big hail.'),
          say('orin', 'thoughtful', 'Hm. That’s the first thing in months that sounds like him.'),
        ]),
        ...on('kind', [
          say('tala', 'thoughtful', 'He says that… nobody keeps as cool a quench as you do.'),
          say('orin', 'happy', 'He said that? “Cool”? …I’ll write that down.'),
          say('orin', 'neutral', 'Tell the boy that there’s an apple for him.'),
        ]),
        say('orin', 'thoughtful', 'You came in through the golden arch. We made that, he and I. He made the left half and I made the right half, and they met in the middle.'),
        say('orin', 'neutral', 'Nearly. There was a gap, as wide as a finger. He said that mine was short. I said that his was crooked.'),
        say('orin', 'thoughtful', 'We put a shield over it. Seven years I’ve walked under that shield, and I still don’t know which of us it was.'),
      ],
    },
    {
      id: 'shield',
      objective: 'Take a close look at the golden arch. Haribon can look behind the shield.',
      at: { x: 47.4, y: 69, look: 'The golden arch' },
      shows: GOLDEN_ARCH,
      scene: [
        say('tala', 'neutral', 'From the left, it’s perfect. From the right, it’s perfect, too. Haribon, what’s behind the shield?'),
        say('tala', 'thoughtful', 'A gap, as wide as a finger. And the wind blows through it. It’s only one note, and it never stops.'),
        say('tala', 'surprised', '…The one that’s always in tune.'),
        say('tala', 'thoughtful', 'Neither half is short. Neither is crooked. It’s the steps. The left side has sunk. The ground has moved, and nobody looked down.'),
      ],
    },
    {
      id: 'the_ground',
      objective: 'Tell Tam what is behind the shield.',
      at: { person: 'sb_tam' },
      people: TAM_ON_HIS_WAY,
      scene: [
        say('tam', 'surprised', 'So it wasn’t either of them?'),
        say('tala', 'happy', 'It was the ground.'),
        say('tam', 'thoughtful', 'But then they could just stop! …Only, when they start to talk, they’ll get to the raisins. They’ll get to the raisins right away.'),
        say('tam', 'thoughtful', 'What do I do?'),
        choose({ confess: 'Tell them everything', trick: 'Find them a job for two' }),
        ...on('confess', [
          say('tam', 'surprised', 'Everything? The summer evening, too?'),
          say('tala', 'neutral', 'I’ll stand next to you.'),
          say('tam', 'thoughtful', 'On which side? …Can you stand in front?'),
        ]),
        ...on('trick', [
          say('tam', 'happy', 'Something that’s too heavy for one! The shield! It rattles! Marta always says that it rattles!'),
          say('tala', 'happy', 'Then it should come down tonight, shouldn’t it?'),
          say('tam', 'happy', 'I’ll tell each of them that the other one can’t do it. That’s even true!'),
        ]),
      ],
    },
    {
      id: 'in_chorus',
      when: 'confess',
      objective: 'Stand next to Tam in front of the forge, this evening.',
      at: { person: 'sb_tam' },
      hours: ['evening'],
      waiting: { who: 'tam', text: 'This evening. I’m practicing how to look small.' },
      people: {
        sb_osric: { x: 21, y: 71.2, facing: 'right' },
        sb_orin: { cast: 'orin', x: 25.4, y: 74.4, facing: 'left' },
        sb_tam: { x: 22.8, y: 76.8, facing: 'right' },
      },
      scene: [
        say('tam', 'thoughtful', 'He never said that. And he never said that, either. I made it up. All of it. Since spring.'),
        say('osric', 'fierce', 'All of it?!'),
        say('orin', 'fierce', 'The raisins?!'),
        say('osric', 'surprised', 'And the summer evening?!'),
        say('tam', 'thoughtful', 'He only said, “Tell him that his hinges hang.”'),
        say('orin', 'fierce', 'Well, they do! It’s a hinge!'),
        say('osric', 'fierce', 'Have you any idea, boy…'),
        say('orin', 'fierce', '…what could have happened…'),
        say('osric', 'fierce', '…if we had believed you?!'),
        say('orin', 'thoughtful', '…We did believe him.'),
        say('osric', 'thoughtful', 'I liked that one. The one about the evening.'),
        say('orin', 'thoughtful', 'I have “raisins in a bun” on my wall. In a frame.'),
        ...on('kind', [
          say('orin', 'surprised', 'And “nobody keeps as cool a quench as you do”?!'),
          say('tam', 'happy', 'That one wasn’t me!'),
          say('tala', 'thoughtful', '…That one was me.'),
        ]),
        ...on('blunt', [
          say('orin', 'thoughtful', 'And the cold quench? Did you make that up, too?'),
          say('osric', 'fierce', 'That one is mine! I stand by that one!'),
          say('orin', 'happy', 'I thought so. It was rude.'),
        ]),
        say('tala', 'neutral', 'The arch was never crooked, by the way. And it was never short. The steps have sunk.'),
        say('osric', 'thoughtful', 'Seven years.'),
        say('orin', 'thoughtful', 'Seven years.'),
        say('osric', 'neutral', 'Your quench really is too cold.'),
        say('orin', 'happy', 'Tell me that again tomorrow. Yourself.'),
      ],
    },
    {
      id: 'higher',
      when: 'trick',
      objective: 'The shield on the golden arch is coming down this evening. It takes two.',
      at: { person: 'sb_tam' },
      hours: ['evening'],
      waiting: {
        who: 'tam',
        text: 'This evening! They’ve both said yes! They’ve both said, “Only so that it’s done properly!”',
      },
      people: {
        sb_osric: { x: 47, y: 70.4, facing: 'right' },
        sb_orin: { cast: 'orin', x: 53, y: 70.4, facing: 'left' },
        sb_tam: { x: 55, y: 74.4, facing: 'left' },
        sb_ansgar: { x: 63, y: 80, facing: 'left', job: 'sweep' }, // out of the picture
      },
      shows: GOLDEN_ARCH,
      scene: [
        say('osric', 'neutral', 'Somebody take the other end.'),
        say('orin', 'neutral', 'Somebody has the other end.'),
        say('osric', 'fierce', 'Higher.'),
        say('orin', 'fierce', 'This is higher.'),
        say('osric', 'neutral', 'To the left.'),
        say('orin', 'neutral', 'Whose left?'),
        say('tam', 'happy', 'Tala! That’s six! That’s six things they’ve said!'),
        say('osric', 'surprised', 'Orin. Look at that gap.'),
        say('orin', 'thoughtful', 'It’s the same on both sides. …It’s the steps. Your side has gone down.'),
        say('osric', 'thoughtful', 'So yours wasn’t short.'),
        say('orin', 'thoughtful', 'And yours wasn’t crooked.'),
        say('osric', 'surprised', 'Wait. Hush. Do you hear that? That’s my note! I’ve been tuning my anvil to that for seven years!'),
        say('orin', 'surprised', 'To our gap?'),
        say('osric', 'thoughtful', 'Leave the shield off. I’ve got used to it.'),
        say('orin', 'thoughtful', '…Thank you, by the way. For what you said about my rivets.'),
        say('osric', 'surprised', 'What did I say about your rivets?'),
        say('tam', 'surprised', 'Bread! I’ve forgotten the bread!'),
      ],
    },
  ],
  rewards: { gold: 160, rep: 65, shards: 2, item: 'gale_turbine_ring' },
  keepsake: 'Osric and Orin on the Gale-Turbine Ring: “Both of us worked on it. You can tell where. We can’t.”',
  changes: [
    // Two hammers in the evening. At night they let them rest, and argue instead.
    {
      hours: ['evening'],
      people: {
        sb_osric: { lines: TOO_COLD },
        sb_orin: { cast: 'orin', x: 25.4, y: 74.4, facing: 'right', job: 'hammer', anvil: [27.4, 72.4], lines: TOO_HOT },
      },
    },
    {
      hours: ['night'],
      people: {
        sb_osric: { facing: 'right', job: 'chat', with: 'sb_orin', leads: true, lines: TOO_COLD },
        sb_orin: { cast: 'orin', x: 25.4, y: 74.4, facing: 'left', job: 'chat', with: 'sb_osric', lines: TOO_HOT },
      },
    },
    // Tam puts the bread down, and then he watches for a while.
    {
      when: 'confess',
      hours: ['morning', 'day'],
      people: {
        sb_tam: {
          route: [[76.4, 74.6], [28, 75.4], [23.4, 76.6]], pause: 9,
          lines: ['I’m allowed to hold the tongs now. Both of them scold me. Together. It’s great.'],
        },
      },
    },
    { when: 'trick', people: { sb_tam: { lines: ['He says, “Good.” That’s all. Just “Good.” I didn’t change anything!'] } } },
    {
      when: 'trick',
      hours: ['morning', 'day'],
      people: { sb_osric: { lines: ['Hear that? The steel sings back.', 'We put the shield back up, so that nobody asks.'] } },
    },
  ],
  echoes: [
    { who: 'sb_holt', text: 'Two hammers every evening now. It’s twice as loud, and I sleep twice as well.' },
    { who: 'sb_marta', text: 'They came in for soup. Together! They fought about the salt for an hour. It was lovely, dears.' },
    { who: 'tf_gideon', when: 'trick', text: 'Orin says that my ledger is “like a summer evening.” Has anybody checked on that man?' },
    { banter: 'kaelen', text: 'Boss, tell the innkeeper that I said something nice about the bill. Make something up.' },
  ],
};

const QUIET_SQUARE = { child_0: null, child_1: null }; // they would run right through her
const OVER_THE_LETTERS = { tf_lyra: { x: 50, y: 90, facing: 'right' }, spot_vespera_npc: { x: 53.8, y: 89.6, facing: 'left' } };
const VESPERA_IN_THE_INN = { spot_vespera_npc: { cast: 'vespera', x: 56, y: 66, facing: 'right' } };
const BY_THE_KETTLE = { cast: 'vespera', x: 67.2, y: 75.4, facing: 'left' };
const HER_OWN_RAIN = 'It is loud when it rains. I had never heard rain from inside a bed that somebody had made.';
const HIS_LETTER = 'Two hundred and seven. He has written back. He is still furious. It was a very good letter.';

// The windows of the inn, as data/towns/stormwallBastion.js has them: hers under the roof, and all the others.
const HER_WINDOW = { x: 97, y: 24.6, w: 1.3, h: 4.2, base: 72.3 };
const OTHER_WINDOWS = [
  [75.95, 44.5], [79, 44.3], [82.6, 42], [90, 40.2], [98.4, 40.4], [76.4, 63], [79.6, 63], [98.3, 62.8], [77.3, 32.1],
].map(([x, y]) => ({ x, y }));

const ONE_BED = {
  id: 'st_one_bed',
  cityId: 'stormwall_bastion',
  title: 'One Bed Left',
  hook: '“One bed left, right under the roof!” Marta calls it across the square every day. Vespera has asked for it. The inn, she was told, is full.',
  opensWhen: cleared(9),
  steps: [
    {
      id: 'dry_patch',
      objective: 'Brother Ansgar has swept something that he doesn’t understand. See him in the morning.',
      at: { person: 'sb_ansgar' },
      hours: ['morning'],
      waiting: { who: 'ansgar', text: 'Come in the morning, before I’ve swept it. One can still see it then.' },
      people: { sb_ansgar: { x: 57, y: 79.6, facing: 'left', job: 'sweep' } },
      scene: [
        say('ansgar', 'neutral', 'Leaves on every step of the Vault stair, every morning. Except for one place, on the lowest step. That one is dry and clean.'),
        say('ansgar', 'thoughtful', 'It’s about as long as a person lying down.'),
        say('tala', 'surprised', 'Somebody sleeps there? In this wind?'),
        say('ansgar', 'neutral', 'Somebody whom nobody has offered a bed. I ought to have asked her in myself.'),
        say('ansgar', 'thoughtful', 'But she once had my library locked, you see, with my spectacles inside. And I find that I’m still cross. At my age! It’s a great nuisance.'),
      ],
    },
    {
      id: 'western_side',
      objective: 'Talk to Vespera in the evening.',
      at: { person: 'spot_vespera_npc' },
      hours: ['evening'],
      waiting: { who: 'vespera', text: 'I am reading. In the evening I shall have finished.' },
      people: QUIET_SQUARE,
      scene: [
        say('vespera', 'neutral', 'It’s quite adequate. The stair is dry on the western side.'),
        say('tala', 'neutral', 'There’s an inn. One can see it from here.'),
        say('vespera', 'neutral', 'I inquired. The innkeeper said, “Full.” Then she went to the door and called across the square, “One bed left!”'),
        say('vespera', 'thoughtful', 'I did not inquire again. I have said no at a door for nineteen years. I recognized the tone.'),
        say('tala', 'thoughtful', 'Did she say why?'),
        say('vespera', 'thoughtful', 'No. I never gave a reason, either.'),
      ],
    },
    {
      id: 'edda',
      objective: 'Ask Marta about the bed under the roof.',
      at: { person: 'int_marta_keeper', roomId: 'stormwall_inn' },
      scene: [
        say('marta', 'fierce', 'I have one bed left, and it isn’t for her.'),
        say('tala', 'thoughtful', 'Who is it for?'),
        say('marta', 'thoughtful', '…For Edda.'),
        say('marta', 'thoughtful', 'She had that room for ten years. She was with the archivists. She read to me while I was peeling. The whole history of the First Crown, and all the potatoes.'),
        say('marta', 'thoughtful', 'Then one autumn there was a seal on the Vault, and a list on the door. Whoever was on it had until sundown. It was the night of the big storm.'),
        say('marta', 'neutral', 'She took one bag and my good umbrella. And under that list there was a name, dear, in lovely handwriting.'),
        say('marta', 'thoughtful', 'I put on fresh sheets every month. And I call it out, every day. So that she’ll hear it, if she comes up that road.'),
        say('marta', 'fierce', 'That woman gets soup from me. Everybody gets soup. But soup is soup. The bed is something else.'),
      ],
    },
    {
      id: 'the_list',
      objective: 'Ask Vespera whether she remembers somebody called Edda.',
      at: { person: 'spot_vespera_npc' },
      hours: ['evening'],
      waiting: { who: 'vespera', text: 'In the evening, please. I read aloud then. You are welcome to listen.' },
      people: QUIET_SQUARE,
      scene: [
        say('tala', 'thoughtful', 'Do you remember an archivist called Edda?'),
        say('vespera', 'neutral', 'Number two hundred and six. The third desk, by the window. She hummed.'),
        say('tala', 'surprised', 'You know that by heart?'),
        say('vespera', 'thoughtful', 'Four hundred and twelve names. I wrote the list myself. I thought that whoever does such a thing ought to know them. I was proud of that.'),
        say('vespera', 'thoughtful', 'I still have it. I read it aloud in the evenings, so as not to become comfortable.'),
        say('vespera', 'thoughtful', 'It did not occur to me that somebody might be waiting for one of them. With fresh sheets.'),
        say('vespera', 'neutral', 'I had very clear handwriting. Everybody said so. What does one do with a list like this, Falconer?'),
        choose({ letters: 'Write to every one of them', door: 'Take it to Marta. Yourself.' }),
        ...on('letters', [
          say('vespera', 'surprised', 'To all of them? What would I write?'),
          say('tala', 'thoughtful', 'That the Vault is open. And that you closed it.'),
          say('vespera', 'thoughtful', 'Without reasons.'),
          say('tala', 'thoughtful', 'I’d leave out the reasons.'),
        ]),
        ...on('door', [
          say('vespera', 'surprised', 'She does not want to see me.'),
          say('tala', 'thoughtful', 'No. But she’s been angry at a piece of paper for nine years.'),
          say('vespera', 'thoughtful', '…I see. Yes. I can at least be better at it than a piece of paper.'),
        ]),
      ],
    },
    {
      id: 'number_ninety',
      when: 'letters',
      objective: 'Ask Lyra, the cartographer, where four hundred and twelve people have gone.',
      at: { person: 'tf_lyra' },
      people: OVER_THE_LETTERS,
      scene: [
        say('lyra', 'happy', 'I can find anybody! I’ve got every island on paper! Who is it?'),
        say('vespera', 'neutral', 'Four hundred and twelve people.'),
        say('lyra', 'surprised', 'Four hundred and… oh. That list.'),
        say('lyra', 'thoughtful', 'Ninety. Number ninety was my teacher. I was ten. Somebody told us that she’d got tired of us.'),
        say('vespera', 'thoughtful', 'She had not. It took two guards to get her to leave her desk.'),
        say('lyra', 'thoughtful', '…'),
        say('lyra', 'fierce', 'Then she gets hers first.'),
        say('vespera', 'neutral', 'Yes. And number two hundred and six comes second. After that, in order. Would you spell the street for me?'),
      ],
    },
    {
      id: 'blackberry',
      when: 'door',
      objective: 'Go to the Gale-Hearth Inn with Vespera, in the evening.',
      at: { person: 'int_marta_keeper', roomId: 'stormwall_inn' },
      hours: ['evening'],
      waiting: {
        who: 'vespera',
        text: 'This evening. I have written down what I want to say. I have crossed most of it out.',
        sceneId: 'stormwall_bastion', // she has not set foot in the inn yet
      },
      people: VESPERA_IN_THE_INN,
      scene: [
        say('vespera', 'neutral', 'I have not come about the bed.'),
        say('marta', 'fierce', 'Good.'),
        say('vespera', 'thoughtful', 'Edda. Number two hundred and six. She hummed, and there was a stain on her left sleeve. Plum, I believe. I sent her out into a storm, and I did not look out of the window.'),
        say('marta', 'thoughtful', 'Blackberry.'),
        say('vespera', 'surprised', 'I beg your pardon?'),
        say('marta', 'thoughtful', 'It was blackberry. It was my jam.'),
        say('vespera', 'thoughtful', 'I shall correct it.'),
        say('vespera', 'thoughtful', 'I am not going to ask you for anything. I only thought that you ought to have somebody to be angry with who is in the room.'),
        say('marta', 'thoughtful', '…'),
        say('marta', 'fierce', 'Sit down. Not there, there’s a draft. There.'),
        say('marta', 'neutral', 'I’m still angry.'),
        say('vespera', 'thoughtful', 'Yes.'),
        say('marta', 'neutral', 'Eat.'),
      ],
    },
    {
      id: 'spoken_for',
      when: 'letters',
      objective: 'Letters need time. Travel twice, and come back in the evening.',
      onReturn: 'Come back in the evening.',
      at: { person: 'sb_marta' },
      afterJourneys: 2,
      hours: ['evening'],
      waiting: {
        who: 'lyra',
        text: 'Eighty-eight letters are out! She writes slowly. She does every single one from the beginning.',
        hours: ['morning', 'day'],
        people: OVER_THE_LETTERS,
      },
      people: {
        // Tala needs the ground beside Marta, with nobody in front of it. On the other side the railing hides her.
        spot_vespera_npc: { x: 72.4, y: 78, facing: 'right' },
        tf_lyra: { x: 68.4, y: 78.4, facing: 'right' },
        spot_signe_rampart: { x: 61, y: 86, facing: 'right' },
        sb_tam: { x: 31, y: 76, facing: 'left' }, // with his bread at the forge, whatever else he is up to
      },
      scene: [
        say('marta', 'surprised', 'Tala! There was a letter! That’s my umbrella, in the corner there, she’s drawn my umbrella!'),
        say('marta', 'thoughtful', '“Dear Marta. The last person from whom I ever expected a letter has written to me. Two pages, and not one excuse. I counted.”'),
        say('marta', 'thoughtful', '“I teach at a school now, on one of the green islands. I have fourteen children here and no potatoes. Is the bed still there? Only for a visit. In spring.”'),
        say('marta', 'thoughtful', 'She’s well. Nine years, and she’s well. She has children to read to.'),
        say('marta', 'neutral', 'You. Is that true? No excuses?'),
        say('vespera', 'thoughtful', 'I put some in. Lyra took them out again.'),
        say('lyra', 'neutral', 'She’s at one hundred and thirty-one. She can hardly hold the pen.'),
        say('marta', 'thoughtful', 'It’s no wonder. On those cold steps.'),
        say('marta', 'fierce', 'There’s a bench beside my kettle. It isn’t a bed. The bed is spoken for, until spring.'),
        say('vespera', 'thoughtful', 'A bench is a great deal more than I…'),
        say('marta', 'fierce', 'It’s a bench with a blanket. Don’t make a speech.'),
      ],
    },
    {
      id: 'under_the_roof',
      when: 'door',
      objective: 'Travel twice, and look in on Marta in the evening.',
      onReturn: 'Look in on Marta in the evening.',
      at: { person: 'int_marta_keeper', roomId: 'stormwall_inn' },
      afterJourneys: 2,
      hours: ['evening'],
      waiting: {
        who: 'marta',
        text: 'She comes in for soup now, every evening. We’re not talking. We’re not talking for longer every time.',
        hours: ['evening'],
        people: { spot_vespera_npc: BY_THE_KETTLE },
      },
      people: VESPERA_IN_THE_INN,
      scene: [
        say('marta', 'thoughtful', 'I was putting on the fresh sheets, the way I do. And I thought, nine years of clean sheets, and nobody has ever been tired in them.'),
        say('marta', 'thoughtful', 'Edda would have boxed my ears. She couldn’t leave a wet cat outside. She couldn’t leave a spider outside.'),
        say('marta', 'neutral', 'You. It’s right under the roof. It’s loud up there when it rains.'),
        say('vespera', 'surprised', 'You said that it was…'),
        say('marta', 'fierce', 'If she comes back, you’re out of there the same night.'),
        say('vespera', 'neutral', 'The same hour.'),
        say('marta', 'thoughtful', 'Well, then.'),
        say('vespera', 'thoughtful', 'May I ask you something? I wrote down that she hummed. I never wrote down what.'),
        say('marta', 'thoughtful', '…'),
        say('marta', 'thoughtful', 'Mind the third stair, it’s loose. Come on. It went like this.'),
      ],
    },
  ],
  rewards: { gold: 300, rep: 110, shards: 3, consumables: { phoenix_feather: 1 } },
  keepsake: 'A jar of blackberry jam, from Marta.',
  changes: [
    // Until then nobody sleeps up there.
    { isBefore: true, windows: [HER_WINDOW], off: true },
    // What Marta calls across the square.
    {
      when: 'letters',
      people: {
        sb_marta: {
          call: 'One bed left, and it’s spoken for! Till spring!',
          lines: ['The soup is hot and the shutters are tight.', 'One bed left, and it’s spoken for! Till spring!'],
        },
      },
    },
    {
      when: 'door',
      people: {
        sb_marta: {
          call: 'No beds left, dears! None! But there’s soup!',
          lines: ['The soup is hot and the shutters are tight.', 'No beds left, dears! None! But there’s soup!'],
        },
      },
    },
    // Her letters by day, beside Lyra, who stays close from now on. The bench beside the kettle when it is dark.
    {
      when: 'letters',
      hours: ['morning', 'day'],
      people: {
        spot_vespera_npc: { x: 53.8, y: 89.6, facing: 'left', job: 'study', lines: [HIS_LETTER] },
        tf_lyra: { route: [{ x: 50, y: 90, wait: 5 }, { x: 45, y: 90, wait: 2 }] },
      },
    },
    { when: 'letters', hours: ['evening', 'night'], people: { spot_vespera_npc: null } },
    {
      when: 'letters',
      hours: ['evening', 'night'],
      sceneId: 'interior_stormwall_inn',
      people: { spot_vespera_npc: { ...BY_THE_KETTLE, lines: [HIS_LETTER] } },
    },
    // Her old place by day, and at night the last light in the square. No story may put her cards out of reach, and there is no
    // way up to her room: whoever wants to play finds her beside the kettle, at night as well.
    { when: 'door', hours: ['morning', 'day'], people: { spot_vespera_npc: { lines: [HER_OWN_RAIN] } } },
    { when: 'door', hours: ['evening', 'night'], people: { spot_vespera_npc: null } },
    {
      when: 'door',
      hours: ['evening', 'night'],
      sceneId: 'interior_stormwall_inn',
      people: { spot_vespera_npc: { ...BY_THE_KETTLE, lines: [HER_OWN_RAIN] } },
    },
    { when: 'door', hours: ['night'], windows: OTHER_WINDOWS, off: true },
    { when: 'letters', windows: [HER_WINDOW], off: true }, // nobody sleeps up there until spring
    // Edda, in spring. Now there is light up there.
    { when: 'letters', afterJourneys: 8, windows: [HER_WINDOW] },
    {
      when: 'letters',
      afterJourneys: 8,
      people: {
        sb_edda: {
          name: 'Edda', spriteKey: 'edda', x: 78.4, y: 77.4, facing: 'right', job: 'chat', with: 'sb_marta', leads: true,
          lines: ['I’ve brought back the umbrella. She says that I can keep it.'],
        },
        sb_marta: { job: 'chat', with: 'sb_edda', lines: ['All the potatoes, dears! From the beginning!'] },
      },
    },
  ],
  echoes: [
    { who: 'sb_ansgar', text: 'No dry patch this morning. Leaves on every step. I was so pleased that I left them there.' },
    { who: 'sb_ansgar', when: 'letters', text: 'I had a letter, too. With my spectacles in it. I shall have to stop being cross, now that I can see.' },
    { who: 'tf_lyra', when: 'letters', text: 'My teacher is coming! Number ninety! I have to tidy up every single map!' },
    { who: 'spot_signe_rampart', when: 'door', text: 'There’s a light under the inn roof, all night. She reads. The whole wall can see it, and nobody says a word.' },
    { banter: 'corvus', text: 'We argued across three books and one battlefield, she and I. It never occurred to me to ask where she slept.' },
  ],
};

export const STORMWALL_STORIES = [TELL_HIM, ONE_BED];
