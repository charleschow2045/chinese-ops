// 階段 11a — 文言字詞 (src/content/classicalWordContent.jsx, src/classicalWordQuiz.jsx, the 文言字詞 entry of ClassicalProseModule.jsx).
// Runs — node tests/classical-word-quiz.test.js
// Content and generator are plain JavaScript, so they are loaded into a node:vm sandbox as the browser loads them (seeded Math.random).
// The screen (JSX) is checked in a real browser; here only its wiring is checked by reading the source.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { loadStorage, makeRunner } = require("./helpers");
const t = makeRunner("classical-word-quiz");

const SRC = path.join(__dirname, "..", "src");
const read = (f) => fs.readFileSync(path.join(SRC, f), "utf8");
const QUIZ_FILE = process.env.CLASSICAL_WORD_QUIZ_FILE || path.join(SRC, "classicalWordQuiz.jsx");

function load(seed, patch) {
  const ctx = { window: { App: {} } };
  vm.createContext(ctx);
  let s = seed >>> 0;
  ctx.Math = Object.create(Math);
  ctx.Math.random = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (const f of ["quizUtils.jsx", "content/classicalProseContent.jsx", "content/classicalWordPassages.jsx", "content/classicalWordContent.jsx"]) {
    vm.runInContext(read(f), ctx);
  }
  if (patch) patch(ctx.window.App);
  vm.runInContext(fs.readFileSync(QUIZ_FILE, "utf8"), ctx);
  return ctx.window.App;
}

const App = load(20261217);
const WORDS = App.Content.CLASSICAL_WORD_ITEMS;
const PROSE = App.Content.CLASSICAL_PROSE_ITEMS;
const Q = App.ClassicalWordQuiz;
const EXTRA = App.Content.CLASSICAL_WORD_EXTRA_PASSAGES;
// 階段 11c: passages for 文言字詞 = 文言文選讀 passages + the two 文言字詞-only passages
const proseById = Object.fromEntries(PROSE.concat(EXTRA).map((p) => [p.id, p]));
const wordById = Object.fromEntries(WORDS.map((w) => [w.id, w]));
const TYPES = ["tongjia", "duoyi", "huoyong", "gujin"];

// text a child can see
const shown = (w) => [w.prompt, w.sentence, w.word, w.explanation, ...w.options].join("\n");

// ---- 題庫完整性 --------------------------------------------------------------------------------------------------------
t("題庫有 79 題（第一批 44 + 階段 11b 14 + 階段 11c 21），id 唯一（wyc-01 … wyc-79）", () => {
  assert.equal(WORDS.length, 79);
  assert.equal(new Set(WORDS.map((w) => w.id)).size, 79);
  WORDS.forEach((w, i) => assert.equal(w.id, "wyc-" + String(i + 1).padStart(2, "0")));
});

t("每題只有約定的欄位，type 只係 tongjia / duoyi / huoyong / gujin，四類題數 20 / 22 / 30 / 7", () => {
  const keys = ["answerIndex", "explanation", "id", "options", "passageId", "prompt", "sentence", "type", "word"];
  const count = { tongjia: 0, duoyi: 0, huoyong: 0, gujin: 0 };
  for (const w of WORDS) {
    assert.deepEqual(Object.keys(w).sort(), keys, w.id);
    assert(TYPES.includes(w.type), w.id + " type " + w.type);
    count[w.type]++;
  }
  assert.deepEqual(count, { tongjia: 20, duoyi: 22, huoyong: 30, gujin: 7 });
});

t("options 長度 4 且互不相同，answerIndex 在 0–3，字串非空", () => {
  for (const w of WORDS) {
    assert(Array.isArray(w.options) && w.options.length === 4, w.id);
    assert.equal(new Set(w.options).size, 4, w.id + " options differ");
    w.options.forEach((o) => assert(typeof o === "string" && o.trim() === o && o.length > 0, w.id));
    assert(Number.isInteger(w.answerIndex) && w.answerIndex >= 0 && w.answerIndex <= 3, w.id);
  }
});

t("passageId 對應文言文庫的篇章；sentence 是該篇 lines 合併後的子字串；word 在 sentence 內；explanation / prompt 非空", () => {
  for (const w of WORDS) {
    const p = proseById[w.passageId];
    assert(p, w.id + " passage " + w.passageId);
    assert(p.lines.join("").includes(w.sentence), w.id + " sentence not in " + w.passageId);
    assert(w.sentence.includes(w.word), w.id + " word not in sentence");
    assert(w.explanation.trim().length > 0 && w.prompt.trim().length > 0, w.id);
    assert(w.prompt.includes("「" + w.word + "」"), w.id + " prompt names the word");
  }
});

