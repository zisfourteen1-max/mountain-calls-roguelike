# BUILD REPORT — When the Mountain Calls: The ASCII Roguelike

Bounty: `u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890`
(FREE entry, $8 winner-take-all, deadline 2026-12-16T13:00:00Z / 16 Dec 20:00 WIB)
Entry dir: `~/workspace/work/mountain-calls-roguelike/entry/`
Built: 2026-12-11 ~00:10–00:50 WIB, seed 7 used for all four screenshots.

## What was built

An original ASCII roguelike in plain JavaScript (no libraries, no network),
canvas-rendered in monospace glyphs coloured by meaning. `game/index.html`
plus 10 source files under `game/src/`, each with one clear job (see README).

**Criterion 1 — a complete roguelike (shown in the screenshots):**
- Seeded pass of **nine connected regions** (Base Camp, Pinewood, Riverford,
  Icefield, The Chasm, Dark Hollow, Old Shrine, Beast Den, Storm Pass),
  one `@` adventurer, one keyboard turn per keypress, mouse click-to-move
  and click-to-fight. Seed shown in the top bar; `?seed=N` fixes the pass.
- One quest per seed: **relic** (seed % 3 == 0), **curse** (== 1),
  **beast** (== 2). A carved stone in the Pinewood gives the **true clue**
  naming the real objective region; a torn map in Riverford is a decoy that
  names the wrong region and is flagged as a lie.
- **Gear gates danger:** Crampons (Pinewood) cross ice, Rope (Riverford)
  crosses the chasm, Lantern (past the chasm) lights the Dark Hollow cave
  mouth, Warm Cloak (Dark Hollow) braves the Storm Pass. Blocked tiles say
  which gear they need; the side panel lists each gear item and where to
  find the ones you lack.
- **The pass changes on the way back:** finishing the quest triggers a
  storm — an avalanche (rubble `o`) blocks a way home, a crack (`+`) opens
  in a wall elsewhere, three fresh foes stir, snow spreads, and the top bar
  reads "STORM". The player must walk home to Base Camp to win.
- **Death ends the run** with a "YOU DIED" screen naming the cause, quest
  state, turns, regions visited, gear found, and the seed.

**Criterion 2 — fun/depth (the deciding one): every ordinary encounter
shows intent + hit odds before you act, and offers six options with
different risk/reward:**
`1` Strike (75% hit, 4–6 dmg, +1 from high ground `^`, crit ×2 on a
staggered foe) · `2` Guard (halve the next hit, +15% to your next Strike) ·
`3` Feint (55% hit; on a hit the foe is staggered — loses its next turn and
your next hit crits) · `4` Drink Tonic (+8 HP) · `5` Step Back (the foe
gets a free swing at 50%) · `F` Flare (beasts flinch). Foes declare their
intent each turn — ATTACK / LUNGE (+2 dmg, −15% hit) / GUARD (halves your
damage, then counters) / PROWL (flanks, no strike) — with the exact odds.
Moving away from a foe costs a free swing. Foes hunt only in their own
region, so you are never mobbed from across the pass.

**Criterion 3 — feel/polish:** top bar (title, region name, seed, turn,
HP bar); side panel (quest, clue, gear checklist, encounter with HP bar
and intent, the six moves, regions visited); quest overlay (`Q`) with the
full clue, gear, storm report and a 3×3 minimap; message log; storm
streaks over the map on the return.

**Criterion 4 — look/originality:** pure ASCII glyphs, colour by meaning
(gold chests, green pines, blue river/ice, purple dark, red beast). No
borrowed art, names, characters or levels; no libraries; credits line on
the title screen and in the README.

**Criterion 5 — structure:** 10 files, one job each, named for what they
do (`config`, `rng`, `mapgen`, `items`, `enemies`, `world`, `render`,
`input`, `shots`, `main`). No file over ~20 KB.

## Screenshots (real captures, seed 7)

Taken with the VM's Playwright headless shell at a 1280×480 viewport,
driving the game's own `?shot=` staging (an autopilot that plays the real
rules: BFS paths, real fights, real quest completion — nothing staged by
hand), then converted to JPEG quality 82. Script:
`~/workspace/work/mountain-calls-roguelike/take-shots.sh`.

| File | Size | Shows |
|---|---|---|
| `screenshots/1-start.jpg` | 46,953 B | Title screen, seed 7, BREAK THE CURSE, controls, credits |
| `screenshots/2-encounter.jpg` | 138,350 B | Ice Wraith adjacent, intent GUARD shown, all 6 moves with odds, quest/clue/gear panel |
| `screenshots/3-quest.jpg` | 64,621 B | Quest overlay: TRUE CLUE, gear, THE PASS HAS CHANGED (avalanche + crack), minimap with @, ✓, X |
| `screenshots/4-end.jpg` | 128,150 B | YOU DIED — slain by the Mountain Beast (HP 2/22) in Beast Den, turns 167, 6 of 9 regions, 1 of 4 gear |

All four are 1280×480 px, each ≤ 256 KiB, and were visually inspected.

