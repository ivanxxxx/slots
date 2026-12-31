// Measure purple-game locked-cell statistics to inform the payout formula.
const fs = require("fs");
const html = fs.readFileSync(__dirname + "/index.html", "utf8");
const src = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const noop = () => {};
const ctxStub = new Proxy({}, { get: (t,p) => { if (p==="createLinearGradient"||p==="createRadialGradient") return ()=>({addColorStop:noop}); if (p==="measureText") return ()=>({width:10}); return typeof p==="string"?noop:undefined; }, set: ()=>true });
function stubEl(){ return { classList:{add:noop,remove:noop,toggle:noop,contains:()=>false}, style:{}, dataset:{}, addEventListener:noop, appendChild:noop, setAttribute:noop, textContent:"", innerHTML:"", title:"", clientWidth:500, clientHeight:300, getContext:()=>ctxStub, getBoundingClientRect:()=>({left:0,top:0,width:500,height:300}), querySelector:()=>stubEl(), querySelectorAll:()=>[] }; }
const els={};
global.document={ getElementById:(id)=>(els[id]=els[id]||stubEl()), createElement:stubEl, querySelector:()=>stubEl(), querySelectorAll:()=>[], addEventListener:noop };
global.window={ innerWidth:500, innerHeight:800, devicePixelRatio:2, addEventListener:noop, AudioContext:null, webkitAudioContext:null };
global.navigator={ vibrate:null };
global.localStorage={ _d:{}, getItem(k){return this._d[k]??null;}, setItem(k,v){this._d[k]=String(v);} };
global.performance={ now:()=>Date.now() };
global.requestAnimationFrame=noop;
global.location={ href:"https://example.com/slots/", protocol:"https:" };
global.clearTimeout=noop; global.setTimeout=(fn)=>0;

const code = `
;(function(){
  for (const BET of [8, 18, 38, 68, 88]) {
    const GAMES = 8000;
    let totalLocked = 0, totalSum = 0, fullScreens = 0;
    S.spinsSinceBag = 0; S.spinsSinceBurst = 0;
    for (let g = 0; g < GAMES; g++) {
      const lockedGrid = Array.from({length:REELS}, () => Array(ROWS).fill(null));
      let misses = 0, spins = 0;
      while (spins < 80) {
        spins++;
        S.spinsSinceBag = 0; S.spinsSinceBurst = 0;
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
      const locked = lockedGrid.flat().filter(Boolean);
      totalLocked += locked.length;
      totalSum += locked.reduce((a,s)=>a+SYMBOLS[s].value, 0);
      if (locked.length >= REELS*ROWS) fullScreens++;
    }
    const avgSum = totalSum/GAMES;
    // purple RTP if payout = raw sum (no scaling), assuming ~1 game per 24 spins
    const rtpRaw = (avgSum/24)/BET;
    console.log("BET="+BET+": avg locked cells="+(totalLocked/GAMES).toFixed(2)+
      ", avg value sum="+avgSum.toFixed(1)+
      ", sum/bet="+(avgSum/BET).toFixed(2)+"x"
      +", purple RTP if raw-sum payout≈"+(rtpRaw*100).toFixed(1)+"%");
  }
})();
`;
eval(src + code);