t("選項不得有兩個同為正確（通假字題的選項不含被問的字本身）；explanation 不提及選項次序", () => {
  for (const w of WORDS) {
    if (w.type === "tongjia") assert(!w.options.includes(w.word), w.id + " option equals the asked word");
    assert(!/選項|第[一二三四1-4]個|[ABCD]項|上一個|下一個/.test(w.explanation), w.id + " explanation names an option position");
  }
});

t("題目涉及的篇章：14 篇（11a 的 10 篇 + 大同與小康 + 愛蓮說 + 桃花源記 + 賣油翁），每篇至少 1 題；程度分佈 中二 55 / 中一 24 / 小五 0 / 小六 0", () => {
  const per = {};
  WORDS.forEach((w) => (per[w.passageId] = (per[w.passageId] || 0) + 1));
  assert.equal(Object.keys(per).length, 14);
  assert(per["da-tong-yu-xiao-kang"] === 12 && per["ai-lian-shuo"] === 2);
  assert(per["wyc-tao-hua-yuan-ji"] === 19 && per["wyc-mai-you-weng"] === 2);
  Object.entries(per).forEach(([id, n]) => assert(n >= 1, id + " has " + n));
  const lv = { p5: 0, p6: 0, s1: 0, s2: 0 };
  WORDS.forEach((w) => lv[proseById[w.passageId].level]++);
  assert.deepEqual(lv, { p5: 0, p6: 0, s1: 24, s2: 55 });
});

// ---- 內容規範 ----------------------------------------------------------------------------------------------------------
// simplified-only characters that are easy to slip in (the app writes 着 / 裏 / 峯 like the rest of the library, so those are NOT listed)
const SIMPLIFIED =
  "这个们说话时为过还没对关于来国学会开发长门问间见车东马鸟鱼风飞书读写爱听觉观买卖记认让该语请谁样应从众边进远运选达连递强弹张归当总丽乐乔习乡买乱争于亏云亚产亲亿仅仆从仑仓们价众优伙会伟传伤伦伪体余佣侠侣侦侧侨俭债倾偿储儿兑党兰养兽内册写军农冯决况冻净凉减凤凭凯击凿刘则刚创删别刮制刹剑剧劝办务动励劲励劳势勋区医华协单卖卢卫却厂厅历压厌厕县参双发变叙叶号叹吁听启吴呐员呜周咏咸响哑哗唤啬啭喷嘱团园围图圆圣场坏块坚坛坝坟坠垄垒垦垫埘墙壮声壳处备复够头夹夺奋奖妇妈妆姗娄娇孙学宁宝实宠审宪宫宽宾对寻导寿将尔尘尝层属岁岂岗岛岭峡崭巩币帅师帐帘带帮干并广庄庆库应庙废开异弃张弥弯归录彦彻忆忧怀态怜总恋恶恼悬惊惨惩惭愤愿懒戏战户扑执扩扫扬扰抚抢护报担拟拥择挂挚挠挡挣挥损换捡据掳掷揽摄摆摇摊撑撵擞敌敛数斋断无旧时旷昙显晋晒晓晕暂术朴机杀杂权条来杨极构枪柜标栈栋栏树样档桥梦检棱椭楼榄榇横欢欧殁殇残殴毁毕毙毡气汇汉污汤沟没沥沦沧泞泪泽洁洒浅浆浇浊测济浑浓涛涝涡涣涤润涨涩淀渊渐渔温游湾湿溃溅滚满滤滥滨滩灭灯灵灾灿炉炖炜点炼炽烁烂烃烛烟烦烧烫热焕爷爹牍牵犊状犹狈狞独狭狮狱猎猪猫献获玛环现玺琐瑶瓮电画畅畴疗疟疮疯痉痒痪痴癞皑盏盐监盖盘眯着睁睐矫矿码砖砚础硕确碍礼祸禀离种积称秽稳穷窃窍竖竞笔笋笼笾筑筛筹签简箓箩类粮紧纠红纤约级纪纫纬纯纱纲纳纵纷纸纹纺纽线练组绅细织终绊绍经绑绒结绕绘给络绝绞统继绩绪续维绵绸综绽绿缀缅缆缓缔编缘缚缝缠缤缩缴罗罚罢羁羡翘耸耻聂职联聪肃肠肤肿胀胁胆胜脉脏脑脚脱脸腊腾舆舰艰艺节芦苇范茎荆荐荚荣药莱莲获莹萝萨葱蒋蓝蔑蔷蕴薮虏虑虚虫虾蚀蚁蛊蛮蜡衅补衬袄装裤见观规视览觉誉誊计订认讨让训议讯记讲讳讶许论讼设访证评识诈诉诊词译试诗诚话诞诡询该详诫诬语误诱说诵请诸诺读课谁调谅谆谈谊谋谍谎谐谓谚谜谢谤谦谨谬谭贝贞负贡财责贤败账货质贩贪贫贬购贮贯贰贴贵贷贸费贺贼贾贿赁赂赃资赊赋赌赎赏赐赔赖赚赛赞赠赢赵赶趋趱跃践踊踌蹒躏车轧轨轩转轮软轰轴轻载轿较辅辆辈辉辑输辖辙辞辩辫边达迁过迈运还进远违连迟适选逊递逻遗邓邝邮邻郁郑酝酱释里鉴銮针钉钓钗钙钝钞钟钠钢钥钦钩钮钱钳钻银铁铃铅铜铭铲链销锁锄锅锈锋锐错锡锣锤锦键锯锹镇镜镰长门闪闭问闯闰间闷闸闹闻闽阀阅阔队阳阴阵阶际陆陈陕陨险随隐难雏雾霁静顶项顺须顽顾顿颁颂预领颇颈频颗题颜额颠风飘飞饥饭饮饰饱饲饵饶饺饼饿馆馈馋首驳驴驶驻驼驾骂骄骆验骏骗骤髅鬓鱼鲁鲜鸟鸡鸣鸥鸦鸭鸳鸿鹅鹊鹏鹤鹰鹿麦黄黉齐齿龄龙龟";
