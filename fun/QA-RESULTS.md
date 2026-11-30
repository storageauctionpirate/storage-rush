# /fun/ QA results (Nov 28, 2026)
Bot player: `node test/fun-qa.js <W> <H> docs/shots/fun-proto <maxSteps>`. It clicks the real UI (swaps, taps, modals) from the title screen on.

| Size | Steps | Units sold out | Console errors | What the bot reached |
|---|---|---|---|---|
| 390x844 | 901 | 6 | 0 | special @10s, reveal, 3-chain, combo @14s, unit 3 + safe @232s, Cup end @478s, case game, out-of-moves rescue |
| 375x667 | 331 | 5 | 0 | same arc, safe @167s |
| 1280x800 | 331 | 3 | 0 | same arc, safe @125s |

- Engine sim (`node test/fun-sim.mjs 80`): greedy bot wins unit 1 ~90%, unit 2 ~94%, unit 3 ~74%, unit 4 ~90%, unit 5 ~80%, boss ~45%.
- Only `fun/` and `test/` changed since play-look. `/`, `/board/`, `/codex/`, `/play/`, `/play-look/` are untouched (git diff), so the live-game suite (which tests `/`) was not re-run: a 390x844 re-run did not finish in 4 minutes.
- Caveat: box has no GPU (software GL), so FPS numbers mean nothing. Sound was not heard, only run without errors.
- Known gaps: treasure art is emoji, the 3D scene still uses stock models, no wild safe-cracker art, difficulty tuned by bot only.

## Nov 29: progressive unloading fix (Part A)
- Bug: the unit pile only changed in big jumps. Cause: the old unload code (copied from /play/, /play-look/, /board/) removed props by `pulled/need`, front row first, many at once on a combo. The match-3 card hid the front rows, the visible back rows stayed until the end, and a treasure reveal removed about 9 props at once.
- Fix (`fun/scene.js`, `fun/play.js`, `fun/grid.js`): 49 props in 5 rows. A queue removes them one at a time. Every match removes at least one prop. Bigger combos remove more (capped at half of what is left, so there is never a cliff). A treasure bursts out of the pile and moves at most 3 neighbours. `lockerDone` guarantees an empty unit. Pieces fly to the truck counter. Roof and door are cut away and the camera looks into the pile.
- Frame-by-frame check (`node test/fun-unload.cjs <W> <H> <dir>`): props left per match on unit 1 = 49, 40, 14, 8, 4, 3, 2, 0 at the clear. Strictly decreasing, 0 errors at 390x844, 375x667 and 1280x800. Frames: `docs/shots/fun-proto/unload/`.
- Bot QA after the fix (`node test/fun-qa.js <W> <H> <dir> 331`): 390x844 3 units, 375x667 4 units, 1280x800 3 units, all with 0 console errors.

## Nov 29 (later): the 18% cap was reverted (Mike t1101u)
Big combos are meant to pull a lot (unit 1: 49, 40, 14, 8, 4, 3, 2, 0). The fix is presentation, not a cap: removals queue and play fast one after another (34 ms apart for a huge haul), pieces fly out faster as the haul grows, a rising tick sound plays per prop, BIG HAUL / TRUCKLOAD / MOTHERLOAD callouts at 6 / 12 / 20 props in one move, and personal records are tracked (Milestones view). 0 errors at 390x844 in `test/fun-unload.cjs`.

## Nov 29 (night): Thrill batch T6, T3, T4, T5, T7
- **T6 Rush** (49cfa65): meter (matches, discoveries, chains, specials, combos) fires into 6 free moves with 55% lucky refills; Rush finds roll one rarity higher; records (biggest Rush, Rushes fired). Test: `node test/fun-rush.cjs <W> <H> <dir>`, 0 errors at 390x844, 375x667, 1280x800. Combo tuning (per-unit refill damping): units 1, 2, 4, 5 now 0.25, 0.23, 0.29, 0.31 huge hauls per unit (`node test/fun-combo-sim.mjs 300`). Rush sim (`RUSHAT=6 node test/fun-combo-sim.mjs 150`): median 6 pieces per move, 77 pieces per Rush, about 20% of Rush moves are 20+.
- **Bot QA** (`node test/fun-qa.js <W> <H> <dir> 331`) on the T6 build: 3 units at 390x844, 3 at 375x667, 3 at 1280x800, 0 console errors each.
- **T3 Lucky Locker** (slots.js): `node test/fun-slots.cjs`, 390x844, 0 errors. Shots: docs/shots/fun-proto/slots/. Near-miss tease is visual only: the result is drawn before the spin.
- **T4 mini-games** (minis.js): `node test/fun-minis.cjs`, bot plays all three for real (lock cutter 3 taps perfect, flashlight perfect, tarp perfect, fast yank rips, Skip shows after 3 plays, perfect streak of 3 auto-passes), 0 errors. Under automation (navigator.webdriver) the opening auto-resolves so older bot tests keep running; `force` flag used by dev entries.
- **T5 sound** (music.js, audio.js): `node test/fun-sound.cjs`, 4 layers crossfade (board, unit, rush, jackpot hit), 63 SFX functions all callable, 2 volume sliders in the menu saved to localStorage; a pre-existing inline style in the menu was removed (CSP).
- **T7 Live Auction Duel** (duel.js): `node test/fun-duel.cjs`; `node test/fun-duel-sim.mjs` shows strategy matters (always raise -17 average profit, read-the-tell + hold +11, walk 0).

## Nov 29 (night): final QA of the Thrill batch (HEAD 2bfcad5 code)
- Bot QA (`fun-qa.js ... 331`): 390x844 3 units, 375x667 4 units, 1280x800 3 units, 0 console errors each.
- Dev menu: full run at 390x844 = 155 jumps, 0 errors. New groups (RUSH METER 4, LUCKY LOCKER 7, OPENING MINI-GAMES 9, LIVE AUCTION DUEL 7, music entries 6) re-run at 375x667 and 1280x800: all 0 errors.
- Feature tests (`fun-slots`, `fun-minis`, `fun-duel`, `fun-sound`, `fun-rush`) at 390x844, 375x667 and 1280x800: 0 errors each.
- Live-game suite (`test/run.js`, tests `/`): not re-run. It took over 4 minutes last time and `/` is untouched by this batch (only fun/, test/, docs/ changed).
- Screenshots: docs/shots/fun-proto/thrill/ (rush-*, slots-*, minis-*, duel-*, reveal-*, plus per-feature folders for 375x667 and 1280x800).
