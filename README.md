# 發袋 FU DAI v6 — Lucky Fortune Slots

**熊貓機台風格 · 三色福袋 · 四個累積奖金（含隨機 Jackpot）· 集字母拼詞 · 鎖格集數字 · 百搭符號 · 4×5 棋盤 · 90% 核心回報率**

🎰 **Play:** https://ivanxxxx.github.io/slots/

## v7.12 changes — 真實賭場 RTP 模式（?mode=casino，独立入口＋独立存檔） (per user feedback, 2027-01-01)

用户要求：做一个真实赌场 RTP 的版本，分开一个入口，唔影响目前 online 嘅版本。背景：用户问咗赌场嘅累积奖/jackpot 係咪计埋入全局 RTP（係——真实赌场 RTP 係全局回报，包埋 jackpot），而真实赌场一般係 92-98%。

- **独立入口**：`https://ivanxxxx.github.io/slots/?mode=casino`。单一档案（无重复 base64 图），`CASINO_MODE` 喺脚本顶部偵测 `?mode=casino`。**默认版本（无参数）完全唔受影響**（版本tag 仍係 v7.11，行为不变）。
- **APK/HAP 封裝**：賭場版可封裝成安卓 APK（WebView wrapper）同鸿蒙 HAP（Web 組件載入 rawfile）。因為 WebView/rawfile 載入本地檔時未必帶到 query string，`CASINO_MODE` 加咗第二個啟動訊號：**檔案路徑含 "casino"**（`/casino/i.test(location.pathname)`，對 online 版本零影響——`/slots/` 路徑冇 "casino"）。封裝時將 index.html 複製做 `casino.html` 再載入即可啟動賭場模式。成品：`發袋賭場版.apk` / `發袋賭場版.hap`（Desktop）。
- **独立存档**：casino mode 用 `fudai_casino_profile_` / `fudai_casino_current` namespace，同默认版本完全隔离（jackpot 保底值唔同，混用会乱）。
- **版本标签**：casino mode 左下角显示 `v7.11-casino`，方便确认自己喺边个模式。
- **RTP 重新设计（sim 实测，N=300k）**：
  - 默认版本 ×1 总 RTP = **140.96%**（核心 90% + red-jackpot 24.8% + 888+ 大數字 25.1% + random-jp 0.8%）。
  - Casino 版本 ×1 总 RTP = **97.81%**（核心 75.2% + red-jackpot 8.4% + 888+ 大數字 13.4% + random-jp 0.8%）——正好喺真实赌场范围（92-98%）。
  - Casino 版本 ×8 总 RTP = 141%（符號轉移嘅「大注回饋」，同默认版本一致嘅設計）。
- **具体改动（只喺 casino mode 生效）**：
  - `PAYTABLE_K`：0.018695 → **0.0155**（核心派彩降低）。
  - `JACKPOT_MIN`：1500/3000/20000 → **500/1000/7000**（~1/3），令 red-jackpot 佔比由 24% 降到 ~8%（真实赌场一般将 5-15% 分配畀 jackpot）。
  - `PURPLE_BIG_NUM_CHANCE`：0.05 → **0.010**；`PURPLE_RANDOM_NUM_CHANCE`：0.01 → **0.002**（紫袋大數字注入減到 1/5）。
  - `DBL_HIGH_BOOST` 保持 0.45（保留翻倍投注嘅「感受差異」）。
- **关键限制（num88 底线）**：就算紫袋注入机会减到近零，purple-random-reward 都有 **~10% 底线**——因为 num88（面值 88 ≥ PURPLE_RANDOM_NUM_MIN=88）喺 base pool 入面，而且 ×1 时佢係激活符号（×3 权重），出现得好密。呢个底线改唔到（除非改 pool 或分类 threshold，但咁就改咗玩法）。
- **sim-rtp.js 新增环境变量**：`SIM_CASINO`（套用 casino 精确常量）、`SIM_K`/`SIM_BOOST`/`SIM_JPSCALE`（探索用）。`JACKPOT_MIN` 由 const 改咗做 let（casino 覆盖需要）。

## v7.11 changes — 翻倍投注提升高價符號出現率（「感覺」到翻倍） (per user feedback, 2026-12-31)

