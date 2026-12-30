# 發福袋 — Lucky Fortune Slots

**收集福袋，引爆獎勵。8、18、68、88、888、8888 等你嚟合。**

🎰 **Play:** https://ivanxxxx.github.io/slots/

## What is it?

A luxury Chinese-themed video slot machine built around a **fortune-bag collection** mechanic. Three colored fortune bags (green / red / purple) each unlock a different bonus game. The visuals and synthesized audio are tuned for the "one more spin" feeling.

## Core mechanics

- **5 reels × 3 rows, 20 paylines.** Standard video-slot win evaluation (3/4/5-of-a-kind from the left).
- **Bet → activation symbol.** Each bet tier maps to a lucky-number symbol (10→8, 50→18, 100→68, 500→88, 1000→888). The activation symbol gets a boosted appearance rate and is shown in the UI.
- **Fortune-bag collection.** Fortune-bag symbols can appear on the reels during normal spins. Each one is collected into the matching-colored bag. The bag visually swells and glows as it fills (the "about to burst" illusion). Collect 6 to burst it.
- **Number burst.** If 6+ number symbols (8/18/68/88/888/8888) appear on screen in a single spin, it instantly activates the most-charged fortune bag.

## The three fortune-bag bonus games

| Bag | Bonus game |
|---|---|
| 🟢 Green | **Free spins ×8** with a boosted hit rate — several paylines are seeded with one dominant symbol so multiple lines win at once ("full-screen win" feel), and all wins pay ×2. |
| 🔴 Red | **Free spins ×8** where number symbols (8/18/68/88/888/8888) appear directly and pay their face value instantly. |
| 🟣 Purple | **紫袋寻宝 (Pick-me):** choose 3 of 6 purple bags, each revealing a prize multiplier of your bet (up to 888× jackpot). |

## Juice

- Casino gold/red/black luxury theme with glow effects.
- Smooth reel spin with staggered stops + ease-out.
- Glowing win-line overlays + winning-cell highlights.
- Particle bursts on bag collection and big wins.
- Screen shake + fanfare on BIG WIN / MEGA WIN.
- Fully synthesized WebAudio SFX (reel spin, stop clicks, win arpeggios, bag burst, coins) — zero audio assets.
- Haptics via Vibration API on Android.

## Tech

Single self-contained HTML file. No dependencies, no build step, no backend, no tracking. PWA with offline service worker. localStorage for balance (private-mode safe).

## Verified

14/14 logic tests pass (`node test-logic.js`): payline evaluation + exact payouts, no-win detection, bag collection counting, number counting, grid generation, weighted RNG, activation-symbol boost, green-boost hit-rate increase, number-burst pity.

## Files

| File | Purpose |
|---|---|
| `index.html` | The entire game (self-contained) |
| `manifest.webmanifest` | PWA manifest |
| `sw.js` | Service worker (offline cache) |
| `icon-192.png` / `icon-512.png` | App icons |
| `og-image.png` | Social share image |
| `test-logic.js` | Logic test harness |

## License

MIT