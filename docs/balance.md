# Balance

How hard the game is, measured by letting simulated players play it, and what was changed because of it.

## Before and after

Battles won out of 100. Each number comes from 24 simulated campaigns (48 for the beginner) and is good to about ±12 where it lies between 5 and 95, and to about ±5 near 0 and 100.

| player | | I | II | III | IV | V | VI | VII |
|---|---|---|---|---|---|---|---|---|
| Follows the story only, plays with care | before | 100 | 100 | 100 | 99 | **74** | 100 | 97 |
| | after | 100 | 100 | 100 | 100 | **97** | 100 | 100 |
| Follows the story only, just attacks | before | 100 | 99 | 100 | **80** | **38** | 91 | 98 |
| | after | 99 | 90 | 100 | **57** | **61** | 94 | 100 |
| Beginner, mostly basic attacks, *Story* mode | before | 96 | 91 | 98 | **51** | **49** | **59** | **57** |
| | after | 100 | 99 | 100 | **99** | **99** | **99** | **99** |
| Beginner, mostly basic attacks, *Tactical* mode | before | 66 | 65 | 78 | 12 | 13 | 28 | 17 |
| | after | 59 | **74** | 76 | 15 | 27 | 22 | 15 |

The beginner's gain in Chapter II does not come from the changes below: with them alone it was 58. It came with the eight areas, whose secrets pay whoever finds some of them early. Part of it is luck: with secrets that pay nothing the same series give 65.

A company that also takes side fights, forges and collects cards wins every chapter, before and after. For it, other things changed:

| well-prepared company | | I | II | III | IV | V | VI | VII |
|---|---|---|---|---|---|---|---|---|
| Boss falls before he has done anything, of 100 | before | 17 | 61 | 91 | 60 | 97 | 81 | 99 |
| | after | 9 | 9 | 9 | 0 | 0 | 0 | 0 |
| *Veteran* mode: rounds until it is won | before | 3.1 | 2.9 | 2.3 | 3.3 | 2.1 | 2.2 | 2.1 |
| | after | 3.2 | 4.5 | 3.7 | 4.4 | 4.4 | 3.1 | 3.1 |

The first of these depends much on the campaigns that happen to be played: for Chapter III single series gave anything from 3 to 40.

Not everything got easier. Bosses now reach their later phases with a turn in hand, so whoever only attacks loses Chapter IV more often. In Tactical mode a beginner still loses most battles from Chapter IV on, about as often as before.

## What was changed

- **Bosses.** A blow stops where the next phase of a boss begins, and the boss acts next. A hero who gives a company-wide Valor order and then strikes still gets two blows in before that.
- **Chapter V** needs Chapter IV, its foes are one level lower, and three of them hold their post until somebody comes near. **Chapter IV:** foes one level lower. **Chapters VI and VII:** two levels lower; without that the new boss rule left a beginner 7 and 3 wins of 100.
- **Story mode:** foes have 40% less HP and deal 45% less damage (it was 12% and 20%). A lost battle now says that this mode exists.
- **Veteran mode,** from Chapter II on: 120% more HP, 50% more damage, +4 speed (it was 20%, 18% and none).
- **The Watchtower,** and with it Chapter II, opens after a card match against Astrid or Dorian, won or lost. The starter deck beats Astrid in 1 to 3 matches of 100.
- **Low tide** lasts two cards instead of three. With the strongest hand a casual player beats Ysolde in about 5 matches of 10; it was 2 to 3.
- **Kaelen’s first card table** in Banaue has a lighter hand. With the five starter cards a casual player wins 29 matches of 100 and draws 37; it was 13 and 27. Whoever has beaten him meets Bayani with a better hand, and wins there 41 of 100 instead of 32. (`triad`, `journeys=40 games=400`, seeds 3, 4 and 5; give or take 3.)
- **A tip** names the skill a hero has MP for after two basic attacks in a row.

## The lab

`tools/playtest/` plays the real rules without a browser: the battle rules, the enemy planner, the card tables and the campaign are the game's own code. The browser scenario `playtestLab` checks that a battle goes the same way in the lab and in the page.

```bash
node tools/playtest/run.mjs battles      # every fight, by players of different skill
node tools/playtest/run.mjs triad        # every card table, by deck and skill
node tools/playtest/run.mjs economy      # gold, levels and defeats over a campaign
```

All options stand at the top of `run.mjs`. The rows above come from these, each with `seed=2` and `seed=3`, averaged:

```bash
node tools/playtest/run.mjs battles fights=story from=story,normal players=aggressive,careful games=96 journeys=12 seed=2
node tools/playtest/run.mjs battles fights=story from=novice players=beginner games=192 journeys=24 seed=2
node tools/playtest/run.mjs battles fights=story from=novice players=beginner games=96 journeys=24 difficulty=story seed=2
node tools/playtest/run.mjs battles fights=story from=normal players=aggressive,careful games=96 journeys=12 difficulty=veteran seed=2
```

After a change, run the row it touches with two seeds before and after. Believe a difference only when it is larger than both margins (`winMargin` in the JSON) together, or when both seeds show it. `whatIf=` tries a change without touching the game, but does not reach the helpers a boss calls.

The lab cannot say whether something is fun. Its players are stereotypes: no real person has been measured against them, and none of them learns from a defeat or reads the tips.
