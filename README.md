# When the Mountain Calls — The ASCII Roguelike

[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/zisfourteen1-max/mountain-calls-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/zisfourteen1-max/mountain-calls-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original browser ASCII roguelike, drawn in monospace glyphs and coloured
by meaning. One `@` adventurer crosses a seeded mountain pass of nine
connected regions, one keyboard turn at a time. Each seed sets one quest —
recover the Sunstone Relic, ring the Shrine Bell to break a curse, or drive
out the Mountain Beast. A carved stone tells the truth about where to go; a
torn map lies. The gear you find opens the way: Crampons cross the ice, Rope
crosses the chasm, a Lantern lights the dark cave, a Warm Cloak braves the
Storm Pass. Finish the quest and the pass changes behind you — a storm rolls
in, an avalanche blocks a way home, a crack opens elsewhere, and fresh foes
stir. Death ends the run and shows the outcome.

## How to play

Serve `game/` with any static server and open `game/index.html` in a desktop
browser. No network requests, no build step.

```
node serve.ts   # then open http://localhost:8080
```

- **Move:** arrows or WASD — one tile, one turn. Walking into a foe strikes it.
- **Fight (when a foe is in reach):** `1` Strike (75% to hit) · `2` Guard
  (halve the next hit, +15% to your next Strike) · `3` Feint (55% to hit —
  on a hit the foe is staggered, loses a turn, and your next hit crits) ·
  `4` Drink Tonic (+8 HP) · `5` Step Back (the foe swings free at 50%) ·
  `F` Flare (the foe flinches away).
- Every foe shows its intent and hit odds **before** you act, and the
  options change the outcome: guard against a lunge, feint a tough foe,
  step back when you are hurt, flare the Beast.
- High ground (`^`) adds +1 damage. Foes hunt only in their own region —
  you are never mobbed from across the pass.
- `Q` quest, clue, gear and the pass map · `H` help · `P` pause ·
  `R` run the same seed again · `N` a new seed. Click an adjacent tile to
  move (or strike); click a combat option to use it.
- `?seed=N` fixes the pass. `?shot=start|encounter|quest|end&seed=N` stages
  a screenshot scene from the real rules (see `shots.json`).

## Structure

```
game/
  index.html        the page: one canvas, no external references
  src/
    config.js       tuning, palette, glyphs, the nine regions
    rng.js          seeded random (mulberry32) — one seed, one pass
    mapgen.js       the seeded pass: regions, terrain, chests, clues, foes
    items.js        gear and consumables: what each one opens
    enemies.js      foe stats, intents, and intent choice
    world.js        the rules: turns, combat, gear gating, quest, storm return
    render.js       canvas ASCII drawing: map, HUD, panels, overlays
    input.js        keyboard and pointer input, one action per turn
    shots.js        screenshot staging: an autopilot that plays the real rules
    main.js         boot, screens, the game loop, ?shot= staging
```

## Credits

Original work, written for the make.fun bounty "When the Mountain Calls:
The ASCII Roguelike". No borrowed art, names, characters or levels; no
libraries. The dossier is written by the kit's vendored `makefun-game.ts`.

## License

MIT — see LICENSE.
