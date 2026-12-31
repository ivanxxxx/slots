// test-burst.js — 爆福袋邏輯獨立測試 harness (FU DAI v4)
// 專門驗證福袋引爆機制：引爆數量分佈、顏色選擇、充能引爆率、
// 保底機制、以及每個福袋遊戲嘅觸發頻率。
// 用法: node test-burst.js
const fs = require("fs");
const html = fs.readFileSync(__dirname + "/index.html", "utf8");
const src = html.match(/<script>([\s\S]*?)<\/script>/)[1];

// ---- DOM stubs (same as test-logic.js) ----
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
;(function runBurstTests(){
  let pass = 0, fail = 0;
  const ok = (cond, name) => { if (cond) { pass++; console.log("  PASS:", name); } else { fail++; console.log("  FAIL:", name); } };

  console.log("=== 爆福袋邏輯測試 ===\\n");

  // ---- A. rollBagCount 分佈 (期望 60% / 30% / 10%) ----
  console.log("[A] rollBagCount 引爆數量分佈");
  {
    const counts = {1:0, 2:0, 3:0};
    const M = 50000;
    for (let i = 0; i < M; i++) counts[rollBagCount()]++;
    const p1 = counts[1]/M, p2 = counts[2]/M, p3 = counts[3]/M;
    console.log("    1袋:", (p1*100).toFixed(1)+"%  2袋:", (p2*100).toFixed(1)+"%  3袋:", (p3*100).toFixed(1)+"%");
    ok(Math.abs(p1-0.6) < 0.02 && Math.abs(p2-0.3) < 0.02 && Math.abs(p3-0.1) < 0.02,
       "分佈接近 60/30/10");
  }

  // ---- B. selectBurstBags 揀袋邏輯 ----
  console.log("\\n[B] selectBurstBags 顏色選擇");
  {
    let primaryAlwaysIn = true, countAlwaysRight = true, allUnique = true;
    const colorFreq = {green:0, purple:0, red:0};
    const M = 5000;
    for (let i = 0; i < M; i++) {
      const n = rollBagCount();
      const primary = ["green","purple","red"][Math.floor(Math.random()*3)];
      const sel = selectBurstBags(n, primary);
      if (!sel.includes(primary)) primaryAlwaysIn = false;
      if (sel.length !== n) countAlwaysRight = false;
      if (new Set(sel).size !== sel.length) allUnique = false;
      for (const c of sel) colorFreq[c]++;
    }
    ok(primaryAlwaysIn, "揀出嘅袋必定包含主要引爆嘅顏色");
    ok(countAlwaysRight, "揀出嘅袋數量 = rollBagCount() 嘅結果");
    ok(allUnique, "唔會有重複顏色");
    const total = colorFreq.green + colorFreq.purple + colorFreq.red;
    console.log("    顏色分佈 — 綠:", (colorFreq.green/total*100).toFixed(1)+"%",
                "紫:", (colorFreq.purple/total*100).toFixed(1)+"%",
                "紅:", (colorFreq.red/total*100).toFixed(1)+"%");
  }

  // ---- C. bagBurstChance 充能引爆率曲線 ----
  console.log("\\n[C] bagBurstChance 充能引爆率");
  {
    let monotonic = true;
    for (let c = 0; c < 20; c++) {
      if (bagBurstChance(c) > bagBurstChance(c+1)) { monotonic = false; break; }  // fail only on a decrease
    }
    ok(monotonic, "引爆率隨充能單調非遞減（升完封顶 0.9）");
    ok(bagBurstChance(0) > 0 && bagBurstChance(0) < 0.1, "零充能時引爆率低 (<10%)");
    ok(bagBurstChance(100) <= 0.9, "引爆率上限 0.9");
    // 充能幾多會達到大約 50% / 90%?
    let c50 = null, c90 = null;
    for (let c = 0; c <= 100; c++) {
      if (c50 === null && bagBurstChance(c) >= 0.5) c50 = c;
      if (c90 === null && bagBurstChance(c) >= 0.9) c90 = c;
    }
    console.log("    50% 引爆率需充能:", c50, " 90% 需充能:", c90);
    ok(c50 !== null && c90 !== null && c90 > c50, "充能愈多愈易引爆");
  }

  // ---- D. 福袋保底機制 (18 轉無袋強制出袋) ----
  console.log("\\n[D] 福袋保底機制");
  {
    const trials = 300;
    // 保底觸發 (spinsSinceBag=17 -> generateGrid 入面 ++ 成 18)：袋出現率應接近 100%
    let pityBagRate = 0;
    for (let i = 0; i < trials; i++) {
      S.spinsSinceBag = 17; S.spinsSinceBurst = 0;
      const g = generateGrid(88, null);
      if (g.flat().some(s => SYMBOLS[s] && SYMBOLS[s].type === "bag")) pityBagRate++;
    }
    // 無保底 (spinsSinceBag=0)：袋出現率細好多
    let normalBagRate = 0;
    for (let i = 0; i < trials; i++) {
      S.spinsSinceBag = 0; S.spinsSinceBurst = 0;
      const g = generateGrid(88, null);
      if (g.flat().some(s => SYMBOLS[s] && SYMBOLS[s].type === "bag")) normalBagRate++;
    }
    console.log("    保底袋出現率:", (pityBagRate/trials*100).toFixed(1)+"%, 一般:", (normalBagRate/trials*100).toFixed(1)+"%");
    ok(pityBagRate/trials > 0.95, "保底觸發時袋出現率接近 100%");
    ok(pityBagRate/trials > (normalBagRate/trials) * 3, "保底袋出現率明顯高於一般");
  }

  // ---- E. 數字爆发保底 (集齊 6 個數字圖案引爆福袋) ----
  console.log("\\n[E] 數字爆发保底");
  {
    const trials = 200;
    let pityBurstRate = 0;
    for (let i = 0; i < trials; i++) {
      S.spinsSinceBag = 0; S.spinsSinceBurst = 200;  // 超過保底 150
      if (countNumbers(generateGrid(88, null)) >= 6) pityBurstRate++;
    }
    let normalBurstRate = 0;
    for (let i = 0; i < trials; i++) {
      S.spinsSinceBag = 0; S.spinsSinceBurst = 0;
      if (countNumbers(generateGrid(88, null)) >= 6) normalBurstRate++;
    }
    console.log("    保底数字爆发率:", (pityBurstRate/trials*100).toFixed(1)+"%, 一般:", (normalBurstRate/trials*100).toFixed(1)+"%");
    ok(pityBurstRate/trials > 0.95, "保底觸發時數字爆发 (>=6) 出現率接近 100%");
    ok(pityBurstRate/trials > (normalBurstRate/trials) * 3, "保底数字爆发率明顯高於一般");
  }

  // ---- F. 實戰模擬：每個福袋遊戲嘅觸發頻率 ----
  console.log("\\n[F] 實戰模擬福袋觸發頻率 (200,000 轉)");
  {
    const N = 200000;
    S.spinsSinceBag = 0; S.spinsSinceBurst = 0;
    S.bagCharge = { green:0, purple:0, red:0 };
    const burstCount = { green:0, purple:0, red:0 };
    let numberBursts = 0, bagBursts = 0, totalBags = 0;
    for (let i = 0; i < N; i++) {
      const grid = generateGrid(88, null);
      const found = collectBags(grid);
      let burstColor = null;
      for (const color of ["green","purple","red"]) {
        if (found[color] > 0) {
          S.bagCharge[color] += found[color];
          if (rand() < bagBurstChance(S.bagCharge[color])) { burstColor = color; S.bagCharge[color] = 0; }
        }
      }
      const numCount = countNumbers(grid);
      const numBurst = numCount >= 6;
      if (numBurst) numberBursts++;
      if (burstColor || numBurst) {
        bagBursts++;
        const n = rollBagCount();
        const primary = burstColor || mostChargedBag();
        const sel = selectBurstBags(n, primary);
        totalBags += sel.length;
        for (const c of sel) burstCount[c]++;
      }
    }
    console.log("    福袋引爆频率: 1 每", (N/bagBursts).toFixed(1), "轉");
    console.log("    數字爆发次数:", numberBursts, "(1 每", (N/numberBursts).toFixed(0), "轉)");
    console.log("    平均每次引爆袋數:", (totalBags/bagBursts).toFixed(2));
    console.log("    各顏色引爆次數 — 綠:", burstCount.green, "紫:", burstCount.purple, "紅:", burstCount.red);
    ok(bagBursts > 0 && N/bagBursts > 5 && N/bagBursts < 60, "福袋引爆頻率合理 (5-60 轉一次)");
    ok(totalBags/bagBursts >= 1 && totalBags/bagBursts <= 3, "平均每次引爆 1-3 個袋");
    ok(burstCount.green > 0 && burstCount.purple > 0 && burstCount.red > 0, "三個顏色都会引爆");
  }

  // ---- G. 充能累積令引爆率上升 ----
  console.log("\\n[G] 充能累積效果");
  {
    // 比較：無充能 vs 高充能時，出现福袋圖案後其實際引爆率
    S.bagCharge = { green:0, purple:0, red:0 };
    let lowChargeBursts = 0, highChargeBursts = 0;
    const trials = 20000;
    for (let i = 0; i < trials; i++) {
      // 低充能
      S.bagCharge.green = 0;
      if (rand() < bagBurstChance(0)) lowChargeBursts++;
      // 高充能
      S.bagCharge.green = 8;
      if (rand() < bagBurstChance(8)) highChargeBursts++;
    }
    const lowRate = lowChargeBursts/trials, highRate = highChargeBursts/trials;
    console.log("    零充能引爆率:", (lowRate*100).toFixed(1)+"%, 充能8引爆率:", (highRate*100).toFixed(1)+"%");
    ok(highRate > lowRate * 1.5, "充能 8 嘅引爆率明顯高於零充能");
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