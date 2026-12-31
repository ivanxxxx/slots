// RTP Monte Carlo simulation v3 — measures unit RTP, solves PAYTABLE_K + BONUS_SCALE,
// writes them, then VERIFIES by re-measuring with the written values.
const fs = require("fs");
const html = fs.readFileSync(__dirname + "/index.html", "utf8");
const src = html.match(/<script>([\s\S]*?)<\/script>/)[1];

// ---- DOM stubs ----
const noop = () => {};
const ctxStub = new Proxy({}, {
  get: (t, p) => {
    if (p === "createLinearGradient" || p === "createRadialGradient") return () => ({ addColorStop: noop });
    if (p === "measureText") return () => ({ width: 10 });
    return typeof p === "string" ? noop : undefined;
  },
  set: () => true
});
function stubEl() {
  return {
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    style: {}, dataset: {},
    addEventListener: noop, appendChild: noop, setAttribute: noop,
    textContent: "", innerHTML: "", title: "",
    clientWidth: 500, clientHeight: 300,
    getContext: () => ctxStub,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 500, height: 300 }),
    querySelector: () => stubEl(),
    querySelectorAll: () => []
  };
}
const els = {};
global.document = {
  getElementById: (id) => (els[id] = els[id] || stubEl()),
  createElement: stubEl,
  querySelector: () => stubEl(),
  querySelectorAll: () => [],
  addEventListener: noop
};
global.window = { innerWidth: 500, innerHeight: 800, devicePixelRatio: 2, addEventListener: noop, AudioContext: null, webkitAudioContext: null };
global.navigator = { vibrate: null };
global.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); } };
global.performance = { now: () => Date.now() };
global.requestAnimationFrame = noop;
global.location = { href: "https://example.com/slots/", protocol: "https:" };
global.clearTimeout = noop; global.setTimeout = (fn) => 0;

