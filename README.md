# Sunken Crowns — HD-2D Tactical RPG & Aerie Triad

**▶ Play Live in Your Browser:** https://niklasdahlgrenz.github.io/sunken-crowns/

An original **Final Fantasy Tactics × Unicorn Overlord × Final Fantasy VIII** open-world HD-2D tactical RPG built with Three.js, Canvas 2D, and Web Audio.

## Highlights
- **Open-World Story Mode across 6 Floating Sky-Islands:** Start in **Banaue Aerie** with Tala alone, 65 Gold, humble gear, and 5 starter cards — explore hand-painted cities (**Banaue Aerie**, **Port Solis**, **Weeping Watchtower**, **Observatory Quarter**, hidden **Mist-Hollow Shrine**, and the **Stormwall Bastion**), discover secrets, complete **37 Quests**, **12 Side Stories** & **40 Achievements**, rank up Reputation, and save across **3 Save Slots**.
- **60 FPS Living HD-2D Towns:** All six towns are paintings taken apart into layers of a small 3D stage (`src/town/`): the camera follows you between houses, trees and stalls, people walk on moving legs and go about their work. Every town has a morning, a day, an evening and a night (`src/data/townHours.js`), which pass when you travel, win a battle or rest. Without WebGL 2 the towns fall back to a flat stage. Run around with `WASD` / Arrow Keys (`Shift` to sprint) or Click-to-Walk, with recruited companions trailing behind you, strolling townsfolk, warm lantern glows, soaring Haribon, and `[E]` proximity interactions.
- **Places Beyond the Towns:** From the towns a path leads into **8 more areas**, such as the camp on the Wayfarers' Ledge, the Airship Docks, or the Drowned Chapel (`src/data/areas/`), and doors open into **13 rooms**: shops, forges and inns with their people.
- **The Endless Sky:** By the campfire, Lola Sabel tells a new tale every time: a voyage through three regions with battles, card games, shops, and **26 odd encounters**, with **44 keepsakes** to collect and eight winds that make it harder. Every Triad card can be laid on the chart, where it changes the next battle.
- **Aerie Triad (FF8 Triple Triad Minigame):** **55 collectible cards** (character cards are one of a kind), `Basic`, `Same`, `Plus`, `Elemental`, and `Combo` chain rules, house rules such as `Same Wall`, `Fallen Ace`, and `The Tide`, Booster Packs, 23 world challengers, **5 knockout tournaments** (from the Port Solis Open Cup to the Sunken Crown Championship), company-wide Deck Mastery stat blessings, and an unlockable FF8-style **Card-Mod Forge**.
- **Deep 3D HD-2D Tactical Battles:** **27 battles on 15 handcrafted 3D dioramas** (7 story chapters, 2 optional Bounties, the Mythic Trial of the First Falconer, and 17 repeatable Contracts with veteran terms), **8 playable heroes** (one of them hidden in Port Solis) with a passive trait each, painted ability cut-ins, pure Speed-based CT Turn Order, Enemy Danger Zone (`T`), `1× / 1.5× / 2×` Battle Speed (`F`), 4-way facing (`Flank +15%`, `Backstab +30%`), elevation bonuses, Sanctuary Shrines, Undo Move, and live Art Style Lab (`Hybrid HD-2D`, `Overlord`, `Classic HD-2D`). Rain, gales, falling ash and the eclipse change how a battle is fought.
- **Clear Weapon & Armor Weight Classes:** 7 weapon types, 4 armor classes (`Cloth`, `Leather`, `Mail`, `Plate`), Blacksmith `+1/+2/+3` Upgrade Anvil, hover stat previews, and `Auto-Equip Best`.
- **Music and Voices:** 16 recorded pieces, 438 spoken lines of the heroes and their foes, and town tunes that grow softer in the evening and slower at night. Where a recording cannot be played, a score written for this game steps in, played live with Web Audio: 4 themes in 19 arrangements.

## Running Locally
There is nothing to install and nothing to build. Serve this folder with any static file server, for example the bundled one (Node 22+) or Python's:

```bash
npm start                                          # or: npm start -- 9000
python3 -m http.server 8123 --bind 127.0.0.1
```

Then open **http://127.0.0.1:8123/** in your browser.

- Three.js 0.188 comes from the jsDelivr CDN, so the first start needs an internet connection.
- Opening `index.html` with a double-click does not work: browsers load modules from a server only.
- `npm install` is optional. It puts a copy of Three.js next to the game for your editor and lets the tests check that every Three.js file the game loads exists.

## Tests
```bash
npm test                                 # rules, enemy planner, saves, economy, stories, voyages, content, music
node tools/playtest/run.mjs battles      # plays every fight many times and reports how fair it is; also: triad, economy
npm run test:browser                     # plays every screen and battle in a real browser
npm run test:browser -- title party      # only these scenarios; --list names them all
```

