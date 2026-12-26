// The side stories of the Observatory Quarter. The format is described in ../stories.js.
//
// The Other Wick: two lamplighters have the same name because whoever carries the cap is called Wick. Their own names come up in
// one of the two endings (`dear_you`), and nowhere else.
// The Moon Is Not Round: that is true. The real moon is a little flattened and a little egg-shaped, by no more than a hair at
// the size of a melon. Nobody in the story needs to explain it.

import { both, cleared, hasFound } from '../conditions.js';
import { choose, on, say } from './cast.js';

const IN_FRONT_OF_THE_INN = {
  hours: ['evening'],
  waiting: { who: 'wick_s', text: 'The evening ship, Miss? Tonight? I’ve cleaned all forty lamps. Twice.' },
};

const NO_STAIRS = 'Forty lamps and no stairs. That isn’t work, that’s a walk.';

const OTHER_WICK = {
  id: 'st_other_wick',
  cityId: 'observatory_quarter',
  title: 'The Other Wick',
  hook: 'The lamplighter on the Citadel stairs sends a letter to his brother, the lamplighter of Port Solis.',
  opensWhen: cleared(3),
  steps: [
    {
      id: 'letter',
      objective: 'The lamplighter on the Citadel stairs has a letter to send. Meet him in the evening.',
      at: { person: 'wick' },
      hours: ['evening'],
      waiting: { who: 'wick_o', text: 'Come by when I light up, Miss. I can’t think in daylight.' },
      // His evening walk is where they talk, and what he mutters is how the scene begins.
      people: { wick: { x: 69.4, y: 65.8, facing: 'left', lines: [] }, tf_emeric: { x: 73, y: 57, facing: 'left' } },
      scene: [
        say('wick_o', 'neutral', 'One hundred and twelve steps, ten lamps, two knees. Since this winter, one knee.'),
        say('wick_o', 'happy', 'You get about, Miss. Do you ever pass through Port Solis? My brother lights the lamps there. Wick.'),
        say('tala', 'surprised', 'You’re both called Wick?'),
        say('wick_o', 'neutral', 'Whoever wears the cap is called Wick. It saves the people in the street some trouble.'),
        say('wick_o', 'thoughtful', 'He writes to me twice a month. Twelve years now. He was never much of a man for letters before that.'),
        say('wick_o', 'neutral', 'Take him this one. It’s short. It says that I’m done with stairs, and that I’m coming to live with him.'),
      ],
    },
    {
      id: 'wrong_wick',
      objective: 'Bring the letter to Wick, the lamplighter of Port Solis, in the evening.',
      at: { person: 'tf_wick', sceneId: 'port_solis' },
      hours: ['evening'],
      waiting: { who: 'wick_s', text: 'In the evening, Miss. By day there is nobody of my name here, only somebody asleep.' },
      carries: 'A short letter to a brother',
      people: { tf_wick: { x: 16, y: 84, facing: 'right' } }, // farther up the wall hides whoever talks to him
      scene: [
        say('wick_s', 'happy', 'From the Observatory? Thank you, Miss. I’ll read it when the lamps are lit. I always save them.'),
        say('tala', 'neutral', 'He said that it’s short. He’s coming to live here. With you.'),
        say('wick_s', 'surprised', '…Here?'),
        say('wick_s', 'thoughtful', 'Miss Tala. How old would you say that I am?'),
        say('tala', 'thoughtful', 'Not old enough.'),
        say('wick_s', 'thoughtful', 'No. I was his apprentice. He taught me the ladder and the oil. When he died, they gave me his cap, and the name comes with it.'),
        say('wick_s', 'thoughtful', 'A week later there was a letter. “Dear Wick, how are the knees?” So I sat down to write that he was dead.'),
        say('wick_s', 'thoughtful', 'I wrote it a dozen times. It always looked so short.'),
        say('wick_s', 'thoughtful', 'In the end I wrote that the knees were better.'),
        say('tala', 'thoughtful', 'And that was twelve years ago.'),
        say('wick_s', 'thoughtful', 'They’ve been better ever since.'),
        say('wick_s', 'neutral', 'Rosa has kept his things. Would you ask her for them? If I have to say it now, I’d like to have something to hold.'),
      ],
    },
    {
      id: 'old_things',
      objective: 'Ask Rosa at the Gilded Lantern for the old lamplighter’s things.',
      at: { person: 'int_rosa_keeper', sceneId: 'port_solis', roomId: 'solis_inn' },
      scene: [
        say('rosa', 'thoughtful', 'So it’s come. I told him that it would, that boy. Twelve years ago I told him.'),
        say('rosa', 'neutral', 'Here. One razor, one tin whistle, half a candle. He never had much. It all went into the lamps.'),
        say('rosa', 'thoughtful', 'And these. Four letters from his brother, from the old days. He never answered a single one of them, the old mule.'),
        say('tala', 'neutral', 'He kept them, though.'),
        say('rosa', 'thoughtful', 'Look at the folds, dear. They’re nearly worn through. He took them out every night. He only never knew what to say.'),
        say('rosa', 'neutral', 'The boy needn’t have those. He has twelve years of them. Take them up to his brother. That man ought to know that he was read.'),
      ],
    },
    {
      id: 'folds',
      objective: 'Bring the four old letters to Wick on the Citadel stairs, in the evening.',
      at: { person: 'wick' },
      hours: ['evening'],
      waiting: { who: 'wick_o', text: 'Not on an empty stomach, Miss. After lighting up.' },
      carries: 'Four old letters, nearly worn through at the folds',
      people: { wick: { x: 73.2, y: 61, facing: 'left' }, tf_emeric: { x: 75.5, y: 54.5, facing: 'left' } },
      scene: [
        say('wick_o', 'happy', 'There you are! Well? Does he have room for me?'),
        say('tala', 'thoughtful', 'Wick… it’s about your brother.'),
        say('wick_o', 'neutral', 'Sit down, Miss. That step is dry.'),
        say('wick_o', 'thoughtful', 'My brother never once asked me how I was. Not when our mother died. Not when I fell off the ladder. And then, twelve years ago, the letters got kind.'),
        say('tala', 'surprised', '…You know.'),
        say('wick_o', 'neutral', 'I have bad knees, Miss, not a bad head. “I hope that your soup is hot.” I ask you! From him!'),
        say('wick_o', 'thoughtful', 'I thought, if I ask who that is, it stops. So I asked about the knees again.'),
        say('tala', 'thoughtful', 'Rosa sent you these. He never answered them. But look at the folds.'),
        say('wick_o', 'thoughtful', 'Those are mine. He… every night? He read these every night?'),
        say('wick_o', 'thoughtful', 'The old mule.'),
        say('wick_o', 'neutral', 'Well. So there’s somebody down there who knows everything about my knees, and I don’t know what he looks like. How do I go to him, Miss?'),
        choose({ brother: 'Go down as his brother', dear_you: 'Write to him first. To him.' }),
        ...on('brother', [
          say('wick_o', 'happy', 'As if I didn’t know? Ha! One more round, then.'),
          say('wick_o', 'neutral', 'Say nothing, Miss. I’ll take the evening ship. I’ve kept a straight face for twelve years, I can do one more night.'),
        ]),
        ...on('dear_you', [
          say('wick_o', 'neutral', 'To him. Hm. Have you got a pencil?'),
          say('wick_o', 'thoughtful', '“Dear Sir.” No. “Dear Wick.” No, not that, either.'),
          say('wick_o', 'thoughtful', '“Dear you.” …Yes. That’ll do. Take it to him, Miss. And don’t run, I’d like to regret it for a while.'),
        ]),
      ],
    },
    {
      id: 'brothers',
      when: 'brother',
      objective: 'He takes the evening ship to Port Solis. Be in front of the Gilded Lantern when he arrives.',
      at: { person: 'tf_wick', sceneId: 'port_solis' },
      ...IN_FRONT_OF_THE_INN,
      people: {
        tf_wick: { x: 21, y: 63, facing: 'left' },
        wick: { cast: 'wick_o', x: 14.4, y: 69.6, facing: 'right' },
        tf_pell: { x: 43, y: 51.4, facing: 'left' },
      },
      arrives: { wick: { x: 16.8, y: 64.4 } },
      elsewhere: { observatory_quarter: { wick: null } },
      scene: [
        say('wick_o', 'happy', 'Brother!'),
        say('wick_s', 'surprised', '…Brother! How, how was the journey?'),
        say('wick_o', 'neutral', 'Long. You’ve grown.'),
        say('wick_s', 'thoughtful', 'It’s the cap.'),
        say('wick_o', 'neutral', 'And the knees?'),
        say('wick_s', 'thoughtful', 'Better.'),
        say('wick_o', 'thoughtful', 'They would be. They’re thirty years younger than his.'),
        say('wick_s', 'surprised', '…'),
        say('wick_o', 'thoughtful', 'Since the soup, lad. I’ve known since the soup.'),
        say('wick_s', 'thoughtful', 'I did write it. That he had died. A dozen times. I still know it by heart.'),
        say('wick_o', 'thoughtful', 'Then say it.'),
        say('wick_s', 'thoughtful', '“Your brother died on the last evening of autumn, after he had lit the lamps. All forty. He did not leave one out.”'),
        say('wick_o', 'thoughtful', '…That’s a good letter. You could have sent that.'),
        say('wick_s', 'thoughtful', 'Then you would have stopped writing.'),
        say('wick_o', 'thoughtful', 'So would you.'),
        say('wick_o', 'happy', 'Well, brother. Forty lamps, and not one stair. When do we start?'),
      ],
    },
    {
      // He stands at the corner of the stairs all the while, behind the back of the one who reads, until Tala says “Turn around.”
      id: 'dear_you',
      when: 'dear_you',
      objective: 'Bring “Dear you” to Wick in Port Solis, in front of the Gilded Lantern, in the evening.',
      at: { person: 'tf_wick', sceneId: 'port_solis' },
      ...IN_FRONT_OF_THE_INN,
      carries: '“Dear you,” in pencil',
      people: {
        tf_wick: { x: 21, y: 63, facing: 'right' },
        wick: { cast: 'wick_o', x: 14.4, y: 69.6, facing: 'right' },
        tf_pell: { x: 43, y: 51.4, facing: 'left' },
      },
      arrives: { wick: { x: 16.8, y: 64.4 } },
      elsewhere: { observatory_quarter: { wick: null } },
      scene: [
        say('wick_s', 'thoughtful', '“Dear you. I know that he is dead. I have known it since the soup.”'),
        say('wick_s', 'thoughtful', '“I would like to go on writing to you. But I don’t know what your name is.”'),
        say('tala', 'neutral', 'What is it?'),
        say('wick_s', 'surprised', 'Rafael. It’s… I had to think for a moment. Nobody has asked me that since the cap.'),
        say('wick_s', 'thoughtful', 'I’ll write back tonight. It goes out on Thursday, and then he has it by…'),
        say('tala', 'happy', 'Rafael. Turn around.'),
        say('wick_o', 'neutral', 'I got as far as the corner of the stairs. Then I thought, I’m sixty years old, and I’m going to wait for the mail?'),
        say('wick_s', 'surprised', 'Sir! I, I wanted to… he wasn’t alone. I’d like you to know that. He had lit all forty of them, and he was sitting down.'),
        say('wick_o', 'thoughtful', 'Did he leave one out?'),
        say('wick_s', 'thoughtful', 'Not one.'),
        say('wick_o', 'thoughtful', 'No. He wouldn’t.'),
        say('wick_o', 'happy', 'Isidro. That’s mine. It’s a good name, I’ve hardly used it.'),
        say('wick_s', 'thoughtful', 'There’s… I don’t know what one says now. There’s soup, at Rosa’s. It’s hot.'),
        say('wick_o', 'happy', 'Then you never lied to me about the soup.'),
      ],
    },
  ],
  rewards: { gold: 160, rep: 70, shards: 2, card: 'lantern_moth' },
  keepsake: 'Half a candle. Enough for one evening.',
  changes: [
    // Wick of the stairs lives in Port Solis now: in front of the inn by day, on the round of the other one in the evening.
    { people: { wick: null } },
    {
      hours: ['morning', 'day'],
      sceneId: 'port_solis',
      people: { wick: { cast: 'wick_o', x: 18, y: 64, facing: 'right', job: 'rest' } },
    },
    {
      hours: ['evening'],
      sceneId: 'port_solis',
      people: {
        wick: {
          cast: 'wick_o', x: 15.2, y: 95.4, facing: 'right', job: 'rest', pause: 3, pace: 4.6,
          route: [[15.2, 95.4], [14.6, 86.6], [9.8, 76.8], [14.6, 86.6]],
        },
      },
    },
    {
      when: 'brother',
      sceneId: 'port_solis',
      people: { wick: { lines: [NO_STAIRS, 'He tells people that I’m the older one. The nerve.'] } },
    },
    {
      when: 'dear_you',
      sceneId: 'port_solis',
      people: { wick: { lines: [NO_STAIRS, 'Isidro, she called me, the innkeeper. I turned around to see who had come in.'] } },
    },
    // The window above the door of the inn: together with its own weak light it shines at full strength.
    {
      hours: ['evening', 'night'],
      sceneId: 'port_solis',
      windows: [{ x: 20.25, y: 34.8, w: 2.6, h: 5.3, base: 60.5, glow: 0.65 }],
    },
    // The ten lamps of the stairs belong to Emeric. He walks the old round, but not into the gate where a battle begins.
    {
      hours: ['evening'],
      people: {
        tf_emeric: {
          route: [{ x: 70.5, y: 69.5, wait: 5 }, { x: 75.4, y: 57.6, wait: 5 }, { x: 71, y: 47, wait: 5 }, { x: 75.4, y: 57.6, wait: 2 }],
        },
      },
    },
  ],
  echoes: [
    { who: 'tf_emeric', text: 'Ten lamps now, besides the steps. My mother holds the ladder. She says that I climb like my father.' },
    { who: 'int_rosa_keeper', text: '“Two Wicks at one table, and neither of them can finish a letter. They sat there until midnight with ‘kind regards.’”' },
    { banter: 'corvus', sceneId: 'port_solis', text: 'A falsehood, sustained for twelve years, with postage. I have known truths that took less trouble.' },
    { who: 'tf_wick', sceneId: 'port_solis', when: 'brother', text: 'My brother says that I hold the ladder all wrong. I have never been so happy to be wrong.' },
    { who: 'tf_wick', sceneId: 'port_solis', when: 'dear_you', text: 'He still writes to me, twice a month. He puts it under my door. He lives across the hall.' },
  ],
};

