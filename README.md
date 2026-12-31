# 發袋 FU DAI v6 — Lucky Fortune Slots

**熊貓機台風格 · 三色福袋 · 四個累積奖金（含隨機 Jackpot）· 集字母拼詞 · 鎖格集數字 · 百搭符號 · 4×5 棋盤 · 98% 核心回報率**

🎰 **Play:** https://ivanxxxx.github.io/slots/

## v6.6 changes (per user feedback, 2026-12-31)

- **紫袋大數字飞经滚轮**：就算锁唔到大數字，大數字（188–8888）都会**时不时飞经滚轮**俾玩家睇到（每个非结果格 4% 注入率，纯视觉、唔影响派彩／锁格）。加权跟真实奖励分布：188–688 较常见，888–8888 稀有。呢样玩家先知道有大数字奖励存在，锁到嗰下先够兴奋。

## v6.5 changes (per user feedback, 2026-12-31)

- **紫袋 888+ 改做随机奖励**：888 / 1888 / 5888 / 6888 / 8888 积分属**随机奖励**（同 Jackpot 一样，**唔计入 98% 核心回報率**），每个紫袋重转 **1% 机会**出现（888 较常见、8888 最稀有）。锁格时会弹「🎲 随机奖励锁格！」提示＋灑金币。
- **188–688 维持普通紫袋奖励**（计入 98%，每个重转 3% 机会）。
- **RTP 取衡大幅改善**：因为 888+ 随机奖励唔计入 98%，`PAYTABLE_K` 由 v6.4 嘅 0.015034 回升到 **0.016792**。对比无大数字嘅 v6.3（K=0.017544），其他派彩（基础线／绿袋／红袋）只系缩细约 **4.3%**（而 v6.4 全部计入时要缩 14.3%）。紫袋核心 RTP 15% → ~18.5%，888+ 随机奖励额外 ~8.4%（排除喙核心外）。

## v6.4 changes (per user feedback, 2026-12-31)

- **紫袋大數字**：紫色鎖格遊戲現在有機會擲出大數字 **188 / 288 / 388 / 688 / 888 / 1888 / 5888 / 6888 / 8888 积分**（每個紫袋重转 3% 機會，細數字較常見、8888 最稀有）。鎖咗就按面值派彩（同其他數字一樣，所見即所得）。大數字只喺紫袋遊戲出現，唔影響基礎遊戲。
- **RTP 取衡**：大數字令紫袋 RTP 由 ~15% 升到 ~26%。因為四個 Jackpot 不計入 98% 核心目標，要保持核心 98%，`PAYTABLE_K` 由 0.017544 下調到 **0.015034（−14.3%）**——即係基礎派彩線／綠袋免費遊戲／紅袋線勝嘅派彩全部縮細約 14%。呢個係「加入大數字」嘅直接代價：紫袋多收嘅，由其他派彩畀返出來。

## v6 changes (per user feedback, 2026-12-31)

- **Jackpot 保底提高＋新增隨機 Jackpot**：MINI **1,500** / MINOR **3,000** / MAJOR **20,000** 积分起，另加一個 **隨機 Jackpot（RANDOM）保底 100,000 积分（＝10,000 元）**——每個付費旋轉都有機會隨機引爆（約 1/360,000），派而家累積額後重置保底。四個 Jackpot 全部可累積。
- **Jackpot 不計入 98% 回報率**（用戶決定）：四個 Jackpot 係纯随机开心派奖；`sim-rtp.js` 現在解 `base+green+red-line+purple = 98%`（核心 RTP），實測核心 **97.70%**。
- **免費遊戲改手動旋轉**：綠袋／紅袋免費旋轉唔再自動連轉——每轉都要玩家撳「免费 ×N」按鈕；紫袋鎖格重转都要玩家撳「🟣 重转」。福袋遊戲總結算（count-up／下一個福袋）都等玩家撳「继 续」先揭示。
- **統一顯示單位，玩家可切換**：右上角單位按鈕（「分」／「元」）一撳切換成個畫面嘅計法——積分模式顯示「10,000 积分」，金額模式顯示「1,000 元」，連投注、Jackpot、派彩、賠率表全部跟住轉。
- **獎勵顯示保持到玩家撳旋轉**：中獎橫幅／BIG WIN／總結算 count-up 唔再自動消失，企喸度等玩家撳旋轉先彈走。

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
| 🟢 Green | MINI (1,500 floor) | Free spins ×5 (manual), wins pay ×2, **injects lots of wilds (~108 on the reels)** |
| 🟣 Purple | MINOR (3,000 floor) | Lock-and-respin (manual respins): numbers lock + reset misses; end after 3 misses; locked cells pay cumulatively; full screen = ×2 |
| 🔴 Red | MAJOR (20,000 floor) | Free spins ×10 (manual): collect letters to spell MINI/MINOR/MAJOR; each word pays its jackpot |