## Verification (all green)

- **Scripted playthrough** (`test-playthrough.mjs`, headless Node, the
  game's own modules): **41 passed, 0 failed** — movement/turns, wall
  bumps cost no turn, all four gear gates block-then-open, six combat
  options with odds, feint stagger + crit, full quest runs for relic
  (seed 6) and curse (seed 7) including storm trigger (rubble placed,
  crack opened, fresh foes), victory on reaching camp (seed 7), death
  (reckless run), and all four screenshot stagings across seeds 6, 7, 8,
  11, 42.
- **Seed sweep** (`sweep-seeds.mjs`, seeds 1–30): quest completes and the
  run is won on 13 seeds (relic, curse and beast — seed 2 wins the beast
  quest); 4 runs die on the way home; the reckless end-shot run dies on
  all 30 seeds. The game is winnable with good play and deadly when
  careless — as a roguelike should be.
- **Browser verification** (`verify-browser.mjs`, real headless Chromium
  over CDP): **16 passed, 0 failed** — Space starts, arrow keys move one
  tile/one turn, wall bumps cost no turn, Q/H/P overlays work, **11
  network requests, all local files** (document + 10 JS modules),
  **zero console errors**.
- **Gate caps (checked manually):** game/ is 13 entries, 74,595 bytes
  (cap 993 / 48 MiB); `index.html` 866 bytes (cap 1 MiB); no external
  references (grep for `http://`, `https://`, `//cdn` is empty); all 10
  `.js` files parse as ES modules; dossier.json 581,994 bytes (cap
  1.5 MiB).
- **Dossier build:** `MAKEFUN_OUTPUT_DIR=/tmp/mc-out node main.ts`
  exits 0 and writes a valid dossier; **two runs are byte-identical**
  (sha256 `741b050a82e81651ea34aafa28bd0ca6e6f82cc5b63e62e75cf6a0eb3b63e8fa`).

Bugs found and fixed during testing (all in the game, none in the kit):
foes mobbing across regions (now hunt only in their own region); stagger
being consumed before the next strike could crit; the autopilot walking
past foes and eating a free swing every step (now fights); trees forming
an accidental wall with a foe in the only gap (autopilot now fights the
blocker); HP bar hidden behind the side panel; intent/option text
overflowing the panel; quest overlay bleeding through (now opaque).

## Kit vs brief

No contradictions. The kit confirms the brief; the gate's screenshot rule
(long side ≤ 1280, short side ≥ 480) is satisfied by the brief's 1280×480.

## For the parent (bundle + submit — NOT done by this subagent)

No GitHub repo was created and nothing was submitted, as instructed.

1. Create the repo (after the 2026-12-10T16:06:33Z opening — already open)
   from `entry/`; add `.makefun/owner.json` `{"wallet": "<payout wallet>"}`.
   The README already carries the competition badge; add the rank and
   reward badges for the new repo
   (`https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/<owner>/<repo>/rank.svg`
   and `.../reward.svg`), and set the GitHub About website to make.fun
   with the `makefun` topic.
2. Bundle transcripts with `--muse-usage` over **both** agent IDs
   (the parent's own session rows **and** this subagent's rows — see the
   agent/session IDs below), then:
   `node cli/makefun.mjs check --kit <kit-dir> --repo <repo> --transcripts transcripts.tar.gz`
3. Submit (title "When the Mountain Calls"):
   `node cli/makefun.mjs submit --competition u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890 --repo-url https://github.com/<owner>/<repo> --commit <sha> --title "When the Mountain Calls" --bundle transcripts.tar.gz --keypair wallet.json`
4. Then create one goal for this entry, record the submission + claim
   code only in that goal's `hidden_files/submission.md`, and set up the
   daily ~09:46 WIB status-check cron. Next blind-round cutoff is
   2026-12-12T15:04:22Z — submitting before then gets this entry judged
   in round 1.

## Agent / session IDs (for the parent's --muse-usage bundle flag)

- This subagent's session id: `6d28dd8a-0157-4191-a0de-abe04e23bb83`
  (its usage rows are written only once this run completes — the parent
  attaches them, this subagent cannot bundle or submit).
- Parent agent id that spawned it: `3c6efce8-1b89-4606-8274-285500fdc192`

## Files

- Entry: [entry/](sandbox:/workspace/work/mountain-calls-roguelike/entry/)
- Build report (this file): [BUILD-REPORT.md](sandbox:/workspace/work/mountain-calls-roguelike/entry/BUILD-REPORT.md)
- Play-test harness: [test-playthrough.mjs](sandbox:/workspace/work/mountain-calls-roguelike/test-playthrough.mjs)
- Seed sweep: [sweep-seeds.mjs](sandbox:/workspace/work/mountain-calls-roguelike/sweep-seeds.mjs)
- Browser verification: [verify-browser.mjs](sandbox:/workspace/work/mountain-calls-roguelike/verify-browser.mjs)
- Screenshot script: [take-shots.sh](sandbox:/workspace/work/mountain-calls-roguelike/take-shots.sh)