用户反饋：翻倍投注時派彩依旧係兔仔同魚為主，完全感觉唔到係翻倍投注。建議根據倍率增加老虎/龍/熊貓圖案。

- **符號權重轉移（buildPool）**：翻倍時，權重由低價符號（fish/rabbit）轉移到高價符號（tiger/dragon/panda）。**動物總權重保持不變** → 數字符號佔比不變 → **紫袋遊戲不受影響**（實測紫袋 RTP 喺所有乘數都穩定喺 ~5%）。
- **凹函數進度**：轉移強度 `t = (dblLevel/3)^0.5`，令第一次翻倍（×2）行最大一步，之后遞增但唔爆炸。高價符號佔比：×1=41% → ×2=56% → ×4=63% → ×8=67.5%。
- **翻倍提示 toast**：撳翻倍掣時彈出「🔥 翻倍 ×N！虎／龍／熊貓出現率增加，派彩放大！」，俾玩家明確反饋。
- **RTP 影響**：×1 不變（核心 90%）。翻倍時核心 RTP 上升：×2≈105%、×4≈126%、×8≈150%（总 RTP ×2≈146%、×4≈168%、×8≈191%）。呢個係「bet more, win more」嘅設計——翻倍投注更有回報感。
- **sim-rtp.js 修正**：對齊實際遊戲——(1) 紫袋派彩乘 dblMult()；(2) mini/minor/major 唔累積（留喺保底）＋派彩乘 dblMult()；(3) 新增 SIM_DBL 環境變數量度各乘數 RTP。

## v7.10 changes — 数字奖励面值随翻倍投注放大 (per user feedback, 2026-12-31)

用户要求：投注游戏同紫袋游戏嘅数字奖励图案都应该根据翻倍而变大（基础 8/18/38/68/88 → ×2 = 16/36/76/136/176，如此类推），并重新设计 188–8888 随机奖励。

- **显示层缩放**：`drawSymbol` 数字渲染改为 `s.value × 2^dblLevel`。所有滚轮、锁格、飞过大数字嘅显示面值都跟翻倍放大（×2/×4/×8）。符号身份（num8/num18/…）不变，净系显示数值缩放。
- **不保留基础数字**：翻倍后唔会同时显示基础数字（例如不会「8 (16)」咁样）。符号净系一个显示值＝基础×乘数，保持画面简洁同埋同派彩一致。
- **188–8888 随机奖励重新设计**：同样线性缩放（×2: 376/576/776/1376/1776/3776/11776/13776/17776；×8: 8888→71104）。分类（≥88＝随机奖励、唔计入核心 RTP）维持用基础值判断，所以符号嘅「随机奖励」身份唔会变（num68 基础 68 < 88，即使 ×2 显示 136 都仍然係普通锁格数字）。
- **锁格 toast 同步**：「大數字锁格！」提示嘅累加值改为缩放后嘅值，同滚轮显示一致。
- **激活图案修正**：原本 ×2 时 grid 用 num8 fallback 但 HUD 显示投注档符号（不一致）。而家 fallback 改为跟随基础投注档符号，HUD 显示＝基础×乘数＝有效投注额，激活图案永远同你嘅投注匹配。
- **紫袋派彩一致性**：`endPurpleGame` 派彩＝面值 × BONUS_SCALE × 翻倍乘数＝显示值 × BONUS_SCALE，本来就一致，无需改动。
- **RTP 不变**：纯显示层改动（派彩公式 v7.8 已经含翻倍乘数），sim 喺 ×1 量度，无需重校準。

## v7.9 changes — BIG/MEGA WIN threshold 跟翻倍乘数线性缩放 (per user feedback, 2026-12-31)

- 用户要求：BIG WIN 同 MEGA WIN 嘅出现都根据倍数线性改变。
- **BIG WIN count-up threshold 缩放**：原本固定 800 积分，而家改为 `800 × 翻倍乘数`（×1/×2/×4/×8 → 800/1600/3200/6400）。派彩超过 threshold 先出「由 0 数起」全屏动画，否则出细 winBanner。
- **MEGA WIN 标签**：用 `ratio >= 100`（amount/bet），bet 已含翻倍乘数，所以本身就线性跟随，无需改动。
- **纯视觉改动**：只影响派彩动画触发，不影响实际派彩，所以 RTP 不变（无需重校準）。