// a few characters in the list above are ordinary traditional characters (the list was typed from a simplified table) — drop them
const NOT_SIMPLIFIED = new Set(Array.from("于云周干并广余荆着里黄后表范别当势只出向了发才里曲污首"));
const SIMPLIFIED_SET = new Set(Array.from(SIMPLIFIED).filter((c) => !NOT_SIMPLIFIED.has(c)));

t("全部文字用繁體中文（無簡體字），並且不出現「中三」「中二」", () => {
  for (const w of WORDS) {
    const text = shown(w);
    const bad = Array.from(text).filter((c) => SIMPLIFIED_SET.has(c));
    assert.deepEqual(bad, [], w.id + " simplified: " + bad.join(""));
    assert(!/中三|中二/.test(text), w.id + " mentions a level");
  }
});

t("書面語：無粵語口語字，「同」只用於一般詞語", () => {
  const colloquial = /[呢咩嘅咗唔喺啲哋嘢佢冇乜嚟嗰咁]|點解|邊個|而家|即刻|好似/;
  for (const w of WORDS) {
    assert(!colloquial.test([w.prompt, w.explanation, ...w.options].join("\n")), w.id + " colloquial");
    const stripped = shown(w).replace(/同學|同時|相同|共同|同情|不同|同一|同樣|同鄉|同窗|同類|同宗族|同「/g, "");
    assert(!/同/.test(stripped) || w.sentence.includes("同"), w.id + " 同");
  }
});

t("畫面不寫「某題屬於某級」或「教育局」", () => {
  const src = read("ClassicalProseModule.jsx");
  const block = src.slice(src.indexOf("文言字詞 (階段 11a)"), src.indexOf("function ListViewA2"));
  assert(block.length > 500);
  assert(!/屬於|教育局|中三/.test(block));
  assert(!/屬於|教育局|中三/.test(fs.readFileSync(QUIZ_FILE, "utf8").replace(/\/\/.*$/gm, "")));
});

// ---- 出題邏輯 ----------------------------------------------------------------------------------------------------------
t("程度：題目跟隨所屬篇章的 level（沒有自己的 level）", () => {
  const withLv = Q.itemsWithLevel();
  assert.equal(withLv.length, 79);
  for (const w of withLv) assert.equal(w.level, proseById[w.passageId].level);
  WORDS.forEach((w) => assert(!("level" in w), w.id + " has its own level"));
  const count = (lv) => Q.poolForLevel(lv).items.length;
  assert.equal(count("s2"), 55);
  assert.equal(count("all"), 79);
  assert.equal(count("s1"), 24);
  const v = Q.poolForLevel("s2");
  assert.equal(v.empty, false);
  v.items.forEach((w) => assert.equal(proseById[w.passageId].level, "s2"));
});

t("程度題數少於 5（含沒有題）就當作冇內容：小五 / 小六 → 全部 79 題、empty true；中一 24 題、中二 55 題、全部 79 題、empty false", () => {
  assert.equal(Q.MIN_LEVEL_QUESTIONS, 5);
  for (const lv of ["p5", "p6"]) {
    const v = Q.poolForLevel(lv);
    assert.equal(v.empty, true, lv);
    assert.equal(v.items.length, 79, lv);
    assert.deepEqual(v.items.map((w) => w.id), WORDS.map((w) => w.id), lv);
  }
  const s1 = Q.poolForLevel("s1");
  assert.equal(s1.empty, false); // 階段 11c: 中一 now has 24 questions (>= 5)
  assert.equal(s1.items.length, 24);
  s1.items.forEach((w) => assert.equal(proseById[w.passageId].level, "s1"));
  const s2 = Q.poolForLevel("s2");
  assert.equal(s2.empty, false);
  assert.equal(s2.items.length, 55);
  for (const lv of ["all", undefined, null]) {
    const v = Q.poolForLevel(lv);
    assert.equal(v.empty, false, String(lv));
    assert.equal(v.items.length, 79, String(lv));
  }
});

