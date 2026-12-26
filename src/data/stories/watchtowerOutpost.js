// The side stories of the Weeping Watchtower. The format is described in ../stories.js.

import { cleared } from '../conditions.js';
import { choose, meanwhile, on, say } from './cast.js';

// Runa and Pip in a corner of the lower court. Their game rests as long as Runa’s ankle does.
const SITTING_CHILDREN = { child_1: { x: 9, y: 90.6, facing: 'right' }, child_0: { x: 6.8, y: 92, facing: 'right' } };
// Hale and Senna where they always stand, but nobody jumps from the big one any more.
const AFTER_THE_TRUTH = {
  ...SITTING_CHILDREN,
  wt_hale: { x: 72.8, y: 64.9, facing: 'right', job: 'chat', with: 'wt_senna', lines: [] },
  wt_senna: { x: 78.2, y: 64.9, facing: 'left', job: 'chat', with: 'wt_hale', lines: [] },
};

const BIG_ONE = {
  id: 'st_big_one',
  cityId: 'watchtower_outpost',
  title: 'From the Big One',
  hook: '“And then I jumped. From the big one. With my eyes shut.” Everybody at the Watchtower knows that Hale’s story isn’t true. Except for two people, who are seven and eight.',
  opensWhen: cleared(2),
  steps: [
    {
      id: 'tall_tale',
      objective: 'Dragoon Hale wants a falconer’s opinion about a jump.',
      at: { person: 'wt_hale' },
      scene: [
        say('hale', 'happy', 'And then I jumped. From the big one. With my eyes shut.'),
        say('senna', 'neutral', 'From the little one.'),
        say('hale', 'happy', 'Falconer! You know about the sky. Tell her that a man can do that.'),
        say('tala', 'neutral', 'With my eyes shut? I’d want them open.'),
        say('senna', 'neutral', 'So did the goats.'),
        say('hale', 'thoughtful', 'Every time. Every single time, she brings up the goats.'),
        say('senna', 'surprised', 'Quiet. Was that a child? Down by the lower gate?'),
        say('senna', 'fierce', 'Go, Falconer, you’re quicker than we are! …Hale. What exactly have you been telling those two?'),
      ],
    },
    {
      id: 'lower_gate',
      objective: 'Hurry to the children at the lower gate.',
      at: { person: 'child_1' },
      people: SITTING_CHILDREN,
      scene: [
        say('runa', 'fierce', 'I’m not crying. Dragoons don’t cry. They roll.'),
        say('pip', 'thoughtful', 'Runa jumped off the wall. From the high side. With both eyes shut.'),
        say('tala', 'thoughtful', 'Let me see the foot. …It’s only turned. Can you wiggle your toes?'),
        say('runa', 'thoughtful', 'Hale jumped off the big mesa, and nothing happened to Hale. So I did it wrong. What did I do wrong?'),
        say('pip', 'neutral', 'Maybe your eyes weren’t shut enough.'),
        say('runa', 'fierce', 'Tomorrow I’ll try it from the tower.'),
        say('tala', 'surprised', 'Nobody is going to try anything from the tower!'),
        say('pip', 'thoughtful', 'But how did Hale do it, then?'),
      ],
    },
    {
      id: 'the_little_one',
      objective: 'Have a word with Dragoon Hale.',
      at: { person: 'wt_hale' },
      people: {
        ...SITTING_CHILDREN,
        wt_senna: { x: 12, y: 88.6, facing: 'left', lines: ['The ankle will be fine.'] },
        wt_hale: { x: 72.8, y: 64.9, facing: 'right' }, // where he always stands, but with nobody to tell it to
      },
      scene: [
        say('hale', 'happy', 'Falconer! Back for the long version?'),
        say('tala', 'thoughtful', 'Runa jumped off the gate wall. With both eyes shut. Like you.'),
        say('hale', 'surprised', '…How high?'),
        say('tala', 'neutral', 'High enough for a turned ankle. Tomorrow it’s supposed to be the tower.'),
        say('hale', 'thoughtful', 'It was the little one.'),
        say('hale', 'thoughtful', 'And I didn’t jump. The wind took my hat, and I went after my hat. I was still looking at it when I landed.'),
        say('hale', 'neutral', 'On three goats.'),
        say('hale', 'thoughtful', 'That night there were six of us left at the fire, and nobody had laughed since the autumn. So I told it. And they laughed, Falconer.'),
        say('hale', 'thoughtful', 'The next night I made it a little higher.'),
        say('tala', 'neutral', 'Does Senna know?'),
        say('hale', 'neutral', 'Senna pulled me out from under the goat. She says “the little one,” every time. She’s never once said “he fell.”'),
      ],
    },
    {
      id: 'nine_parts_landing',
      objective: 'Ask Lucian what a real jump needs.',
      at: { person: 'spot_lucian' },
      people: AFTER_THE_TRUTH, // Senna has gone back up, so that nobody has to run after her in the next step
      scene: [
        say('lucian', 'neutral', 'From the big mesa? I’ve done it. Once. With my eyes open, and I wish that I had missed it.'),
        say('lucian', 'thoughtful', 'A jump is nine parts landing. We don’t tell the children that, because nobody ever cheered for a landing.'),
        say('tala', 'thoughtful', 'Hale says that he fell.'),
        say('lucian', 'happy', 'Hale came down from the little mesa on three goats and a hat, and not one of them was hurt. Do you know how hard that is?'),
        say('lucian', 'neutral', 'He could learn it properly. He’s only never asked, because then he would have to say why.'),
        say('lucian', 'thoughtful', 'And while you’re asking around: Senna went up the big one three times. Ask her how she came down.'),
      ],
    },
    {
      id: 'three_times',
      objective: 'Ask Dragoon Senna how she came down from the big mesa.',
      at: { person: 'wt_senna' },
      people: AFTER_THE_TRUTH,
      scene: [
        say('senna', 'neutral', 'The ankle will be fine. Runa wanted to know if I had ever jumped. What did Lucian tell you?'),
        say('tala', 'thoughtful', 'That you went up three times.'),
        say('senna', 'fierce', 'For somebody who never talks, that man talks too much.'),
        say('senna', 'thoughtful', 'I stood up there, and my knees said no. Three times. So I walked down again. By the path.'),
        say('senna', 'thoughtful', 'Then Hale came along with his big one, and everybody listened to Hale, and nobody ever asked me. That suited me very well.'),
        say('hale', 'surprised', 'You never told me that.'),
        say('senna', 'neutral', 'You never asked. You were in the air.'),
        say('hale', 'thoughtful', 'Falconer… there are two people down there who’ll believe anything I say next. What do I say?'),
        choose({ fell: 'Say that you fell', leap: 'Say nothing. Learn to jump.' }),
        ...on('fell', [
          say('hale', 'thoughtful', 'With the hat?'),
          say('tala', 'neutral', 'With the hat.'),
          say('hale', 'surprised', 'And the goats?!'),
          say('senna', 'happy', 'Above all with the goats.'),
        ]),
        ...on('leap', [
          say('hale', 'surprised', 'Learn it? Now? At my age?'),
          say('tala', 'neutral', 'Lucian would teach you. He says that you only never asked.'),
          say('senna', 'neutral', 'I’ll come along. Somebody has to tell the goats.'),
        ]),
      ],
    },
    {
      id: 'with_the_goats',
      when: 'fell',
      objective: 'Go down to the lower gate with Hale. He would rather not go alone.',
      at: { person: 'wt_hale' },
      people: {
        ...SITTING_CHILDREN,
        wt_hale: { x: 11.8, y: 88.2, facing: 'left', lines: [] },
        wt_senna: { x: 14.8, y: 87, facing: 'left', lines: [] },
      },
      scene: [
        say('hale', 'thoughtful', 'Runa. Pip. It was the little one. And I didn’t jump. I fell.'),
        say('runa', 'surprised', 'You fell?!'),
        say('hale', 'thoughtful', 'I was looking at my hat.'),
        say('pip', 'neutral', 'What did you land on?'),
        say('hale', 'thoughtful', '…Goats.'),
        say('pip', 'surprised', 'How many goats?!'),
        say('hale', 'neutral', 'Three.'),
        say('runa', 'surprised', 'Were they angry?'),
        say('hale', 'happy', 'One of them ate my sleeve. I was still wearing it.'),
        say('runa', 'happy', 'But that’s much better than the other one! Why did you never tell us that?!'),
        say('senna', 'neutral', 'I have been asking him that for two years.'),
        say('pip', 'thoughtful', 'Senna? Did you ever jump?'),
        say('senna', 'thoughtful', 'No. I went up there three times, and three times I walked down again.'),
        say('runa', 'thoughtful', 'Wasn’t that harder?'),
        say('senna', 'surprised', '…Yes. It was, a little.'),
        say('hale', 'fierce', 'So! Lesson one. Nobody jumps off anything until they can fall off a blanket. Eyes open! Knees soft!'),
      ],
    },
    {
      id: 'first_ledge',
      when: 'leap',
      objective: 'Meet Lucian and Hale by the old stones on the western cliff, in the morning.',
      at: { person: 'wt_hale' },
      hours: ['morning'],
      waiting: { who: 'hale', text: 'In the morning. When the wind is right. Or the morning after, I’m not in a hurry.' },
      people: {
        ...SITTING_CHILDREN,
        spot_lucian: { x: 7.4, y: 50.2, facing: 'right' },
        wt_hale: { x: 10.6, y: 49.8, facing: 'left', lines: [] },
        wt_senna: { x: 13.8, y: 49.2, facing: 'left', lines: [] },
        tf_teo: { x: 25.6, y: 58, facing: 'left' }, // his path ends where the three of them stand
      },
      scene: [
        say('lucian', 'neutral', 'There’s the ledge. Below it are all of Jory’s blankets, six deep. And there’s the wind. You wait for it.'),
        say('hale', 'thoughtful', 'And that’s the big one?'),
        say('lucian', 'neutral', 'That’s the first one. The big one isn’t going anywhere.'),
        say('runa', 'happy', 'Hale! Shut your eyes, Hale!'),
        say('hale', 'fierce', 'No! Open! Do you hear me, Runa? You look at the place where you want to be!'),
        say('senna', 'neutral', 'Move over.'),
        say('hale', 'surprised', 'What are you doing?'),
        say('senna', 'thoughtful', 'My knees say no. I’ve decided to outvote them.'),
        say('hale', 'thoughtful', 'I’m scared, Senna.'),
        say('senna', 'neutral', 'Good. Then there are two of us. On the wind.'),
        meanwhile(
          { wt_hale: { x: 10, y: 50.6, drop: 12 }, wt_senna: { x: 12.6, y: 50.4, drop: 12 } },
          say('lucian', 'fierce', 'Wait. Wait… Now!'),
        ),
        say('pip', 'happy', 'They did it! They landed! Mostly on their feet!'),
        say('hale', 'surprised', 'Falconer! Did you see that? How high was that?!'),
        say('senna', 'happy', 'Twelve feet, Hale. I measured it.'),
        say('hale', 'happy', 'Twelve feet. …Twelve! I’m going to tell everybody!'),
      ],
    },
  ],
  rewards: { gold: 130, rep: 55, shards: 1, card: 'dusk_owl', consumables: { healing_draught: 2 } },
  keepsake: 'Two healing draughts from Ilse: “For the next ankle.”',
  changes: [
    // By day the two of them teach on both sides of the sawhorse in the lower court.
    {
      when: 'fell',
      hours: ['morning', 'day'],
      people: {
        wt_hale: {
          x: 17.2, y: 79.4, facing: 'right', job: 'wave', with: null,
          lines: ['Nobody jumps off anything until they can fall off a blanket.', 'Eyes open! Knees soft!'],
        },
        wt_senna: { x: 22.8, y: 81.3, facing: 'left', job: 'guard', with: null, lines: ['From the little one.'] },
      },
    },
    {
      when: 'leap',
      hours: ['morning', 'day'],
      people: {
        wt_hale: {
          x: 17.2, y: 79.4, facing: 'right', job: 'wave', with: null,
          lines: ['You look at the place where you want to be!', 'Eyes open! Knees soft!'],
        },
        wt_senna: { x: 22.8, y: 81.3, facing: 'left', job: 'guard', with: null, lines: ['Twelve feet, Hale. I measured it.'] },
      },
    },
    {
      when: 'fell',
      hours: ['evening'],
      people: {
        wt_hale: { lines: ['And then I fell.', 'On three goats. Look at this sleeve.'] },
        wt_senna: { lines: ['From the little one.', 'Tell the part with the hat.'] },
      },
    },
    {
      when: 'leap',
      hours: ['evening'],
      people: {
        wt_hale: { lines: ['Twelve feet. With my eyes open.', '…Did we say that?'] },
        wt_senna: { lines: ['Next week, fifteen.', 'We did.'] },
      },
    },
    {
      shouts: ['I’m a Dragoon! Whoosh!', 'You can’t catch me!', 'Look, Haribon!', 'Last one to the brazier washes the bowls!'],
      off: true,
    },
    { shouts: ['Eyes open!', 'Knees soft!', 'Lesson two is lunch!'] },
    { when: 'fell', shouts: ['I’m a goat!'] },
    { when: 'leap', shouts: ['Twelve feet!'] },
  ],
  echoes: [
    { who: 'tf_teo', when: 'fell', text: 'Forty ways down this canyon. Forty-one, if you count Hale’s. I don’t recommend it.' },
    { who: 'tf_maud', when: 'leap', text: 'Two Dragoons jumped off the west cliff, and Jory wants his blankets back. I love this place.' },
    { who: 'tf_berto', sceneId: 'banaue_aerie', when: 'fell', text: 'A Dragoon has written to me. He asks how one says sorry to a goat. I sent him two pages.' },
    // Lucian stands in this town, so he never walks through it with Tala.
    { who: 'spot_lucian', text: 'They’re practicing landings down there. Nobody cheers. …I did, once. Quietly.' },
  ],
};