## v7.8 changes — 翻倍投注影响红袋/紫袋奖励＋jackpot 累积重构 (per user feedback, 2026-12-31)

用户反馈：翻倍投注玩红袋同紫袋冇翻倍效果，好难赢回本。加上两个条件：mini/minor/major 唔要累积、RANDOM jackpot 保持累积。

- **MINI/MINOR/MAJOR 唔再累积**：改为固定派彩＝保底（1,500/3,000/20,000）× 翻倍乘数（`2^dblLevel`）。`accumulateJackpots` 唔再累积佢哋；顶部显示同实际派彩一致（翻倍时显示×2/×4/×8）。旧存档嘅累积值载入时重置做保底。
- **RANDOM jackpot 保持累积**：`accumulateJackpots` 只累积 RANDOM（用有效投注额，翻倍投注令佢累积更快）。派彩＝累积池（唔再乘翻倍乘数，避免重复计算）。
- **紫袋派彩×翻倍乘数**：锁格数字派彩＝面值 × `2^dblLevel`（全屏×2 之后先乘）。
- **效果**：翻倍投注（×2/×4/×8）而家会影响红袋（mini/minor/major 固定派彩×乘数）同紫袋（面值×乘数）奖励；RANDOM 透过更快累积受影响。
- **RTP 重新校準**：`PAYTABLE_K = 0.018695`，核心 RTP **89.89%**。总 RTP ~142%。

## v7.7 changes — 红袋字母动画＋随机交错＋紫袋数字保留 (per user feedback, 2026-12-31)

- **红袋字母动画**：字母符号加咗脉动光暈（随时间呼吸，相位偏移令唔同格错开）＋收集时喺字母格位置灑火花。
- **字母随机交错**：字母数量由固定 1 个/转改为随机（28% 无、54% 一个、13% 两个、5% 三个），实现“一下多字母一下无字母”嘅交错。**中獎率維持不變**：因为变異会令拼词更容易完成（threshold 效应），平均数量 calibrated 到 ~0.95（而非 1.0），sim 验证红袋 jackpot RTP 维持 ~26%（同 v7.6 一致）。
- **紫袋数字保留**：集齐 6 个数字爆发入紫袋游戏时，爆发棋盤嘅数字会保留做锁定（`S.pendingPurpleLocks` → `startPurpleGame` 初始化 `lockedGrid`），唔再清走。普通紫袋引爆（非数字爆发）仍然由空棋盤开始。
- **RTP 重新校準**：`PAYTABLE_K = 0.018646`，核心 RTP **90.01%**。总 RTP ~143%。

## v7.6 changes — 福袋充能保存＋第一列移除百搭 (per user feedback, 2026-12-31)

- **福袋充能保存**：用户发现刷新后福袋充能会重置。根因：save 系统（`saveGame`/`loadProfile`/`defaultSave`）冇储存 `bagCharge`。修复：三个函数都加入 `bagCharge`；充能变动时（collectBags 循环＋triggerBagBursts）主动 `markDirty()`；载入旧存档（无 bagCharge 字段）时安全回落 0。
- **第一列移除百搭**：用户要求第一列（最左 reel，`grid[0]`）唔好有百搭图案。`generateGrid` 嘅绿袋（`WILD_INJECT_RATE`）同普通游戏（`BASE_WILD_INJECT_RATE`）百搭注入循环由 `r=0` 改为 `r=1`，跳过第一列。实测第一列 0 百搭，其他列注入正常。
- **RTP 重新校準**：第一列移除百搭令派彩减少（尤其绿袋），`PAYTABLE_K` 由 0.016205 上调到 **0.018722（+15.5%）** 补偿，核心 RTP 维持 **89.97%**。总 RTP ~141.5%。

## v7.5 changes — 移除福袋标签＋大奖金派彩动画 (per user feedback, 2026-12-31)