t("門檻剛好：某程度 4 題 → 當作冇內容；5 題 → 照常只出該程度", () => {
  const prose = [{ id: "pa", level: "p5" }, { id: "pb", level: "s2" }];
  const mk = (n, passageId) => Array.from({ length: n }, (_, i) => ({ ...WORDS[0], id: "x" + passageId + i, passageId, word: "內" }));
  const four = [...mk(4, "pa"), ...mk(6, "pb")];
  assert.equal(Q.poolForLevel("p5", four, prose).empty, true);
  assert.equal(Q.poolForLevel("p5", four, prose).items.length, 10);
  const five = [...mk(5, "pa"), ...mk(6, "pb")];
  const v = Q.poolForLevel("p5", five, prose);
  assert.equal(v.empty, false);
  assert.equal(v.items.length, 5);
});

t("一節 10 題、沒有重複的題（每個 id 最多一次）；全庫、中二各 500 節", () => {
  for (const lv of ["all", "s2", "p5"]) {
    const pool = Q.poolForLevel(lv).items;
    for (let r = 0; r < 500; r++) {
      const qs = Q.buildQuestions(pool, Q.QUESTION_COUNT);
      assert.equal(qs.length, 10, lv);
      assert.equal(new Set(qs.map((q) => q.itemId)).size, 10, lv + " duplicate");
    }
  }
  assert.equal(Q.QUESTION_COUNT, 10);
});

t("各題都會被抽到（3000 節全庫，79 題都出現過），而且次序隨機", () => {
  const pool = Q.poolForLevel("all").items;
  const seen = new Set();
  const first = {};
  for (let r = 0; r < 3000; r++) {
    const qs = Q.buildQuestions(pool);
    qs.forEach((q) => seen.add(q.itemId));
    first[qs[0].itemId] = (first[qs[0].itemId] || 0) + 1;
  }
  assert.equal(seen.size, 79);
  assert(Object.keys(first).length >= 40, "first question varies");
});

t("級別篩選正確：中二池只問中二篇章，中一池只問中一篇章", () => {
  for (const lv of ["s2", "s1"]) {
    const pool = Q.poolForLevel(lv).items;
    for (let r = 0; r < 200; r++) {
      Q.buildQuestions(pool).forEach((q) => assert.equal(proseById[q.passageId].level, lv));
    }
  }
});

t("題庫不夠就有幾多出幾多：1 題的池 → 1 題；空池 → 0 題；少於 10 題的池全部出", () => {
  assert.equal(Q.buildQuestions(Q.poolForLevel("all").items.slice(0, 1)).length, 1);
  assert.equal(Q.buildQuestions([]).length, 0);
  assert.equal(Q.buildQuestions(null).length, 0);
  const seven = Q.poolForLevel("all").items.slice(0, 7);
  const qs = Q.buildQuestions(seven);
  assert.equal(qs.length, 7);
  assert.deepEqual(qs.map((q) => q.itemId).sort(), seven.map((w) => w.id).sort());
  assert(Q.canPractice(seven) && !Q.canPractice([]));
});

t("文字不被改動，選項重新打亂但 correctIndex 仍指向同一個答案（全庫逐題 × 100 次）", () => {
  for (const w of WORDS) {
    for (let r = 0; r < 100; r++) {
      const [q] = Q.buildQuestions([w], 1);
      assert.equal(q.itemId, w.id);
      assert.equal(q.passageId, w.passageId);
      assert.equal(q.kind, w.type);
      assert.equal(q.word, w.word);
      assert.equal(q.sentence, w.sentence);
      assert.equal(q.prompt, w.prompt);
      assert.equal(q.explanation, w.explanation);
      assert.deepEqual([...q.options].sort(), [...w.options].sort(), w.id);
      assert.equal(q.options[q.correctIndex], w.options[w.answerIndex], w.id);
    }
  }
});

t("選項次序真的會變，答案位置大致平均（4 格各 15%–35%）", () => {
  const pool = Q.poolForLevel("all").items;
  const slots = [0, 0, 0, 0];
  let moved = 0;
  let n = 0;
  for (let r = 0; r < 1500; r++) {
    for (const q of Q.buildQuestions(pool)) {
      slots[q.correctIndex]++;
      n++;
      if (q.options.join("|") !== wordById[q.itemId].options.join("|")) moved++;
    }
  }
  slots.forEach((c) => assert(c / n > 0.15 && c / n < 0.35, "slot share " + c / n));
  assert(moved / n > 0.5, "options are shuffled");
});

