# 發袋 FU DAI v5 — Lucky Fortune Slots

**熊貓機台風格 · 三色福袋 · 累積現金奖金 · 集字母拼詞 · 鎖格集數字 · 百搭符號 · 4×5 棋盤 · 98% 回報率**

🎰 **Play:** https://ivanxxxx.github.io/slots/

## v5 changes (per user feedback, 2026-12-31)

- **余额／积分 economy**: the wallet is denominated in **元** (currency) and the game runs on **游戏积分**, where **1 元 = 10 积分**. Every payout, bet and jackpot is shown in **积分**; the balance shows both (e.g. `1,000 元` / `10,000 积分`). Each session starts with **1,000 元 = 10,000 积分**.
- **4×5 grid, 40 paylines**: the reel matrix grew from 5×3 (20 lines) to **5 reels × 4 rows (40 paylines)** — more cells and more ways to win.
- **New fortune-bag artwork**: the three bags are now the user-supplied fortune-bag illustration (gold ingots, coins and a 福 medallion), recoloured **green / red / purple**. The background was removed and the red body hue-shifted while preserving the gold.
- **Coins charge the bags**: gold coins now orbit each bag and **grow from few to many as it charges**, with a pulsing glow at high charge — a clear "about to burst" tell.
- **Wild symbol (百搭)**: a new golden-star wild substitutes for any animal symbol. When the **green bag** bursts, its free spins **inject a large number of wilds** — the reels are seeded so ~**108 wilds** fly by and appear at random (the notice tells the player this).
- **Bigger, persistent burst notice**: the bag-burst notification is now a large front-most panel that **stays until the player clicks spin** (the spin button becomes "开始X袋"), instead of a small banner that vanished after ~2s.
- **Background music removed** (per user request); the bonus fanfare is now standalone.
- **New reel-spin sound**: the old 80Hz sawtooth drone (described as "a bird fluttering") was replaced with a smooth mechanical **whir** (band-pass filtered noise with a downward sweep).
- **RTP re-tuned to ~98%** for the 4×5 / 40-line / wild economy (Monte Carlo, 1.5M spins).

## v4 recap (FU DAI cabinet style)

Panda topper + red/gold cabinet; three progressive cash jackpots **MINI (300) / MINOR (2,000) / MAJOR (10,000)** fed by the three bags; red-bag letter-collection word game; purple lock-and-respin number hold (数字即派彩); 1-3 bags burst at once; counting-up total reveal.

## What is it?

A luxury Chinese-themed video slot machine (**5 reels × 4 rows, 40 paylines**) built around **fortune bags that burst at random** and feed **progressive cash jackpots**. Five animal symbols — with the **giant panda** as the star highest-payer — plus a **wild (百搭)** that substitutes for any animal. Signature **coin-drop win sounds** and a **distinctive bonus fanfare**.

## The three fortune-bag bonus games

| Bag | Jackpot | Bonus game |
|---|---|---|
| 🟢 Green | MINI (300 floor) | Free spins ×5, wins pay ×2, **injects lots of wilds (~108 on the reels)** |
| 🟣 Purple | MINOR (2,000 floor) | Lock-and-respin: numbers lock + reset misses; end after 3 misses; locked cells pay cumulatively; full screen = ×2 |
| 🔴 Red | MAJOR (10,000 floor) | Free spins ×10: collect letters to spell MINI/MINOR/MAJOR; each word pays its jackpot |

All amounts are in **积分** (1 元 = 10 积分).

## Economy: 元 vs 积分

- **余额 (balance)** is displayed in **元** — every session starts at **1,000 元**.
- **游戏积分 (game points)**: **1 元 = 10 积分**. All **payouts, bets and jackpots** are denominated in **积分** (a session starts with **10,000 积分**).
- The wallet shows both units side by side so the 1:10 relationship is always visible.

## RTP ≈ 98% (Monte Carlo tuned)

`sim-rtp.js` evals the game's actual script, runs 1.5M spins (including all bonus games, jackpot accumulation, letter collection, lock-and-respin and the green wild injection), and solves for `PAYTABLE_K`. **`BONUS_SCALE` is pinned to 1.0** so the purple payout equals the locked numbers' face-value sum (数字即派彩). The green wild-injection rate (`WILD_INJECT_RATE = 0.12`) was tuned so the green game stays exciting without dominating the RTP. Current verified RTP at bet 88: **97.25%**.

Component breakdown at bet 88 (approx): base payline ~30%, **green ~32%**, red line-wins ~7%, red jackpots ~12%, purple ~15%. Bonuses trigger ~1 per 17 spins.

**Note on bet size:** the jackpot floors (300/2,000/10,000) and the purple face-value payouts are fixed 积分 amounts that do **not** scale with the bet. So the effective RTP is higher at low bets and ≈98% at bet 88. This is inherent to fixed-floor jackpots + face-value purple payouts; raise the bet for the tuned 98% figure.

## Testing

1. **`node test-logic.js`** — 38 logic tests (payline + wild evaluation, grid generation, RNG, burst curve, letter game, purple lock-and-respin, jackpots, `selectBurstBags`).
2. **`node test-burst.js`** — 16 burst-logic tests (burst-count distribution, bag selection, charge curve, pity, live burst frequencies).
3. **`node sim-rtp.js`** — RTP tuner + verifier (`SIM_NOWRITE=1` to measure only; `SIM_WILD=<rate>` to override the wild-injection rate; `SIM_BET` / `SIM_N` to set bet / spin count).
4. **`?debug=1`** — on-screen panel to manually detonate 🟢/🔴/🟣/all bags.
5. **`?burst=<green|red|purple|all>`** — auto-triggers the chosen bag game on load (auto-clicks spin after ~2s so screenshots capture both the notice and the game).
6. **`?charge=<green:N,purple:N,red:N>`** — sets bag charge on load (visual test for the coin overlay).

## Tech

Single self-contained HTML file (the three bag images are embedded as base64 WebP data URIs). No dependencies, no build step, no backend, no tracking. PWA with offline service worker. All audio synthesized via WebAudio (zero audio assets).

## Verified

- 38/38 logic tests pass (`node test-logic.js`).
- 16/16 burst-logic tests pass (`node test-burst.js`).
- RTP simulation verifies ~98% (`node sim-rtp.js`, 1.5M spins).
- headless-Chrome screenshots verify the 4×5 main view, the persistent burst notice, the green wild-injection game, and the coin charge overlay.

## Files

| File | Purpose |
|---|---|
| `index.html` | The entire game (self-contained, bag images embedded) |
| `assets/process_bag.py` | Bag-image pipeline: background removal + green/red/purple recolor |
| `assets/bag_*.webp` | Recoloured fortune-bag images (embedded into index.html) |
| `sim-rtp.js` | Monte Carlo RTP tuner + verifier |
| `test-logic.js` | Logic test harness (38 tests) |
| `test-burst.js` | Bag-burst logic test harness (16 tests) |
| `manifest.webmanifest` / `sw.js` | PWA |
| `icon-*.png` / `og-image.png` | Icons + social image |

## License

MIT