- **移除福袋标签**：三个福袋下方的「MINI / MINOR / MAJOR」文字标签已移除（用户要求）。福袋本体同充能效果不变。
- **大奖金派彩动画**：单次旋转派奖超过 **800 积分**（`BIG_WIN_THRESHOLD`），就出全屏「由 0 数起」嘅派彩动画（取代原本静态嘅 BIG/MEGA WIN 显示）。标签睇倍数：ratio ≥100 → MEGA WIN，否则 BIG WIN。≤800 积分嘅细奖维持细 winBanner。
- **免费游戏总奖励**：免费游戏结束时嘅总结算 count-up 标签注明「🎁 免費遊戲總獎勵 🎁」，同单次大奖景区别。
- **实现**：抽出共用 `countUpBigWin(total, label, dur)` helper（`_countUpGen` 保证新动画接管、旧动画停低）；`hideWinDisplays()` 会停低进行紧嘅动画。

## v7.4 changes — RANDOM jackpot 改名 JACKPOT (per user feedback, 2026-12-31)

- **用户要求：将 random 奖励改名叫 jackpot**。第四个累积奖金（保底 100,000 积分、每个付费旋转随机引爆）的显示名由「RANDOM」改为「JACKPOT」。
- 改动位：顶部奖金列标签、派彩表（`JACKPOT（随机）`）、引爆 toast（`🎰 JACKPOT 引爆！`）。内部 key `random`／class／id 保持不变（存档兼容）。
- **顺手修正**：派彩表「回报率 约 98%」已过时（v7.1 起核心目标为 90%），改为「约 90%」。

## v7.3 changes — 普通游戏随机百搭＋隐藏链接 (per user feedback, 2026-12-31)

- **普通投注游戏加入随机百搭**：新增 `BASE_WILD_INJECT_RATE = 0.02`——普通游戏（非免费游戏）每个普通格有 2% 机会变百搭，百搭代替任何动物图案完成连线。实测注入率 ~1.94%。
- **RTP 重新校準**：因为普通游戏派彩上升（base 37.1%→41.5%），`PAYTABLE_K` 由 0.017960 下调到 **0.016205（−9.8%）**，核心 RTP 维持 **90.11%**。总 RTP ~141%。
- **隐藏链接设定余额**：`?bal=<积分>` 参数设定余额（1 元 = 10 积分）。例如 `?bal=1000000` = 100 万元。打开后设定余额＋保存，然后自动清走 URL 参数（刷新不会重复设定）。
- **sim-rtp.js**：修正过时的「98%」讯息文字，改为动态引用 `CORE_TARGET`。

## v7.2 changes — 保存進度可靠性 (per user feedback, 2026-12-31)

- **修正：刷新後累积奖金跌返保底**。用戶發現刷新後 jackpot 變返保底。根因唔係 save 邏輯錯（jackpot 有被保存），而係**時序**：mobile 瀏覽器 `beforeunload` 不可靠＋定期 save 每 2 秒先一次，刷新太快會漏保存。
- **修復**：(1) 加 `pagehide` 事件監聽（mobile 刷新／導航最可靠觸發）；(2) `markDirty()` 改做 **250ms debounce**（任何改動 250ms 內保存，唔使等 2 秒）；(3) `accumulateJackpots()` 直接 `markDirty()`（jackpot 累積即時標記）。
- 保留每 2 秒定期 save＋`beforeunload`＋`visibilitychange` 做後備。

## v7.1 changes — RTP 重新平衡 (per user feedback, 2026-12-31)

- **调低普通游戏派彩**：`PAYTABLE_K` 由 0.019522 下调到 **0.017960（−8%）**——基础线／绿袋／红袋嘅每次派彩少 8%。（最低 1 积分保底不变，所以细奖唔受影响。）
- **加快累积奖金速度**：`JP_RATE` 上调 **30%**（mini 0.004→0.0052、minor 0.006→0.0078、major 0.010→0.013、random 0.004→0.0052）——四个累积奖金每个付费旋转累积快 30%。
- **影响**：核心 RTP（base+green+red-line+purple）由 97.74% 降到 **90.08%**；总 RTP 由 ~147% 降到 **~141%**。注意：因为 jackpot 有保底（floor 主导），加快累积速度令奖金数字升快咗（更刺激），但对 jackpot RTP 嘅提升有限（红袋 jackpot ~25%、随机 jackpot 0.72%→0.84%）。
- **sim-rtp.js**：核心目标由 0.98 改为 `CORE_TARGET = 0.90`（同人手设定嘅 K 一致，避免 solve 步骤覆盖）。