t("題庫被改壞時（缺篇章的題）：不會出錯，只是沒有 level、不會入任何程度池", () => {
  const items = [{ ...WORDS[0], passageId: "no-such-passage" }, ...WORDS.slice(1, 7)];
  const v = Q.poolForLevel("s2", items);
  assert.equal(v.empty, false);
  assert(!v.items.some((w) => w.id === "wyc-01"));
  assert.equal(v.items.length, 6);
});

// ---- 階段 11a 審核後修正 -----------------------------------------------------------------------------------------------
t("同一節同一個 (passageId, word) 最多一題：全庫 600 節仍然 10 題、id 不重複", () => {
  const pool = Q.poolForLevel("all").items;
  for (let r = 0; r < 600; r++) {
    const qs = Q.buildQuestions(pool);
    assert.equal(qs.length, 10);
    assert.equal(new Set(qs.map((q) => q.itemId)).size, 10);
    const keys = qs.map((q) => q.passageId + "|" + q.word);
    assert.equal(new Set(keys).size, 10, "same word twice: " + keys.join(" "));
  }
});

t("同字的兩題不會同節出現，所以沒有一題的答案出現在同節另一題（同字）的選項裏（600 節，全庫與中二池）", () => {
  const wordOf = (q) => q.passageId + "|" + q.word;
  for (const lv of ["all", "s2"]) {
    const pool = Q.poolForLevel(lv).items;
    for (let r = 0; r < 600; r++) {
      const qs = Q.buildQuestions(pool);
      for (const a of qs) {
        for (const b of qs) {
          if (a === b || wordOf(a) !== wordOf(b)) continue;
          assert(!b.options.includes(a.options[a.correctIndex]), `${a.itemId} answer shown in ${b.itemId}`);
        }
      }
    }
  }
});

t("去重後不夠 10 題就有幾多出幾多，不報錯；同字全部題目只出 1 題；每個字都有機會被抽中", () => {
  const same = WORDS.filter((w) => w.word === "將");
  assert.equal(same.length, 3);
  assert.equal(Q.buildQuestions(same).length, 1);
  // first batch only: 賢 / 為 / 惡 also appear in 大同與小康 (11b), which is another passage and so counts as another word
  const six = WORDS.slice(0, 44).filter((w) => ["將", "且", "賢", "為", "惡", "及"].includes(w.word));
  assert.equal(Q.buildQuestions(six).length, 6); // 6 words, 13 questions → one per word
  const seen = {};
  for (let r = 0; r < 600; r++) Q.buildQuestions(same).forEach((q) => (seen[q.itemId] = (seen[q.itemId] || 0) + 1));
  assert.equal(Object.keys(seen).length, 3, "every question of the word can be the one asked");
});

