# 發福袋 v3 — Lucky Fortune Slots

**金碧輝煌賭場機台風格 · 真實福袋 · 金色爆burst · 1-3 福袋同時激活 · 98% 回報率**

🎰 **Play:** https://ivanxxxx.github.io/slots/

## v3 changes (luxury overhaul, per user's casino-machine photos)

- **Luxurious casino-floor visuals**: ornate gold frames around every reel column and symbol tile, rich red/gold background with a gold lattice pattern, teal LED under-glow, layered gold machine bezel.
- **Ornate symbol tiles**: each animal symbol now sits in an engraved gold-framed tile with a rich colored background, gold medallion ring and glow (like the jade/gold symbols on a real machine).
- **Realistic fortune-bag icons**: the three bags are now detailed 福袋 — tassels, gathered knot, fabric folds, gold drawstring cord with bead, and a gold 福 medallion.
- **Golden burst animation**: when a bag bursts it turns gold and swells (CSS `bagBurstAnim`: scale 1→1.75 + sepia/gold filter).
- **1-3 bags activate at once**: a burst randomly activates 1 (60%) / 2 (30%) / 3 (10%) fortune bags simultaneously; their bonus games run in sequence via a queue.
- **Richer background music**: louder, warmer pentatonic loop (melody + sub-octave + fifth harmonic).
- **RTP re-tuned to 98%** for the new multi-bag economy (Monte Carlo, 1.5M spins, verified 98.19%).

## What is it?

A luxury Chinese-themed video slot machine (5 reels × 3 rows, 20 paylines) built around **golden fortune bags that burst at random**. Five animal symbols — with the **giant panda** as the star highest-payer. Signature **coin-drop win sounds**, looping **background music**, and a **distinctive bonus fanfare** that carries across the room.

## v2 changes (per user feedback)

- **Symbols → 5 animals** incl. panda 🐼 (star, highest payer): fish 🐠 / rabbit 🐰 / tiger 🐯 / dragon 🐉 / panda 🐼.
- **Bet amounts → 8 / 18 / 38 / 68 / 88**, each mapped to a lucky-number activation symbol, plus a **翻倍 (×2/×4/×8) double-bet** button.
- **Win SFX → coin-drop cascade** (synthesized metallic clinks that scale with win size).
- **Fortune bags → golden & sparkling**, with **no visible "collect 6" counter** — they **burst at random** (burst probability rises with hidden charge).
- **Number reward symbols kept** (8/18/38/68/88): 6 on screen in one spin instantly detonates the most-charged bag.
- **Background music** (gentle looping pentatonic arpeggio) + **special bonus fanfare** on entering any bonus game.
- **RTP = 98%**, tuned via Monte Carlo simulation (see below).

## The three fortune-bag bonus games

| Bag | Bonus game |
|---|---|
| 🟢 Green | Free spins ×5, wins pay ×2, modest hit-rate boost |
| 🔴 Red | Free spins ×5, number symbols (8/18/38/68/88) pay instantly |
| 🟣 Purple | 紫袋寻宝 pick-me: choose 3 of 6 golden bags for prize multipliers |

## RTP = 98% (Monte Carlo tuned)

`sim-rtp.js` evals the game's actual script, runs 400k spins (including all bonus games + nested bonuses), splits the RTP into K-dependent (payline) and scale-dependent (number/pick) components, solves for `PAYTABLE_K` and `BONUS_SCALE`, writes them into `index.html`, then **re-measures to verify**. Current verified RTP: **98.0%**.

Component breakdown (approx): base payline ~72%, green ~12%, red-pay ~4%, red-number ~4.5%, purple ~5.5%. Bonuses trigger ~1 per 34 spins.

## Tech

Single self-contained HTML file. No dependencies, no build step, no backend, no tracking. PWA with offline service worker. All audio synthesized via WebAudio (zero audio assets). localStorage for balance.

## Verified

- 20/20 logic tests pass (`node test-logic.js`): payline evaluation + exact payouts, no-win detection, bag counting, number counting, grid generation, weighted RNG, activation boost, bag-burst curve, green hit-rate boost, number-burst pity, spin-flow + 60-spin smoke tests.
- RTP simulation verifies 98.0% (`node sim-rtp.js`).
- headless-Chrome screenshot verifies rendering.

## Files

| File | Purpose |
|---|---|
| `index.html` | The entire game (self-contained) |
| `sim-rtp.js` | Monte Carlo RTP tuner + verifier |
| `test-logic.js` | Logic test harness |
| `manifest.webmanifest` / `sw.js` | PWA |
| `icon-*.png` / `og-image.png` | Icons + social image |

## License

MIT