The browser walkthrough uses the Chrome, Edge, or Chromium on your computer, or the one in `BROWSER_BIN`.

How hard the game is, how that was measured and what was changed because of it: [docs/balance.md](docs/balance.md).

## Preview Routes
`?preview=<route>` jumps straight into a scene with a throwaway campaign. It never touches your saves. Example: http://127.0.0.1:8123/?preview=ch3

| Route | Opens |
|---|---|
| `ch2` to `ch7` | Story chapters II to VII |
| `bounty1`, `trial` | The Corsair's Cove bounty and the Trial of the First Falconer |
| `vaan`, `dorian` | The Corsair's Cove bounty with Vaan in the company, and chapter V with Dorian in the party |
| `bond&pair=<hero>+<hero>` | A bond scene; add `&rank=<rank>` |
| `ending` | The ending; add `&credits=1` to begin with the epilogues |
| `cutscene&scene=<scene>` | A painted story scene from `src/data/cutscenes.js` |
| `contract&id=<contract>` | A contract from `src/data/contracts.js`; add `&veteran=1` for veteran terms |
| `story&id=<story>` | A side story from `src/data/stories/`; add `&step=<step>`, `&chosen=<option,option>` and `&hour=<hour>`, or `&step=end` for the town afterward |
| `area&id=<area>` | A walkable area from `src/data/areas.js` |
| `voyage&seed=7&region=1&column=5` | Any place of The Endless Sky; all parameters are explained in `src/voyage/preview.js` |
| `guest_match` | A card match as a voyage opens it; add `&rules=<rule>+<rule>` and `&stars=3` |
| `interior_mina` | Mina's shop from the inside |
| `world_banaue`, `world_solis`, `world_watchtower`, `world_observatory`, `world_mist`, `world_stormwall` | A city, with the party and purse of that point in the story |

## What Is Inside
The title screen counts islands, battles, and cards from the same files.

| Content | Count | File in `src/data/` |
|---|---|---|
| Story chapters / landmark bounties / contracts | 7 / 3 / 17 | `chapters.js`, `contracts.js` |
| Battle maps | 15 | `chapters.js`, `battleMaps.js` |
| Heroes / kinds of enemies (14 of them bosses) | 8 / 32 | `roster.js` |
| Weapons / armors / accessories | 36 / 23 / 18 | `items.js` |
| Cities / shops / quests / achievements | 6 / 11 / 37 / 40 | `worldData.js`, `cityLayouts.js`, `townsfolk.js` |
| Walkable areas beyond the towns | 8 | `areas.js`, `areas/` |
| Triad cards / challengers / tournaments | 55 / 23 / 5 | `triad.js` |
| Side stories | 12 | `stories.js`, `stories/` |
| Rooms | 13 | `interiors.js` |
| The Endless Sky: encounters / keepsakes / winds | 26 / 44 / 8 | `voyage/` |
| Written songs / arrangements | 4 / 19 | `score.js` |
| Spoken lines | 438 | `voiceBarks.js`, `voiceManifest.js` |

## Project Map
```
index.html              page shell, start-up screen, import map for Three.js
styles.css              colors, buttons and everything several screens share
styles/                 one file per area: shell, city, map, stories, cutscene, triad, voyage, battle
assets/                 paintings, portraits, sprite sheets, music and voices
docs/balance.md         how hard the game is and how that was measured
docs/areas/             areas still to be painted, and how a painting becomes a place
src/
  game.js               start-up, screens, battle flow, input, main loop
  state.js              the campaign: saves, party, shops, quests, contracts, card records
  settings.js           sound, speed and motion, kept apart from the saves
  ui.js                 title, battle HUD, story, result windows, Party & Gear, settings
  worldExplorerUI.js    cities, sky map, shops, quests, bounty boards
  cityWalkEngine.js     walking through the painted cities; draws them flat (Canvas 2D) where there is no WebGL 2
  town/                 the living towns: the painting in depth, camera, light, air, walking figures
  storyProgress.js      the side stories: what is open, who stands where because of it, rewards, saves; no graphics
  storyUI.js            plays their scenes and asks their questions
  triadUI.js            Aerie Triad: table, deck, album, forge
  voyageSign.js         The Endless Sky on the sky map; everything else of it is loaded with the first visit (voyageKit.js)
  voyageUI.js, voyageChart.js   The Endless Sky: its pages and its chart
  voyage/               how a voyage is drawn, told and settled; no graphics
  battle/rules.js       the rules, without any graphics; the tests and the enemies use them too
  battle/encounter.js   how a battle starts and what it pays, shared with the playtest lab
  battle/ai.js          the enemy planner
  battle/               battle clock, effects, unit figures, tile highlights, fingers on the battlefield
  stage.js, cameraRig.js, lighting.js, inkPass.js     renderer, camera, light, ink lines
  world.js, world/      builds a diorama from a map
  sprites.js            cuts the illustrated figures out of their sheets
  music.js              the recorded soundtrack, or the written score where it cannot be played
  voice.js              the spoken lines
  sfx.js, surroundings.js      sound effects, and what a place sounds like behind the music
  audio/                instruments, notes and effects, synthesized live
  data/                 all content, from battles and cards to the score
tests/                  npm test; tests/browser/ holds the walkthrough
tools/serve.mjs         the static server behind npm start
tools/cut-town.mjs      optional: cuts a town painting into the layers in assets/towns
tools/playtest/         optional: plays battles, card matches and whole campaigns without a browser, to find unfair or dull spots
tools/cut-moon.mjs      optional: cuts the moon of the town nights out of the painting it was painted on
tools/look-at-town.mjs  optional: takes pictures of a living town, to check changes
tools/measure-voyages.mjs   optional: tells thousands of tales of The Endless Sky without pictures, to see how hard they are
```

