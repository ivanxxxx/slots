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
  // v7.11: SIM_DBL 設定翻倍 level（0/1/2/3 = ×1/×2/×4/×8），BET 自動乘 2^DBL，
  // 用嚟量度 boost 對各乘數 RTP 嘅影響。
  const DBL = parseInt(process.env.SIM_DBL || "0", 10);
  S.dblLevel = DBL;
  const BET = parseInt(process.env.SIM_BET || "88", 10) * Math.pow(2, DBL);
  const N = parseInt(process.env.SIM_N || "400000", 10);
  const NOWRITE = !!process.env.SIM_NOWRITE;   // measure only, don't tune/write
  if (process.env.SIM_WILD) WILD_INJECT_RATE = parseFloat(process.env.SIM_WILD);   // override wild injection rate for calibration
  if (process.env.SIM_BIGNUM) PURPLE_BIG_NUM_CHANCE = parseFloat(process.env.SIM_BIGNUM);   // override purple big-number injection chance for calibration
  if (process.env.SIM_RANDOMNUM) PURPLE_RANDOM_NUM_CHANCE = parseFloat(process.env.SIM_RANDOMNUM);   // override purple random-reward (888+) injection chance for calibration
  if (process.env.SIM_GUIDE) LETTER_GUIDE_CHANCE = parseFloat(process.env.SIM_GUIDE);   // v7.13: override red-bag letter-guidance chance for calibration
  if (process.env.SIM_K) PAYTABLE_K = parseFloat(process.env.SIM_K);   // v7.12 explore: override paytable K (design comparison, no write)
  if (process.env.SIM_BOOST) DBL_HIGH_BOOST = parseFloat(process.env.SIM_BOOST);   // v7.12 explore: override doubling symbol-shift strength
  if (process.env.SIM_JPSCALE) {   // v7.12 explore: scale mini/minor/major jackpot floors (random floor unchanged)
    const _s = parseFloat(process.env.SIM_JPSCALE);
    JACKPOT_MIN = { mini: Math.round(JACKPOT_MIN.mini*_s), minor: Math.round(JACKPOT_MIN.minor*_s), major: Math.round(JACKPOT_MIN.major*_s), random: JACKPOT_MIN.random };
  }
  if (process.env.SIM_CASINO) {   // v7.13: apply the casino-mode constants (read CASINO_OVERRIDES from index.html — single source of truth, no manual sync)
    CASINO_ACTIVE = true;   // gate casino-only mechanics (letter guidance / triple-burst boost / base big-win)
    PAYTABLE_K = CASINO_OVERRIDES.PAYTABLE_K;
    JACKPOT_MIN = { ...CASINO_OVERRIDES.JACKPOT_MIN };
    PURPLE_BIG_NUM_CHANCE = CASINO_OVERRIDES.PURPLE_BIG_NUM_CHANCE;
    PURPLE_RANDOM_NUM_CHANCE = CASINO_OVERRIDES.PURPLE_RANDOM_NUM_CHANCE;
  }
  if (process.env.SIM_CK) PAYTABLE_K = parseFloat(process.env.SIM_CK);   // v7.13: override casino PAYTABLE_K for tuning (applied after SIM_CASINO)

  // shared measurement state (reset per pass)
  let C, jackpots, triggers, totalBet;
  let _tripleBurstDepth = 0;   // sim-only：追蹤巢狀三袋齊發 session（對齊 index.html _tripleBurst 喺 finishBonusSession 先清除）

  function resetCounters() {
    C = { base:0, green:0, redLine:0, jackpot:0, purple:0, randomJp:0, randomReward:0 };
    jackpots = { mini:JACKPOT_MIN.mini, minor:JACKPOT_MIN.minor, major:JACKPOT_MIN.major, random:JACKPOT_MIN.random };
    triggers = 0; totalBet = 0;
    S.spinsSinceBag = 0; S.spinsSinceBurst = 0;
    S.bagCharge = { green:0, purple:0, red:0 };
    _tripleBurstDepth = 0; _tripleBurst = false;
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
      S.letterGot = { green:[], purple:[], red:[] };   // 用 S.letterGot 令 generateGrid 嘅字母引導生效（對齊實際遊戲）
      for (let i = 0; i < 10; i++) {
        const grid = generateGrid(BET, "red");
        C.redLine += evaluate(grid, BET).reduce((a,x)=>a+x.payout, 0);
        for (const s of grid.flat()) {
          if (isLetter(s)) {
            const d = decodeLetter(s);
            if (!S.letterGot[d.color].includes(d.letter)) S.letterGot[d.color].push(d.letter);
            if (WORDS[d.color].needed.every(L => S.letterGot[d.color].includes(L))) {
              const jpKey = BAG_JP[d.color];
              // v7.11: 對齊實際 onReelsStopped 拼詞派彩——prize = 保底 × dblMult()
              C.jackpot += Math.floor(jackpots[jpKey] * dblMult());
              jackpots[jpKey] = JACKPOT_MIN[jpKey];   // reset to floor
              S.letterGot[d.color] = [];                // repeatable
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
      let payout = 0, randomReward = 0;
      const locked = lockedGrid.flat().filter(Boolean);
      // 数字即派彩：locked number cells pay their face value。
      // v6.5：888+ 屬随机奖励（randomReward，唔计入 98% 核心）；888 以下计入核心 purple。
      for (const s of locked) {
        const v = SYMBOLS[s].value * BONUS_SCALE;
        if (SYMBOLS[s].value >= PURPLE_RANDOM_NUM_MIN) randomReward += v;
        else payout += v;
      }
      if (locked.length >= REELS*ROWS) { payout *= 2; randomReward *= 2; }   // full screen = 2x
      const dm = dblMult();   // v7.11: 對齊實際 endPurpleGame（payout *= dblMult），否則 ×2+ 量度會低估
      C.purple += payout * dm;
      C.randomReward += randomReward * dm;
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
    const burst = numCount >= NUMBER_BURST_THRESHOLD;
    if (burstColor || burst) {
      triggers++;
      const n = rollBagCount();
      const primary = burstColor || mostChargedBag();
      const isTriple = (n === 3 && CASINO_ACTIVE);   // 三袋齊發 boost 係賭場版專屬（對齊 index.html triggerBagBursts 嘅 CASINO_ACTIVE gate）
      if (isTriple) { _tripleBurstDepth++; _tripleBurst = true; }   // 三袋齊發：調高當次三個福袋遊戲嘅中獎率（對齊 index.html triggerBagBursts）
      for (const c of selectBurstBags(n, primary)) runBagGame(c, depth + 1);
      if (isTriple) { _tripleBurstDepth--; if (_tripleBurstDepth === 0) _tripleBurst = false; }
    }
  }

  function measure() {
    resetCounters();
    for (let i = 0; i < N; i++) {
      totalBet += BET;
      // progressive jackpots grow on every PAID spin
      // v7.11: 對齊實際遊戲（accumulateJackpots）——mini/minor/major 唔累積（留喺保底），淨係 RANDOM 累積。
      jackpots.random += BET * JP_RATE.random;
      if (rand() < RANDOM_JP_CHANCE) {           // 随机 jackpot 随机引爆
        C.randomJp += Math.floor(jackpots.random);
        jackpots.random = JACKPOT_MIN.random;
      }
      const grid = generateGrid(BET, null);
      let baseWin = evaluate(grid, BET).reduce((a,w)=>a+w.payout, 0);
      if (CASINO_ACTIVE && baseWin > 0 && rand() < BASE_BIGWIN_CHANCE) baseWin *= BASE_BIGWIN_MULT;   // 基礎遊戲偶發大獎（賭場版專屬，對齊 index.html）
      C.base += baseWin;
      handleBurst(grid, 1);
    }
    const baseRTP = C.base/totalBet, greenRTP = C.green/totalBet;
    const redLineRTP = C.redLine/totalBet, jackpotRTP = C.jackpot/totalBet, purpleRTP = C.purple/totalBet;
    // v6.5：紫袋 888+ 随机奖励（唔计入 98% 核心，同 Jackpot 一样）
    const randomRewardRTP = C.randomReward/totalBet;
    // 随机 jackpot 触发率极低（1/360000），模拟转数唔够佢嘅触发次数（实测太 noisy），
    // 所以用解析值：每转贡献 = 触发率 × 保底/BET ＋ 累积率（JP_RATE.random）。
    // （C.randomJp 仍然喺度追踪，可以同解析值对照。）
    const randomJpRTP = RANDOM_JP_CHANCE * JACKPOT_MIN.random / BET + JP_RATE.random;
    return {
      baseRTP, greenRTP, redLineRTP, jackpotRTP, purpleRTP, randomJpRTP, randomRewardRTP,
      randomJpEmpirical: C.randomJp/totalBet,
      A: baseRTP + greenRTP + redLineRTP,          // PAYTABLE_K-dependent
      B: purpleRTP,                                 // BONUS_SCALE-dependent（已排除 888+ 随机奖励）
      J: jackpotRTP + randomJpRTP,                  // fixed (letter jackpots + random jackpot)
      total: baseRTP + greenRTP + redLineRTP + jackpotRTP + purpleRTP + randomJpRTP + randomRewardRTP,
      triggersPerSpin: triggers / N
    };
  }

  // --- NOWRITE mode: measure RTP at the constants currently in index.html ---
  if (NOWRITE) {
    const m = measure();
    console.log("=== RTP at BET=" + BET + " (file constants K=" + PAYTABLE_K + ", BS=" + BONUS_SCALE + ") ===");
    console.log("  base:          ", (m.baseRTP*100).toFixed(2)+"%");
    console.log("  green:         ", (m.greenRTP*100).toFixed(2)+"%");
    console.log("  red-line:      ", (m.redLineRTP*100).toFixed(2)+"%");
    console.log("  red-jackpot:   ", (m.jackpotRTP*100).toFixed(2)+"%");
    console.log("  random-jackpot:", (m.randomJpRTP*100).toFixed(2)+"%");
    console.log("  purple:        ", (m.purpleRTP*100).toFixed(2)+"%");
    console.log("  purple-random-reward(≥"+PURPLE_RANDOM_NUM_MIN+", excl):", (m.randomRewardRTP*100).toFixed(2)+"%");
    console.log("  TOTAL RTP:     ", (m.total*100).toFixed(2)+"%");
    global.__RTP_RESULT = { K: PAYTABLE_K, BS: BONUS_SCALE, verifiedRTP: m.total, ok: true };
    return;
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
  console.log("  random jackpot:    ", (u.randomJpRTP*100).toFixed(2)+"%");
  console.log("  purple lock-respin:", (u.purpleRTP*100).toFixed(2)+"%");
  console.log("  purple random-reward(≥"+PURPLE_RANDOM_NUM_MIN+", excl):", (u.randomRewardRTP*100).toFixed(2)+"%");
  console.log("  bonus frequency:   1 per", (1/u.triggersPerSpin).toFixed(1), "spins");
  console.log("  A (K-dep) =", u.A.toFixed(4), " B (BS-dep) =", u.B.toFixed(4), " J (fixed) =", u.J.toFixed(4));

  // --- solve: A*K + B*BS = CORE_TARGET (jackpots excluded from the core target) ---
  // 用户决定：四个 jackpot（mini/minor/major/random）唔计入核心回报率目标，
  // 佢哋係纯随机开心派奖。所以 K 只调 base+green+red-line+purple 到 CORE_TARGET。
  // v7.1：用户要求调低普通派彩 → 核心目标由 0.98 下调到 0.90（PAYTABLE_K 人手设 0.017960）。
  // BONUS_SCALE 固定 1.0（紫色派彩＝锁定数字面值之和，所见即所得）。
  const CORE_TARGET = 0.90;
  const BS = 1.0;
  const purpleShare = u.B * BS;
  const K = (CORE_TARGET - purpleShare) / u.A;
  console.log("=== solution (jackpots excluded; BONUS_SCALE pinned to 1.0 = face-value payout) ===");
  console.log("  PAYTABLE_K =", K.toFixed(6), " BONUS_SCALE =", BS.toFixed(6));
  if (K <= 0) { console.log("  WARNING: non-positive K — purple too generous?"); }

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
  console.log("  random-jackpot:", (v.randomJpRTP*100).toFixed(2)+"%");
  console.log("  purple:        ", (v.purpleRTP*100).toFixed(2)+"%");
  console.log("  purple-random-reward(≥"+PURPLE_RANDOM_NUM_MIN+", excl):", (v.randomRewardRTP*100).toFixed(2)+"%");
  console.log("  TOTAL RTP:     ", (v.total*100).toFixed(2)+"%");
  // 验证目标：base+green+red-line+purple = CORE_TARGET（jackpot 唔计入）
  const core = v.baseRTP + v.greenRTP + v.redLineRTP + v.purpleRTP;
  const ok = Math.abs(core - CORE_TARGET) < 0.01;
  console.log("  CORE RTP (excl. jackpots):", (core*100).toFixed(2)+"%");
  console.log(ok ? "\\n✓ Core RTP within 1% of " + (CORE_TARGET*100) + "%" : "\\n✗ Core RTP off — re-run or adjust");
  global.__RTP_RESULT = { K, BS, verifiedRTP: core, ok };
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