const IN_BED = { wt_jory: null, wt_bram: null }; // “a shoulder full of beans,” and one of the eleven who will watch over Ilse

const EMPTY_COTS = {
  id: 'st_empty_cots',
  cityId: 'watchtower_outpost',
  title: 'Twelve Empty Cots',
  hook: 'Peace has broken out, the last patient has gone home, and half the garrison is suddenly in bed.',
  opensWhen: cleared(5),
  steps: [
    {
      id: 'report',
      objective: 'Quartermaster Hal is running out of healthy people.',
      at: { person: 'int_hal_keeper', roomId: 'watchtower_qm' },
      elsewhere: { watchtower_outpost: IN_BED },
      scene: [
        say('hal', 'thoughtful', 'Falconer. How do you feel?'),
        say('tala', 'happy', 'Very well, thank you.'),
        say('hal', 'neutral', 'Don’t say that too loudly. This morning I had fourteen people on the wall. Now I have five.'),
        say('hal', 'neutral', 'Osk has “lookout’s squint.” Jory has “a shoulder full of beans.” Maud is not to lift a cup for three days.'),
        say('tala', 'surprised', 'Maud?! Who says so?'),
        say('hal', 'thoughtful', 'Ilse. She looks at everybody who walks past her door. And they all go straight to bed, like lambs.'),
        say('hal', 'thoughtful', 'I’ve been through my books. Since Ashen Ridge went quiet, nobody in this fort has so much as sneezed. What is going around here?'),
      ],
    },
    {
      id: 'gravely_ill',
      objective: 'Find out what Lookout Osk is suffering from.',
      at: { person: 'wt_osk' },
      people: IN_BED,
      scene: [
        say('osk', 'happy', 'Falconer. Forgive me if I don’t salute. I’m gravely ill.'),
        say('tala', 'neutral', 'You look very well.'),
        say('osk', 'thoughtful', 'That’s how it begins, she says. I’m to look at something green twice a day, and have soup brought to me.'),
        say('osk', 'neutral', 'Between you and me, I’ve never been so healthy in my life. But I coughed, you see. Last week. It was a crumb.'),
        say('osk', 'thoughtful', 'You should have seen her face. As if somebody had lit a lamp in there.'),
        say('osk', 'neutral', 'So I coughed again. It seemed only polite.'),
      ],
    },
    {
      id: 'eleven_planks',
      objective: 'Ask Maud about the garrison’s strange illness.',
      at: { person: 'tf_maud' },
      people: { ...IN_BED, tf_maud: { x: 41, y: 59.4, facing: 'right' } },
      scene: [
        say('maud', 'fierce', 'Three days without a cup! This one? I’m holding this one for a friend.'),
        say('maud', 'thoughtful', 'Ilse sleeps at the other end of my bridge. All through the siege she had nineteen patients on twelve cots, and slept like a stone between two fevers.'),
        say('maud', 'thoughtful', 'Now I hear her at night. Eleven planks over, eleven planks back. Until it gets light.'),
        say('maud', 'neutral', 'So we talked it over, at the fire. And then we all fell ill. One after the other, so that it wouldn’t be too much for her.'),
        say('tala', 'happy', 'The whole garrison?'),
        say('maud', 'neutral', 'Not Hal. Somebody has to count the blankets, and that man can’t act.'),
        say('maud', 'thoughtful', 'But I don’t think that it’s helping, Falconer. Go and see her. She’ll look at your hands. Look at hers.'),
      ],
    },
    {
      id: 'hands',
      objective: 'Let Ilse look at your hands.',
      at: { person: 'tf_ilse' },
      people: { ...IN_BED, tf_ilse: { x: 85, y: 82, facing: 'left' } }, // at night, too: she does not sleep
      scene: [
        say('ilse', 'happy', 'Show me your hands. …Oh, dear. Falconer’s wrist. No eagles for a week.'),
        say('tala', 'happy', 'He weighs the same every day, Ilse.'),
        say('ilse', 'surprised', 'Then you’ve had it for years!'),
        say('tala', 'thoughtful', 'Yours are shaking.'),
        say('ilse', 'neutral', 'I’ve been changing the sheets. Twelve cots, every morning. Somebody might come.'),
        say('tala', 'thoughtful', 'When did you last sleep?'),
        say('ilse', 'thoughtful', 'I used to know them all by their breathing. Nineteen people, in the dark. If one of them stopped, I was there before I was awake.'),
        say('ilse', 'thoughtful', 'Now it’s quiet, and I lie there, and listen for who has stopped.'),
        say('ilse', 'thoughtful', 'They’re all well, Tala. It’s what I wanted. I wanted it so much. And now I’m the only thing in that house that doesn’t work.'),
        choose({ guests: 'Fill the cots with travelers', sleep: 'Let them watch over you' }),
        ...on('guests', [
          say('tala', 'neutral', 'Every caravan that comes through the gorge sleeps under a rock. You have twelve beds and a kettle.'),
          say('ilse', 'surprised', 'But they wouldn’t be ill.'),
          say('tala', 'happy', 'They’d snore, though.'),
          say('ilse', 'thoughtful', '…Go and ask Hal about the blankets. Before I think of a reason why not.'),
        ]),
        ...on('sleep', [
          say('tala', 'thoughtful', 'For one night, let somebody else listen.'),
          say('ilse', 'neutral', 'Who? They’re all ill.'),
          say('tala', 'happy', 'I think that they’ll manage. Lie down tonight. That’s an order from somebody with a bad wrist.'),
        ]),
      ],
    },
    {
      id: 'blankets',
      when: 'guests',
      objective: 'Ask Quartermaster Hal for blankets. Mention the money.',
      at: { person: 'int_hal_keeper', roomId: 'watchtower_qm' },
      scene: [
        say('hal', 'surprised', 'A guest house. In my infirmary. With my blankets.'),
        say('tala', 'neutral', 'And everybody on your wall would be well again by supper.'),
        say('hal', 'thoughtful', '…Would the guests pay?'),
        say('tala', 'neutral', 'A little.'),
        say('hal', 'neutral', 'There’s a caravan in the gorge right now. It’s been sitting there since yesterday. Reavers, at the old toll gate again.'),
        say('hal', 'happy', 'You bring them through, Falconer, and I’ll count out the blankets. I’ll even count them only once.'),
      ],
    },
    {
      id: 'toll_gate',
      when: 'guests',
      objective: 'Clear the toll gate in the Red Gorge, so that the caravan can reach its beds.',
      needs: { contract: 'ctr_canyon_reavers' },
    },
    {
      id: 'night_watch',
      when: 'sleep',
      objective: 'Come to the infirmary at night, and don’t wake anybody.',
      at: { person: 'tf_maud' },
      hours: ['night'],
      waiting: { who: 'maud', text: 'Tonight. Bring something to lie on. And whisper.' },
      endsAt: 'morning', // Tala is the twelfth
      people: {
        tf_maud: { x: 83.6, y: 80.8, facing: 'right' },
        wt_osk: { x: 87.8, y: 81.2, facing: 'left' },
        wt_jory: { x: 91.8, y: 83, facing: 'left' },
        spot_elowen: { x: 86, y: 86.8, facing: 'right' },
        wt_bram: null,
        tf_ilse: null,
      },
      scene: [
        say('maud', 'neutral', 'Shh. She’s asleep. Elowen sang, and I held her hand until it got heavy.'),
        say('osk', 'thoughtful', 'I’m breathing as loudly as I can.'),
        say('maud', 'thoughtful', 'That was my idea. She listens for people in her sleep. So we thought, let there be people.'),
        say('jory', 'happy', 'I can snore! I’ve been told that it’s very good.'),
        say('maud', 'neutral', 'Twelve cots, and only eleven of us. If she wakes up, she’ll count, and it won’t come out right.'),
        say('elowen', 'happy', 'The twelfth is by the door, Tala. And Haribon has taken the windowsill.'),
        say('tala', 'happy', 'Then move over. I’m told that I’m very ill.'),
        say('osk', 'thoughtful', 'Falconer? You breathe too quietly. A little more from the chest.'),
      ],
    },
    {
      id: 'no_vacancies',
      when: 'guests',
      objective: 'Travel somewhere and come back. See how Ilse is getting on with her guests.',
      onReturn: 'See how Ilse is getting on with her guests.',
      at: { person: 'tf_ilse' },
      afterJourneys: 1,
      hours: ['evening'],
      waiting: {
        who: 'ilse',
        text: 'They’re only just unpacking! Come in the evening, there’s soup.',
        people: { tf_ilse: { x: 84.4, y: 83, facing: 'left' } },
      },
      people: {
        tf_ilse: { x: 86.4, y: 82.8, facing: 'left' },
        hal_outside: { cast: 'hal', x: 89.6, y: 83.4, facing: 'left' },
        wt_bram: null, // his anvil stands right between the two of them
        wt_jory: { x: 92.8, y: 84.4, facing: 'left' }, // or he would carry his crates through the scene
      },
      scene: [
        say('ilse', 'happy', 'Mind your feet! That’s a rope-maker, that’s half a choir, and the gentleman in the corner is walking to Aurelia for a bet.'),
        say('tala', 'happy', 'Is anybody ill?'),
        say('ilse', 'happy', 'One blister! I was so pleased about it that I frightened him.'),
        say('hal', 'neutral', 'Twelve cots, nineteen guests. I’ve had to put some of them on the floor.'),
        say('ilse', 'thoughtful', 'Nineteen. Yes. I heard them last night.'),
        say('ilse', 'thoughtful', 'I started to count, the way I always do. And somewhere around the ninth, Tala, I wasn’t there anymore.'),
        say('ilse', 'happy', 'I overslept! The choir had to make its own breakfast!'),
      ],
    },
    {
      id: 'eleventh_way',
      when: 'sleep',
      objective: 'Travel somewhere and come back. Ilse is awake again, and not where you would expect her.',
      onReturn: 'Ilse is awake again, and not where you would expect her.',
      at: { person: 'tf_ilse' },
      afterJourneys: 1,
      hours: ['day'],
      waiting: { who: 'maud', text: 'Still asleep! We take turns at breathing.', people: { tf_ilse: null } },
      people: {
        tf_ilse: { x: 27.6, y: 57, facing: 'left' },
        tf_teo: { x: 23.2, y: 55, facing: 'right' },
      },
      scene: [
        say('ilse', 'happy', 'I slept for two days! When I woke up, somebody had watered the sage. And the soup.'),
        say('ilse', 'thoughtful', 'I went outside to thank them, and there was sun on the path. I had quite forgotten that it goes somewhere.'),
        say('teo_w', 'happy', 'I know forty ways down this canyon. She only wants to see the slow ones.'),
        say('ilse', 'happy', 'There’s Dusk-Bloom on the third. And the eleventh has a view! Six years I’ve lived here, and nobody told me about the view.'),
        say('tala', 'neutral', 'And the cots?'),
        say('ilse', 'neutral', 'Jory is learning to bandage. He has practiced on Osk. If anybody needs me, he is to ring the bell.'),
        say('ilse', 'thoughtful', '…Nobody rings it, Tala. It’s lovely. I listen for it all day, and nobody rings.'),
      ],
    },
  ],
  rewards: { gold: 150, rep: 60, shards: 1, consumables: { phoenix_feather: 1, healing_draught: 2 } },
  changes: [
    {
      when: 'guests',
      hours: ['morning', 'day', 'evening'],
      people: {
        tf_ilse: {
          x: 86.4, y: 82.8, route: null, facing: 'left', job: 'wave', call: 'Dry cots and hot soup! Snoring welcome!',
          lines: [
            'Dry cots and hot soup! Snoring welcome!',
            'Dusk-Bloom for sleep, sage for fever, and soup for everything else.',
            'Show me your hands. …Good. Those are the hands of somebody who climbs. Wear gloves.',
          ],
        },
        wt_guest_east: { name: 'Traveler', spriteKey: 'villager_russet', x: 92.4, y: 84, facing: 'left', job: 'rest', lines: [] },
        wt_guest_west: { name: 'Traveler', spriteKey: 'villager_blue', x: 87.6, y: 86.2, facing: 'right', job: 'rest', lines: [] },
      },
    },
    // The outpost has no inn. Now it has twelve cots.
    {
      when: 'guests',
      spots: [{ id: 'spot_infirmary_cots', kind: 'rest', name: 'Ilse’s Twelve Cots', role: 'Rest for Free', icon: '🛏', x: 82.2, y: 79 }],
    },
    {
      when: 'guests',
      hours: ['evening', 'night'],
      windows: [
        { x: 83.15, y: 60.8, w: 0.6, h: 1.7, base: 64.9 },
        { x: 84.75, y: 61.3, w: 0.6, h: 1.9, base: 64.9 },
        { x: 87.1, y: 61, w: 0.4, h: 2, base: 64.9 },
        { x: 88.2, y: 60.2, w: 0.35, h: 2.1, base: 64.9 },
        { x: 97.3, y: 71.9, w: 0.9, h: 2.3, base: 82.6 },
      ],
    },
    // Teo shows her the slow ways, and Jory waits for the bell.
    {
      when: 'sleep',
      hours: ['morning', 'day'],
      people: {
        tf_ilse: {
          route: [{ x: 14.6, y: 49.2, wait: 4 }, { x: 17.4, y: 50.6 }, { x: 23.6, y: 55.6, wait: 2 }, { x: 17.4, y: 50.6 }],
          lines: [
            'There’s Dusk-Bloom on the third. And the eleventh has a view!',
            'Dusk-Bloom for sleep, sage for fever, and soup for everything else.',
            'Show me your hands. …Good. Those are the hands of somebody who climbs. Wear gloves.',
          ],
        },
        tf_teo: { speed: 4.2 }, // as fast as she looks at plants
        wt_jory: {
          x: 85.8, y: 82.4, facing: 'left', job: 'rest', route: null, load: null,
          lines: ['I can snore! I’ve been told that it’s very good.'],
        },
      },
    },
    {
      when: 'sleep',
      hours: ['evening'],
      people: {
        tf_ilse: {
          lines: [
            '…Nobody rings it, Tala. It’s lovely. I listen for it all day, and nobody rings.',
            'Dusk-Bloom for sleep, sage for fever, and soup for everything else.',
            'Show me your hands. …Good. Those are the hands of somebody who climbs. Wear gloves.',
          ],
        },
      },
    },
  ],
  echoes: [
    { who: 'wt_osk', text: 'I’m completely cured, Falconer. It’s a pity about the soup.' },
    { who: 'tf_maud', when: 'sleep', text: 'Eleven planks, and not one of them creaked last night. I couldn’t sleep, it was so quiet.' },
    { who: 'tf_maud', when: 'guests', text: 'Half a choir! They hum in the third plank’s key. It’s never had company before.' },
    // Elowen stands in this town, so she never walks through it with Tala.
    { who: 'spot_elowen', when: 'sleep', text: 'I sang for one person, and eleven others began to snore. I choose to take it as praise.' },
  ],
};

export const WATCHTOWER_STORIES = [BIG_ONE, EMPTY_COTS];
