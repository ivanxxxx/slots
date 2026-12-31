# 發袋 FU DAI v4 — Lucky Fortune Slots

**熊貓機台風格 · 三色福袋 · 累積現金奖金 · 集字母拼詞 · 鎖格集數字 · 98% 回報率**

🎰 **Play:** https://ivanxxxx.github.io/slots/

## v4 changes (FU DAI cabinet style, per user's slot-machine photo)

- **FU DAI panda topper + red/gold cabinet**: the machine now mirrors the reference photo — a panda "FU DAI" marquee on top, deep-red lacquer cabinet with gold trim.
- **Three progressive cash jackpots** on a display row: **MINI (floor $300) / MINOR (floor $2,000) / MAJOR (floor $10,000)**. They grow with every paid spin and are won by the red-bag letter game.
- **Fortune bags moved above the reels** (green=MINI, purple=MINOR, red=MAJOR), each labelled with the jackpot it feeds, matching the photo's layout.
- **Red bag → letter-collection word game**: 10 free spins; colored letters (M/I/N/O/R/A/J) appear on the reels. Collect the distinct letters to spell **MINI / MINOR / MAJOR** — each completed word pays that jackpot (which then resets to its floor) and is repeatable. A live HUD shows each word's letters lighting up from a grey mask.
- **Green bag → boosted free spins**: 5 free spins with wins paying ×2 and a raised full-screen hit rate.
- **Purple bag → lock-and-respin number hold (数字即派彩)**: number symbols that land lock in place and reset the miss counter; the game ends after 3 consecutive misses (or a full screen). **Each locked cell pays its face value** — lock 8+8+8+68 and you win 92 — accumulated across all locked cells; a full screen of numbers pays ×2.
- **1-3 bags still burst at once**, wins across all bag games accumulate, and a **counting-up total** (from 0, with rousing music) is revealed when every bag game finishes.
- **RTP re-tuned to 98%** for the new jackpot/letter/lock economy (Monte Carlo, 1.5M spins).

## What is it?

A luxury Chinese-themed video slot machine (5 reels × 3 rows, 20 paylines) built around **fortune bags that burst at random** and feed **progressive cash jackpots**. Five animal symbols — with the **giant panda** as the star highest-payer. Signature **coin-drop win sounds**, looping **background music**, and a **distinctive bonus fanfare** that carries across the room.

## The three fortune-bag bonus games

| Bag | Jackpot | Bonus game |
|---|---|---|
| 🟢 Green | MINI ($300 floor) | Free spins ×5, wins pay ×2, raised hit rate |
| 🟣 Purple | MINOR ($2,000 floor) | Lock-and-respin: numbers lock + reset misses; end after 3 misses; locked cells pay cumulatively; full screen = ×2 |
| 🔴 Red | MAJOR ($10,000 floor) | Free spins ×10: collect letters to spell MINI/MINOR/MAJOR; each word pays its jackpot |

## RTP = 98% (Monte Carlo tuned)

`sim-rtp.js` evals the game's actual script, runs 1.5M spins (including all bonus games, jackpot accumulation, letter collection and lock-and-respin), and solves for `PAYTABLE_K`. **`BONUS_SCALE` is pinned to 1.0** so the purple payout equals the locked numbers' face-value sum (数字即派彩 — what you see is what you win). Current verified RTP at bet 88: **97.8%**.

Component breakdown at bet 88 (approx): base payline ~51%, green ~19%, red line-wins ~9%, red jackpots ~11%, purple ~8%. Bonuses trigger ~1 per 20 spins.

**Note on bet size:** the jackpot floors ($300/$2,000/$10,000) and the purple face-value payouts are fixed cash amounts that do **not** scale with the bet. So the effective RTP is higher at low bets (≈237% at bet 8, because e.g. the $10,000 MAJOR floor is 1,250× the bet) and ≈98% at bet 88. This is inherent to fixed-floor jackpots + face-value purple payouts; raise the bet for the tuned 98% figure.

## Testing the bag-burst logic (单独测试爆福袋逻辑)

Three ways to test, from pure-logic to interactive:

1. **`node test-burst.js`** — dedicated burst-logic harness (no browser). Verifies the 60/30/10 burst-count distribution, `selectBurstBags` (always includes the primary bag, correct unique count), the `bagBurstChance` charge curve, the bag pity (forced bag at 18 spins) and number-burst pity, live per-color burst frequencies over 200k spins, and the charge-accumulation effect.
2. **`?debug=1`** — adds an on-screen panel with buttons to manually detonate 🟢/🔴/🟣/all bags at any time.
3. **`?burst=<green|red|purple|all>`** — auto-triggers the chosen bag game on load (handy for screenshots / quick visual checks of each bonus game's HUD).

## Tech

Single self-contained HTML file. No dependencies, no build step, no backend, no tracking. PWA with offline service worker. All audio synthesized via WebAudio (zero audio assets).

## Verified

- 38/38 logic tests pass (`node test-logic.js`): payline evaluation + exact payouts, bag/number counting, grid generation, weighted RNG, activation boost, burst curve, green hit-rate boost, letter encode/decode + word completion paying jackpots, purple lock-and-respin (lock/reset/3-miss/full-screen ×2), jackpot accumulation, burst-count distribution, `selectBurstBags`.
- 16/16 burst-logic tests pass (`node test-burst.js`).
- RTP simulation verifies ~98% (`node sim-rtp.js`).
- headless-Chrome screenshots verify the main view, debug panel, and the red/purple bonus HUDs.

## Files

| File | Purpose |
|---|---|
| `index.html` | The entire game (self-contained) |
| `sim-rtp.js` | Monte Carlo RTP tuner + verifier |
| `test-logic.js` | Logic test harness (38 tests) |
| `test-burst.js` | Bag-burst logic test harness (16 tests) |
| `manifest.webmanifest` / `sw.js` | PWA |
| `icon-*.png` / `og-image.png` | Icons + social image |

## License

MIT