Plus a **RANDOM jackpot (100,000 积分 = 10,000 元 floor)** that can fire on any paid spin.

All amounts are in **积分** (1 元 = 10 积分).

## Economy: 元 vs 积分

- **余额 (balance)** is displayed in **元** — every session starts at **1,000 元**.
- **游戏积分 (game points)**: **1 元 = 10 积分**. All **payouts, bets and jackpots** are denominated in **积分** (a session starts with **10,000 积分**).
- The player can toggle the display unit with the top-right button (「分」／「元」): every number on screen — balance, bets, jackpots, payouts, paytable — switches between 积分 and 元 accordingly. Default is 积分.

## RTP ≈ 98% core (Monte Carlo tuned; jackpots excluded)

`sim-rtp.js` evals the game's actual script, runs 1.5M spins (including all bonus games, jackpot accumulation, letter collection, lock-and-respin and the green wild injection), and solves for `PAYTABLE_K`. **`BONUS_SCALE` is pinned to 1.0** so the purple payout equals the locked numbers' face-value sum (数字即派彩). The green wild-injection rate (`WILD_INJECT_RATE = 0.12`) was tuned so the green game stays exciting without dominating the RTP.

**v6: the four jackpots (MINI/MINOR/MAJOR/RANDOM) are excluded from the 98% target** (user decision — 纯随机开心派奖). The tuner solves `base + green + red-line + purple = 98%` (core RTP). Current verified core RTP at bet 88: **98.09%** (`PAYTABLE_K = 0.016792`, v6.5). The random jackpot (100,000 积分 floor) contributes an analytical ~0.7% on top (trigger chance 1/360,000 × floor + accumulation rate); with the red letter jackpots (~25%) the all-in RTP is ≈124% — the jackpots are deliberate bonus fun on top of the tuned core.

**v6.5: the purple 888+ big numbers are ALSO excluded from the 98% target** (user decision — 随机奖励, 1% per respin). They contribute ~8.4% on top of the core. The 188–688 purple numbers stay in the core (purple core RTP ~18.5%). Because 888+ is excluded, `PAYTABLE_K` recovered from 0.015034 (v6.4) to 0.016792 — only ~4.3% below the no-big-numbers baseline (0.017544), vs the ~14.3% cut v6.4 required.

Component breakdown at bet 88 (approx, v6.5): base payline ~35%, **green ~37%**, red line-wins ~8%, **purple core ~18.5%**; excluded extras: purple 888+ random reward ~8.4%, red jackpots ~25%, random jackpot ~0.7%. Bonuses trigger ~1 per 17 spins.

**Note on bet size:** the jackpot floors (1,500/3,000/20,000/100,000) and the purple face-value payouts are fixed 积分 amounts that do **not** scale with the bet. So the effective RTP is higher at low bets and ≈98% core at bet 88. This is inherent to fixed-floor jackpots + face-value purple payouts; raise the bet for the tuned 98% figure.

## Testing

1. **`node test-logic.js`** — 39 logic tests (payline + wild evaluation, grid generation, RNG, burst curve, letter game, purple lock-and-respin, four-jackpot accumulation incl. random, `selectBurstBags`).
2. **`node test-burst.js`** — 16 burst-logic tests (burst-count distribution, bag selection, charge curve, pity, live burst frequencies).
3. **`node sim-rtp.js`** — RTP tuner + verifier (`SIM_NOWRITE=1` to measure only; `SIM_WILD=<rate>` to override the wild-injection rate; `SIM_BET` / `SIM_N` to set bet / spin count).
4. **`?debug=1`** — on-screen panel to manually detonate 🟢/🔴/🟣/all bags.
5. **`?burst=<green|red|purple|all>`** — auto-triggers the chosen bag game on load (auto-clicks spin after ~2s so screenshots capture both the notice and the game).
6. **`?charge=<green:N,purple:N,red:N>`** — sets bag charge on load (visual test for the coin overlay).

## Tech

Single self-contained HTML file (the three bag images are embedded as base64 WebP data URIs). No dependencies, no build step, no backend, no tracking. PWA with offline service worker. All audio synthesized via WebAudio (zero audio assets).

**Versioning & cache:** the game shows its version in the bottom-left corner (and in the console), e.g. `v6.3` — check it to confirm you're on the latest build. The service worker is **network-first** (online always fetches the newest `index.html`/`sw.js`, offline falls back to cache), so browser/SW cache no longer pins players to an old version.

## Verified

- 39/39 logic tests pass (`node test-logic.js`).
- 16/16 burst-logic tests pass (`node test-burst.js`).
- RTP simulation verifies core ≈98% (`node sim-rtp.js`, 1.5M spins; jackpots excluded per v6).
- headless-Chrome screenshots verify the 4×5 main view with four jackpots (incl. RANDOM), the 积分/元 unit toggle, the persistent burst notice, manual free-spin buttons (免费 ×N / 🟣 重转 / 继 续), and the coin charge overlay.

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