// Ansel, the brass moon and the telescope. The bible of the stories knew him as a worker with a place on the lower landing;
// today he plays cards on the stairs, so at night he goes down to his old place, and his card table goes along with him.
const LINUS_AT_THE_ORRERY = { x: 60.4, y: 71, facing: 'left' }; // on its right side, where the rings do not hide him
const ANSEL_ON_THE_LANDING = { x: 87.8, y: 91.8, facing: 'left' };
const CELESTINE_AT_THE_TOP = { x: 71, y: 75, facing: 'right' }; // or she stands on the stairs, right behind Tala
const MIRABEL_WITH_THE_DOVES = { x: 32.4, y: 73.6, facing: 'right' }; // she sweeps where the others want to stand

const BY_THE_CUSHION = {
  at: { person: 'tf_thessaly' },
  hours: ['evening'],
  people: {
    tf_thessaly: { x: 47.2, y: 72.4, facing: 'right' },
    tf_linus: { x: 49.9, y: 73.4, facing: 'left' },
    odile: { x: 44.4, y: 71.2, facing: 'right' },
    bertram: { x: 60.8, y: 71.2, facing: 'left' },
  },
};

const DENTED_MOON = {
  id: 'st_dented_moon',
  cityId: 'observatory_quarter',
  title: 'The Moon Is Not Round',
  hook: 'Odile has measured the moon, and it is not round. Bertram’s tables say that it is. And Linus, who polishes the brass one, has turned very pale.',
  opensWhen: both(cleared(3), hasFound('secret_astrolabe')),
  steps: [
    {
      id: 'neutral_hand',
      objective: 'Odile and Bertram need somebody without an opinion.',
      at: { person: 'odile' },
      people: {
        // They argue as ever, with room for a neutral person in the middle.
        odile: { x: 43, y: 71.6, facing: 'right', job: 'chat', with: 'bertram' },
        bertram: { x: 51.9, y: 72.8, facing: 'left', job: 'chat', with: 'odile' },
        tf_linus: LINUS_AT_THE_ORRERY,
      },
      scene: [
        say('odile', 'fierce', 'It is not round. It is flat on one side, by the breadth of a hair. I have measured it seventeen times.'),
        say('bertram', 'happy', 'For twenty-two years I’ve wished that moon a good evening, my dear, and it has always been round.'),
        say('odile', 'neutral', 'You have wished your tables a good evening.'),
        say('bertram', 'fierce', 'Then let’s settle it like scholars! The great orrery was copied from the sky itself. Whatever its moon is, the moon is.'),
        say('odile', 'neutral', 'Agreed. If the brass moon is round, I’ll be silent. If it isn’t, he owes me a planet.'),
        say('bertram', 'neutral', 'Falconer, you come from outside, so you have no opinion yet. Take this thread. Once around the middle, and once over the top.'),
      ],
    },
    {
      id: 'brass_moon',
      objective: 'Measure the brass moon of the great orrery with Bertram’s thread.',
      at: { x: 55, y: 71.4, look: 'Measure the brass moon' },
      carries: 'Bertram’s thread',
      people: { tf_linus: LINUS_AT_THE_ORRERY },
      scene: [
        say('tala', 'neutral', 'The brass moon. It’s no bigger than a melon. Around the middle: one thread, exactly.'),
        say('tala', 'thoughtful', 'Over the top: one thread, and a thumb’s breadth to spare… There’s a dent back here. Somebody has polished it very, very carefully.'),
        say('linus', 'surprised', 'Not that side! …I mean, good evening. What a nice thread.'),
        say('tala', 'neutral', 'Linus.'),
        say('linus', 'thoughtful', 'It comes around every eleven minutes. I told you that. I never told you how I know.'),
        say('linus', 'thoughtful', 'I had just finished Saturn. I took one step back, to admire him. And the moon came around.'),
        say('tala', 'surprised', 'It hit you?'),
        say('linus', 'thoughtful', 'It hit the floor. I was in between.'),
        say('linus', 'surprised', 'That was in spring! And now Odile has measured the real one, and it isn’t round, either! She says that it’s flat on one side! Which side?'),
        say('tala', 'happy', 'Linus. You didn’t dent the moon.'),
        say('linus', 'thoughtful', 'You don’t know that. “As above, so below.” It’s written over the door.'),
      ],
    },
    {
      id: 'scholar',
      objective: 'Ask Thessaly whether anybody can dent the moon from down here. Don’t say who is asking.',
      at: { person: 'tf_thessaly' },
      people: { tf_thessaly: { x: 41.4, y: 75, facing: 'right' } },
      scene: [
        say('thessaly', 'surprised', 'Whether one can dent the moon from down here. How very rude. …And how interesting. Who is asking?'),
        say('tala', 'neutral', 'Somebody who is losing sleep over it.'),
        say('thessaly', 'thoughtful', 'Then he should use the time. Tell me, Falconer: has either of those two ever mentioned that they looked at it?'),
        say('tala', 'surprised', 'At what?'),
        say('thessaly', 'neutral', 'At the moon, dear. She measures its light on a wall, and he reads it off a table. There’s one person here who simply looks.'),
        say('thessaly', 'neutral', 'Go to Ansel, down on the lower terrace, at night. And tomorrow evening I’ll bring a cushion, and we shall have an end to this.'),
      ],
    },
    {
      id: 'telescope',
      objective: 'Look through Ansel’s telescope at night. Bring Linus.',
      at: { person: 'spot_ansel_salon' },
      hours: ['night'],
      waiting: {
        who: 'ansel_o',
        text: 'She isn’t up yet. Nobody is ever late up there. You’re early.',
        people: { tf_celestine: CELESTINE_AT_THE_TOP },
      },
      people: {
        spot_ansel_salon: ANSEL_ON_THE_LANDING,
        tf_linus: { x: 84.3, y: 90.3, facing: 'right' },
        tf_celestine: CELESTINE_AT_THE_TOP,
        mirabel: MIRABEL_WITH_THE_DOVES,
      },
      scene: [
        say('ansel_o', 'neutral', 'Shh. Breathe out. And then look.'),
        say('tala', 'surprised', 'Oh. She’s… Ansel, she really isn’t round!'),
        say('ansel_o', 'happy', 'No. A little flat on one side. Like a loaf that sat too close to its neighbor.'),
        say('linus', 'surprised', 'Since when?!'),
        say('ansel_o', 'thoughtful', 'Since always. I have my great-grandmother’s drawings. She has the same cheek in every one.'),
        say('tala', 'happy', 'But they’ve been arguing about it for years! Why did you never tell them?'),
        say('ansel_o', 'neutral', 'They never came to look. They only ever look at each other.'),
        say('linus', 'thoughtful', 'So the moon was never round. And ours was wrong, all that time. Until I fell on it.'),
        say('linus', 'thoughtful', 'It’s nearly right now, Tala. It’s dented on the correct side.'),
        say('linus', 'thoughtful', 'I could say that I meant to do it. They’d believe me. They believed me about the ring.'),
        say('tala', 'thoughtful', 'And would you like that?'),
        say('linus', 'thoughtful', 'No. I didn’t like it about the ring, either. But what do I do tomorrow evening?'),
        choose({ confess: 'Tell them how it happened', finish: 'Finish what you started' }),
        ...on('confess', [
          say('linus', 'surprised', 'All of it? The ring, too?'),
          say('tala', 'neutral', 'You don’t have to. But you’d sleep.'),
        ]),
        ...on('finish', [
          say('linus', 'surprised', 'Make it right? On purpose? With my own… I’ve only got the very small hammer.'),
          say('tala', 'happy', 'It’s a very small hair.'),
          say('ansel_o', 'neutral', 'Take my stool. You can see her until four o’clock.'),
        ]),
      ],
    },
    {
      id: 'against_himself',
      when: 'confess',
      objective: 'Thessaly has brought a cushion. Go to the great orrery in the evening.',
      ...BY_THE_CUSHION,
      waiting: {
        who: 'linus',
        text: 'This evening. I’ve written it down. It’s shorter than I thought. It’s only one sentence, and it’s awful.',
        people: { tf_linus: LINUS_AT_THE_ORRERY },
      },
      scene: [
        say('thessaly', 'neutral', 'We’re here to learn whether the moon is round. I’ve brought a cushion. Falconer?'),
        say('tala', 'neutral', 'Around the middle, one thread. Over the top, there’s a thumb’s breadth to spare.'),
        say('odile', 'happy', 'Ha!'),
        say('bertram', 'surprised', 'But it was round! I measured it myself, twenty-two years ago!'),
        say('linus', 'thoughtful', 'It was round until spring. Then I fell off the ladder with it.'),
        say('linus', 'thoughtful', 'And I never turned the great ring. That was Tala. I only said that it was me, because it was the first time that somebody said “well done” up here.'),
        say('thessaly', 'thoughtful', 'How very…'),
        say('thessaly', 'happy', '…No. Not rude at all.'),
        say('bertram', 'thoughtful', 'Then the model proves nothing. I’ve been wishing a dent a good evening.'),
        say('odile', 'thoughtful', 'And I’ve won a bet against a ladder.'),
        say('tala', 'neutral', 'Ansel has a telescope. And she’s up.'),
        say('odile', 'surprised', 'You mean, look at it?'),
        say('bertram', 'surprised', 'At the actual moon?'),
        say('thessaly', 'neutral', 'It has been known to work.'),
        say('linus', 'thoughtful', 'Am I dismissed?'),
        say('thessaly', 'thoughtful', 'In this whole Quarter, you’re the only one who ever reported a measurement against himself. From tomorrow on, you keep the book.'),
      ],
    },
    {
      id: 'nine_hundred_taps',
      when: 'finish',
      objective: 'Thessaly has brought a cushion. Go to the great orrery in the evening.',
      ...BY_THE_CUSHION,
      waiting: {
        who: 'linus',
        text: 'This evening! Don’t speak to me, I’m on eight hundred and forty.',
        people: { tf_linus: { ...LINUS_AT_THE_ORRERY, job: 'hammer', sound: false, lines: [] } },
      },
      scene: [
        say('odile', 'neutral', 'I’ll measure it myself, if nobody minds. Over the top… a hair flat, on the left. Exactly one hair.'),
        say('odile', 'surprised', 'But that’s my number. That’s precisely my number!'),
        say('bertram', 'fierce', 'It was round! I’d have sworn to it!'),
        say('thessaly', 'thoughtful', 'Come here with that lamp. Somebody has worked on this. Hundreds of taps, and none of them bigger than a flea. …Linus?'),
        say('linus', 'thoughtful', 'I looked at the real one all night. Then I tapped, and looked again. Until I couldn’t tell which one I was looking at.'),
        say('linus', 'thoughtful', 'The first dent was an accident. The other nine hundred weren’t.'),
        say('thessaly', 'surprised', 'You mean to say that this orrery has shown us the moon that we wanted, for as long as it has stood here?'),
        say('linus', 'surprised', 'Sorry.'),
        say('thessaly', 'happy', 'Don’t you dare be sorry! Fetch the big hammer. I’ve had my doubts about Mars for years.'),
        say('bertram', 'thoughtful', 'So I’ve lost.'),
        say('odile', 'happy', 'You have. One brass planet, please. Not Saturn, I know how you are about him.'),
        say('bertram', 'thoughtful', 'Take Venus. She was always on your side.'),
      ],
    },
  ],
  rewards: { gold: 170, rep: 70, shards: 2, item: 'amber_focus_ring' },
  changes: [
    // They still argue, by day in the old place and after dark at the telescope.
    {
      people: {
        odile: { lines: ['Of course stars hum. Go and listen.', 'I never said in tune.'] },
        bertram: { lines: ['In B-flat, I suppose?'] },
      },
    },
    {
      hours: ['evening', 'night'],
      people: {
        spot_ansel_salon: ANSEL_ON_THE_LANDING,
        odile: { x: 84.2, y: 90.4, facing: 'left', job: 'chat', with: 'bertram', leads: true },
        bertram: { x: 79.8, y: 92.4, facing: 'right', job: 'chat', with: 'odile' },
        mirabel: MIRABEL_WITH_THE_DOVES,
        tf_celestine: { route: [{ x: 71, y: 75, wait: 4 }, { x: 77, y: 83.6, wait: 2 }] },
      },
    },
    {
      when: 'confess',
      people: {
        tf_linus: { x: 39.4, y: 69, route: null, job: 'study', lines: ['I wrote ‘cloudy’ this morning. Then I looked up, and corrected it.'] },
      },
    },
    {
      when: 'finish',
      people: {
        tf_linus: {
          ...LINUS_AT_THE_ORRERY, route: null, job: 'hammer', sound: false, lines: ['Mars is next. Mars is going to hate it.'],
        },
      },
    },
  ],
  echoes: [
    { who: 'spot_ansel_salon', text: 'It’s crowded at my telescope now. Sometimes they don’t argue for whole minutes.' },
    { who: 'mirabel', when: 'finish', text: 'Stardust and brass dust. I can’t tell them apart any more. Neither can the doves.' },
    { who: 'tf_thessaly', when: 'confess', text: 'The new keeper wrote, “I was wrong about Tuesday.” I’ve waited my whole life for a book like that.' },
    { banter: 'kaelen', sceneId: 'observatory_quarter', text: 'So the moon is crooked, too. I knew that there was a reason why we get along.' },
  ],
};

export const OBSERVATORY_STORIES = [OTHER_WICK, DENTED_MOON];
