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
