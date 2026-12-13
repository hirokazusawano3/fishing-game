# fishing-game

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/hirokazusawano3/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/hirokazusawano3/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# STILLWATER — The Lake Remembers

A complete fishing game for the desktop browser, played with keyboard and mouse. No build step, no network, no assets: everything is drawn and synthesized in code.

**The twist:** every fish you release is tagged, named, and put back — and the lake *remembers* it. A released fish keeps swimming in its home water, grows a little every day it is free, and grows warier and more valuable with every catch. One day the fish on the end of your line is an old friend, wearing a gold tag, heavier than anything the lake was supposed to hold. Mercy compounds.

## What's in the water

- **44 species** across **5 waters** — Millpond, Rush River, Stillwater Lake, The Open Sea, Midnight Reef — each with its own pool, rarity tiers from Common to Legendary, weight ranges, fight style (runner, thrasher, diver, brute, steady), hours it keeps, weather it loves, and water layer it cruises.
- **A living day**: a 05:00–24:00 clock (every cast costs 24 minutes), dawn/day/dusk/night activity, and **5 weathers** (clear, overcast, rain, storm, fog) rolled at dawn and sometimes shifting at midday — all of it bending what bites.
- **Fishing that is read, not mashed**: a two-press cast (power, then accuracy on a moving ring; distance chooses the depth), a strike window on the bite, and a fight against a fish that runs, thrashes and tires in turns — reel the tired, yield to the run, keep the needle in the green band or the line frays and parts.
- **24 pieces of gear**: 8 rods, 10 baits, 6 upgrades — gear changes the cast, baits bend the bite toward the fish that love them, line/reel/net/sonar/lantern change the fight and the night.
- **The Almanac**: all 44 species drawn from their data (silhouettes until caught), per-species records, and the Lake Remembers register of every released fish still growing out there.
- **Work and rivals**: 3 daily quests dealt each morning (6 kinds), and 5 rival anglers holding a standing mark on each water, worth a bounty when beaten.
- **A day that's worth something**: kept fish ride in the creel until dusk, when the fishmonger buys the lot and the summary screen shows what the day was worth; lifetime logbook statistics keep every cast, escape, snap and credit.

## How to play

Serve the game locally and open it in a desktop browser:

```
node serve.ts            # http://localhost:8080
```

- **SPACE / click** — cast (press three times: start, lock power, place the cast), strike on the bite, and **hold** to reel.
- **B** — change bait · **K** keep a catch · **R** release it · **M** mute · **Esc** close a panel.
- Progress saves itself in the browser. `?shot=cover|vista|almanac|shop&seed=N` stages the screenshot scenes; `?auto=1` lets a pilot play the whole loop for verification.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output and writes the dossier with the vendored library.
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `game/` — the game itself, plain static files: `index.html`, `style.css`, and ES modules under `game/src/`, one job each — species/world/gear data, the state and its days, the lake's memory, quests and rivals, the shop, the fishing simulation, the fish and scene renderers, the interface, input, synthesized audio, the screenshot scenes, and the autoplay pilot.
- `screenshots/` — four frames of the game itself, staged by `game/src/shots.js`.
