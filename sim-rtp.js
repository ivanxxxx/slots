// RTP Monte Carlo simulation v4 — FU DAI mechanics.
// Models: base paylines (PAYTABLE_K), progressive jackpots (JP_RATE), green
// free-spin ×2, red letter-collection word game (pays jackpots), purple
// lock-and-respin number hold (BONUS_SCALE). Solves PAYTABLE_K + BONUS_SCALE
// for 98% total RTP, writes them, then VERIFIES by re-measuring.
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
  const N = parseInt(process.env.SIM_N || "400000", 10);

  // shared measurement state (reset per pass)
  let C, jackpots, triggers, totalBet;

  function resetCounters() {
    C = { base:0, green:0, redLine:0, jackpot:0, purple:0 };
    jackpots = { mini:JACKPOT_MIN.mini, minor:JACKPOT_MIN.minor, major:JACKPOT_MIN.major };
    triggers = 0; totalBet = 0;
    S.spinsSinceBag = 0; S.spinsSinceBurst = 0;
    S.bagCharge = { green:0, purple:0, red:0 };
  }

  // run one bag game; cascades (bursts during free spins) recurse with depth limit
  function runBagGame(color, depth) {
    if (depth > 3) return;
    if (color === "green") {
      for (let i = 0; i < 5; i++) {
        const grid = generateGrid(BET, "green");
        const w = evaluate(grid, BET).reduce((a,x)=>a+x.payout, 0);
        C.green += w * 2;                       // green doubles wins
        handleBurst(grid, depth);
      }
    } else if (color === "red") {
      const letterGot = { green:[], purple:[], red:[] };
      for (let i = 0; i < 10; i++) {
        const grid = generateGrid(BET, "red");
        C.redLine += evaluate(grid, BET).reduce((a,x)=>a+x.payout, 0);
        for (const s of grid.flat()) {
          if (isLetter(s)) {
            const d = decodeLetter(s);
            if (!letterGot[d.color].includes(d.letter)) letterGot[d.color].push(d.letter);
            if (WORDS[d.color].needed.every(L => letterGot[d.color].includes(L))) {
              const jpKey = BAG_JP[d.color];
              C.jackpot += Math.floor(jackpots[jpKey]);
              jackpots[jpKey] = JACKPOT_MIN[jpKey];   // reset to floor
              letterGot[d.color] = [];                // repeatable
            }
          }
        }
        handleBurst(grid, depth);
      }
    } else if (color === "purple") {
      const lockedGrid = Array.from({length:REELS}, () => Array(ROWS).fill(null));
      let misses = 0, spins = 0;
      while (spins < 80) {                        // safety cap
        spins++;
        const grid = generateGrid(BET, "purple");
        for (let r=0;r<REELS;r++) for (let c=0;c<ROWS;c++) if (lockedGrid[r][c]) grid[r][c] = lockedGrid[r][c];
        let newLocks = 0;
        for (let r=0;r<REELS;r++) for (let c=0;c<ROWS;c++) {
          if (SYMBOLS[grid[r][c]] && SYMBOLS[grid[r][c]].type === "number" && !lockedGrid[r][c]) {
            lockedGrid[r][c] = grid[r][c]; newLocks++;
          }
        }
        if (newLocks > 0) misses = 0; else misses++;
        const lockedCount = lockedGrid.flat().filter(Boolean).length;
        if (misses >= 3 || lockedCount >= REELS*ROWS) break;
      }
      let payout = 0;
      const locked = lockedGrid.flat().filter(Boolean);
      for (const s of locked) payout += NUMBER_PAYOUT[s] * BONUS_SCALE * BET;
      if (locked.length >= REELS*ROWS) payout *= 2;   // full screen = 2x
      C.purple += payout;
    }
  }

  // bag-burst / number-burst detection during a spin (base or free)
  function handleBurst(grid, depth) {
    const found = collectBags(grid);
    let burstColor = null;
    for (const color of ["green","purple","red"]) {
      if (found[color] > 0) {
        S.bagCharge[color] += found[color];
        if (rand() < bagBurstChance(S.bagCharge[color])) { burstColor = color; S.bagCharge[color] = 0; }
      }
    }
    const numCount = countNumbers(grid);
    const burst = numCount >= 6;
    if (burstColor || burst) {
      triggers++;
      const n = rollBagCount();
      const primary = burstColor || mostChargedBag();
      for (const c of selectBurstBags(n, primary)) runBagGame(c, depth + 1);
    }
  }

  function measure() {
    resetCounters();
    for (let i = 0; i < N; i++) {
      totalBet += BET;
      // progressive jackpots grow on every PAID spin
      jackpots.mini  += BET * JP_RATE.mini;
      jackpots.minor += BET * JP_RATE.minor;
      jackpots.major += BET * JP_RATE.major;
      const grid = generateGrid(BET, null);
      C.base += evaluate(grid, BET).reduce((a,w)=>a+w.payout, 0);
      handleBurst(grid, 1);
    }
    const baseRTP = C.base/totalBet, greenRTP = C.green/totalBet;
    const redLineRTP = C.redLine/totalBet, jackpotRTP = C.jackpot/totalBet, purpleRTP = C.purple/totalBet;
    return {
      baseRTP, greenRTP, redLineRTP, jackpotRTP, purpleRTP,
      A: baseRTP + greenRTP + redLineRTP,          // PAYTABLE_K-dependent
      B: purpleRTP,                                 // BONUS_SCALE-dependent
      J: jackpotRTP,                                // fixed (JP_RATE + letter completion)
      total: baseRTP + greenRTP + redLineRTP + jackpotRTP + purpleRTP,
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
  console.log("  red line wins:     ", (u.redLineRTP*100).toFixed(2)+"%");
  console.log("  red jackpots:      ", (u.jackpotRTP*100).toFixed(2)+"%");
  console.log("  purple lock-respin:", (u.purpleRTP*100).toFixed(2)+"%");
  console.log("  bonus frequency:   1 per", (1/u.triggersPerSpin).toFixed(1), "spins");
  console.log("  A (K-dep) =", u.A.toFixed(4), " B (BS-dep) =", u.B.toFixed(4), " J (fixed) =", u.J.toFixed(4));

  // --- solve: A*K + B*BS + J = 0.98, with purple (bonus) share targeted ---
  const TARGET_PURPLE = 0.10;                 // purple lock-respin share of RTP
  const K = (0.98 - TARGET_PURPLE - u.J) / u.A;
  const BS = TARGET_PURPLE / u.B;
  console.log("=== solution ===");
  console.log("  PAYTABLE_K =", K.toFixed(6), " BONUS_SCALE =", BS.toFixed(6));
  if (K <= 0 || BS <= 0) { console.log("  WARNING: non-positive solution — jackpots too generous?"); }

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
  console.log("  red-line:      ", (v.redLineRTP*100).toFixed(2)+"%");
  console.log("  red-jackpot:   ", (v.jackpotRTP*100).toFixed(2)+"%");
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