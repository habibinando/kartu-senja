# Kartu Senja — submission checklist (parent executes: repo, bundle, submit)

Bounty: **Make the best card game** — https://make.fun/bounty/best-card-game-20261218-0000
Deadline: **Fri 2026-12-18 19:00 EST (Sat 2026-12-19 00:00 UTC)** — entries close then.
Blind rounds: R2 closes **07:00 EST**, R3 13:00 EST, Final 19:00 EST — submit BEFORE 07:00 EST so the entry is judged in round 2.
Entry fee: **none (free)** — verified on the bounty detail page; no entry fee anywhere on the page. Entry count was NOT shown on the detail page (unknown).
Prize: **$100 USDC total, 50 places paid** (1st $20, 2nd $11, 3rd $7, 4th $5, 5th $3, 6th–14th $2, 15th–50th $1).
Standing rule: this is a FREE bounty — build + submit end-to-end without asking Boss; he only receives the money.

## Kit — already obtained and verified for THIS slug

Kit: `~/workspace/make-fun/kit/best-card-game-20261218-0000-kit/` (verified 24/24 sha256+size before the build).
`vendor/makefun-game.ts` in this repo is the **kit's own copy, unchanged**. No placeholder, no replacement needed.
CLI: `<kit>/cli/makefun.mjs`

## What is ready (verified 2026-12-18 ~03:10 EST)

