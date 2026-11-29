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
