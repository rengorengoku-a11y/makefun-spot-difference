# WANDERING SPOTS: every wrong click moves one unfound difference to a new hiding spot. 120 scenes, 1,800 differences, 12 themes, 6 modes, 30 campaign stages

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/rengorengoku-a11y/makefun-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/rengorengoku-a11y/makefun-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

A spot-the-difference game with one physical rule that changes how you play:
**every wrong click relocates one still-unfound difference to a different
object in the twin scene.** You see the shuffle flash — never where it went.
Guessing rearranges the puzzle, so careful looking beats frantic clicking.

## How to play

Two scenes sit side by side: the ORIGINAL and its TWIN. The twin differs in a
handful of places. Click either panel where they differ; found spots ring
green on both panels. Differences can change colour, vanish, gain a twin,
shift place, grow or shrink, flip around, gain stripes, or start glowing.

- Chain finds without a miss to build a **combo multiplier** (+25 per link).
- A wrong click costs 40 points, resets the combo, may cost a life — and
  **makes one unfound difference wander** to a new hiding spot.
- **Hints** pulse a ring around one difference, for −60 points, limited per mode.
- **Keyboard:** arrow keys move the crosshair, Enter/Space marks a spot,
  Tab switches panel, H = hint, Esc = pause. Mouse and touch work too.
- Stars, campaign unlocks and best scores persist in `localStorage`.

## The catalogue (counts are computed, not claimed)

`game/src/catalog.js` generates the whole catalogue deterministically from
per-scene seeds, and `catalogueTotals()` counts it. The banner pills, this
README's title and the tests all read the same numbers:

| Count | Value | How it is built |
|---|---|---|
| Themes | 12 | Harbor, Night Market, Forest, Orbital Station, Bakery, Aquarium, Library, Garden, Terminus, Lantern Festival, Workshop, Beach |
| Scenes | 120 | 12 themes × 10 named scenes each |
| Differences | 1,800 | Every scene carries a pool of 15 differences on 15 distinct props (120 × 15) |
| Props | 6,720 | 56 drawn objects per scene, layered back-to-front with themed backdrops |
| Modes | 6 | See the mode table below |
| Campaign | 30 stages | A road through the catalogue, difficulty ramping Easy → Expert |

A round draws 5 (Easy), 8 (Normal), 10 (Hard) or 12 (Expert) differences
from the scene's pool of 15, seeded — the same seed always rebuilds the
identical round, and wandering is seeded too.

## Modes (each with genuinely different rules)

| Mode | Timer | Lives | Hints | Wandering | Rules |
|---|---|---|---|---|---|
| ★ Campaign | 4:00 | 3 | 3 | on | 30 stages across all 12 themes, stars + unlocks |
| ☀ Daily Seed | 5:00 | 3 | 2 | on | One date-seeded scene per day, same for everyone |
| ∞ Endless Hunt | 3:00 | 3 | 3 | on | Scene after scene, +1 difference per clear, score carries |
| ⚡ Blitz 90 | 1:30 | ∞ | 1 | on | Score attack; clears chain, the clock keeps running |
| ❀ Zen Garden | none | ∞ | ∞ | **off** | No timer, no lives, nothing wanders — just looking |
| ◆ Expert Hunt | 5:00 | 2 | 1 | on | 12 subtle differences, small targets, every miss moves one |

## Requirement → where it is satisfied

| Requirement | Where |
|---|---|
| Twin scenes, click-to-mark, hit detection | `game/src/engine.js` `hitTest`/`click`; panels in `game/src/render.js` |
| Headline mechanic: wrong click relocates an unfound difference | `engine.js` `wanderOne` (found spots never move, no two differences share a prop); shuffle flash in `render.js`; rule stated in banner, how-to and title |
| 120 scenes / 12 themes / 1,800 differences | `game/src/catalog.js` (`THEMES`, `buildScene`, `catalogueTotals`); asserted in `tests/engine.test.mjs` |
| Richly drawn dense scenes | `game/src/scene-art.js`: 54 prop painters, layered backdrops (sea, city, hills, stars, wall, deep), 56 props + sky/ground decor per scene |
| Difference mutation kinds | `catalog.js` `MUTATIONS` (color, missing, extra, moved, resized, flipped, pattern, glow), applied in `scene-art.js` `drawProp` |
| 6 modes with different rules | `engine.js` `MODES`; mode select screen in `game/src/main.js` |
| 30-stage campaign, unlocking, stars | `engine.js` `CAMPAIGN`, `starsFor`; campaign road on the results screen; persisted unlocks |
| Daily/seeded mode, deterministic seeds | `engine.js` `dailySceneIndex`; `game/src/rng.js` mulberry32 — no unseeded randomness in game logic |
| Timer, lives, hints, score/combo | `engine.js` `tick`, `useHint`, scoring in `click`; HUD in `game/index.html` + `main.js` `syncHud` |
| Difficulty levels | `engine.js` `DIFFICULTIES` (count, hit radius, mutation subtlety all scale) |
| Scene gallery / collection | `main.js` `showScenes`: all 120 scenes grouped by 12 themes with per-scene stars and cleared totals |
| Keyboard and mouse | `main.js` pointer handlers + crosshair keyboard controls |
| Pause, win/lose screens | `main.js` `showPause`, `showResults` |
| Sound-free visual feedback | Marker pop, hint pulse, wrong-click cross, wander shuffle flash (`render.js`) |
| Offline, no network, no external assets | Plain files under `game/`; zero URLs in game code; all art is procedural canvas |
| Screenshots of the real game | `?shot=1..4&seed=7` deterministic states in `main.js`, rendered headless at 1280×720 |
| Dossier build, byte-identical reruns | `main.ts` copies `game/` + `screenshots/` to the output dir and writes `dossier.json` via `vendor/makefun-game.ts` `buildDossier` |

## Run it

```sh
# Play (any static server; ES modules need http, not file://)
python3 -m http.server -d game 8000   # then open localhost:8000

# Tests (catalogue totals, wandering rule, scoring, full-clear simulation)
node --test tests/engine.test.mjs

# Entry build (Node 22+): writes game/, screenshots/, dossier.json
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```

## Layout

- `game/index.html`, `game/styles.css` — banner with the wandering rule and
  computed count pills, HUD, twin panels, overlays.
- `game/src/rng.js` — seeded RNG; every random choice flows through it.
- `game/src/catalog.js` — 12 themes, 120 generated scenes, 1,800 pooled
  differences, computed totals.
- `game/src/engine.js` — pure logic (modes, campaign, rounds, hit testing,
  scoring, hints, the wandering rule); no DOM, so Node tests import it.
- `game/src/scene-art.js` — procedural canvas art: backdrops + 54 prop
  painters + mutation rendering.
- `game/src/render.js` — panel rendering: found rings, hint pulse, wrong
  cross, wander flash, keyboard crosshair.
- `game/src/main.js` — screens, input, timer, persistence, screenshot states.
- `tests/engine.test.mjs` — 9 Node tests.
- `main.ts` + `vendor/makefun-game.ts` — deterministic dossier builder.

MIT licensed. Original code and procedural art; no external assets.