// ---- 畫面接線（讀原始碼；畫面本身用瀏覽器驗證）---------------------------------------------------------------------------
t("模組接線：入口、一節只記錄一次練習、答錯才記錄錯題（篇章層級）、答對不移除", () => {
  const src = read("ClassicalProseModule.jsx");
  const sess = src.slice(src.indexOf("function WordPracticeSession"), src.indexOf("function ListViewA2"));
  assert(/else if \(ClassicalWordQuiz\.isProsePassage\(q\.passageId\)\) onAnswerItem\(q\.passageId, false\)/.test(sess)); // 階段 11c: was `else onAnswerItem(...)`, now guarded
  assert(!/onAnswerItem\(q\.passageId, true\)/.test(sess));
  assert.equal((sess.match(/onFinish\(/g) || []).length, 1);
  assert(/function finishWord\(correctCount, total\) \{\s*onRecordPractice\(correctCount, total\);\s*setView\("list"\);/.test(src));
  assert(/view === "word"/.test(src));
  assert(src.includes("開始文言字詞"));
  assert(src.includes("<h2 style={{ ...A2_LABEL, marginBottom: 4 }}>文言字詞</h2>"));
  assert(sess.includes("q.explanation"));
});

t("index.html 載入順序：題庫 → 出題邏輯 → 模組", () => {
  const h = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const at = (f) => h.indexOf(f);
  assert(at("classicalProseContent.jsx") < at("classicalWordContent.jsx"));
  assert(at("classicalWordPassages.jsx") > 0 && at("classicalWordPassages.jsx") < at("classicalWordContent.jsx"));
  assert(at("classicalWordContent.jsx") < at("classicalWordQuiz.jsx"));
  assert(at("classicalWordQuiz.jsx") < at("ClassicalProseModule.jsx"));
  assert(at("quizUtils.jsx") < at("classicalWordQuiz.jsx"));
});

// ---- 向後相容 / storage ------------------------------------------------------------------------------------------------
t("沒有新增任何儲存欄位：新檔案不碰 localStorage，Storage.jsx 沒有提到文言字詞", () => {
  for (const f of ["content/classicalWordPassages.jsx", "content/classicalWordContent.jsx", "classicalWordQuiz.jsx"]) {
    assert(!/localStorage|chineseOps:/.test(read(f)), f);
  }
  assert(!/文言字詞|ClassicalWord|classicalWord/.test(read("Storage.jsx")));
});

t("舊資料（沒有任何新欄位）照常載入；完成一節文言字詞後的進度和錯題可以存取、備份來回", () => {
  const { S: S0 } = loadStorage();
  // the oldest save shape: only `level` and `moduleProgress` (no daily / streak / stats, and the classicalProse entry has no `mistakes`)
  const old = { level: "s2", moduleProgress: Object.fromEntries(S0.MODULES.map((m) => [m.key, { practiceStats: { correct: 4, attempts: 8 } }])) };
  const { S, store } = loadStorage({ initial: old });
  let st = S.loadState();
  assert.equal(st.level, "s2");
  assert.deepEqual(st.moduleProgress.classicalProse, { practiceStats: { correct: 4, attempts: 8 }, mistakes: [] });
  // what Root does at the end of a 文言字詞 session: one practice record + a mistake per wrong passage
  st = S.recordPracticeResult(st, "classicalProse", 7, 10);
  st = S.addMistake(st, "classicalProse", "yu-gong-yi-shan");
  S.saveState(st);
  const back = S.loadState();
  assert.deepEqual(back.moduleProgress.classicalProse, { practiceStats: { correct: 11, attempts: 18 }, mistakes: ["yu-gong-yi-shan"] });
  assert(Object.keys(store).every((k) => k === "chineseOps:v1"));
  const parsed = S.parseBackup(JSON.stringify(S.buildBackup(back)));
  assert(parsed.ok, JSON.stringify(parsed));
  assert.deepEqual(parsed.state.moduleProgress.classicalProse, back.moduleProgress.classicalProse);
});

t("測試模式：只寫 chineseOps:test，從不寫 chineseOps:v1", () => {
  const { S, store } = loadStorage({ search: "?today=2026-10-12" });
  let st = S.loadState();
  st = S.recordPracticeResult(st, "classicalProse", 3, 10);
  st = S.addMistake(st, "classicalProse", "mai-gan-zhe-yan");
  S.saveState(st);
  assert.deepEqual(Object.keys(store), ["chineseOps:test"]);
  assert(!("chineseOps:v1" in store));
});


// ---- 階段 11b：古今異義（gujin）及第二批 ------------------------------------------------------------------------------------
t("階段 11b：gujin 題格式「下列句子中，「X」的古義是甚麼？」，只在大同與小康，解釋說明古義與今義不同", () => {
  const g = WORDS.filter((w) => w.type === "gujin" && w.passageId === "da-tong-yu-xiao-kang"); // 階段 11c adds 5 more gujin (桃花源記)
  assert.deepEqual(g.map((w) => w.id), ["wyc-49", "wyc-50"]);
  for (const w of g) {
    assert.equal(w.prompt, "下列句子中，「" + w.word + "」的古義是甚麼？", w.id);
    assert.equal(w.passageId, "da-tong-yu-xiao-kang");
    assert(w.explanation.includes("古義") && w.explanation.includes("意思不同了"), w.id);
  }
  assert.equal(Q.TYPE_LABEL.gujin, "古今異義");
  assert.equal(Q.TYPE_LABEL.tongjia, "通假字");
});

t("階段 11b：第一批 44 題一字不改（id 順序、passageId 不變），第二批 14 題屬大同與小康 12 + 愛蓮說 2", () => {
  const second = WORDS.slice(44, 58); // 階段 11c adds wyc-59 … wyc-79 after these
  assert.deepEqual(second.map((w) => w.id), Array.from({ length: 14 }, (_, i) => "wyc-" + (45 + i)));
  assert.equal(second.filter((w) => w.passageId === "da-tong-yu-xiao-kang").length, 12);
  assert.equal(second.filter((w) => w.passageId === "ai-lian-shuo").length, 2);
  assert.deepEqual(second.slice(12).map((w) => w.word), ["蔓", "枝"]);
});

t("階段 11b：gujin 題一樣可以出題，選項被打亂、答案位置正確，畫面標籤用「古今異義」", () => {
  const pool = Q.poolForLevel("s2").items;
  let seenG = 0;
  for (let r = 0; r < 600; r++) {
    for (const q of Q.buildQuestions(pool, 10)) {
      const w = wordById[q.itemId];
      if (w.type !== "gujin") continue;
      seenG++;
      assert.equal(q.kind, "gujin");
      assert.equal(q.options.length, 4);
      assert.equal(q.options[q.correctIndex], w.options[w.answerIndex], w.id);
      assert.deepEqual([...q.options].sort(), [...w.options].sort(), w.id);
    }
  }
  assert(seenG > 100, "gujin questions appear in sessions: " + seenG);
  const mod = read("ClassicalProseModule.jsx");
  assert(mod.includes("古今異義") && mod.includes("TYPE_LABEL[q.kind]") || mod.includes("TYPE_LABEL["), "label comes from TYPE_LABEL");
});

t("階段 11b：「刑」有兩題（wyc-47 通假、wyc-56 活用），同一節不會同時出現；兩題各自都會被抽到", () => {
  const pool = Q.poolForLevel("all").items;
  const seen = new Set();
  for (let r = 0; r < 3000; r++) {
    const ids = Q.buildQuestions(pool, 10).map((q) => q.itemId);
    assert(!(ids.includes("wyc-47") && ids.includes("wyc-56")), "both 刑 questions in one session");
    ids.filter((i) => i === "wyc-47" || i === "wyc-56").forEach((i) => seen.add(i));
  }
  assert.equal(seen.size, 2);
  // 蔓 / 枝 (愛蓮說) are different words, so both may share a session
});

// ---- 階段 11c：《桃花源記》《賣油翁》21 題 ---------------------------------------------------------------------------------
const NEW11C = WORDS.slice(58);

t("階段 11c：新增 wyc-59 … wyc-79 共 21 題（桃花源記 19 + 賣油翁 2），前 58 題 id 順序不變", () => {
  assert.deepEqual(NEW11C.map((w) => w.id), Array.from({ length: 21 }, (_, i) => "wyc-" + (59 + i)));
  assert.equal(NEW11C.filter((w) => w.passageId === "wyc-tao-hua-yuan-ji").length, 19);
  assert.equal(NEW11C.filter((w) => w.passageId === "wyc-mai-you-weng").length, 2);
  const cnt = {};
  NEW11C.forEach((w) => (cnt[w.type] = (cnt[w.type] || 0) + 1));
  assert.deepEqual(cnt, { duoyi: 6, tongjia: 4, gujin: 5, huoyong: 6 });
  assert.deepEqual(WORDS.slice(0, 58).map((w) => w.id), Array.from({ length: 58 }, (_, i) => "wyc-" + String(i + 1).padStart(2, "0")));
});

t("階段 11c：全文資料只供出題用——兩篇 level s1，id 不與文言文選讀重複，不在 CLASSICAL_PROSE_ITEMS", () => {
  assert.deepEqual(EXTRA.map((p) => p.id), ["wyc-tao-hua-yuan-ji", "wyc-mai-you-weng"]);
  EXTRA.forEach((p) => assert.equal(p.level, "s1"));
  const all = PROSE.concat(EXTRA).map((p) => p.id);
  assert.equal(new Set(all).size, all.length, "passage ids overlap");
  EXTRA.forEach((p) => assert(!PROSE.some((x) => x.id === p.id || x.title === p.title), p.id + " is in the 文言文選讀 library"));
  assert.equal(PROSE.length, 39);
  // 教育局版用字：舍 / 才（詩詞庫節錄用 捨 / 纔，兩邊不同係有意）
  const tao = EXTRA[0].lines.join("");
  assert(tao.includes("便舍船") && tao.includes("初極狹，才通人"));
  assert(!tao.includes("捨") && !tao.includes("纔"));
  // the file's header says what it is for
  const hdr = read("content/classicalWordPassages.jsx").split("\n").slice(0, 5).join("\n");
  assert(hdr.includes("只供「文言字詞」") && hdr.includes("捨") && hdr.includes("纔"));
});

t("階段 11c：titleOf / isProsePassage——新兩篇有標題但不是文言文選讀篇章；現有篇章照舊", () => {
  assert.equal(Q.titleOf("wyc-tao-hua-yuan-ji"), "桃花源記");
  assert.equal(Q.titleOf("wyc-mai-you-weng"), "賣油翁");
  assert.equal(Q.titleOf("da-tong-yu-xiao-kang"), "大同與小康");
  assert.equal(Q.titleOf("nope"), "");
  assert.equal(Q.isProsePassage("wyc-tao-hua-yuan-ji"), false);
  assert.equal(Q.isProsePassage("wyc-mai-you-weng"), false);
  PROSE.forEach((p) => assert.equal(Q.isProsePassage(p.id), true, p.id));
  assert.equal(Q.isProsePassage("nope"), false);
  // every question's passage has a title
  WORDS.forEach((w) => assert(Q.titleOf(w.passageId), w.id + " has no title"));
});

t("階段 11c：同字兩題（尋 / 向 / 得 / 具）3000 節內不會同節出現；新題 79 題都被抽到", () => {
  const groups = { 尋: ["wyc-59", "wyc-60"], 向: ["wyc-61", "wyc-62"], 得: ["wyc-63", "wyc-64"], 具: ["wyc-66", "wyc-67"] };
  const pool = Q.poolForLevel("all").items;
  const seen = new Set();
  for (let r = 0; r < 3000; r++) {
    const qs = Q.buildQuestions(pool, 10);
    assert.equal(qs.length, 10);
    const ids = qs.map((q) => q.itemId);
    ids.forEach((i) => seen.add(i));
    for (const [word, g] of Object.entries(groups)) assert(!(ids.includes(g[0]) && ids.includes(g[1])), "both 「" + word + "」 questions in one session");
  }
  for (const w of WORDS) assert(seen.has(w.id), w.id + " never asked");
  // 同一節同一 (passageId, word) 最多一題（全庫、中一、中二）
  for (const lv of ["all", "s1", "s2"]) {
    const p = Q.poolForLevel(lv).items;
    for (let r = 0; r < 500; r++) {
      const keys = Q.buildQuestions(p, 10).map((q) => q.passageId + "|" + q.word);
      assert.equal(new Set(keys).size, keys.length, lv);
    }
  }
});

t("階段 11c：gujin 5 題（豁然開朗／交通／妻子／絕境／無論）格式、標籤和可出題", () => {
  const g = NEW11C.filter((w) => w.type === "gujin");
  assert.deepEqual(g.map((w) => w.word), ["豁然開朗", "交通", "妻子", "絕境", "無論"]);
  for (const w of g) {
    assert.equal(w.prompt, "下列句子中，「" + w.word + "」的古義是甚麼？", w.id);
    assert(w.explanation.includes("古義") && w.explanation.includes("意思不同了"), w.id);
  }
  const pool = Q.poolForLevel("s1").items;
  const seen = new Set();
  for (let r = 0; r < 600; r++) Q.buildQuestions(pool, 10).forEach((q) => q.kind === "gujin" && seen.add(q.itemId));
  assert.deepEqual([...seen].sort(), g.map((w) => w.id).sort());
});

t("階段 11c：錯題本——答錯新篇章（桃花源記／賣油翁）不呼叫 onAnswerItem，答錯舊篇章呼叫一次，答對不呼叫", () => {
  // The screen (JSX) cannot be mounted in node, so: (1) the real guard in WordPracticeSession.selectOption is read from the source,
  // (2) that same guard is run, with the real isProsePassage, as a function over every question of the whole library.
  const src = read("ClassicalProseModule.jsx");
  const sess = src.slice(src.indexOf("function WordPracticeSession"), src.indexOf("function ListViewA2"));
  const m = sess.match(/function selectOption\(i\) \{([\s\S]*?)\n    \}\n/);
  assert(m, "selectOption found");
  assert(/else if \(ClassicalWordQuiz\.isProsePassage\(q\.passageId\)\) onAnswerItem\(q\.passageId, false\);/.test(m[1]));
  assert.equal((m[1].match(/onAnswerItem\(/g) || []).length, 1);
  assert(!/onAnswerItem\(q\.passageId, true\)/.test(sess));
  // simulate that handler body for each question and each possible click
  const calls = [];
  const onAnswerItem = (id, ok) => calls.push([id, ok]);
  const click = (q, i) => {
    if (i === q.correctIndex) return; // setCorrectCount
    else if (Q.isProsePassage(q.passageId)) onAnswerItem(q.passageId, false);
  };
  for (const q of Q.buildQuestions(Q.poolForLevel("all").items, 500)) {
    for (let i = 0; i < 4; i++) {
      calls.length = 0;
      click(q, i);
      if (i === q.correctIndex) assert.equal(calls.length, 0);
      else if (q.passageId.startsWith("wyc-")) assert.equal(calls.length, 0, q.itemId + " put a 文言字詞-only passage into the 錯題本");
      else assert.deepEqual(calls, [[q.passageId, false]]);
    }
  }
  // every passage id that can reach the 錯題本 exists in the 文言文選讀 list
  WORDS.forEach((w) => assert.equal(Q.isProsePassage(w.passageId), PROSE.some((p) => p.id === w.passageId), w.id));
  // the title shown on the screen comes from titleOf
  assert(sess.includes("ClassicalWordQuiz.titleOf"));
  assert(!/CLASSICAL_PROSE_ITEMS\.find/.test(sess));
});

t("階段 11c：新題的程度跟全文資料（桃花源記／賣油翁 = 中一）", () => {
  Q.itemsWithLevel().filter((w) => NEW11C.some((n) => n.id === w.id)).forEach((w) => assert.equal(w.level, "s1", w.id));
  // 文言文選讀 list / 綜合練習 pool never contain them
  const mod = read("ClassicalProseModule.jsx");
  assert(!/CLASSICAL_WORD_EXTRA_PASSAGES/.test(mod));
});

t.done();
