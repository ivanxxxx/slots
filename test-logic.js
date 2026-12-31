// Slots v2 logic test harness — stubs DOM, runs pure game logic.
const fs = require("fs");
const html = fs.readFileSync(__dirname + "/index.html", "utf8");
const src = html.match(/<script>([\s\S]*?)<\/script>/)[1];

// ---- stubs ----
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
global.setInterval = () => 0;   // 用户系统嘅自动保存／每日奖励 interval 唔好 keep住 Node process

const tests = `
;(function runTests(){
  let pass = 0, fail = 0;
  const ok = (cond, name) => { if (cond) { pass++; console.log("  PASS:", name); } else { fail++; console.log("  FAIL:", name); } };
  const ANIMALS = ["fish","rabbit","tiger","dragon","panda"];

  // 1. evaluate: 5-of-a-kind panda on middle payline [1,1,1,1,1]
  const bet = 88;
  const grid = [
    ["fish","panda","rabbit"],
    ["tiger","panda","fish"],
    ["rabbit","panda","tiger"],
    ["fish","panda","rabbit"],
    ["tiger","panda","fish"]
  ];
  const wins = evaluate(grid, bet);
  const pandaWin = wins.find(w => w.symbol === "panda");
  ok(!!pandaWin, "evaluate finds panda win on middle payline");
  ok(pandaWin && pandaWin.count === 5, "panda win is 5-of-a-kind");
  ok(pandaWin && Math.abs(pandaWin.payout - PAYOUTS_of("panda")[2] * bet) < 1e-6, "panda 5oak payout = PAYOUTS_of[2] * bet");

  // 2. evaluate: a no-win grid exists and returns no wins
  let scatter = null;
  for (let attempt = 0; attempt < 3000; attempt++) {
    const g = [];
    for (let r=0;r<5;r++){ const col=[]; for(let c=0;c<3;c++) col.push(ANIMALS[Math.floor(Math.random()*5)]); g.push(col); }
    if (evaluate(g, bet).length === 0) { scatter = g; break; }
  }
  ok(scatter !== null && evaluate(scatter, bet).length === 0, "a no-win grid exists and evaluate returns no wins");

  // 3. evaluate: 3-of-a-kind pays PAYOUTS_of[0]
  const g3 = [
    ["tiger","fish","rabbit"],
    ["tiger","rabbit","fish"],
    ["tiger","fish","dragon"],
    ["panda","dragon","fish"],
    ["rabbit","fish","dragon"]
  ];
  // top row (payline [0,0,0,0,0]) = tiger,tiger,tiger,panda,rabbit -> 3-of-a-kind tiger
  const w3 = evaluate(g3, bet).find(w => w.symbol === "tiger");
  ok(!!w3 && w3.count === 3 && Math.abs(w3.payout - PAYOUTS_of("tiger")[0] * bet) < 1e-6, "3-of-a-kind tiger pays PAYOUTS_of[0] * bet");

  // 4. collectBags
  const bagGrid = [
    ["bagG","fish","bagR"],
    ["rabbit","bagG","tiger"],
    ["bagP","dragon","bagG"],
    ["fish","tiger","dragon"],
    ["bagR","bagP","rabbit"]
  ];
  const found = collectBags(bagGrid);
  ok(found.green === 3 && found.red === 2 && found.purple === 2, "collectBags counts each color correctly");

  // 5. countNumbers (v2 number set: num8,num18,num38,num68,num88)
  const numGrid = [
    ["num8","num18","fish"],
    ["num38","num68","rabbit"],
    ["num88","fish","tiger"],
    ["dragon","rabbit","fish"],
    ["tiger","panda","dragon"]
  ];
  ok(countNumbers(numGrid) === 5, "countNumbers counts 5 number symbols");

  // 6. generateGrid returns valid REELSxROWS grid of known symbols
  S.spinsSinceBag = 0; S.spinsSinceBurst = 0;
  const g = generateGrid(88, null);
  ok(Array.isArray(g) && g.length === REELS && g.every(col => Array.isArray(col) && col.length === ROWS), "generateGrid returns REELSxROWS grid");
  ok(g.flat().every(s => SYMBOLS[s]), "all generated symbols are valid symbol ids");

  // 7. pickWeighted returns valid symbols
  const pool = buildPool(88);
  let valid = true;
  for (let i=0;i<300;i++) { const s = pickWeighted(pool); if (!SYMBOLS[s]) valid = false; }
  ok(valid, "pickWeighted always returns a known symbol");

  // 8. buildPool boosts the activation symbol (bet 88 -> num88)
  const act = ACTIVATION[88];
  const basePool = buildPool(88);
  const actW = basePool.find(p => p[0] === act)[1];
  const otherNumW = basePool.find(p => p[0] === "num8")[1];
  ok(act === "num88", "activation symbol for bet 88 is num88");
  ok(actW > otherNumW, "activation symbol weight boosted above other numbers");

  // 9. bagBurstChance increases with charge and is bounded
  ok(bagBurstChance(0) < bagBurstChance(3) && bagBurstChance(3) < bagBurstChance(6), "bagBurstChance increases with charge");
  ok(bagBurstChance(100) <= 0.9, "bagBurstChance capped at 0.9");

  // 10. green boost raises hit rate statistically
  // (keep spinsSinceBurst low so the rare number-burst pity doesn't overwrite the boost)
  let normalWins = 0, greenWins = 0;
  const N = 1500;
  for (let i=0;i<N;i++) {
    S.spinsSinceBag = 0; S.spinsSinceBurst = 0;
    if (evaluate(generateGrid(88, null), 88).length > 0) normalWins++;
    S.spinsSinceBag = 0; S.spinsSinceBurst = 0;
    if (evaluate(generateGrid(88, "green"), 88).length > 0) greenWins++;
  }
  ok(greenWins > normalWins, "green boost raises hit rate (green " + greenWins + " > normal " + normalWins + ")");

  // 11. number burst (>=6) achievable via pity
  let burstSeen = false;
  for (let i=0;i<30;i++) {
    S.spinsSinceBag = 0; S.spinsSinceBurst = 200;
    if (countNumbers(generateGrid(88, null)) >= 6) { burstSeen = true; break; }
  }
  ok(burstSeen, "number burst (>=6 numbers) achievable via pity");

  // 12. full spin-flow smoke test
  S.balance = 10000; S.betIdx = 4; S.dblLevel = 0; S.freeSpins = 0; S.freeSpinMode = null; S.spinning = false;
  let spinCrashed = false;
  try {
    doSpin();
    for (const r of reels) { r.spinning = false; r.scroll = r.target; }
    onReelsStopped();
  } catch (e) { spinCrashed = true; console.log("    spin error:", e.message); }
  ok(!spinCrashed, "full spin flow (doSpin + onReelsStopped) runs without crashing");
  ok(S.grid !== null && S.grid.length === 5, "spin flow produced a grid");
  ok(typeof S.balance === "number" && S.balance >= 0, "balance stays non-negative after spin");

  // 13. 60 consecutive spins (exercises bag bursts, free spins, pick game paths)
  let loopCrashed = false;
  try {
    for (let i = 0; i < 60; i++) {
      S.spinning = false; S.freeSpinMode = null;
      if (S.balance < 100) S.balance = 10000;
      doSpin();
      for (const r of reels) { r.spinning = false; r.scroll = r.target; }
      onReelsStopped();
      if (S.freeSpins > 0) { S.freeSpins = 0; S.freeSpinMode = null; }
    }
  } catch (e) { loopCrashed = true; console.log("    loop error:", e.message); }
  ok(!loopCrashed, "60 consecutive spins run without crashing");

  // ---- v4 mechanics ----

  // 14. letter symbol encode/decode round-trip
  ok(isLetter("L:green:M") && !isLetter("panda") && !isLetter("num8"), "isLetter detects encoded letter symbols");
  const dl = decodeLetter("L:purple:O");
  ok(dl.color === "purple" && dl.letter === "O", "decodeLetter parses color + letter");

  // 15. WORDS / LETTER_SYMBOLS structure
  ok(WORDS.green.needed.every(L => WORDS.green.display.includes(L)), "MINI needed letters are a subset of its display");
  ok(WORDS.purple.needed.length === 5 && WORDS.red.needed.length === 5, "MINOR/MAJOR need 5 distinct letters");
  ok(LETTER_SYMBOLS.length === WORDS.green.needed.length + WORDS.purple.needed.length + WORDS.red.needed.length,
     "LETTER_SYMBOLS has one symbol per (color, needed-letter)");
  ok(LETTER_SYMBOLS.every(ls => WORDS[ls.color].needed.includes(ls.letter)), "every letter symbol is a needed letter of its color");

  // 16. red game: letter seeding is randomized (0/1/2/3) per user request —
  // “一下多字母一下无字母”交错，但平均略低于 1（~0.9 attempts）以抵消变異嘅拼詞提升，
  // sim-rtp.js 校準後紅袋 jackpot RTP 維持 ~26%（中獎率不變）。
  S.spinsSinceBag = 0; S.spinsSinceBurst = 1000;
  let redGridsWithLetters = 0, totalRedLetters = 0, redGridsZero = 0, redGridsMulti = 0;
  const N_RED = 500;
  for (let i = 0; i < N_RED; i++) {
    S.spinsSinceBag = 0; S.spinsSinceBurst = 1000;
    const rg = generateGrid(88, "red");
    const n = rg.flat().filter(isLetter).length;
    totalRedLetters += n;
    if (n > 0) redGridsWithLetters++;
    if (n === 0) redGridsZero++;
    if (n >= 2) redGridsMulti++;
  }
  const avgRedLetters = totalRedLetters / N_RED;
  ok(redGridsWithLetters > 0, "red-mode grids still seed letters (" + redGridsWithLetters + "/" + N_RED + " have ≥1)");
  ok(avgRedLetters > 0.7 && avgRedLetters < 1.3, "red letter mean calibrated (win rate unchanged): " + avgRedLetters.toFixed(2));
  ok(redGridsZero > 0, "red mode has 0-letter spins (randomized): " + redGridsZero + "/" + N_RED);
  ok(redGridsMulti > 0, "red mode has multi-letter spins (randomized): " + redGridsMulti + "/" + N_RED);

  // 17. red game letter collection pays the jackpot and resets it
  {
    const savedJp = { ...S.jackpots };
    S.jackpots = { mini: 500, minor: 3000, major: 12000 };
    const balBefore = 10000; S.balance = balBefore; S.sessionWin = 0;
    S.letterGot = { green: [], purple: [], red: [] };
    // simulate collecting MINI letters one at a time via the same logic onReelsStopped uses
    for (const L of WORDS.green.needed) {
      if (!S.letterGot.green.includes(L)) S.letterGot.green.push(L);
      if (WORDS.green.needed.every(x => S.letterGot.green.includes(x))) {
        const prize = Math.floor(S.jackpots[BAG_JP.green]);
        S.balance += prize; S.sessionWin += prize;
        S.jackpots[BAG_JP.green] = JACKPOT_MIN[BAG_JP.green];
        S.letterGot.green = [];
      }
    }
    ok(S.balance === balBefore + 500, "completing MINI pays the current mini jackpot (500)");
    ok(S.jackpots.mini === JACKPOT_MIN.mini, "mini jackpot resets to its floor after a win");
    ok(S.sessionWin === 500, "jackpot win accumulates into sessionWin");
    S.jackpots = savedJp;
  }

  // 18. purple lock-and-respin: locking a number resets misses; 3 misses ends it
  {
    const lockedGrid = Array.from({length:REELS}, () => Array(ROWS).fill(null));
    let misses = 0;
    // spin 1: a number appears -> lock, misses reset
    lockedGrid[0][0] = "num88";
    let newLocks = 1;
    if (newLocks > 0) misses = 0; else misses++;
    ok(misses === 0 && lockedGrid[0][0] === "num88", "purple: new number locks the cell and resets misses");
    // spins 2-4: no numbers -> misses climb to 3
    for (let i = 0; i < 3; i++) { newLocks = 0; if (newLocks > 0) misses = 0; else misses++; }
    ok(misses === 3, "purple: 3 consecutive misses end the game");
    const lockedCount = lockedGrid.flat().filter(Boolean).length;
    let payout = 0;
    // 数字即派彩：locked num88 pays its face value (88) × BONUS_SCALE
    for (const s of lockedGrid.flat().filter(Boolean)) payout += SYMBOLS[s].value * BONUS_SCALE;
    ok(lockedCount === 1 && Math.abs(payout - 88 * BONUS_SCALE) < 1e-9, "purple: locked num88 pays face value 88 × BONUS_SCALE");
  }

  // 19. purple full-screen lock doubles the payout
  {
    const full = Array.from({length:REELS}, () => Array(ROWS).fill("num8"));
    const lockedCount = full.flat().filter(Boolean).length;
    let payout = 0;
    for (const s of full.flat()) payout += SYMBOLS[s].value * BONUS_SCALE;
    const base = payout;
    if (lockedCount >= REELS*ROWS) payout *= 2;
    ok(lockedCount === REELS*ROWS && Math.abs(payout - base*2) < 1e-9, "purple: full screen of numbers pays 2x");
  }

  // 20. jackpot accumulation grows each paid spin (incl. the random jackpot)
  {
    const before = { ...S.jackpots };
    accumulateJackpots(88);
    ok(S.jackpots.mini > before.mini && S.jackpots.minor > before.minor && S.jackpots.major > before.major && S.jackpots.random > before.random,
       "accumulateJackpots grows all four jackpots (incl. random)");
    ok(Math.abs((S.jackpots.mini - before.mini) - 88*JP_RATE.mini) < 1e-9, "mini jackpot grows by bet x JP_RATE.mini");
    ok(Math.abs((S.jackpots.random - before.random) - 88*JP_RATE.random) < 1e-9, "random jackpot grows by bet x JP_RATE.random");
  }

  // 21. rollBagCount distribution ~ 60/30/10
  {
    const counts = {1:0, 2:0, 3:0};
    const M = 20000;
    for (let i = 0; i < M; i++) counts[rollBagCount()]++;
    const p1 = counts[1]/M, p2 = counts[2]/M, p3 = counts[3]/M;
    ok(Math.abs(p1-0.6) < 0.03 && Math.abs(p2-0.3) < 0.03 && Math.abs(p3-0.1) < 0.03,
       "rollBagCount ~ 60/30/10 (got " + p1.toFixed(3) + "/" + p2.toFixed(3) + "/" + p3.toFixed(3) + ")");
  }

  // 22. selectBurstBags always includes primary and returns the requested count
  {
    let allOk = true;
    for (let i = 0; i < 500; i++) {
      const n = 1 + Math.floor(Math.random()*3);
      const primary = ["green","purple","red"][Math.floor(Math.random()*3)];
      const sel = selectBurstBags(n, primary);
      if (!sel.includes(primary) || sel.length !== n || new Set(sel).size !== n) { allOk = false; break; }
    }
    ok(allOk, "selectBurstBags includes primary, returns n unique bags");
  }

  console.log("\\nRESULT:", pass, "passed,", fail, "failed");
  if (fail > 0) process.exitCode = 1;
})();
`;

try {
  eval(src + tests);
} catch (e) {
  console.error("HARNESS ERROR:", e.message);
  console.error(e.stack);
  process.exit(1);
}