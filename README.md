# The Clockwork Garden

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/DIGUASHU/makefun-tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/DIGUASHU/makefun-tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A turn-based tactics game in a walled garden that runs on clockwork.
Every dawn the brass gardeners wind themselves up and prune — but the
rust has learned to chew back. Command the Pruner, the Sprinkler,
Bee-Bot and the Sundial across three flowerbeds, and stop the Rust
Queen before she unwinds the Great Gear.

## How it plays

- **Grid tactics, three beds:** the Tulip Rows, the Pond Crossing, and
  the Great Gear, where the Rust Queen waits with her court. Each bed
  ends when one side is pruned to nothing; clear all three to win.
- **Four gardeners, four jobs.** The Pruner (melee, *Shear Arc* hits
  every adjacent foe), the Sprinkler (range 2–3, *Rain Dance* soaks a
  3×3 patch, +2 attack beside a pond), Bee-Bot (flies over ponds and
  hedges, *Honey Mend* heals), and the Sundial (range 2–4, *Noon Beam*
  lances a whole row or column). Abilities run on cooldowns.
- **Terrain is a weapon.** Flowerbeds and hedges grant defence (hedges
  also block ranged shots), sun patches grant +2 attack, gear tiles
  grant +2 move next round, thorns bite whoever ends a move in them,
  and only flyers cross the pond.
- **An enemy that thinks.** Each pest scores every tile it can reach
  against every gardener it could hit — damage, killing blows, the
  counterattack it would eat, the cover it would stand in — and takes
  the best exchange. The Queen hunts your weakest gardener.
- **Honest forecasts.** Hover a foe to see exact damage before you
  commit; defenders counter at half strength. Damage numbers, HP
  bars, a turn-order panel and a garden diary keep every round legible.
- **Mouse and keyboard:** click to move/strike, or `Tab` to cycle
  gardeners, arrows + `Enter` to command, `1` for the ability,
  `Esc` to cancel, `Space` to end the turn.

## Run it

Open `game/index.html` in a desktop browser — plain static files, no
build step, no network, no image assets (the garden is drawn in code).
Or hand the entry in:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with
the kit's `buildDossier`. Run it twice: both runs write the same bytes.

## Layout

- `game/index.html` — the page shell; `game/src/styles.css` — brass and leaf-green.
- `game/src/data.js` — the cast, terrain rules and the three flowerbeds.
- `game/src/engine.js` — movement flood-fill, combat, abilities, foe AI.
- `game/src/render.js` — the canvas garden: tiles, units, highlights, floaters.
- `game/src/main.js` — input, side panel, phase flow, overlays.
- `game/src/shots.js` — deterministic screenshot staging (`?shot=1..4`).
- `screenshots/` — four real renders of the game; the first is the cover.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

---

Built for [make.fun](https://make.fun/?referral_code=21sna9td) — referral_code `21sna9td`.
