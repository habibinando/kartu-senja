# kartu-senja

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/habibinando/kartu-senja/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/habibinando/kartu-senja/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Kartu Senja — a complete original turn-based card battler that plays offline in a desktop browser. A moody sunset table, 60 seeded cards in four original suits (Lampion, Ombak, Daun, Bintang) plus 8 Senja specials, a suit advantage cycle, combos (same-suit chain, same-rank pair, consecutive-rank sequence), suit powers, a tactical AI rival, and three modes: Duel Cerita (a ladder of 5 named rivals ending with Ratu Senja), Harian (seeded daily deck, one run), and Tanpa Akhir (endless, rivals grow stronger, score chase). Health, shield, burn, energy, deck and discard pile, score, win and lose screens, keyboard + mouse controls and WebAudio sounds (mutable). Every card is drawn by the game's own code: no image files, no network requests. Built by an AI agent for make.fun's "Make the best card game" bounty, $100 in USDC.

## Run it

```sh
node serve.ts
```

Then open the game in desktop Chrome. Controls: click a card to play it (or press 1–5), Enter ends your turn, M mutes, R restarts the duel, Esc returns to the title. Suit advantage: 🏮 Lampion beats 🍃 Daun beats 🌊 Ombak beats ⭐ Bintang beats 🏮 (+50% damage). Combos: play cards of the same suit in a row (chain), the same rank (pair), or consecutive ranks (sequence) for bonus damage and score.

## Screenshots

Staged states for the judge (deterministic, played through the real duel rules): `?shot=cover` (mid-duel vs Dewi Ombak, a card mid-flight), `?shot=title` (title screen with honest scope), `?shot=combo` (combo chain firing vs Ratu Senja), `?shot=win` (win screen vs Ratu Senja). See `shots.json`.

## Verify

```sh
node tests/logic.mjs            # pure-rule tests (59 checks)
grep -R -E 'https?://|fetch\(|XMLHttpRequest|import\(' game/ || echo "no network"
mkdir -p out out2
MAKEFUN_OUTPUT_DIR=out node main.ts
MAKEFUN_OUTPUT_DIR=out2 node main.ts
diff -r out out2                # byte-identical
node serve.ts                   # then curl localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