const sim = `
;(function runSim(){
  const BET = 88;
  const N = parseInt(process.env.SIM_N || "300000", 10);

  function simulateFreeSpins(mode, depth, C) {
    for (let i = 0; i < FREE_SPINS[mode]; i++) {
      const grid = generateGrid(BET, mode);
      const wins = evaluate(grid, BET);
      let w = wins.reduce((a, x) => a + x.payout, 0);
      if (mode === "green") C.greenPay += w * 2; else C.redPay += w;
      if (mode === "red") {
        for (const s of grid.flat()) {
          if (SYMBOLS[s].type === "number") C.redNum += NUMBER_PAYOUT[s] * BONUS_SCALE * BET;
        }
      }
      const found = collectBags(grid);
      let burstColor = null;
      for (const color of ["green","red","purple"]) {
        if (found[color] > 0) {
          S.bagCharge[color] += found[color];
          if (rand() < bagBurstChance(S.bagCharge[color])) { burstColor = color; S.bagCharge[color] = 0; }
        }
      }
      const numCount = countNumbers(grid);
      const bonusColor = burstColor || (numCount >= 6 ? mostChargedBag() : null);
      if (bonusColor && depth < 3) {
        const n = rollBagCount();
        for (const c of selectBurstBags(n, bonusColor)) simulateBonus(c, depth + 1, C);
      }
    }
  }
  function simulateBonus(color, depth, C) {
    if (color === "green") return simulateFreeSpins("green", depth, C);
    if (color === "red") return simulateFreeSpins("red", depth, C);
    for (let i = 0; i < 3; i++) C.purple += PICK_POOL[Math.floor(rand() * PICK_POOL.length)] * BONUS_SCALE * BET;
  }

  function measure() {
    const C = { base:0, greenPay:0, redPay:0, redNum:0, purple:0 };
    let totalBet = 0, triggers = 0;
    S.bagCharge = { green:0, red:0, purple:0 };
    S.spinsSinceBag = 0; S.spinsSinceBurst = 0;
    for (let i = 0; i < N; i++) {
      totalBet += BET;
      const grid = generateGrid(BET, null);
      C.base += evaluate(grid, BET).reduce((a, w) => a + w.payout, 0);
      const found = collectBags(grid);
      let burstColor = null;
      for (const color of ["green","red","purple"]) {
        if (found[color] > 0) {
          S.bagCharge[color] += found[color];
          if (rand() < bagBurstChance(S.bagCharge[color])) { burstColor = color; S.bagCharge[color] = 0; }
        }
      }
      const numCount = countNumbers(grid);
      const burst = numCount >= 6;
      const bonusColor = burstColor || (burst ? mostChargedBag() : null);
      if (bonusColor) {
        triggers++;
        const n = rollBagCount();
        for (const c of selectBurstBags(n, bonusColor)) simulateBonus(c, 1, C);
      }
    }
    const baseRTP = C.base/totalBet, greenRTP = C.greenPay/totalBet, redPayRTP = C.redPay/totalBet;
    const redNumRTP = C.redNum/totalBet, purpleRTP = C.purple/totalBet;
    return {
      baseRTP, greenRTP, redPayRTP, redNumRTP, purpleRTP,
      A: baseRTP + greenRTP + redPayRTP,
      B: redNumRTP + purpleRTP,
      total: baseRTP + greenRTP + redPayRTP + redNumRTP + purpleRTP,
      triggersPerSpin: triggers / N
    };
  }

  // --- pass 1: unit RTP at K=1, BS=1 ---
  PAYTABLE_K = 1; BONUS_SCALE = 1;
  const t0 = Date.now();
  const u = measure();
  console.log("=== unit measurement (K=1, BS=1),", N, "spins,", ((Date.now()-t0)/1000).toFixed(1)+"s ===");
  console.log("  base payline:      ", (u.baseRTP*100).toFixed(2)+"%");
  console.log("  green free-spin:   ", (u.greenRTP*100).toFixed(2)+"%");
  console.log("  red free-spin pay: ", (u.redPayRTP*100).toFixed(2)+"%");
  console.log("  red number payout: ", (u.redNumRTP*100).toFixed(2)+"%");
  console.log("  purple pick:       ", (u.purpleRTP*100).toFixed(2)+"%");
  console.log("  bonus frequency:   1 per", (1/u.triggersPerSpin).toFixed(1), "spins");
  console.log("  A (K-dep) =", u.A.toFixed(4), " B (BS-dep) =", u.B.toFixed(4));

  const TARGET_BONUS = 0.10;
  const K = (0.98 - TARGET_BONUS) / u.A;
  const BS = TARGET_BONUS / u.B;
  console.log("=== solution ===");
  console.log("  PAYTABLE_K =", K.toFixed(6), " BONUS_SCALE =", BS.toFixed(6));

  // --- write to file ---
  let updated = html.replace(/let PAYTABLE_K = [\\d.-]+;/, "let PAYTABLE_K = " + K.toFixed(6) + ";");
  updated = updated.replace(/let BONUS_SCALE = [\\d.-]+;/, "let BONUS_SCALE = " + BS.toFixed(6) + ";");
  fs.writeFileSync(__dirname + "/index.html", updated);
  console.log("  wrote both into index.html");

  // --- pass 2: verify with the written values ---
  PAYTABLE_K = K; BONUS_SCALE = BS;
  const v = measure();
  console.log("=== verification (K=" + K.toFixed(6) + ", BS=" + BS.toFixed(6) + ") ===");
  console.log("  base:          ", (v.baseRTP*100).toFixed(2)+"%");
  console.log("  green:         ", (v.greenRTP*100).toFixed(2)+"%");
  console.log("  red-pay:       ", (v.redPayRTP*100).toFixed(2)+"%");
  console.log("  red-number:    ", (v.redNumRTP*100).toFixed(2)+"%");
  console.log("  purple:        ", (v.purpleRTP*100).toFixed(2)+"%");
  console.log("  TOTAL RTP:     ", (v.total*100).toFixed(2)+"%");
  const ok = Math.abs(v.total - 0.98) < 0.01;
  console.log(ok ? "\\n✓ RTP within 1% of 98%" : "\\n✗ RTP off — re-run or adjust");
  global.__RTP_RESULT = { K, BS, verifiedRTP: v.total, ok };
})();
`;

try {
  eval(src + sim);
  const r = global.__RTP_RESULT;
  if (!r) { console.error("no result"); process.exit(1); }
  process.exit(r.ok ? 0 : 2);
} catch (e) {
  console.error("SIM ERROR:", e.message);
  console.error(e.stack);
  process.exit(1);
}