## Adding Content
- **Battle map:** draw it in `src/data/battleMaps.js`; the legend is at the top of that file. Choose a look from `src/world/themes.js` and scenery from `src/world/props.js`. `npm test` checks the size, the stairs, and that every tile can be reached.
- **Contract:** add an entry to `CONTRACTS` in `src/data/contracts.js`; the fields are explained at the top. The Bounty Board of its city, veteran terms, records, and result windows pick it up by themselves. Try it with `?preview=contract&id=<contract>`.
- **Living town:** describe how its painting stands in space in a file in `src/data/towns/` and name that file in `src/data/townScenes.js`, which explains the fields and loads it with the first visit. `node tools/cut-town.mjs <city id> --look=<folder> --crop=0,50,25,75` shows part of the painting with a grid to read coordinates from, and without `--crop` cuts it. `npm test` tells when a town has to be cut again. `node tools/look-at-town.mjs <city or area id> <folder> put,30,85 wait,600 shot,a` takes pictures of it in the game.
- **Walkable area:** one file in `src/data/areas/`, its painting and its cut layers. [docs/areas/README.md](docs/areas/README.md) goes through it step by step, `src/data/areas.js` explains the fields, and `?preview=area&id=<area>` opens it.
- **Hours:** in `src/data/townHours.js` stands at which hour a place was painted, how its sky is read, and where the moon hangs. Who is in the streets when is the `hours` of a person, explained in `src/data/routines.js`; what is heard there at which hour stands in `src/data/surroundings.js`. The step `hour,night` of `tools/look-at-town.mjs` shows a place at another hour.
- **Side story:** write it in the file of its city in `src/data/stories/`; the fields are explained in `src/data/stories.js`. `npm test` plays every story with every choice; look at each step with `?preview=story&id=<story>&step=<step>`.
- **The Endless Sky, more to meet:** encounters are in `src/data/voyage/events.js`, keepsakes in `keepsakes.js`, foes with a twist in `twists.js`, and what a card does on the chart in `laidCards.js`; each file explains its fields at the top. What an answer can do is listed in `src/voyage/effects.js`, and what a keepsake does in a battle is written in `src/battle/tale.js`. Look at any of it with `?preview=voyage`, for example `&step=event` or `&keepsakes=<id>,<id>`.
- **The Endless Sky, how hard it is:** the dials are in `src/data/voyage/`: `dials.js`, the levels of all foes in `rosters.js`, the health of the bosses in `bosses.js` (their `level` repeats the `boss` of their region in `FOE_LEVELS`; a test compares them), and what each wind changes in `winds.js`. After turning one, `node tools/measure-voyages.mjs voyages --who=plain,newcomer --winds=0,2,8` says how often a tale is told to its end and where it stops; `keepsakes`, `cards` and `wild` in place of `voyages` try single things and random heaps of them.
- **Triad card:** add it to `TRIAD_CARDS` in `src/data/triad.js` with an element, four ranks (top, right, bottom, left; 10 reads as A), and either the `spriteKey` of a portrait or an `emblem` from `src/triadUI.js`. Then let players win it: from a booster pack, a challenger, a tournament, or as the `card` of a battle. Album, Deck Mastery, and title screen count along.
- **Music track:** put a recording in `assets/music/` and name it in `OST_TRACKS` in `src/music.js`, or write the track in `src/data/score.js`; the notation is explained at the top. A song is a set of bars, a track arranges them for one place. Then call `music.play('<track>')` where its screen opens. A city plays the track `city:<city id>` by itself.
- **Sound effect:** describe its layers in `src/data/sounds.js` and play it with `sfx.<name>()`.
- **Is it still fair?** After a change to a fight, a hero, a card or a reward, run the row of [docs/balance.md](docs/balance.md) that it touches before and after. `whatIf=` tries a number without touching the game, and `tell` tells one battle in words.

Saves store ids. Names, texts, and numbers may change at any time, but the id of a hero, item, card, battle, quest, or place must stay what it is.
