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

  // 6. generateGrid returns valid 5x3 grid of known symbols
  S.spinsSinceBag = 0; S.spinsSinceBurst = 0;
  const g = generateGrid(88, null);
  ok(Array.isArray(g) && g.length === 5 && g.every(col => Array.isArray(col) && col.length === 3), "generateGrid returns 5x3 grid");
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
  let normalWins = 0, greenWins = 0;
  const N = 400;
  for (let i=0;i<N;i++) {
    S.spinsSinceBag = 0; S.spinsSinceBurst = 1000;
    if (evaluate(generateGrid(88, null), 88).length > 0) normalWins++;
    S.spinsSinceBag = 0; S.spinsSinceBurst = 1000;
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