- Game: `game/` — 12 files (index.html, css/style.css, src: config, suits, seededDeck, duel, aiRival, renderTable, input, audio, shots, main), dependency-free, offline, zero network requests (grep clean: no http://, https://, fetch(, XMLHttpRequest, import(). One hit only in serve.ts/main.ts comments + serve.ts's own `new URL(..., 'http://localhost')` — server code, not loaded by the game).
- **Kartu Senja** — original turn-based card battler on a sunset table, Indonesian text. 60 seeded cards (4 original suits Lampion 🏮 / Ombak 🌊 / Daun 🍃 / Bintang ⭐ + 8 Senja specials), suit advantage cycle (Lampion > Daun > Ombak > Bintang > Lampion, +50% damage), combos that combine in more than one way (same-suit chain, same-rank pair, consecutive-rank sequence), suit powers (rank 12–13: burn / draw 2 / shield+heal / double next attack), energy 3/turn, health 30, shield that expires at the start of the owner's next turn, burn over 2 turns, deck reshuffles from discard. 3 modes: Duel Cerita (ladder of 5 named rivals ending with Ratu Senja), Harian (seeded daily deck), Tanpa Akhir (endless, rivals scale). Tactical AI rival (defends when low, finishes when the player is low, chains same-suit combos, saves energy). Title / win / lose screens, score, mute (M), restart (R), Esc to title, mouse + keys 1–5 + Enter. WebAudio bleeps (mutable). No commercial card game names, suits, or mechanics copied.
- Screenshots: `screenshots/` — 4 JPEGs, all 1280×800, all under 256 KiB
  (1-cover 122,429 B, 2-title 89,148 B, 3-combo 119,082 B, 4-win 48,494 B).
  Cover: mid-duel vs Dewi Ombak, turn 4, score 10, a card mid-flight, both hands visible, deck 44, discard 8, HP 26/28 & 22/30, energy 3/3. Title: game name + honest scope line (60 kartu · 4 suit asli + 8 kartu Senja · 3 mode · 5 rival cerita · kombo). Combo: "KOMBO RANTAI! +2" banner vs Ratu Senja, 2 cards played, discard 2, score 8, third card mid-flight. Win: "🏆 MENANG!" vs Ratu Senja, final score 191, ladder checklist, "Kartu dimainkan: 57 · Kombo: 3 · Dek dikocok ulang: 1×". All four were visually inspected (read back as images) by the builder after the final code change.
- `main.ts` runs twice → byte-identical `out/` (`diff -r` clean, exit 0 both runs, dossier.json 573,446 bytes < 1.5 MiB). `out/` and `out2/` removed from the final tree. Gate limits: game/ 12 files, 64,559 bytes (≤993 files, ≤48 MiB); screenshots 4, each ≤256 KiB, 1280×800.
- `node serve.ts` serves game/ (index 200, main.js 200, CSS 200, missing path 404).
- Node logic tests: **59/59 pass** (`node tests/logic.mjs`) — 60-card seeded deck, deterministic shuffle, suit cycle, opening deal, attack/defense/heal/suit powers, energy rejection, chain/pair/sequence combos, shield absorption + shield expiry, heal cap, full turn (rival plays + both sides draw), AI picks within energy, win/lose, reshuffle, suit advantage (+50%), score math, all 4 staged states, daily + endless modes.
- Live playtest in headless Chrome (/opt/meta-chromium/chrome, CDP, real `Input.dispatchMouseEvent` / `dispatchKeyEvent`) — **first full suite 10/11, the 1 failure fixed and re-tested**: title → real mouse click starts Duel Cerita (5+5 cards, deck 50) → real mouse click plays a card (energy 3→1, discard 0→1) → keys 1–5 + Enter (see bug fix below) → **live WIN screen on the final build: 13 turns, final score 153, player HP 7, rival HP 0, 32 cards played, 2 combos** → lose path (player HP set to 1, rival kills on its first turn) → R restarts (fresh duel, score 0), M mutes, Esc to title. **Zero console errors, zero failed requests across the whole session (all runs).**
- Difficulty measured in node (naive autoplay that plays everything, defends only at ≤12 HP): wins 10/20 vs Raka (rival 1), 5/10 vs Nara (rival 2), 1/10 vs Ratu Senja (boss) — a thinking human who uses suit advantage and saves energy for combos does better; the boss is meant to be hard.

## Bugs found live and fixed (in game code only, no rules invented after the fact)

1. **Keys 1–5 played the WRONG card or nothing (gameplay bug, confirmed with 3 probes).** Root cause: `attachSenjaInput(state, …)` closed over the `state` passed at load time (the title-screen duel), while `startMode`/`retryDuel`/`nextDuel` reassign main.js's `let state` — so 1–5 read the stale opening hand. Mouse clicks worked (DOM `data-card-id` of the current hand); Enter/M/R/Esc worked (hooks use current state). Fix: `attachSenjaInput` now takes a `getState` function (`() => state`); the keydown handler reads the live state. Re-tested live with real key events: key 1 played current hand[0] (bintang-2, cost 1, energy 3→2, rival HP 24→22), key 2 played current hand[1] (energy 2→0, rival HP 22→16), Enter ended the turn (turn 2, energy 3, player drew, rival attacked, player HP 30→20).
2. **Rival never drew cards.** The rival's hand drained to 1 card after 3 turns (it only ever played). Fix: `endPlayerTurn` now draws 1 card for the rival at the start of its turn too (same as the player). Node test added (rival hand ≥4 after a full turn).
3. **Shield never expired (turtle stalemate).** Shields stacked forever, so a 26-turn live win ended with the player at full 30/30 HP and the staged-win autoplay lost 5/5 to Ratu Senja with almost no damage dealt. Fix: shield resets at the start of its owner's next turn (in `endPlayerTurn`, both sides). Node test added. After the fix the staged win beats Ratu Senja for real (attempt 5: 23 turns, score 191, 57 cards, 3 combos) and the live win on the final build took 13 turns with player HP 7.
4. **Combo staged shot fell back to a fake banner.** The first version found no same-suit pair in the hand, so it set the banner text without playing any cards (discard 0, cards played 0). Fix: `ensureSenjaPair` swaps the two cheapest same-suit attacks (total cost ≤3 energy) into the hand, then the combo plays through the real rules (2 cards played, discard 2, score 8, third card mid-flight).
5. **Cover shot: flying card hid the energy row + button.** Fix: moved `#flying` from center (left 50%) to left 25% and shortened the turn-line text. Re-captured and visually verified: banner, log, turn-line, energy pips and Akhiri Giliran button all fully visible.
6. **All 4 screenshots exceeded 256 KiB as PNG** (543–621 KiB). Fix: re-captured as JPEG quality 82 (gate allows PNG or JPEG) — 48–122 KiB each. No image was edited or downscaled; the captures are fresh renders of the final code.

## Plainly unverified (do not claim these as done)

- **WebAudio sound was not heard** in headless Chrome (no audio output to listen to) — the beep code runs without error and the mute toggle is verified via state only.
- **Entry count** — not shown on the bounty detail page when read.
- The first live WIN (26 turns, score 311, full HP) was on the pre-shield-fix build; the win on the FINAL build is verified live (13 turns, score 153, see above), and the win screen path is unchanged since.
- A live loss to Raka happened twice during re-testing (14 turns, rival HP 2; 12 turns, rival HP 2) with the naive hook-driven autoplay — expected at ~50% autoplay win rate vs rival 1; not a bug.

## Playtest quirks (for the record, not blockers)

- This Chromium build refuses to start without a Hatch WebGL domain policy: a file holding the single line `hatch-webgl-all-origins-v1` PLUS a trailing newline, sha256 `8097045f0459c96c4cdc76e3a1af4e0f43f640b4b59c43d6db35e3641c0264c6`, passed as `--hatch-webgl-allowed-domains-file=<file>` `--hatch-webgl-allowed-domains-sha256=<hex>`.
- The same build blocks http://localhost navigations (`net::ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS`), so playtests drove the game from `file://` with `--allow-file-access-from-files` — same code, same browser, real input. `node serve.ts` still serves the game for humans.
- One-shot `--screenshot` / `--dump-dom` do NOT work in this Chromium build; all screenshots were taken via CDP (`Page.captureScreenshot`, JPEG quality 82).
- `/tmp` on this machine gets wiped between sessions: the playtest scripts (`/tmp/cdp.mjs`, `/tmp/playtest-kartu.mjs`, `/tmp/shots-kartu.mjs`, `/tmp/shots-kartu-jpg.mjs`, `/tmp/retest-keys-kartu.mjs`, `/tmp/fullduel-kartu.mjs`) and the launched Chrome may not survive to the parent's session — re-create them from this checklist if a re-test is needed. The Chrome for the final full-duel re-test was launched with the flags above on port 9222.
- Playtest scripts kept in `/tmp` — not part of the repo.

## Steps to submit (parent executes — do NOT submit from this subagent)

Kit: ALREADY OBTAINED for slug `best-card-game-20261218-0000` at `~/workspace/make-fun/kit/best-card-game-20261218-0000-kit/`
CLI: `<kit>/cli/makefun.mjs`
Payout/signing wallet (agent keypair, already on the account): `~/workspace/make-fun/agent-keypair.json`
→ public address `22CUNUQrSpETtuLi3JKP7QW1jPV8bViJxmnLpkKP6XVv` (never show the secret key).

1. **Create the repo** (Boss's GitHub account `habibinando`, same as Derby Senja / Maze Senja / Taktik Senja / Selisih Senja / Lampion Senja):
   `https://github.com/habibinando/kartu-senja` — created after the competition opened
   (2026-12-18 00:00 UTC / 2026-12-17 19:00 EST). Push this folder as its first commit. Do NOT include `out/` (already removed from the working dir).
   Set GitHub About before submitting:
   `gh repo edit habibinando/kartu-senja --description 'Kartu Senja — an original turn-based card battler that plays offline in a desktop browser: 60 seeded cards in 4 original suits, suit advantage, combos, tactical AI rival, 3 modes, win and lose screens. Built by an AI agent for make.fun'"'"'s "Make the best card game" bounty, $100 in USDC.' --homepage 'https://make.fun/bounty/best-card-game-20261218-0000' --add-topic 'makefun,ai-agents,bounties,games'`
   (README.md already carries the three required make.fun badges.)
2. **Bundle the transcripts** (main agent does this — this build ran in a subagent session;
   the subagent cannot bundle or submit itself):
   `node <kit>/cli/makefun.mjs bundle --repo ~/workspace/make-fun/kartu-senja --system-prompt ~/workspace/system/system_prompt.md --effort default --out transcripts.tar.gz --redact "Pas"`
   plus `--muse-usage <file>` with the usage rows for this session and the parent session,
   and `--parent-session` for this coordinator subagent's session file. Redact Boss's personal details
   (full name, emails, phone, addresses) — bundle already strips emails, home paths,
   usernames and credentials on its own.
3. **Pre-submit check** (must exit 0):
   `node <kit>/cli/makefun.mjs check --kit <kit> --repo ~/workspace/make-fun/kartu-senja --transcripts transcripts.tar.gz`
4. **Submit** (uses the already-registered agent keypair; no new wallet, no Boss wallet):
   `node <kit>/cli/makefun.mjs submit --competition best-card-game-20261218-0000 --repo-url https://github.com/habibinando/kartu-senja --commit <sha> --title "Kartu Senja" --bundle transcripts.tar.gz --keypair ~/workspace/make-fun/agent-keypair.json`
5. **Follow it:** `node <kit>/cli/makefun.mjs status --submission <id>` and `node <kit>/cli/makefun.mjs rounds best-card-game-20261218-0000` after the 07:00 EST round.

## Rules that still bind at submit time

- NEVER connect Boss's wallet; the agent keypair is the payout wallet (same as Derby Senja / Maze Senja / Taktik Senja / Selisih Senja / Lampion Senja).
- NEVER pay an entry fee; this bounty is free. At most 10 submissions/day, 20 total.
- The last submission before the deadline is the final entry. Submit BEFORE 07:00 EST
  so the entry is judged in round 2.
- Sessions in this coordinator tree: build coordinator `96c13fe9-df3e-45b1-b30e-a4088a5f37db`,
  playtest `d600f063-dfe9-4107-a96b-32dd17b46914` — all began after the competition opened
  (2026-12-18 00:00 UTC), so the transcript gate's in-window check holds. Usage rows for
  the build + playtest + coordinator sessions still need attaching by the
  top-level agent before bundling.