## v7.0 changes — 用户系统 (per user feedback, 2026-12-31)

- **可选登入**：topbar 新增 👤 按钮。玩家可以输入用户名登入（可选，不登入都玩到）。
- **自动保存进度**：余额、投注设定、显示单位、静音、累积奖金全部自动保存到浏览器（localStorage）。每 2 秒（如有改动）＋切后台／关页时保存。刷新／重开游戏进度不会丢失。**所有人（包括未登入嘅游客）都自动保存**——避免玩家丢失进度。
- **每日奖励**：**登入玩家**每个日历日第一次开游戏时派 **1,000 元（10,000 积分）**入余额（新profile当天唔派，由第二日开始）。每分钟检查一次（捕捉午夜后第一次活动）＋切回前台时检查。
- **技术说明**：游戏系静态 GitHub Pages（无后端），所以存档用 **localStorage（跟设备）**——同一浏览器内进度保存，但**换机唔同步**。以后如需跨设备同步，可接 Firebase/Supabase（存档逻辑可重用）。登入 modal 内已注明呢个限制。

## v6.9 changes (per user feedback, 2026-12-31)

- **「0 积分」修复**：派彩公式係 `基礎倍數 × PAYTABLE_K × 注碼`。魚（最低符號，倍數 4）喺低注碼時派彩 <1（如 bet 8 → 0.62），向下取整就變「0 积分」。而家**任何中獎至少派 1 积分**（`Math.max(1, payout)`），彻底消除「0 积分」。大奖（熊猫／龙）唔受影响。
- **紫袋 88+ 改随机奖励**（用户建议）：锁格 ≥88 积分（88/188/288/388/688/888/1888/5888/6888/8888）属**随机奖励**，唔计入 98% 核心回报率。紫袋核心淨低 8/18/38/68（~4.9%），88+ 随机奖励 ~24.3%（排除喙核心外）。
- **188–688 出现率 3% → 5%**（用户要求）。
- **数字爆发 → 紫袋**：一屏集齐 **6 个**数字图案（原本 8 个）就引爆**紫袋**（集数字游戏），主题一致。喺基础游戏同红/绿袋免费游戏都生效。
- **RTP 结果**：因为紫袋 88+ 排除咗，核心紫袋变细，`PAYTABLE_K` 由 0.016792 回升到 **0.019522（+16%）**——基础线／绿袋／红袋派彩反而比无大数字版本（K=0.017544）**高 ~11%**。核心 RTP 97.74% ✓。全计落去总 RTP ≈147%（紫袋 88+ 随机奖励 24% ＋ 红袋 jackpot 24% ＋ 随机 jackpot 0.7% 都係额外惊喜）。

## v6.8 changes (per user feedback, 2026-12-31)

- **免费游戏 HUD 可拖动＋可收起**：字母收集框（红/绿袋）同锁格框（紫袋）加咗头部（⠿ 拖动把手＋▾ 收起掣），可以拖去画面任何位置、或者收细做小药丸。位置／收起状态会保留。

## v6.7 changes (per user feedback, 2026-12-31)

- **移除「随机奖励／1%」字眼**：紫袋提示框／赔率表／toast 唔再显示「随机奖励」分类同「1%」概率，保留惊喜感。提示框只话「有机会出大数字 188–8888」。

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

## RTP ≈ 90% core (Monte Carlo tuned; jackpots excluded)

`sim-rtp.js` evals the game's actual script, runs 1.5M spins (including all bonus games, jackpot accumulation, letter collection, lock-and-respin and the green wild injection), and solves for `PAYTABLE_K`. **`BONUS_SCALE` is pinned to 1.0** so the purple payout equals the locked numbers' face-value sum (数字即派彩). The green wild-injection rate (`WILD_INJECT_RATE = 0.12`) was tuned so the green game stays exciting without dominating the RTP.

