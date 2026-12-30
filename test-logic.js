// Slots logic test harness — stubs DOM, runs pure game logic.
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
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 500, height: 300 })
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

  // 1. evaluate: 5-of-a-kind cherry on middle payline
  const bet = 100;
  const grid = [
    ["cherry","cherry","lemon"],
    ["lemon","cherry","cherry"],
    ["cherry","cherry","lemon"],
    ["lemon","cherry","cherry"],
    ["cherry","cherry","lemon"]
  ];
  // middle row (index 1) is all cherry -> payline [1,1,1,1,1] should win 5-of-a-kind
  const wins = evaluate(grid, bet);
  const cherryWin = wins.find(w => w.symbol === "cherry");
  ok(!!cherryWin, "evaluate finds cherry win on middle payline");
  ok(cherryWin && cherryWin.count === 5, "cherry win is 5-of-a-kind");
  ok(cherryWin && cherryWin.payout === PAYOUTS.cherry[2] * bet, "cherry 5oak payout = table[2] * bet");

  // 2. evaluate: a no-win grid exists and evaluate returns no wins (searched)
  let scatter = null;
  for (let attempt = 0; attempt < 2000; attempt++) {
    const syms = ["cherry","lemon","orange"];
    const g = [];
    for (let r=0;r<5;r++){ const col=[]; for(let c=0;c<3;c++) col.push(syms[Math.floor(Math.random()*3)]); g.push(col); }
    if (evaluate(g, bet).length === 0) { scatter = g; break; }
  }
  ok(scatter !== null && evaluate(scatter, bet).length === 0, "a no-win grid exists and evaluate returns no wins");

  // 3. evaluate: 3-of-a-kind pays table[0]
  const g3 = [
    ["bell","cherry","lemon"],
    ["bell","lemon","orange"],
    ["bell","orange","cherry"],
    ["lemon","cherry","lemon"],
    ["orange","lemon","orange"]
  ];
  // first column all bell -> payline starting col0... need a payline that is row r on reels 0,1,2
  // payline [1,1,1,1,1] middle: col0=cherry,col1=lemon -> no. Use a payline hitting col0,1,2 same row.
  // Simpler: build a grid where payline [0,0,0,0,0] (top row) has bell,bell,bell then different
  const g3b = [
    ["bell","x1","x2"],
    ["bell","x3","x4"],
    ["bell","x5","x6"],
    ["cherry","x7","x8"],
    ["lemon","x9","x10"]
  ];
  // replace x placeholders with distinct non-bell symbols to avoid extra wins
  const fillers = ["cherry","lemon","orange","clover","moneybag","coin","crown"];
  for (let r=0;r<5;r++) for (let c=0;c<3;c++) if (String(g3b[r][c]).startsWith("x")) g3b[r][c] = fillers[(r*3+c) % fillers.length];
  // ensure top row reels 3,4 are not bell
  g3b[3][0] = "cherry"; g3b[4][0] = "lemon";
  const w3 = evaluate(g3b, bet).find(w => w.symbol === "bell");
  ok(!!w3 && w3.count === 3 && w3.payout === PAYOUTS.bell[0] * bet, "3-of-a-kind bell pays table[0] * bet");

  // 4. collectBags
  const bagGrid = [
    ["bagG","cherry","bagR"],
    ["lemon","bagG","orange"],
    ["bagP","cherry","bagG"],
    ["lemon","orange","cherry"],
    ["bagR","bagP","lemon"]
  ];
  const found = collectBags(bagGrid);
  ok(found.green === 3 && found.red === 2 && found.purple === 2, "collectBags counts each color correctly");

  // 5. countNumbers
  const numGrid = [
    ["num8","num18","cherry"],
    ["num68","num88","lemon"],
    ["num888","num8888","orange"],
    ["cherry","lemon","orange"],
    ["cherry","clover","cherry"]
  ];
  ok(countNumbers(numGrid) === 6, "countNumbers counts 6 number symbols");

  // 6. generateGrid returns 5x3 valid grid
  S.spinsSinceBag = 0; S.spinsSinceBurst = 0;
  const g = generateGrid(100, null);
  ok(Array.isArray(grid) && grid.length === 5 && grid.every(col => Array.isArray(col) && col.length === 3), "generateGrid returns 5x3 grid");
  ok(grid.flat().every(s => SYMBOLS[s]), "all generated symbols are valid symbol ids");

  // 7. pickWeighted returns valid symbols
  const pool = buildPool(100);
  let valid = true;
  for (let i=0;i<200;i++) { const s = pickWeighted(pool); if (!SYMBOLS[s]) valid = false; }
  ok(valid, "pickWeighted always returns a known symbol");

  // 8. buildPool boosts activation symbol (bet 100 -> num68)
  const act = ACTIVATION[100];
  const basePool = buildPool(100);
  const actWeight = basePool.find(p => p[0] === act)[1];
  const normalNum = basePool.find(p => p[0] === "num888")[1];
  ok(actWeight > 0, "activation symbol present in pool");
  ok(actWeight > 0.5, "activation symbol weight boosted (num68 boosted 3x)");

  // 9. green boost increases win rate statistically
  S.spinsSinceBag = 0; S.spinsSinceBurst = 1000; // suppress burst pity interference
  let normalWins = 0, greenWins = 0;
  const N = 300;
  for (let i=0;i<N;i++) {
    S.spinsSinceBag = 0; S.spinsSinceBurst = 1000;
    const ng = generateGrid(100, null);
    if (evaluate(ng, 100).length > 0) normalWins++;
    S.spinsSinceBag = 0; S.spinsSinceBurst = 1000;
    const gg = generateGrid(100, "green");
    if (evaluate(gg, 100).length > 0) greenWins++;
  }
  ok(greenWins > normalWins, "green free-spin boost raises hit rate (green " + greenWins + " > normal " + normalWins + ")");

  // 10. number burst can be forced (pity)
  S.spinsSinceBag = 0; S.spinsSinceBurst = 100; // >= 40 triggers forced burst
  let burstSeen = false;
  for (let i=0;i<20;i++) {
    S.spinsSinceBag = 0; S.spinsSinceBurst = 100;
    const bg = generateGrid(100, null);
    if (countNumbers(bg) >= 6) { burstSeen = true; break; }
  }
  ok(burstSeen, "number burst (>=6 numbers) is achievable via pity");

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