**v6: the four jackpots (MINI/MINOR/MAJOR/RANDOM) are excluded from the core target** (user decision — 纯随机开心派奖). The tuner solves `base + green + red-line + purple = CORE_TARGET` (core RTP). **v7.1: core target lowered from 98% to 90%** (`CORE_TARGET = 0.90`, user decision — 调低普通游戏派彩、加快累积奖金速度). Current verified core RTP at bet 88: **90.11%** (`PAYTABLE_K = 0.016205`, v7.3). The random jackpot (100,000 积分 floor) contributes an analytical ~0.84% on top (trigger chance 1/360,000 × floor + accumulation rate).

**v6.9: purple locks ≥88 积分 are ALSO excluded from the 98% target** (user decision — 随机奖励). The purple core is now only the small base-pool numbers 8/18/38/68 (~4.9%); the 88+ random rewards contribute ~24.3% on top. Because the purple core shrank so much, `PAYTABLE_K` rose from 0.016792 (v6.5) to 0.019522 — base/green/red-line payouts are now ~11% HIGHER than the no-big-numbers baseline (0.017544). Any win also pays a minimum of 1 积分 (fixes "0 积分" from low-symbol wins at low bets; does not affect the bet-88 calibration since bet-88 wins are already ≥1).

Component breakdown at bet 88 (approx, v6.9): base payline ~40%, **green ~43%**, red line-wins ~9%, **purple core ~5%**; excluded extras: purple 88+ random reward ~24%, red jackpots ~24%, random jackpot ~0.7%. All-in RTP ≈147%. Bonuses trigger ~1 per 17 spins.

**Note on bet size:** the jackpot floors (1,500/3,000/20,000/100,000) and the purple face-value payouts are fixed 积分 amounts that do **not** scale with the bet. So the effective RTP is higher at low bets and ≈90% core at bet 88. This is inherent to fixed-floor jackpots + face-value purple payouts; raise the bet for the tuned 90% figure.

## Testing

1. **`node test-logic.js`** — 39 logic tests (payline + wild evaluation, grid generation, RNG, burst curve, letter game, purple lock-and-respin, four-jackpot accumulation incl. random, `selectBurstBags`).
2. **`node test-burst.js`** — 16 burst-logic tests (burst-count distribution, bag selection, charge curve, pity, live burst frequencies).
3. **`node sim-rtp.js`** — RTP tuner + verifier (`SIM_NOWRITE=1` to measure only; `SIM_WILD=<rate>` to override the wild-injection rate; `SIM_BET` / `SIM_N` to set bet / spin count).
4. **`?debug=1`** — on-screen panel to manually detonate 🟢/🔴/🟣/all bags.
5. **`?burst=<green|red|purple|all>`** — auto-triggers the chosen bag game on load (auto-clicks spin after ~2s so screenshots capture both the notice and the game).
6. **`?charge=<green:N,purple:N,red:N>`** — sets bag charge on load (visual test for the coin overlay).

## Tech

Single self-contained HTML file (the three bag images are embedded as base64 WebP data URIs). No dependencies, no build step, no backend, no tracking. PWA with offline service worker. All audio synthesized via WebAudio (zero audio assets).

**User system (v7.0):** optional login (username) + auto-save of progress to **localStorage** (device-local, no backend) + a daily 1,000 元 bonus for logged-in players. Because the site is static (GitHub Pages), progress is saved per-browser and does **not** sync across devices; a Firebase/Supabase backend can be added later for cross-device accounts (the save logic is reusable).

**Versioning & cache:** the game shows its version in the bottom-left corner (and in the console), e.g. `v6.3` — check it to confirm you're on the latest build. The service worker is **network-first** (online always fetches the newest `index.html`/`sw.js`, offline falls back to cache), so browser/SW cache no longer pins players to an old version.

## Verified

- 39/39 logic tests pass (`node test-logic.js`).
- 16/16 burst-logic tests pass (`node test-burst.js`).
- RTP simulation verifies core ≈90% (`node sim-rtp.js`, 1.5M spins; jackpots excluded per v6, core target lowered to 90% per v7.1).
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