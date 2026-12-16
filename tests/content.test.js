// Content sanity checks for 修辭手法 (rhetoricContent.jsx), 作文金句 (essayContent.jsx), 文言文選讀 (classicalProseContent.jsx) and
// 閱讀理解 (readingContent.jsx), 成語學習 (idiomContent.jsx) and 中國歷史故事 (historyContent.jsx) — run: node tests/content.test.js
// Loads the content files exactly as the browser does (plain JavaScript inside an IIFE, no JSX) into a node:vm sandbox.
// These checks catch the mistakes that fail silently on screen: a keyPhrase that is not in its sentence (the blank is not drawn),
// a device name that does not exist (the quiz crashes), duplicated ids / sentences, wrong counts.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { makeRunner } = require("./helpers");

function loadContent(file) {
  const ctx = { window: { App: {} } };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "src", "content", file), "utf8"), ctx);
  return ctx.window.App.Content;
}

const R = loadContent("rhetoricContent.jsx");
const E = loadContent("essayContent.jsx");
const P = loadContent("classicalProseContent.jsx");
const RD = loadContent("readingContent.jsx");
const DEVICES = R.RHETORIC_DEVICES;
const SENTENCES = R.RHETORIC_PRACTICE_SENTENCES;
const ESSAYS = E.ESSAY_ITEMS;
const PROSE = P.CLASSICAL_PROSE_ITEMS;
const READING = RD.READING_ITEMS;
const PROSE_BATCH3 = ["yan-er-dao-ling", "hua-she-tian-zu", "yu-bang-xiang-zheng", "wang-rong-bu-qu-dao-pang-li", "zeng-zi-sha-zhi", "zao-bi-tou-guang", "lun-yu-lun-xue", "ai-lian-shuo", "lou-shi-ming", "yue-yang-lou-ji-jie-lu"];
// 階段 10: s2 (中二) is a valid level tag. Only 文言文選讀 has s2 content so far (階段 10b); the other modules may still have 0 s2 items,
// so their "every level has items" checks use FILLED_LEVELS
const LEVELS = ["p5", "p6", "s1", "s2"];
const FILLED_LEVELS = ["p5", "p6", "s1"];
// 階段 10c-1: 閱讀理解 now has s2 passages too (reading part only; the other modules still use FILLED_LEVELS)
const READING_FILLED_LEVELS = [...FILLED_LEVELS, "s2"];
// 階段 10d: 修辭手法 has s2 practice sentences too (rhetoric only)
const RHETORIC_FILLED_LEVELS = [...FILLED_LEVELS, "s2"];
// 階段 10e: 作文金句 has s2 sentences too (essay only)
const ESSAY_FILLED_LEVELS = [...FILLED_LEVELS, "s2"];
const THEMES = ["描寫", "抒情", "論說"];
const t = makeRunner("content");

const nonEmpty = (v) => typeof v === "string" && v.trim().length > 0;
const dups = (arr) => arr.filter((x, i) => arr.indexOf(x) !== i);
const countBy = (arr, f) => arr.reduce((m, x) => ((m[f(x)] = (m[f(x)] || 0) + 1), m), {});

// ---------------------------------------------------------------- 修辭手法
t("rhetoric: 10 devices, unique ids and names, every field present", () => {
  assert.equal(DEVICES.length, 10);
  assert.deepEqual(dups(DEVICES.map((d) => d.id)), []);
  assert.deepEqual(dups(DEVICES.map((d) => d.name)), []);
  for (const name of ["反覆", "引用", "對比"]) assert.ok(DEVICES.some((d) => d.name === name), `missing device ${name}`);
  for (const d of DEVICES) {
    for (const f of ["id", "name", "definition", "tip", "effect"]) assert.ok(nonEmpty(d[f]), `${d.id}.${f} is empty`);
    assert.ok(Array.isArray(d.examples) && d.examples.length >= 2 && d.examples.every(nonEmpty), `${d.id}.examples`);
  }
});

t("rhetoric: the 效果 texts differ (they are used as each other's quiz distractors)", () => {
  assert.deepEqual(dups(DEVICES.map((d) => d.effect)), []);
});

t("rhetoric: practice sentences have unique ids and all required fields", () => {
  assert.deepEqual(dups(SENTENCES.map((s) => s.id)), []);
  for (const s of SENTENCES) {
    for (const f of ["id", "sentence", "device", "level"]) assert.ok(nonEmpty(s[f]), `${s.id}.${f} is empty`);
  }
});

t("rhetoric: level is only p5 / p6 / s1 / s2", () => {
  for (const s of SENTENCES) assert.ok(LEVELS.includes(s.level), `${s.id}: level ${s.level}`);
});

t("rhetoric: every sentence's device exists in RHETORIC_DEVICES", () => {
  const names = new Set(DEVICES.map((d) => d.name));
  for (const s of SENTENCES) assert.ok(names.has(s.device), `${s.id}: unknown device ${s.device}`);
});

t("rhetoric: exactly 28 sentences per device (280 in total; 階段 10d added 8 中二 per device)", () => {
  const n = countBy(SENTENCES, (s) => s.device);
  for (const d of DEVICES) assert.equal(n[d.name], 28, `${d.name}: ${n[d.name]} sentences`);
  assert.equal(SENTENCES.length, 280);
});

t("rhetoric: ids follow <device id>-<number> and match the sentence's device", () => {
  const idOf = Object.fromEntries(DEVICES.map((d) => [d.name, d.id]));
  for (const s of SENTENCES) assert.ok(new RegExp(`^${idOf[s.device]}-\\d+$`).test(s.id), `${s.id} vs ${s.device}`);
});

t("rhetoric: no duplicate sentences, and none repeats a device's own example sentence", () => {
  assert.deepEqual(dups(SENTENCES.map((s) => s.sentence)), []);
  const examples = new Set(DEVICES.flatMap((d) => d.examples));
  for (const s of SENTENCES) assert.ok(!examples.has(s.sentence), `${s.id} repeats a reference example`);
});

t("rhetoric: every device has sentences at every one of the four levels (the level filter never starves a device)", () => {
  const n = countBy(SENTENCES, (s) => s.device + "|" + s.level);
  for (const d of DEVICES) for (const lv of RHETORIC_FILLED_LEVELS) assert.ok(n[d.name + "|" + lv] >= 1, `${d.name} has no ${lv} sentence`);
});

t("rhetoric 10d: 280 sentences = 小五 58 / 小六 70 / 中一 72 / 中二 80", () => {
  const n = countBy(SENTENCES, (s) => s.level);
  assert.deepEqual([n.p5, n.p6, n.s1, n.s2], [58, 70, 72, 80]);
});

t("rhetoric: the three new devices are split 6 / 7 / 7 over 小五 / 小六 / 中一", () => {
  const n = countBy(SENTENCES, (s) => s.device + "|" + s.level);
  for (const name of ["反覆", "引用", "對比"]) {
    assert.deepEqual([n[name + "|p5"], n[name + "|p6"], n[name + "|s1"]], [6, 7, 7], name);
  }
});

t("rhetoric: every 引用 sentence quotes with 「」 and names who said it", () => {
  for (const s of SENTENCES.filter((x) => x.device === "引用")) {
    assert.ok(/「[^」]+」/.test(s.sentence), `${s.id}: no quotation marks`);
    assert.ok(/(說|寫道|提醒我們)[：，]?/.test(s.sentence) || /《.+》/.test(s.sentence), `${s.id}: no speaker / source`);
  }
});

t("rhetoric: every 反覆 sentence really repeats a word or phrase (2+ characters, or a repeated pair)", () => {
  for (const s of SENTENCES.filter((x) => x.device === "反覆")) {
    const text = s.sentence;
    // some chunk of 2–4 characters occurs at least twice
    let found = false;
    for (let len = 2; len <= 4 && !found; len++)
      for (let i = 0; i + len <= text.length && !found; i++) {
        const chunk = text.slice(i, i + len);
        if (/^[一-鿿]+$/.test(chunk) && text.indexOf(chunk, i + len) !== -1) found = true;
      }
    assert.ok(found, `${s.id}: no repeated wording`);
  }
});

t("rhetoric 10d: each device has exactly 8 中二 (s2) sentences with the ids <device id>-21 … -28; none has alsoDevices", () => {
  for (const d of DEVICES) {
    const s2 = SENTENCES.filter((x) => x.device === d.name && x.level === "s2");
    assert.equal(s2.length, 8, `${d.name}: ${s2.length} s2 sentences`);
    assert.deepEqual(s2.map((x) => x.id).sort(), Array.from({ length: 8 }, (_, i) => `${d.id}-${21 + i}`).sort(), d.name);
    for (const x of s2) assert.ok(!("alsoDevices" in x), `${x.id}: alsoDevices needs the user's approval`);
  }
  // the 192 older sentences are still p5 / p6 / s1 only, ids 1 … 20
  for (const x of SENTENCES.filter((y) => y.level !== "s2")) assert.ok(Number(x.id.split("-").pop()) <= 20, x.id);
});

t("rhetoric 10d: no sentence, definition, tip, effect or example anywhere says 「中三」 (the level is only ever called 中二)", () => {
  for (const x of SENTENCES) assert.ok(!x.sentence.includes("中三") && !x.sentence.includes("中二"), `${x.id}: level name inside the sentence`);
  for (const d of DEVICES) for (const str of [d.definition, d.tip, d.effect, ...d.examples]) assert.ok(!str.includes("中三"), `${d.name}: 中三`);
});

t("rhetoric 10d: every s2 引用 sentence has 「」 and a speaker / source; only 引用 sentences have 「」", () => {
  for (const x of SENTENCES.filter((y) => y.level === "s2")) {
    if (x.device === "引用") {
      assert.ok(/「[^」]+」/.test(x.sentence), `${x.id}: no quotation marks`);
      assert.ok(/^(孔子|孟子|荀子|老子|曾子|韓愈)(說|在《.+》中寫道)：「/.test(x.sentence), `${x.id}: no speaker`);
    } else assert.ok(!/[「」]/.test(x.sentence), `${x.id}: 「」 outside 引用`);
  }
});

t("rhetoric 10d: s2 對偶 sentences are really equal-length pairs; s2 排比 sentences have 3+ items with different openings (not 反覆); only 反問 / 設問 have a question mark", () => {
  for (const x of SENTENCES.filter((y) => y.level === "s2" && y.device === "對偶")) {
    const body = x.sentence.replace(/。$/, "");
    const halves = body.includes("；") ? body.split("；") : body.split("，");
    assert.equal(halves.length, 2, x.id);
    assert.equal(halves[0].length, halves[1].length, `${x.id}: unequal halves`);
  }
  for (const x of SENTENCES.filter((y) => y.level === "s2" && y.device === "排比")) {
    const items = x.sentence.replace(/。$/, "").split("，");
    assert.ok(items.length >= 3, `${x.id}: fewer than 3 items`);
    const heads = items.slice(-3).map((i) => i.slice(0, 2)); // the last three clauses are the parallel items (a lead-in such as 「面對挑戰」 may come first)
    assert.equal(new Set(heads).size, heads.length, `${x.id}: items open alike (that would make it 反覆)`);
  }
  for (const x of SENTENCES.filter((y) => y.level === "s2")) {
    const q = /[？?]/.test(x.sentence);
    assert.equal(q, x.device === "反問" || x.device === "設問", `${x.id}: question mark`);
    if (x.device === "反問") assert.ok(x.sentence.endsWith("？") && x.sentence.indexOf("？") === x.sentence.length - 1, `${x.id}: 反問 must not be followed by an answer`);
    if (x.device === "設問") assert.ok(!x.sentence.endsWith("？") && x.sentence.indexOf("？") < x.sentence.length - 4, `${x.id}: 設問 needs an answer after the question`);
    if (x.device !== "比喻") assert.ok(!/像|如同|彷彿|仿佛|好比|似的|宛如|猶如/.test(x.sentence), `${x.id}: simile marker outside 比喻`);
  }
});

t("rhetoric 10d: s2 sentences are longer than the earlier ones (非對偶 20–50 字) and 同 appears only in ordinary compounds (同學, 如同)", () => {
  for (const x of SENTENCES.filter((y) => y.level === "s2" && y.device !== "對偶")) assert.ok(x.sentence.length >= 20 && x.sentence.length <= 50, `${x.id}: ${x.sentence.length} 字`);
  for (const x of SENTENCES.filter((y) => y.level === "s2")) assert.ok(!/同/.test(x.sentence.replace(/同學|如同/g, "")), `${x.id}: 同`);
});

// ---------------------------------------------------------------- 作文金句
t("essay: 198 items (階段 10e added 48 中二), unique ids, all seven fields present", () => {
  assert.equal(ESSAYS.length, 198);
  assert.deepEqual(dups(ESSAYS.map((x) => x.id)), []);
  for (const x of ESSAYS) {
    for (const f of ["id", "theme", "level", "sentence", "keyPhrase", "usage", "scenario"]) assert.ok(nonEmpty(x[f]), `${x.id}.${f} is empty`);
  }
});

t("essay: level is only p5 / p6 / s1 / s2 and theme is only 描寫 / 抒情 / 論說", () => {
  for (const x of ESSAYS) {
    assert.ok(LEVELS.includes(x.level), `${x.id}: level ${x.level}`);
    assert.ok(THEMES.includes(x.theme), `${x.id}: theme ${x.theme}`);
  }
});

t("essay: exactly 66 sentences per theme", () => {
  const n = countBy(ESSAYS, (x) => x.theme);
  for (const th of THEMES) assert.equal(n[th], 66, `${th}: ${n[th]}`);
});

t("essay: every theme has sentences at every one of the four levels", () => {
  const n = countBy(ESSAYS, (x) => x.theme + "|" + x.level);
  for (const th of THEMES) for (const lv of ESSAY_FILLED_LEVELS) assert.ok(n[th + "|" + lv] >= 1, `${th} has no ${lv} sentence`);
});

t("essay 10e: 198 sentences = 小五 41 / 小六 52 / 中一 57 / 中二 48; exactly 16 中二 per theme", () => {
  const n = countBy(ESSAYS, (x) => x.level);
  assert.deepEqual([n.p5, n.p6, n.s1, n.s2], [41, 52, 57, 48]);
  const m = countBy(ESSAYS.filter((x) => x.level === "s2"), (x) => x.theme);
  for (const th of THEMES) assert.equal(m[th], 16, `${th}: ${m[th]} s2 sentences`);
  assert.equal(ESSAYS.filter((x) => x.level === "s2").length, 48);
});

t("essay 10e: every 中二 sentence is 25–50 字 long; no field of any essay item says 「中三」 or 「中二」", () => {
  for (const x of ESSAYS.filter((y) => y.level === "s2")) assert.ok(x.sentence.length >= 25 && x.sentence.length <= 50, `${x.id}: ${x.sentence.length} 字`);
  for (const x of ESSAYS) for (const f of ["id", "sentence", "keyPhrase", "usage", "scenario"]) assert.ok(!/中三|中二/.test(x[f]), `${x.id}.${f} names a school year`);
});

t("essay 10e: the 中二 items follow the field rules — usage starts with 「用來」, ids are lower-case words joined by hyphens, no colloquial wording, 「同」 only in ordinary compounds", () => {
  const bad = /呢個|咩|嘅|咗|唔|喺|哋|嘢|啲|佢|冇|乜|嚟|點解|邊個|而家|即刻|嗰|咁|好似/;
  for (const x of ESSAYS.filter((y) => y.level === "s2")) {
    assert.ok(x.usage.startsWith("用來"), `${x.id}: usage`);
    assert.ok(/^[a-z]+(-[a-z]+)*$/.test(x.id), `${x.id}: id`);
    for (const f of ["sentence", "keyPhrase", "usage", "scenario"]) {
      assert.ok(!bad.test(x[f]), `${x.id}.${f}: colloquial`);
      assert.ok(!/同/.test(x[f].replace(/同學|同窗|同等|同時|如同|共同|相同|不同/g, "")), `${x.id}.${f}: 同`);
    }
  }
});

t("essay 10e: for the 中二 items no other item's keyPhrase occurs inside the sentence and the keyPhrase occurs in no other sentence (so a blank can never be answered by another phrase)", () => {
  const s2 = ESSAYS.filter((y) => y.level === "s2");
  for (const x of s2) {
    for (const o of ESSAYS) {
      if (o.id === x.id) continue;
      assert.ok(!x.sentence.includes(o.keyPhrase), `${x.id} contains the keyPhrase of ${o.id}`);
      assert.ok(!o.sentence.includes(x.keyPhrase), `${o.id} contains the keyPhrase of ${x.id}`);
    }
  }
});

t("essay: keyPhrase occurs in its sentence exactly once (so the blank is drawn once)", () => {
  for (const x of ESSAYS) {
    const parts = x.sentence.split(x.keyPhrase).length - 1;
    assert.equal(parts, 1, `${x.id}: keyPhrase occurs ${parts} times in the sentence`);
  }
});

t("essay: no duplicate sentences, keyPhrases or scenarios (they are quiz options / prompts)", () => {
  assert.deepEqual(dups(ESSAYS.map((x) => x.sentence)), []);
  assert.deepEqual(dups(ESSAYS.map((x) => x.keyPhrase)), []);
  assert.deepEqual(dups(ESSAYS.map((x) => x.scenario)), []);
});

// ---------------------------------------------------------------- 文言文選讀
t("prose: 39 passages (階段 10b-2: 愚公移山, 岳飛之少年時代, 論四端, 大同與小康), unique ids, 9 / 9 / 9 / 12 of 小五 / 小六 / 中一 / 中二, level only p5 / p6 / s1 / s2", () => {
  assert.equal(PROSE.length, 39);
  assert.deepEqual(dups(PROSE.map((x) => x.id)), []);
  for (const x of PROSE) assert.ok(LEVELS.includes(x.level), `${x.id}: level ${x.level}`);
  const n = countBy(PROSE, (x) => x.level);
  assert.deepEqual([n.p5, n.p6, n.s1, n.s2], [9, 9, 9, 12]);
});

// 階段 10b: 文言文選讀 is the only module that has content at every level (the other modules still have none at s2, see FILLED_LEVELS)
t("prose: every one of the four levels has passages (only 文言文選讀 is checked against s2)", () => {
  for (const lv of LEVELS) assert.ok(PROSE.some((x) => x.level === lv), `文言文選讀 has no ${lv} passage`);
});

t("prose: every passage has all its fields and lines / lineExplanations of the same length", () => {
  for (const x of PROSE) {
    for (const f of ["id", "title", "source", "dynasty", "background"]) assert.ok(nonEmpty(x[f]), `${x.id}.${f} is empty`);
    assert.ok(Array.isArray(x.lines) && x.lines.length >= 3 && x.lines.every(nonEmpty), `${x.id}.lines`);
    assert.equal(x.lines.length, x.lineExplanations.length, `${x.id}: ${x.lines.length} lines vs ${x.lineExplanations.length} explanations`);
    assert.ok(x.lineExplanations.every(nonEmpty), `${x.id}.lineExplanations`);
    assert.ok(Array.isArray(x.glossary) && x.glossary.length >= 3, `${x.id}.glossary`);
  }
});

t("prose: every glossary term occurs in the passage's lines or title; jyutping is lower-case letters + tone digits", () => {
  for (const x of PROSE) {
    for (const g of x.glossary) {
      assert.ok(nonEmpty(g.term) && nonEmpty(g.meaning), `${x.id}: empty glossary entry`);
      assert.ok(x.lines.some((l) => l.includes(g.term)) || x.title.includes(g.term), `${x.id}: glossary term 「${g.term}」 is in neither the lines nor the title`);
      if (g.jyutping !== undefined) assert.ok(/^[a-z]+[1-6]( [a-z]+[1-6])*$/.test(g.jyutping), `${x.id}: bad jyutping ${g.jyutping}`);
    }
    assert.deepEqual(dups(x.glossary.map((g) => g.term)), [], `${x.id}: duplicate glossary term`);
  }
});

t("prose: exactly 5 questions per passage, each with 4 different non-empty options and correctIndex 0–3", () => {
  for (const x of PROSE) {
    assert.equal(x.questions.length, 5, `${x.id}: ${x.questions.length} questions`);
    for (const q of x.questions) {
      assert.ok(nonEmpty(q.prompt), `${x.id}: empty prompt`);
      assert.equal(q.options.length, 4, `${x.id}: ${q.prompt}`);
      assert.ok(q.options.every(nonEmpty), `${x.id}: empty option`);
      assert.equal(new Set(q.options).size, 4, `${x.id}: repeated option in 「${q.prompt}」`);
      assert.ok(Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex <= 3, `${x.id}: correctIndex ${q.correctIndex}`);
    }
    assert.deepEqual(dups(x.questions.map((q) => q.prompt)), [], `${x.id}: duplicate question`);
  }
});

t("prose: the ten passages of 階段 7 B 批 are all present and spread their correct answers over the four positions", () => {
  const batch = PROSE_BATCH3.map((id) => PROSE.find((x) => x.id === id));
  batch.forEach((x, i) => assert.ok(x, `missing ${PROSE_BATCH3[i]}`));
  const n = [0, 0, 0, 0];
  for (const x of batch) {
    const idx = x.questions.map((q) => q.correctIndex);
    assert.ok(new Set(idx).size >= 3, `${x.id}: correct answers sit in only ${new Set(idx).size} positions`);
    idx.forEach((i) => n[i]++);
  }
  for (const c of n) assert.ok(c >= 10 && c <= 15, `uneven correctIndex spread ${n}`);
  const lv = countBy(batch, (x) => x.level);
  assert.deepEqual([lv.p5, lv.p6, lv.s1], [3, 3, 4]);
});

t("prose: no passage repeats another's 原文 line", () => {
  assert.deepEqual(dups(PROSE.flatMap((x) => x.lines)), []);
});

// ---- 階段 10b: the 8 中二 passages
const PROSE_10B = ["shang-zhong-yong", "zou-ji-feng-qi-wang-na-jian", "mai-gan-zhe-yan", "yang-xiu-zhi-si", "xi-guan-shuo", "mao-bu-que", "guan-ning-hua-xin-gong-yuan-zhong-chu-cai", "xun-ju-bo-yuan-kan-you-ren-ji"];
const batch10b = () => PROSE_10B.map((id) => PROSE.find((x) => x.id === id));
// every string a child sees besides the 原文 itself (lines are classical text and may contain 同 / 邪 …)
const shown10b = (x) => [x.title, x.source, x.dynasty, x.background, ...x.lineExplanations, ...x.glossary.flatMap((g) => [g.term, g.meaning]), ...x.questions.flatMap((q) => [q.prompt, ...q.options])];
// the only 粵拼 that was checked against a dictionary page for this batch (see CLAUDE.md, 階段 10b); everything else is left out on purpose
// 階段 10b-2 adds the 14 that the 教育局 Booklet prints itself (粵 …) next to the 註釋: 愚公移山 仞 荷 畚 齔 易 匱 厝, 岳飛之少年時代 鵠 甕 傳 冠 筈 詣 酹;
// the second batch adds 12 more printed in the Booklet: 論四端 怵 惕 惻 要 惡, 大同與小康 與 蜡 觀 喟 矜 分 著. Exactly 8 + 14 + 12 = 34, nothing else may carry 粵拼.
// The table is an ALLOWED set: an entry may be unused (畚 and 惕 are allowed but no glossary term carries them).
const JYUTPING_10B_CHECKED = {
  泯: "man5", 蔽: "bai3", 謗: "bong3", 柑: "gam1", 庖: "paau4", 雞肋: "gai1 laak6", 噬: "sai6", 噪: "cou3",
  仞: "jan6", 荷: "ho6", 畚: "bun2", 齔: "can3", 易: "jik6", 匱: "gwai6", 厝: "cou3",
  鵠: "huk6", 甕: "ung3", 傳: "zyun6", 冠: "gun3", 筈: "kut3", 詣: "ngai6", 酹: "laai6",
  怵: "zeot1", 惕: "tik1", 惻: "cak1", 要: "jiu1", 惡: "wu3", 與: "jyu6", 蜡: "zaa3", 觀: "gun3", 喟: "wai2", 矜: "gwaan1", 分: "fan6", 著: "zyu3",
};

t("prose 10b: the 8 passages exist, are all level s2 and spread their correct answers (10 per position, at least 3 positions each)", () => {
  const batch = batch10b();
  batch.forEach((x, i) => assert.ok(x, `missing ${PROSE_10B[i]}`));
  assert.ok(batch.every((x) => x.level === "s2"));
  assert.equal(PROSE.filter((x) => x.level === "s2").length, 12); // the 8 of 10b + 愚公移山 + 岳飛之少年時代 + 論四端 + 大同與小康 (階段 10b-2)
  const n = [0, 0, 0, 0];
  for (const x of batch) {
    const idx = x.questions.map((q) => q.correctIndex);
    assert.ok(new Set(idx).size >= 3, `${x.id}: correct answers sit in only ${new Set(idx).size} positions`);
    idx.forEach((i) => n[i]++);
    assert.ok(x.lines.length >= 3 && x.glossary.length >= 3, `${x.id}`);
  }
  assert.deepEqual(n, [10, 10, 10, 10]);
});

t("prose 10b: 荀巨伯遠看友人疾 is still there (愚公移山 was held back in 10b and added in 階段 10b-2 from the user's copy of the 教育局 Booklet)", () => {
  assert.ok(PROSE.some((x) => x.id === "xun-ju-bo-yuan-kan-you-ren-ji" && x.source === "《世說新語．德行》"));
  assert.ok(PROSE.some((x) => x.id === "yu-gong-yi-shan") && PROSE.some((x) => x.id === "yue-fei-zhi-shao-nian-shi-dai"));
});

t("prose 10b: a 節錄 title says so in the 背景; the 楊修之死 background says it is a novel and that 史書 (《後漢書》) is the reference", () => {
  for (const x of batch10b()) if (/節錄/.test(x.title)) assert.ok(/節錄/.test(x.background), `${x.id}: background does not describe the excerpt`);
  const yx = PROSE.find((x) => x.id === "yang-xiu-zhi-si");
  for (const w of ["《三國演義》", "小說", "《後漢書》", "史實"]) assert.ok(yx.background.includes(w), `楊修之死 background lacks ${w}`);
  assert.ok(/^《三國演義》/.test(yx.source));
});

t("prose 10b: no 粵拼 except the allowed ones (the 8 of 10b + the 14 + 12 printed in the 教育局 Booklet = exactly 34 allowed); unused allowed entries are exactly 畚 and 惕", () => {
  assert.equal(Object.keys(JYUTPING_10B_CHECKED).length, 34);
  assert.equal(Object.keys(JYUTPING_10B_CHECKED).filter((k) => k !== "雞肋").length, 33); // 雞肋 is the only two-character term
  const used = new Set();
  const ids = ["yu-gong-yi-shan", "yue-fei-zhi-shao-nian-shi-dai", "lun-si-duan", "da-tong-yu-xiao-kang"];
  for (const x of [...batch10b(), ...ids.map((id) => PROSE.find((y) => y.id === id))]) {
    for (const g of x.glossary) {
      if (g.jyutping === undefined) continue;
      assert.equal(JYUTPING_10B_CHECKED[g.term], g.jyutping, `${x.id}: unchecked jyutping for 「${g.term}」`);
      used.add(g.term);
    }
  }
  // only allowed entries are used; the ones that are allowed but not used are exactly 畚 (愚公移山 names its entry 「箕畚」) and 惕 (論四端 glosses 「怵惕」 under the term 「怵」)
  const unused = Object.keys(JYUTPING_10B_CHECKED).filter((k) => !used.has(k)).sort();
  assert.deepEqual(unused, ["惕", "畚"]);
});

t("prose 10b: never 「中三」, never claims a passage is 中二 / 中三; 書面語 (no colloquial words; 同 only in ordinary written compounds)", () => {
  const colloquial = ["呢個", "呢度", "呢啲", "呢次", "咩", "嘅", "咗", "唔", "喺", "哋", "嘢", "啲", "佢", "冇", "乜", "嚟", "點解", "邊個", "而家", "即刻", "嗰", "咁", "好似"];
  const okTong = ["同學", "同時", "相同", "共同", "同情", "不同", "同一", "同樣", "同鄉", "同窗", "同類", "同宗族"];
  for (const x of batch10b()) {
    const all = [x.id, ...x.lines, ...shown10b(x)].join("");
    assert.ok(!all.includes("中三") && !all.includes("中二"), `${x.id}: mentions a school year`);
    for (const s of shown10b(x)) {
      for (const w of colloquial) assert.ok(!s.includes(w), `${x.id}: colloquial 「${w}」 in 「${s}」`);
      let rest = s;
      for (const ok of okTong) rest = rest.split(ok).join("");
      rest = rest.split("同「").join(""); // 字詞註釋 「同「繞」」 (= 通「繞」)
      assert.ok(!rest.includes("同"), `${x.id}: 「同」 used outside an ordinary compound in 「${s}」`);
    }
  }
});

t("prose 10b: 原文 keeps the 教育局 / textbook wording that was settled (no variant slipped in)", () => {
  const text = (id) => PROSE.find((x) => x.id === id).lines.join("");
  // 傷仲永: 予 (not 余) and 邪 (not 耶), as in the 教育局 text; 鄒忌: 羣臣, 蔽; 賣柑者言: 剖之如有煙撲口鼻, 御 (not 禦, per the 教育局 PDF check), 糜; 楊修之死: 沈吟, 臨時慌亂, 遂亦收拾行裝
  assert.ok(text("shang-zhong-yong").includes("予聞之也久") && text("shang-zhong-yong").endsWith("得為眾人而已邪？"));
  assert.ok(text("zou-ji-feng-qi-wang-na-jian").includes("羣臣吏民") && text("zou-ji-feng-qi-wang-na-jian").includes("王之蔽甚矣"));
  assert.ok(text("mai-gan-zhe-yan").includes("剖之如有煙撲口鼻") && text("mai-gan-zhe-yan").includes("不知御") && text("mai-gan-zhe-yan").includes("坐糜廩粟"));
  assert.ok(text("mai-gan-zhe-yan").includes("吾售之，人取之，未聞有言，而獨不足於子乎？世之為欺者，不寡矣") && !text("mai-gan-zhe-yan").includes("……"), "賣柑者言: the vendor's sentence is written out, no omission marker");
  assert.ok(text("yang-xiu-zhi-si").includes("正沈吟間") && text("yang-xiu-zhi-si").includes("臨時慌亂") && text("yang-xiu-zhi-si").includes("遂亦收拾行裝"));
  assert.ok(text("xi-guan-shuo").includes("蹴然以驚") && text("xi-guan-shuo").includes("何以天下國家為"));
  assert.ok(text("mao-bu-que").includes("噪而逐貓") && text("mao-bu-que").includes("烏虖"));
  assert.ok(text("guan-ning-hua-xin-gong-yuan-zhong-chu-cai").includes("寧讀如故"));
  assert.ok(text("xun-ju-bo-yuan-kan-you-ren-ji").includes("敗義以求生") && text("xun-ju-bo-yuan-kan-you-ren-ji").includes("遂班軍而還"));
});

// 階段 10b: 對照教育局《初中建議學習篇章》PDF 逐字核對後，用字及標點全部跟教育局版（傷仲永、貓捕雀完全一致，未改）
t("prose 10b 教育局 PDF 對照: 3 處用字 (御 / 噫 / 遶) 及逐句標點已跟教育局版，舊寫法沒有殘留", () => {
  const get = (id) => PROSE.find((x) => x.id === id);
  const lines = (id) => get(id).lines.join("");
  const every = (id) => JSON.stringify([get(id).lines, get(id).lineExplanations, get(id).glossary, get(id).questions, get(id).background]);
  // 用字
  assert.ok(lines("mai-gan-zhe-yan").includes("盜起而不知御") && !lines("mai-gan-zhe-yan").includes("不知禦"));
  assert.ok(!every("mai-gan-zhe-yan").includes("不知禦"), "賣柑者言: no 「不知禦」 left in any field");
  assert.ok(get("mai-gan-zhe-yan").questions[4].prompt.includes("盜起而不知御，民困而不知救"));
  assert.deepEqual(get("mai-gan-zhe-yan").glossary.find((g) => g.term === "御"), { term: "御", meaning: "通「禦」，抵禦" });
  assert.ok(lines("xi-guan-shuo").includes("噫！習之中人甚矣哉") && !lines("xi-guan-shuo").includes("嗚呼") && !every("xi-guan-shuo").includes("嗚呼"));
  assert.ok(lines("yang-xiu-zhi-si").includes("遶寨私行") && !every("yang-xiu-zhi-si").includes("繞寨私行"));
  assert.deepEqual(get("yang-xiu-zhi-si").glossary.find((g) => g.term === "遶"), { term: "遶", meaning: "同「繞」，繞着" });
  // 貓捕雀: 「烏虖」 的註釋 「相當於「嗚呼」」 是正確的，不改
  assert.ok(get("mao-bu-que").glossary.some((g) => g.term === "烏虖" && g.meaning.includes("嗚呼")));
  // 標點: [id, 新寫法 (必須在 lines)], [id, 舊寫法 (所有欄位都不得出現)]
  const NEW = [
    ["zou-ji-feng-qi-wang-na-jian", "宮婦左右，莫不私王；朝廷之臣，莫不畏王，四境之內，莫不有求於王。由此觀之，王之蔽甚矣。"],
    ["mai-gan-zhe-yan", "將以實籩豆、奉祭祀、供賓客乎"], ["mai-gan-zhe-yan", "甚矣哉，為欺也！"], ["mai-gan-zhe-yan", "吾業是有年矣。吾賴是以食吾軀"], ["mai-gan-zhe-yan", "世之為欺者，不寡矣"],
    ["mai-gan-zhe-yan", "授孫吳之略耶"], ["mai-gan-zhe-yan", "建伊皋之業耶"], ["mai-gan-zhe-yan", "坐糜廩粟而不知恥；"], ["mai-gan-zhe-yan", "敗絮其中也哉！"],
    ["yang-xiu-zhi-si", "適庖官進雞湯，操見碗中有雞肋"], ["yang-xiu-zhi-si", "稟請夜間口號，操隨口曰：「雞肋，雞肋。」"], ["yang-xiu-zhi-si", "行軍主簿楊修見傳"], ["yang-xiu-zhi-si", "有人報知夏侯惇，惇大驚"],
    ["yang-xiu-zhi-si", "不日將退兵歸也。雞肋者"], ["yang-xiu-zhi-si", "必班師矣，故先收拾行裝"], ["yang-xiu-zhi-si", "公真知魏王肺腑也。"], ["yang-xiu-zhi-si", "遂亦收拾行裝，於是寨中諸將"],
    ["yang-xiu-zhi-si", "主簿楊德祖，先知大王欲歸之意"], ["yang-xiu-zhi-si", "造言亂我軍心"],
    ["xi-guan-shuo", "何以天下國家為？"], ["xi-guan-shuo", "坦然則既平矣！已而復然"],
    ["guan-ning-hua-xin-gong-yuan-zhong-chu-cai", "寧割席分坐曰：「子非吾友也。」"],
    ["xun-ju-bo-yuan-kan-you-ren-ji", "子令吾去；敗義以求生"],
  ];
  for (const [id, str] of NEW) assert.ok(lines(id).includes(str), `${id}: 「${str}」 is not in lines`);
  const OLD = [
    ["zou-ji-feng-qi-wang-na-jian", "宮婦左右莫不私王"], ["mai-gan-zhe-yan", "將以實籩豆，奉祭祀"], ["mai-gan-zhe-yan", "甚矣哉為欺也"], ["mai-gan-zhe-yan", "吾業是有年矣，吾賴是"], ["mai-gan-zhe-yan", "世之為欺者不寡矣"],
    ["mai-gan-zhe-yan", "孫、吳"], ["mai-gan-zhe-yan", "伊、皋"], ["mai-gan-zhe-yan", "而不知恥。"], ["mai-gan-zhe-yan", "敗絮其中也哉？"],
    ["yang-xiu-zhi-si", "適庖官進雞湯。"], ["yang-xiu-zhi-si", "雞肋！"], ["yang-xiu-zhi-si", "楊修，見傳"], ["yang-xiu-zhi-si", "夏侯惇。惇大驚"], ["yang-xiu-zhi-si", "歸也：雞肋"], ["yang-xiu-zhi-si", "矣。故先"],
    ["yang-xiu-zhi-si", "肺腑也！"], ["yang-xiu-zhi-si", "行裝。於是"], ["yang-xiu-zhi-si", "楊德祖先知"], ["yang-xiu-zhi-si", "造言，亂"],
    ["xi-guan-shuo", "國家為！"], ["xi-guan-shuo", "平矣。已而"], ["guan-ning-hua-xin-gong-yuan-zhong-chu-cai", "分坐，曰"], ["guan-ning-hua-xin-gong-yuan-zhong-chu-cai", "吾友也！"], ["xun-ju-bo-yuan-kan-you-ren-ji", "吾去，敗義"],
  ];
  for (const [id, str] of OLD) assert.ok(!every(id).includes(str), `${id}: old wording 「${str}」 is still somewhere`);
});

// 階段 10b 審核後修正
t("prose 10b review fixes: 賣柑者言 asks about 「涉」 (not 「鬻」) and glosses 鬻 as 本義是賣; the 背景 sentences the user corrected", () => {
  const get = (id) => PROSE.find((x) => x.id === id);
  const mg = get("mai-gan-zhe-yan");
  const q4 = mg.questions[3];
  assert.equal(q4.prompt, "字詞解釋：「涉寒暑不潰」的「涉」，在句中的意思是");
  assert.deepEqual([...q4.options].sort(), ["涉水", "牽連", "經歷", "干預"].sort());
  assert.equal(q4.options[q4.correctIndex], "經歷");
  assert.equal(mg.glossary.find((g) => g.term === "鬻").meaning, "本義是賣，課文這裏解作買");
  assert.ok(mg.lineExplanations.every((l) => !l.includes("省略")), "no 「省略」 note left in the 白話");
  assert.ok(!mg.background.includes("各版本用字不同") && mg.background.includes("最後一段"));
  assert.ok(!get("xi-guan-shuo").background.includes("篇幅比原文簡短") && get("xi-guan-shuo").background.includes("〈習說〉"));
  const gn = get("guan-ning-hua-xin-gong-yuan-zhong-chu-cai").background;
  assert.ok(gn.includes("兩人本是朋友") && !gn.includes("同窗"));
  const zj = get("zou-ji-feng-qi-wang-na-jian").background;
  assert.ok(zj.includes("大抵不是一時一人之作，後來由西漢劉向整理編訂成書") && !zj.includes("秦統一") && !zj.includes("整理編訂為《戰國策》"));
  const yx = get("yang-xiu-zhi-si").background;
  assert.ok(yx.includes("小說中另有楊修的其他故事，這裏沒有收錄") && !yx.includes("課文其餘部分"));
});


// ---- 階段 10b-2 first batch: 愚公移山 (原文 = the user's page-by-page copy of the 教育局 Booklet KS3_uploadver2; every character and punctuation mark as printed)
const YGYS_ORIGINAL = [
  "太形、王屋二山，方七百里，高萬仞，本在冀州之南，河陽之北。北山愚公者，年且九十，面山而居。懲山北之塞，出入之迂也，聚室而謀，曰：「吾與汝畢力平險，指通豫南，達於漢陰，可乎？」雜然相許。",
  "其妻疑之，曰：「以君之力，曾不能損魁父之丘，如太形、王屋何？且焉置土石？」雜曰：「投諸渤海之尾，隱土之北。」遂率子孫，荷擔者三夫，叩石墾壤，以箕畚運於渤海之尾。鄰人京城氏之孀妻有遺男，始齔，跳往助之。寒暑易節，始一反焉。",
  "河曲智叟笑而止之，曰：「甚矣，汝之不惠！以殘年餘力，曾不能毀山之一毛，其如土石何？」北山愚公長歎曰：「汝心之固，固不可徹，曾不若孀妻、弱子！我雖死，有子存焉；子又生孫，孫又生子；子又有子，子又有孫；子子孫孫，無窮匱也，而山不加增，何苦而不平？」河曲智叟亡以應。",
  "操蛇之神聞之，懼其不已也，告之於帝。帝感其誠，命夸娥氏二子負二山，一厝朔東，一厝雍南。自是，冀之南，漢之陰，無隴斷焉。",
];
// every string a child sees besides the 原文 itself; 「周同」 is a personal name (岳飛之少年時代, later) and is taken out before the 同 check
const shown10b2 = (x) => shown10b(x);
const JYUTPING_10B2_YGYS = { 仞: "jan6", 荷: "ho6", 齔: "can3", 易: "jik6", 匱: "gwai6", 厝: "cou3" }; // 畚 bun2 is allowed (see the table above) but not used by this passage

t("階段 10b-2: 愚公移山 — lines equal the 教育局 Booklet text exactly (16 lines, ≤ 22), 太形 not 太行, and every settled variant is present", () => {
  const x = PROSE.find((y) => y.id === "yu-gong-yi-shan");
  assert.ok(x);
  assert.equal(x.title, "愚公移山");
  assert.equal(x.source, "《列子．湯問》");
  assert.equal(x.dynasty, "戰國"); // same as the existing 《列子．湯問》 entry (兩小兒辯日)
  assert.equal(x.level, "s2");
  assert.equal(x.lines.length, 16);
  assert.ok(x.lines.length <= 22);
  assert.equal(x.lines.join(""), YGYS_ORIGINAL.join(""), "lines differ from the 教育局 text");
  const text = x.lines.join("");
  for (const w of ["太形", "孀妻", "懲山北之塞", "雜曰", "始齔", "夸娥氏", "一厝朔東", "無隴斷焉", "魁父", "亡以應", "汝之不惠", "無窮匱也"]) assert.ok(text.includes(w), `lines lack ${w}`);
  assert.ok(!text.includes("太行"));
  // each of the four 教育局 paragraphs is cut only at sentence / speech boundaries: lines never end in the middle of a clause
  for (const l of x.lines) assert.ok(/[。？！，」；]$/.test(l), `line does not end at a 句讀: ${l}`);
  assert.equal(x.lines.join("").split("」").length - 1, x.lines.join("").split("「").length - 1, "quotation marks are balanced over the whole text");
});

t("階段 10b-2: 愚公移山 — glossary (10 items from the 教育局 註釋, each term in lines), lineExplanations one-to-one, 粵拼 only the six printed ones", () => {
  const x = PROSE.find((y) => y.id === "yu-gong-yi-shan");
  assert.equal(x.lineExplanations.length, x.lines.length);
  assert.ok(x.glossary.length >= 6 && x.glossary.length <= 10, `${x.glossary.length} glossary entries`);
  assert.deepEqual(x.glossary.map((g) => g.term), ["仞", "懲", "曾不能", "荷", "齔", "易", "惠", "匱", "厝", "隴斷"]);
  for (const g of x.glossary) assert.ok(x.lines.some((l) => l.includes(g.term)), `${g.term} not in lines`);
  const got = {};
  for (const g of x.glossary) if (g.jyutping !== undefined) got[g.term] = g.jyutping;
  assert.deepEqual(got, JYUTPING_10B2_YGYS);
  for (const [k, v] of Object.entries(got)) assert.equal(JYUTPING_10B_CHECKED[k], v);
  // the 教育局 wording of the notes
  const m = (term) => x.glossary.find((g) => g.term === term).meaning;
  assert.equal(m("仞"), "古代長度單位，八尺為一仞，一說七尺為一仞");
  assert.equal(m("懲"), "一作「患」，苦於");
  assert.equal(m("荷"), "挑");
  assert.equal(m("齔"), "兒童換牙，脫乳齒換恆齒，約七、八歲");
  assert.equal(m("易"), "交換、換");
  assert.equal(m("惠"), "通「慧」，聰明");
  assert.ok(m("匱").includes("缺乏") && m("匱").includes("沒有窮盡"));
  assert.ok(m("厝").includes("通「措」，放置") && m("厝").includes("朔方的東部，即今山西省北部"));
  assert.ok(m("隴斷").includes("即壟斷，指為高山所阻隔") && m("隴斷").includes("通「壟」，這裏指高大的山崗"));
  assert.ok(m("曾不能").includes("連……都不能") && m("曾不能").includes("還、乃，是強調動作或行為的副詞"));
});

t("階段 10b-2: 愚公移山 — 5 questions (3 理解 + 字詞解釋 + 語譯填空), 4 different options, valid answers spread over ≥ 3 positions", () => {
  const x = PROSE.find((y) => y.id === "yu-gong-yi-shan");
  assert.equal(x.questions.length, 5);
  assert.ok(x.questions[3].prompt.startsWith("字詞解釋："));
  assert.ok(x.questions[4].prompt.startsWith("語譯填空："));
  for (const q of x.questions) {
    assert.equal(new Set(q.options).size, 4);
    assert.ok(Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex <= 3);
  }
  assert.ok(new Set(x.questions.map((q) => q.correctIndex)).size >= 3);
  // the 字詞解釋 asks about 「惠」 (通「慧」) and its right answer is 聰明; the 語譯 is of 「曾不能損魁父之丘」
  assert.equal(x.questions[3].options[x.questions[3].correctIndex], "聰明");
  assert.equal(x.questions[4].options[x.questions[4].correctIndex], "連魁父這座小山丘也無法削減");
});

t("階段 10b-2: 愚公移山 — 背景 uses only the 教育局 facts (含「湯問」，列禦寇, 道家, 散佚, 今本八篇, 三個著名故事); no 史實 added", () => {
  const b = PROSE.find((y) => y.id === "yu-gong-yi-shan").background;
  for (const w of ["湯問", "八篇", "戰國時鄭國人列禦寇", "道家", "黃帝及老子", "清靜無為", "漢代之後已散佚", "民間故事、寓言和神話傳說", "夸父追日", "兩小兒辯日", "扁鵲換心"]) assert.ok(b.includes(w), `background lacks ${w}`);
  // nothing the 教育局 note does not say (no date, no 愚公's 史實, no other 朝代 / 書名 beyond 《列子》)
  assert.ok(!/\d/.test(b) && !b.includes("史實"));
  const books = b.match(/《[^》]+》/g) || [];
  assert.ok(books.every((k) => k === "《列子》" || k === "《湯問》"), `unexpected book titles ${books}`);
});

t("階段 10b-2: 愚公移山 — 書面語 繁體, never 「中二」 / 「中三」, 「同」 only in ordinary compounds (the 原文 lines are exempt)", () => {
  const colloquial = ["呢個", "呢度", "呢啲", "呢次", "咩", "嘅", "咗", "唔", "喺", "哋", "嘢", "啲", "佢", "冇", "乜", "嚟", "點解", "邊個", "而家", "即刻", "嗰", "咁", "好似"];
  const okTong = ["同學", "同時", "相同", "共同", "同情", "不同", "同一", "同樣", "同鄉", "同窗", "同類", "同宗族"];
  const x = PROSE.find((y) => y.id === "yu-gong-yi-shan");
  const all = [x.id, ...x.lines, ...shown10b2(x)].join("");
  assert.ok(!all.includes("中三") && !all.includes("中二"));
  for (const s of shown10b2(x)) {
    for (const w of colloquial) assert.ok(!s.includes(w), `colloquial 「${w}」 in 「${s}」`);
    let rest = s.split("周同").join("");
    for (const ok of okTong) rest = rest.split(ok).join("");
    rest = rest.split("同「").join("");
    assert.ok(!rest.includes("同"), `「同」 used outside an ordinary compound in 「${s}」`);
  }
});

// ---- 階段 10b-2 first batch: 岳飛之少年時代 (原文 = the user's page-by-page copy of the 教育局 Booklet; 出處 Booklet p. 97)
const YF_ORIGINAL = [
  "岳飛，字鵬舉，相州湯陰人也。生時，有大禽若鵠，飛鳴室上，因以為名。未彌月，河決內黃，水暴至，母姚氏抱飛坐巨甕中，衝濤乘流而下，及岸，得不死。",
  "飛少負氣節，沉厚寡言。天資敏悟，強記書傳，尤好《左氏春秋》及孫吳兵法。家貧，拾薪為燭，誦習達旦不寐。生有神力，未冠，能挽弓三百斤。學射於周同。同射三矢，皆中的，以示飛；飛引弓一發，破其筈；再發，又中。同大驚，以所愛良弓贈之。飛由是益自練習，盡得同術。",
  "未幾，同死，飛悲慟不已。每值朔望，必具酒肉，詣同墓，奠而泣；又引同所贈弓，發三矢，乃酹。父知而義之，撫其背曰：「使汝異日得為時用，其殉國死義乎？」應曰：「惟大人許兒以身報國家，何事不可為！」",
];
const YF = () => PROSE.find((y) => y.id === "yue-fei-zhi-shao-nian-shi-dai");

t("階段 10b-2: 岳飛之少年時代 — fields (出處 from the Booklet p. 97), level s2, lines equal the 教育局 Booklet text exactly (15 lines, ≤ 22)", () => {
  const x = YF();
  assert.ok(x);
  assert.equal(x.title, "岳飛之少年時代");
  assert.equal(x.level, "s2");
  assert.equal(x.source, "《宋史》、《南渡十將傳》（改寫）");
  assert.equal(x.dynasty, "改寫自元、宋史籍");
  assert.equal(x.lines.length, 15);
  assert.ok(x.lines.length <= 22);
  assert.equal(x.lines.join(""), YF_ORIGINAL.join(""), "lines differ from the 教育局 text");
  const text = x.lines.join("");
  for (const w of ["沉厚寡言", "破其筈", "乃酹", "周同", "彌月", "巨甕", "每值朔望", "其殉國死義乎", "何事不可為"]) assert.ok(text.includes(w), `lines lack ${w}`);
  for (const l of x.lines) assert.ok(/[。？！，」；]$/.test(l), `line does not end at a 句讀: ${l}`);
  assert.equal(text.split("」").length - 1, text.split("「").length - 1);
});

t("階段 10b-2: 岳飛之少年時代 — the seal follows the existing rule and is 「宋史」 (no program change)", () => {
  // ClassicalProseModule.jsx: sourceAbbrev(source) = (source || "").replace(/[《》]/g, "").slice(0, 2)
  const sourceAbbrev = (source) => (source || "").replace(/[《》]/g, "").slice(0, 2);
  assert.equal(sourceAbbrev(YF().source), "宋史");
  assert.equal(sourceAbbrev(PROSE.find((y) => y.id === "yu-gong-yi-shan").source), "列子");
});

t("階段 10b-2: 岳飛之少年時代 — glossary (10, 教育局 wording, each term in lines), lineExplanations one-to-one, 粵拼 only the seven printed ones", () => {
  const x = YF();
  assert.equal(x.lineExplanations.length, x.lines.length);
  assert.ok(x.glossary.length >= 6 && x.glossary.length <= 10);
  assert.deepEqual(x.glossary.map((g) => g.term), ["字", "鵠", "甕", "傳", "冠", "筈", "朔望", "詣", "酹", "義"]);
  for (const g of x.glossary) assert.ok(x.lines.some((l) => l.includes(g.term)), `${g.term} not in lines`);
  const got = {};
  for (const g of x.glossary) if (g.jyutping !== undefined) got[g.term] = g.jyutping;
  assert.deepEqual(got, { 鵠: "huk6", 甕: "ung3", 傳: "zyun6", 冠: "gun3", 筈: "kut3", 詣: "ngai6", 酹: "laai6" });
  for (const [k, v] of Object.entries(got)) assert.equal(JYUTPING_10B_CHECKED[k], v);
  const m = (term) => x.glossary.find((g) => g.term === term).meaning;
  assert.equal(m("鵠"), "天鵝");
  assert.equal(m("詣"), "前往");
  assert.ok(m("字").includes("古人成年（二十歲）後另取的別名"));
  assert.ok(m("朔望").includes("初一稱「朔」，十五稱「望」"));
  assert.ok(m("筈").includes("箭尾"));
  assert.ok(m("酹").includes("把酒灑在地上表示祭奠"));
});

t("階段 10b-2: 岳飛之少年時代 — 5 questions (3 理解 + 字詞解釋 + 語譯填空), 4 different options, answers over ≥ 3 positions; both new passages spread 2 / 3 / 3 / 2", () => {
  const x = YF();
  assert.equal(x.questions.length, 5);
  assert.ok(x.questions[3].prompt.startsWith("字詞解釋：") && x.questions[4].prompt.startsWith("語譯填空："));
  for (const q of x.questions) {
    assert.equal(new Set(q.options).size, 4);
    assert.ok(Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex <= 3);
  }
  assert.ok(new Set(x.questions.map((q) => q.correctIndex)).size >= 3);
  const n = [0, 0, 0, 0];
  for (const id of ["yu-gong-yi-shan", "yue-fei-zhi-shao-nian-shi-dai"]) PROSE.find((y) => y.id === id).questions.forEach((q) => n[q.correctIndex]++);
  assert.deepEqual(n, [2, 3, 3, 2]);
});

t("階段 10b-2: 岳飛之少年時代 — 背景 = the 教育局 summary + the Booklet's 出處 sentence; must contain 「南宋」; no dynasty or book title beyond 元代 / 南宋 / 《宋史》《南渡十將傳》《岳飛傳》", () => {
  const b = YF().background;
  for (const w of ["岳飛是南宋抗金名將，著名民族英雄", "出身貧寒", "自幼聰敏過人", "志向和高尚的節操", "立志以身報國", "改寫自《宋史》及《南渡十將傳》中的《岳飛傳》", "改寫者姓名不詳", "《宋史》由元代脫脫主修", "《南渡十將傳》為南宋章穎所著"]) assert.ok(b.includes(w), `background lacks ${w}`);
  assert.ok(b.includes("南宋"));
  assert.ok(!/\d/.test(b));
  const books = b.match(/《[^》]+》/g) || [];
  assert.ok(books.every((k) => ["《宋史》", "《南渡十將傳》", "《岳飛傳》"].includes(k)), `unexpected book titles ${books}`);
  let rest = b;
  for (const ok of ["《宋史》", "《南渡十將傳》", "《岳飛傳》", "南宋", "元代", "抗金名將"]) rest = rest.split(ok).join("");
  for (const d of ["先秦", "春秋", "戰國", "秦", "漢", "三國", "晉", "南北朝", "隋", "唐", "宋", "元", "明", "清", "五代", "遼", "金"]) assert.ok(!rest.includes(d), `background mentions another dynasty 「${d}」`);
});

t("階段 10b-2: 岳飛之少年時代 — 書面語 繁體, never 「中二」 / 「中三」, 「同」 only in ordinary compounds or the name 周同 (the 原文 lines are exempt)", () => {
  const colloquial = ["呢個", "呢度", "呢啲", "呢次", "咩", "嘅", "咗", "唔", "喺", "哋", "嘢", "啲", "佢", "冇", "乜", "嚟", "點解", "邊個", "而家", "即刻", "嗰", "咁", "好似"];
  const okTong = ["同學", "同時", "相同", "共同", "同情", "不同", "同一", "同樣", "同鄉", "同窗", "同類", "同宗族"];
  const x = YF();
  const all = [x.id, ...x.lines, ...shown10b2(x)].join("");
  assert.ok(!all.includes("中三") && !all.includes("中二"));
  for (const s of shown10b2(x)) {
    for (const w of colloquial) assert.ok(!s.includes(w), `colloquial 「${w}」 in 「${s}」`);
    let rest = s.split("周同").join("");
    for (const ok of okTong) rest = rest.split(ok).join("");
    assert.ok(!rest.includes("同"), `「同」 used outside an ordinary compound in 「${s}」`);
  }
});

// ---- 階段 10b-2 second batch: 論四端 and 大同與小康 (原文 = the user's page-by-page copy of the 教育局 Booklet KS3_uploadver2, every character and mark as printed)
const LSD_ORIGINAL = "孟子曰：「人皆有不忍人之心。先王有不忍人之心，斯有不忍人之政矣。以不忍人之心，行不忍人之政，治天下可運之掌上。所以謂人皆有不忍人之心者，今人乍見孺子將入於井，皆有怵惕惻隱之心——非所以內交於孺子之父母也，非所以要譽於鄉黨朋友也，非惡其聲而然也。由是觀之，無惻隱之心，非人也；無羞惡之心，非人也；無辭讓之心，非人也；無是非之心，非人也。惻隱之心，仁之端也；羞惡之心，義之端也；辭讓之心，禮之端也；是非之心，智之端也。人之有是四端也，猶其有四體也。有是四端而自謂不能者，自賊者也；謂其君不能者，賊其君者也。凡有四端於我者，知皆擴而充之矣，若火之始然，泉之始達。苟能充之，足以保四海；苟不充之，不足以事父母。」";
const DTXK_ORIGINAL = [
  "昔者，仲尼與於蜡賓，事畢，出遊於觀之上，喟然而歎。仲尼之歎，蓋歎魯也。",
  "言偃在側，曰：「君子何歎？」",
  "孔子曰：「大道之行也，與三代之英，丘未之逮也，而有志焉。大道之行也，天下為公。選賢與能，講信修睦。故人不獨親其親，不獨子其子；使老有所終，壯有所用，幼有所長，矜、寡、孤、獨、廢、疾者皆有所養；男有分，女有歸。貨，惡其棄於地也，不必藏於己；力，惡其不出於身也，不必為己。是故謀閉而不興，盜竊亂賊而不作，故外戶而不閉。是謂『大同』。」",
  "「今大道既隱，天下為家。各親其親，各子其子；貨力為己；大人世及以為禮；城郭溝池以為固；禮義以為紀——以正君臣，以篤父子，以睦兄弟，以和夫婦；以設制度，以立田里；以賢勇知，以功為己。故謀用是作，而兵由此起。禹、湯、文、武、成王、周公，由此其選也。此六君子者，未有不謹於禮者也。以著其義，以考其信，著有過，刑仁講讓，示民有常。如有不由此者，在埶者去，眾以為殃。是謂『小康』。」"
];
const LSD = () => PROSE.find((y) => y.id === "lun-si-duan");
const DTXK = () => PROSE.find((y) => y.id === "da-tong-yu-xiao-kang");
// 「大同」 is an ordinary word (the title itself); the only relaxation of the 「同」 scan for these two passages
const OK_TONG_10B2B = ["同學", "同時", "相同", "共同", "同情", "不同", "同一", "同樣", "同鄉", "同窗", "同類", "同宗族", "大同"];
const SEGMENTS_OK = (x) => x.lines.every((l) => /[。？！，」；：—]$/.test(l));

t("階段 10b-2 第二批: 論四端 — fields (戰國; seal 「孟子」), lines equal the 教育局 Booklet text exactly (12 lines, ≤ 24), settled wording present", () => {
  const x = LSD();
  assert.ok(x);
  assert.equal(x.title, "論四端");
  assert.equal(x.source, "《孟子．公孫丑上》");
  assert.equal(x.dynasty, "戰國");
  assert.equal(x.level, "s2");
  assert.equal(x.lines.length, 12);
  assert.ok(x.lines.length <= 24);
  assert.equal(x.lines.join(""), LSD_ORIGINAL, "lines differ from the 教育局 text");
  const text = x.lines.join("");
  for (const w of ["怵惕惻隱之心——非所以內交", "若火之始然", "苟不充之，不足以事父母"]) assert.ok(text.includes(w), `lines lack ${w}`);
  assert.ok(!text.includes("若火之始燃"), "「然」 must not be changed to 「燃」");
  assert.ok(SEGMENTS_OK(x), "a line does not end at a 句讀");
  assert.equal(text.split("」").length - 1, text.split("「").length - 1, "quotation marks are balanced");
  const sourceAbbrev = (source) => (source || "").replace(/[《》]/g, "").slice(0, 2);
  assert.equal(sourceAbbrev(x.source), "孟子");
});

t("階段 10b-2 第二批: 大同與小康 — fields (《禮記．禮運》, 東周後期至秦漢; seal 「禮記」), lines equal the 教育局 Booklet text exactly (18 lines, ≤ 34), settled wording present", () => {
  const x = DTXK();
  assert.ok(x);
  assert.equal(x.title, "大同與小康");
  assert.equal(x.source, "《禮記．禮運》");
  assert.equal(x.dynasty, "東周後期至秦漢"); // no earlier 《禮記》 entry exists, so the Booklet's own range is used
  assert.equal(x.level, "s2");
  assert.equal(x.lines.length, 18);
  assert.ok(x.lines.length <= 34);
  assert.equal(x.lines.join(""), DTXK_ORIGINAL.join(""), "lines differ from the 教育局 text");
  const text = x.lines.join("");
  for (const w of ["蜡賓", "矜、寡、孤、獨、廢、疾者", "男有分，女有歸", "以賢勇知", "以篤父子", "刑仁講讓", "在埶者去", "是謂『大同』", "是謂『小康』"]) assert.ok(text.includes(w), `lines lack ${w}`);
  for (const w of ["蠟賓", "在勢者去"]) assert.ok(!text.includes(w), `lines must not contain ${w}`);
  assert.ok(SEGMENTS_OK(x), "a line does not end at a 句讀");
  assert.equal(text.split("」").length - 1, text.split("「").length - 1, "quotation marks are balanced");
  assert.equal(text.split("『").length - 1, 2);
  assert.equal(text.split("』").length - 1, 2);
  const sourceAbbrev = (source) => (source || "").replace(/[《》]/g, "").slice(0, 2);
  assert.equal(sourceAbbrev(x.source), "禮記");
});

t("階段 10b-2 第二批: glossary (6–10 items, each term in lines or title), lineExplanations one-to-one, no two terms of a passage share a two-character word", () => {
  for (const x of [LSD(), DTXK()]) {
    assert.equal(x.lineExplanations.length, x.lines.length);
    assert.ok(x.glossary.length >= 6 && x.glossary.length <= 10, `${x.id}: ${x.glossary.length} glossary entries`);
    for (const g of x.glossary) assert.ok(x.lines.some((l) => l.includes(g.term)) || x.title.includes(g.term), `${x.id}: ${g.term} not in lines`);
    const pairs = new Map();
    for (const g of x.glossary) for (let i = 0; i + 1 < g.term.length; i++) {
      const p = g.term.slice(i, i + 2);
      assert.ok(!pairs.has(p) || pairs.get(p) === g.term, `${x.id}: terms 「${pairs.get(p)}」 and 「${g.term}」 share 「${p}」`);
      pairs.set(p, g.term);
    }
  }
  assert.deepEqual(LSD().glossary.map((g) => g.term), ["乍", "怵", "惻", "內交", "要", "鄉黨", "惡", "賊", "之", "然"]);
  assert.deepEqual(DTXK().glossary.map((g) => g.term), ["蜡", "與", "觀", "喟", "矜", "分", "世及", "著", "刑仁", "在埶者去"]);
});

t("階段 10b-2 第二批: 粵拼 only on single-character terms and only the ones printed in the 教育局 Booklet (論四端 怵 惻 要 惡; 大同與小康 蜡 與 觀 喟 矜 分 著)", () => {
  const got = (x) => Object.fromEntries(x.glossary.filter((g) => g.jyutping !== undefined).map((g) => [g.term, g.jyutping]));
  assert.deepEqual(got(LSD()), { 怵: "zeot1", 惻: "cak1", 要: "jiu1", 惡: "wu3" });
  assert.deepEqual(got(DTXK()), { 蜡: "zaa3", 與: "jyu6", 觀: "gun3", 喟: "wai2", 矜: "gwaan1", 分: "fan6", 著: "zyu3" });
  for (const x of [LSD(), DTXK()]) for (const g of x.glossary) if (g.jyutping !== undefined) {
    assert.equal(g.term.length, 1, `${x.id}: 粵拼 on a multi-character term 「${g.term}」`);
    assert.equal(JYUTPING_10B_CHECKED[g.term], g.jyutping);
  }
  // 「喟」 also has wai6 in the Booklet note, but only wai2 is written
  assert.ok(!JSON.stringify(DTXK().glossary).includes("wai6"));
});

t("階段 10b-2 第二批: glossary meanings use the 教育局 wording (no own invention)", () => {
  const m = (x, term) => x.glossary.find((g) => g.term === term).meaning;
  const a = LSD(), b = DTXK();
  assert.equal(m(a, "乍"), "突然");
  assert.equal(m(a, "怵"), "「怵惕」：恐懼、驚怕");
  assert.equal(m(a, "惻"), "「惻隱」：同情、憐憫");
  assert.equal(m(a, "內交"), "結交；內，通「納」");
  assert.equal(m(a, "要"), "「要譽」：求取名譽；要，求");
  assert.equal(m(a, "鄉黨"), "即鄰里；古時一萬二千五百家為鄉，五百家為黨");
  assert.ok(m(a, "惡").startsWith("厭惡") && m(a, "惡").includes("小孩的哭聲"));
  assert.equal(m(a, "賊"), "傷害，作動詞用");
  assert.ok(m(a, "之").includes("代詞，指前文所述的「四端」"));
  assert.ok(m(a, "然").includes("「燃」之本字"));
  assert.ok(m(b, "蜡").includes("古時年終舉行的祭祀叫「蜡」") && m(b, "蜡").includes("陪祭者"));
  assert.equal(m(b, "與"), "參加（「與於蜡賓」）");
  assert.equal(m(b, "觀"), "宮門外兩旁的樓台");
  assert.equal(m(b, "喟"), "歎息聲");
  assert.equal(m(b, "矜"), "通「鰥」，老而無妻；寡，老而無夫；孤，幼而無父；獨，老而無子");
  assert.equal(m(b, "分"), "職份、工作");
  assert.ok(m(b, "世及").includes("大人指天子及諸侯") && m(b, "世及").includes("世襲"));
  assert.ok(m(b, "著").startsWith("明") && m(b, "著").includes("合宜"));
  assert.equal(m(b, "刑仁"), "以仁愛為典範；刑，通「型」，作動詞用");
  assert.equal(m(b, "在埶者去"), "有權位的人也要罷黜；埶，通「勢」，指權位、高職；去，罷免，去職");
});

t("階段 10b-2 第二批: 5 questions each (3 理解 + 字詞解釋 + 語譯填空), 4 different options, ≥ 3 answer positions; 論四端 asks 四端 ↔ 仁義禮智, 大同與小康 asks 大同 vs 小康", () => {
  for (const x of [LSD(), DTXK()]) {
    assert.equal(x.questions.length, 5);
    assert.ok(x.questions[3].prompt.startsWith("字詞解釋：") && x.questions[4].prompt.startsWith("語譯填空："));
    for (const q of x.questions) {
      assert.equal(new Set(q.options).size, 4, q.prompt);
      assert.ok(q.options.every(nonEmpty));
      assert.ok(Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex <= 3);
    }
    assert.ok(new Set(x.questions.map((q) => q.correctIndex)).size >= 3);
    // the correct option is not systematically the longest (and not the only one that is clearly longer)
    const longest = x.questions.filter((q) => { const L = q.options.map((o) => o.length); return L[q.correctIndex] === Math.max(...L) && L.filter((v) => v === Math.max(...L)).length === 1; }).length;
    assert.ok(longest <= 2, `${x.id}: the correct option is the single longest in ${longest} of 5 questions`);
  }
  const a = LSD().questions, b = DTXK().questions;
  assert.ok(a[0].options[a[0].correctIndex].includes("惻隱之心是仁的開端") && a[0].options[a[0].correctIndex].includes("是非之心是智的開端"));
  assert.ok(a[0].options.some((o) => o.includes("禮") && o.includes("義")) && a[0].prompt.includes("配對"));
  assert.equal(a[3].options[a[3].correctIndex], "傷害");
  assert.ok(a[4].options[a[4].correctIndex].includes("安定天下") && a[4].options[a[4].correctIndex].includes("連侍奉父母也做不到"));
  assert.ok(b[0].options[b[0].correctIndex].includes("天下為公") && b[0].options[b[0].correctIndex].includes("天下為家"));
  assert.ok(b[0].options[b[0].correctIndex].indexOf("天下為公") < b[0].options[b[0].correctIndex].indexOf("天下為家"));
  assert.equal(b[3].options[b[3].correctIndex], "職份、工作");
  assert.ok(b[4].options[b[4].correctIndex].includes("有權位的人也要罷免"));
});

t("階段 10b-2 第二批: correctIndex over all four 階段 10b-2 passages (20 questions) = 5 / 5 / 5 / 5; the two new ones 3 / 2 / 2 / 3", () => {
  const count = (ids) => { const n = [0, 0, 0, 0]; for (const id of ids) PROSE.find((y) => y.id === id).questions.forEach((q) => n[q.correctIndex]++); return n; };
  assert.deepEqual(count(["lun-si-duan", "da-tong-yu-xiao-kang"]), [3, 2, 2, 3]);
  assert.deepEqual(count(["yu-gong-yi-shan", "yue-fei-zhi-shao-nian-shi-dai", "lun-si-duan", "da-tong-yu-xiao-kang"]), [5, 5, 5, 5]);
});

t("階段 10b-2 第二批: 背景 uses only the 教育局 facts (no digit / year, only the named books)", () => {
  const a = LSD().background, b = DTXK().background;
  for (const w of ["節錄自《孟子．公孫丑上》，標題為後人所加", "孟子認為人性本善", "「四端說」是孟子性善論的核心部分", "「惻隱之心」「羞惡之心」「辭讓之心」和「是非之心」四種與生俱來的善心", "孟子，名軻，戰國時鄒國人", "亞聖", "孟子長於論辯"]) assert.ok(a.includes(w), `論四端 background lacks ${w}`);
  for (const w of ["節錄自《禮記》的《禮運》篇，標題乃後人所加", "故稱「禮運」", "孔子對「大同」及「小康」兩種社會的看法", "東周後期至秦漢百餘年間儒者講禮的文章", "《禮記》與《周禮》、《儀禮》合稱「三禮」"]) assert.ok(b.includes(w), `大同與小康 background lacks ${w}`);
  assert.ok(!/[0-9０-９〇一二三四五六七八九]+年|公元|西元|前\d/.test(a + b));
  assert.ok(!/\d/.test(a + b), "no digit in a background");
  assert.ok((a.match(/《[^》]+》/g) || []).every((k) => ["《論四端》", "《孟子．公孫丑上》"].includes(k)));
  assert.ok((b.match(/《[^》]+》/g) || []).every((k) => ["《大同與小康》", "《禮記》", "《禮運》", "《周禮》", "《儀禮》"].includes(k)));
});

t("階段 10b-2 第二批: 書面語 繁體, never 「中二」 / 「中三」, 「同」 only in ordinary compounds (the 原文 lines are exempt; 「大同」 is allowed)", () => {
  const colloquial = ["呢個", "呢度", "呢啲", "呢次", "咩", "嘅", "咗", "唔", "喺", "哋", "嘢", "啲", "佢", "冇", "乜", "嚟", "點解", "邊個", "而家", "即刻", "嗰", "咁", "好似"];
  for (const x of [LSD(), DTXK()]) {
    const all = [x.id, ...x.lines, ...shown10b2(x)].join("");
    assert.ok(!all.includes("中三") && !all.includes("中二"));
    for (const s of shown10b2(x)) {
      for (const w of colloquial) assert.ok(!s.includes(w), `colloquial 「${w}」 in 「${s}」`);
      let rest = s;
      for (const ok of OK_TONG_10B2B) rest = rest.split(ok).join("");
      assert.ok(!rest.includes("同"), `「同」 used outside an ordinary compound in 「${s}」`);
    }
  }
});

t("階段 10b-2 第二批審核後修正: 論四端 Q2 rewritten (correctIndex 0, no 「並非／並不是」), 大同與小康 Q3 / Q5 options, and three 白話 lines", () => {
  const a = LSD(), b = DTXK();
  const q2 = a.questions[1];
  assert.strictEqual(q2.prompt, "孟子認為，人乍見孺子將入於井而產生惻隱之心，是出於下列哪一個原因？");
  assert.ok(!q2.prompt.includes("並不是") && !q2.prompt.includes("並非"));
  assert.deepEqual(Array.from(q2.options), ["人本來就有的不忍之心", "想結交孩子的父母", "想在鄉里朋友之間求取名譽", "厭惡孩子的哭聲"]);
  assert.strictEqual(q2.correctIndex, 0);
  assert.deepEqual(a.questions.map((q) => q.correctIndex), [2, 0, 3, 1, 3]);
  assert.deepEqual(b.questions.map((q) => q.correctIndex), [0, 0, 1, 2, 3]);
  // Q3: the three wrong options no longer use extreme wording; the answer and its position are unchanged
  const q3 = b.questions[2];
  assert.deepEqual(Array.from(q3.options), ["因為禮義制度逐漸被人忽略，人們不再重視規矩", "因為天下為家，人人只顧自己的家人和利益，因而爭奪", "因為賢能的人不受君主重用，百姓對君主不滿", "因為城郭溝池修築得過於頻繁，百姓的負擔十分沉重"]);
  assert.strictEqual(q3.correctIndex, 1);
  for (const w of ["全部廢除", "任何規矩", "都不被", "非常不滿", "太多", "耗盡"]) assert.ok(!q3.options.some((o) => o.includes(w)), w);
  // Q5: all four options start with the same words
  const q5 = b.questions[4];
  assert.strictEqual(q5.options.length, 4);
  for (const o of q5.options) assert.ok(o.startsWith("如果有人違反這些規矩"), o);
  assert.strictEqual(q5.options[3], "如果有人違反這些規矩，有權位的人也要罷免，民眾視他為禍害");
  assert.strictEqual(q5.correctIndex, 3);
  // 白話: lineExplanations still parallel to lines
  assert.strictEqual(b.lineExplanations.length, 18);
  assert.strictEqual(b.lineExplanations.length, b.lines.length);
  assert.strictEqual(b.lineExplanations[4], "大道通行的時候，天下是人人共有的。人們選拔賢人，舉用有才能的人，講求誠信，培養和睦。");
  assert.ok(!b.lineExplanations[4].includes("屬於"));
  assert.strictEqual(b.lineExplanations[5], "所以人們不只是愛護自己的父母，不只是愛護自己的兒女；");
  assert.ok(b.lineExplanations[5].includes("愛護自己的父母") && !b.lineExplanations[5].includes("奉養"));
  assert.strictEqual(b.lineExplanations[17], "如果有人不遵循這些規矩，即使是有權位的人也要被罷免，民眾都把他視為禍害。這樣的社會叫做『小康』。」");
  // nothing else of the passage's 白話 mentions 奉養 or 屬於天下
  assert.ok(!b.lineExplanations.join("").includes("屬於天下"));
});

t("階段 10b-2: no passage of the whole library mentions 「中三」 (and none says 中二 outside its level tag)", () => {
  for (const x of PROSE) {
    const all = JSON.stringify(x);
    assert.ok(!all.includes("中三"), `${x.id} mentions 中三`);
    assert.ok(!all.includes("中二"), `${x.id} mentions 中二`);
  }
});

// ---------------------------------------------------------------- 閱讀理解
// The 22 passages that existed before 階段 7 C 批 are not edited; three small things in them do not meet the strictest rule below, so they are
// listed here on purpose instead of being silently skipped (see CLAUDE.md, Module 7 → 階段 7 C 批).
const READING_C_BATCH = [
  "yuedu-jianianhua-tonggao-v2", "gei-xiaoxin-de-weiwen-xin-v2", "xiao-chushi-de-diyi-wan-mian-v2", "shumu-de-nianlun-v2",
  "canguan-huishou-zhongxin-dianyou-v2", "waigong-de-suanpan-v2", "haishui-weishenme-shi-xian-de-v2", "zhi-de-gushi-v2",
  "jianyi-jiuwu-jiaohuanri-xin-v2", "moca-li-de-liang-mian-v2", "zhinanzhen-yu-cipianjiao-v2", "kuanrong-bushi-ruanruo-v2",
];
// 階段 10c-1: the first 8 中二 (s2) passages.
const READING_S2 = [
  "tibu-qiuyuan-v2", "waipo-de-jiu-xiangbu-v2", "yi-ba-jiechu-de-yusan-v2", "taifeng-shi-zenyang-xingcheng-de-v2",
  "chaoxi-weishenme-meitian-dou-you-zhangluo-v2", "duli-sikao-yu-renyun-yiyun-v2", "zhiben-shu-yu-dianzishu-v2", "shenqing-tushuguan-dashi-xin-v2",
];
// 階段 10c-2: the second 8 中二 (s2) passages (16 s2 passages in total).
const READING_S2_B = [
  "diyici-duzi-dache-v2", "chufang-li-de-fuqin-v2", "banjia-nayitian-v2", "shengyin-shi-zenyang-chuanbo-de-v2",
  "maipu-de-houniao-v2", "gongping-yu-pingdeng-de-fenbie-v2", "jieyue-yu-langfei-v2", "yaoqing-xiaoyou-fenxiang-shengxue-dianyou-v2",
];
const READING_S2_ALL = [...READING_S2, ...READING_S2_B];
const READING_VOCAB_EXCEPTIONS = ["wangluo-xianjing-v2", "chengshi-de-xuanze-v2"]; // vocab term written differently from the passage text
const READING_OPEN_MARKS_EXCEPTIONS = ["baoyu-wenhua-yichan-v2"]; // a 3-mark open question with 2 reference points
const READING_SKILLS = ["重整", "解釋", "伸展", "評鑑", "成語／詞語解釋", "修辭手法", "詞語運用", "詞語解釋", "語文運用", "說明方法", "成語解釋", "成語運用", "文言句意"];
const NUM_CN = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
const paraNo = (s) => (/^\d+$/.test(s) ? Number(s) : s === "十" ? 10 : s[0] === "十" ? 10 + NUM_CN[s[1]] : s.length === 2 && s[1] === "十" ? NUM_CN[s[0]] * 10 : NUM_CN[s]);
const readingQuestions = (x) => [...x.comprehension, ...x.language];
// A passage entry is a string (a numbered paragraph) or { text, align: "right", numbered: false } (署名 / 日期 of a 實用文).
const paraText = (p) => (typeof p === "string" ? p : p && p.text);
const isNumberedPara = (p) => typeof p === "string" || (p && p.numbered !== false);
const numberedCount = (x) => x.passage.filter(isNumberedPara).length;
const readingTexts = (q) => [q.prompt, q.explanation, q.hint, q.scheme, q.modelAnswer, ...(q.points || []), ...(q.options || [])].filter(nonEmpty);

t("reading: 50 passages, unique ids, 12 小五 / 10 小六 / 12 中一 / 16 中二, level only p5 / p6 / s1 / s2", () => {
  assert.equal(READING.length, 50);
  assert.deepEqual(dups(READING.map((x) => x.id)), []);
  for (const x of READING) assert.ok(LEVELS.includes(x.level), `${x.id}: level ${x.level}`);
  const n = countBy(READING, (x) => x.level);
  assert.deepEqual([n.p5, n.p6, n.s1, n.s2], [12, 10, 12, 16]);
  for (const id of READING_C_BATCH) assert.ok(READING.some((x) => x.id === id), `missing ${id}`);
});

// 階段 10c-1: 閱讀理解 is checked against all four levels (only this module and 文言文選讀 have s2 content so far).
t("reading 10c-1 / 10c-2: every one of the four levels has passages; the s2 ids are exactly the 16 agreed ones (8 + 8), unique, all ending -v2", () => {
  for (const lv of READING_FILLED_LEVELS) assert.ok(READING.some((x) => x.level === lv), `閱讀理解 has no ${lv} passage`);
  const s2 = READING.filter((x) => x.level === "s2").map((x) => x.id);
  assert.deepEqual([...s2].sort(), [...READING_S2_ALL].sort());
  assert.equal(s2.length, 16);
  assert.deepEqual(dups(s2), []);
  for (const id of s2) assert.ok(id.endsWith("-v2"), `${id} does not end with -v2`);
});

t("reading: passage is a non-empty array of non-empty strings; every vocab term occurs in the passage", () => {
  for (const x of READING) {
    for (const f of ["id", "title", "genre", "focus"]) assert.ok(nonEmpty(x[f]), `${x.id}.${f} is empty`);
    assert.ok(Array.isArray(x.passage) && x.passage.length >= 3 && x.passage.every((p) => nonEmpty(paraText(p))), `${x.id}.passage`);
    assert.ok(Array.isArray(x.vocab) && x.vocab.length >= 2, `${x.id}.vocab`);
    if (READING_VOCAB_EXCEPTIONS.includes(x.id)) continue;
    const text = x.passage.map(paraText).join("");
    for (const v of x.vocab) assert.ok(nonEmpty(v.term) && nonEmpty(v.meaning) && text.includes(v.term), `${x.id}: vocab term 「${v.term}」 is not in the passage`);
  }
});

t("reading: every question has a known skill, positive integer marks and a non-empty prompt", () => {
  for (const x of READING) {
    for (const q of readingQuestions(x)) {
      assert.ok(nonEmpty(q.prompt), `${x.id}: empty prompt`);
      assert.ok(READING_SKILLS.includes(q.skill), `${x.id}: unknown skill 「${q.skill}」`);
      assert.ok(Number.isInteger(q.marks) && q.marks > 0, `${x.id}: marks ${q.marks} in 「${q.prompt}」`);
    }
  }
});

t("reading: mc has 4 different options and an in-range answer; multi has 5 different options and two different in-range answers; both have an explanation", () => {
  for (const x of READING) {
    for (const q of readingQuestions(x)) {
      if (q.kind === "mc") {
        assert.equal(q.options.length, 4, `${x.id}: 「${q.prompt}」`);
        assert.ok(q.options.every(nonEmpty) && new Set(q.options).size === 4, `${x.id}: repeated / empty option in 「${q.prompt}」`);
        assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3, `${x.id}: answer ${q.answer}`);
        assert.ok(nonEmpty(q.explanation), `${x.id}: no explanation for 「${q.prompt}」`);
      } else if (q.kind === "multi") {
        assert.equal(q.options.length, 5, `${x.id}: 「${q.prompt}」`);
        assert.ok(q.options.every(nonEmpty) && new Set(q.options).size === 5, `${x.id}: repeated / empty option in 「${q.prompt}」`);
        assert.ok(Array.isArray(q.answer) && q.answer.length === 2 && q.answer[0] !== q.answer[1], `${x.id}: multi answer ${q.answer}`);
        assert.ok(q.answer.every((i) => Number.isInteger(i) && i >= 0 && i <= 4), `${x.id}: multi answer ${q.answer}`);
        assert.ok(nonEmpty(q.explanation), `${x.id}: no explanation for 「${q.prompt}」`);
      } else {
        assert.equal(q.kind, "open", `${x.id}: unknown kind ${q.kind}`);
      }
    }
  }
});

t("reading: open questions have hint, points, scheme and modelAnswer, and their marks do not exceed the number of reference points", () => {
  for (const x of READING) {
    for (const q of x.comprehension.filter((y) => y.kind === "open")) {
      assert.ok(nonEmpty(q.hint) && nonEmpty(q.scheme) && nonEmpty(q.modelAnswer), `${x.id}: 「${q.prompt}」 lacks hint / scheme / modelAnswer`);
      assert.ok(Array.isArray(q.points) && q.points.length >= 2 && q.points.every(nonEmpty), `${x.id}: points of 「${q.prompt}」`);
      if (!READING_OPEN_MARKS_EXCEPTIONS.includes(x.id)) assert.ok(q.marks <= q.points.length, `${x.id}: ${q.marks} marks but only ${q.points.length} points in 「${q.prompt}」`);
    }
  }
});

t("reading: every 「第 N 段」 mentioned in a question, explanation, hint or answer is a numbered paragraph that exists", () => {
  for (const x of READING) {
    for (const q of readingQuestions(x)) {
      for (const text of readingTexts(q)) {
        for (const m of text.matchAll(/第([一二三四五六七八九十]+|\d+)段/g)) {
          const n = paraNo(m[1]);
          assert.ok(n >= 1 && n <= numberedCount(x), `${x.id}: 「${m[0]}」 but the passage has ${numberedCount(x)} numbered paragraphs (in 「${q.prompt}」)`);
        }
      }
    }
  }
});

t("reading: an un-numbered passage entry is { text, align: \"right\", numbered: false }, comes only at the very end (at most the last two), and the numbering of the others is unchanged", () => {
  for (const x of READING) {
    x.passage.forEach((p, i) => {
      if (typeof p === "string") return;
      assert.deepEqual(Object.keys(p).sort(), ["align", "numbered", "text"], `${x.id}: passage[${i}] has keys ${Object.keys(p)}`);
      assert.equal(p.align, "right", `${x.id}: passage[${i}].align`);
      assert.equal(p.numbered, false, `${x.id}: passage[${i}].numbered`);
      assert.ok(i >= x.passage.length - 2, `${x.id}: un-numbered entry passage[${i}] is not one of the last two`);
    });
    const firstOff = x.passage.findIndex((p) => !isNumberedPara(p));
    if (firstOff >= 0) assert.ok(x.passage.slice(firstOff).every((p) => !isNumberedPara(p)), `${x.id}: a numbered paragraph follows an un-numbered one`);
    assert.ok(numberedCount(x) >= 3, `${x.id}: fewer than 3 numbered paragraphs`);
  }
});

t("reading: every 實用文 ends with exactly two un-numbered right-aligned entries (署名, 日期); no other passage has any", () => {
  for (const x of READING) {
    const off = x.passage.filter((p) => !isNumberedPara(p)).length;
    if (x.genre.startsWith("實用文")) assert.equal(off, 2, `${x.id}: ${off} un-numbered entries`);
    else assert.equal(off, 0, `${x.id}: a ${x.genre} has un-numbered entries`);
  }
});

t("reading C 批: the genres per level — 小五 通告 / 書信 / 記敘文 / 說明文; 小六 電郵 / 記敘文 / 2 × 說明文; 中一 建議信 / 2 × 說明文 / 議論文", () => {
  const batch = READING_C_BATCH.map((id) => READING.find((x) => x.id === id));
  const lv = (l) => batch.filter((x) => x.level === l).map((x) => x.genre);
  assert.deepEqual(lv("p5").sort(), ["記敘文", "說明文", "實用文（書信）", "實用文（通告）"].sort());
  assert.deepEqual(lv("p6").sort(), ["記敘文", "說明文", "說明文", "實用文（電郵）"].sort());
  assert.deepEqual(lv("s1").sort(), ["議論文", "說明文", "說明文", "實用文（建議信）"].sort());
});

t("reading C 批: question counts (小五 6 + 3, 小六 / 中一 7 + 3), all three kinds present, mc / multi explanations cite 「第 N 段」, scheme states the total marks", () => {
  for (const id of READING_C_BATCH) {
    const x = READING.find((y) => y.id === id);
    assert.equal(x.comprehension.length, x.level === "p5" ? 6 : 7, `${id}: ${x.comprehension.length} comprehension questions`);
    assert.equal(x.language.length, 3, `${id}: ${x.language.length} language questions`);
    assert.equal(x.vocab.length, x.level === "p5" ? 2 : 3, `${id}: ${x.vocab.length} vocab terms`);
    const kinds = new Set(x.comprehension.map((q) => q.kind));
    for (const k of ["mc", "multi", "open"]) assert.ok(kinds.has(k), `${id}: no ${k} question`);
    assert.ok(x.language.every((q) => q.kind === "mc"), `${id}: language questions must all be mc`);
    for (const q of readingQuestions(x)) {
      if (q.kind !== "open") assert.ok(/第([一二三四五六七八九十]+|\d+)段/.test(q.explanation), `${id}: explanation of 「${q.prompt}」 cites no paragraph`);
      else assert.ok(q.scheme.includes(`共 ${q.marks} 分`), `${id}: scheme of 「${q.prompt}」 does not state 共 ${q.marks} 分`);
    }
    const total = readingQuestions(x).reduce((s, q) => s + q.marks, 0);
    assert.ok(total >= 11 && total <= 15, `${id}: total ${total} marks`);
  }
});

t("reading C 批: passage length in 漢字 — 實用文 300–500, 小五 450–620, 小六 540–810, 中一 690–850", () => {
  const han = (s) => (s.match(/[\u4e00-\u9fff]/g) || []).length;
  const range = { p5: [450, 620], p6: [540, 810], s1: [690, 850] };
  for (const id of READING_C_BATCH) {
    const x = READING.find((y) => y.id === id);
    const n = x.passage.reduce((s, p) => s + han(paraText(p)), 0);
    const [lo, hi] = x.genre.startsWith("實用文") ? [300, 500] : range[x.level];
    assert.ok(n >= lo && n <= hi, `${id}: ${n} 漢字, expected ${lo}–${hi}`);
  }
});

const s2Reading = () => READING_S2_ALL.map((id) => READING.find((y) => y.id === id)); // all 16 s2 passages
const s2ReadingA = () => READING_S2.map((id) => READING.find((y) => y.id === id)); // 10c-1
const s2ReadingB = () => READING_S2_B.map((id) => READING.find((y) => y.id === id)); // 10c-2
const s2ReadingStrings = (x) => [x.title, x.genre, x.focus, ...x.passage.map(paraText), ...x.vocab.flatMap((v) => [v.term, v.meaning]), ...readingQuestions(x).flatMap(readingTexts)];

t("reading 10c-1: the genres — 3 × 記敘文 (one 兼議論), 2 × 說明文, 2 × 議論文, 1 × 實用文（申請信）", () => {
  const genres = s2ReadingA().map((x) => x.genre).sort();
  assert.deepEqual(genres, ["實用文（申請信）", "記敘文", "記敘文", "記敘文（兼議論）", "說明文", "說明文", "議論文", "議論文"].sort());
});

t("reading 10c-1 / 10c-2 (all 16 s2): 7 理解 + 3 語文 questions, 3 vocab terms, mc + multi + open present, language all mc, explanations cite 「第 N 段」, scheme states 共 N 分, total 11–15 marks", () => {
  for (const x of s2Reading()) {
    assert.equal(x.comprehension.length, 7, `${x.id}: ${x.comprehension.length} comprehension questions`);
    assert.equal(x.language.length, 3, `${x.id}: ${x.language.length} language questions`);
    assert.equal(x.vocab.length, 3, `${x.id}: ${x.vocab.length} vocab terms`);
    const kinds = new Set(x.comprehension.map((q) => q.kind));
    for (const k of ["mc", "multi", "open"]) assert.ok(kinds.has(k), `${x.id}: no ${k} question`);
    assert.ok(x.language.every((q) => q.kind === "mc"), `${x.id}: language questions must all be mc`);
    for (const q of readingQuestions(x)) {
      if (q.kind !== "open") {
        assert.ok(/第([一二三四五六七八九十]+|\d+)段/.test(q.explanation), `${x.id}: explanation of 「${q.prompt}」 cites no paragraph`);
        assert.ok(!/選項\s?[ABCD]|[（(][ABCD][)）]|\b[ABCD][項.．、:：]/.test(q.explanation), `${x.id}: explanation of 「${q.prompt}」 refers to an option letter`);
      } else assert.ok(q.scheme.includes(`共 ${q.marks} 分`), `${x.id}: scheme of 「${q.prompt}」 does not state 共 ${q.marks} 分`);
    }
    const total = readingQuestions(x).reduce((s, q) => s + q.marks, 0);
    assert.ok(total >= 11 && total <= 15, `${x.id}: total ${total} marks`);
    assert.ok(x.comprehension.filter((q) => q.kind === "open").length >= 1 && x.comprehension.some((q) => q.kind === "multi" && /哪兩項/.test(q.prompt)), `${x.id}: needs an open question and a 「哪兩項」 multi question`);
  }
});

t("reading 10c-1 / 10c-2 (all 16 s2): passage length in 漢字 — 記敘文 / 說明文 / 議論文 750–950, 實用文 400–600", () => {
  const han = (s) => (s.match(/[一-鿿]/g) || []).length;
  for (const x of s2Reading()) {
    const n = x.passage.reduce((s, p) => s + han(paraText(p)), 0);
    const [lo, hi] = x.genre.startsWith("實用文") ? [400, 600] : [750, 950];
    assert.ok(n >= lo && n <= hi, `${x.id}: ${n} 漢字, expected ${lo}–${hi}`);
  }
});

t("reading 10c-1: the 實用文 ends with 署名 and 日期 as un-numbered right-aligned entries, keeps 稱呼 first and 結語 before them", () => {
  const x = READING.find((y) => y.id === "shenqing-tushuguan-dashi-xin-v2");
  const n = x.passage.length;
  assert.deepEqual(x.passage[n - 2], { text: "申請人　中二丙班　黎思朗　謹上", align: "right", numbered: false });
  assert.deepEqual(x.passage[n - 1], { text: "二〇二六年十一月九日", align: "right", numbered: false });
  assert.ok(x.passage[0].endsWith("：") && typeof x.passage[0] === "string", "稱呼 should come first");
  assert.ok(typeof x.passage[n - 3] === "string" && x.passage[n - 3].includes("敬禮"), "結語 should come right before the 署名");
  for (const q of readingQuestions(x)) for (const text of readingTexts(q)) for (const m of text.matchAll(/第([一二三四五六七八九十]+|\d+)段/g)) assert.ok(paraNo(m[1]) <= numberedCount(x), `${x.id}: ${m[0]} is beyond the numbered paragraphs`);
});

t("reading 10c-1 / 10c-2 (all 16 s2): never 「中三」; no skill 「文言句意」 (no 原文 is used); 書面語 (no colloquial words; 同 only in ordinary written compounds; 甚麼 not 什麼)", () => {
  const colloquial = ["呢個", "呢度", "呢啲", "呢次", "咩", "嘅", "咗", "唔", "喺", "哋", "嘢", "啲", "佢", "冇", "乜", "嚟", "點解", "邊個", "而家", "即刻", "嗰", "咁", "好似", "什麼", "裡"];
  const okTong = ["同學", "同時", "相同", "共同", "同情", "不同", "同一", "同樣", "同桌", "陪同", "同意", "一視同仁"];
  for (const x of s2Reading()) {
    for (const s of s2ReadingStrings(x)) {
      assert.ok(!s.includes("中三"), `${x.id}: 「中三」 in 「${s.slice(0, 20)}」`);
      for (const w of colloquial) assert.ok(!s.includes(w), `${x.id}: colloquial 「${w}」 in 「${s.slice(0, 30)}」`);
      let rest = s;
      for (const ok of okTong) rest = rest.split(ok).join("");
      assert.ok(!rest.includes("同"), `${x.id}: 「同」 used outside an ordinary compound in 「${s.slice(0, 30)}」`);
    }
    assert.ok(readingQuestions(x).every((q) => q.skill !== "文言句意"), `${x.id}: uses 文言句意`);
  }
});

t("reading 10c-1: the two 說明文 facts — the 警告信號 wording and numbers, and the tide numbers, are the ones agreed with the 天文台 / HKO sources", () => {
  const tf = READING.find((y) => y.id === "taifeng-shi-zenyang-xingcheng-de-v2").passage.join("");
  for (const s of ["一號戒備信號", "三號強風信號", "八號烈風或暴風信號", "九號烈風或暴風風力增強信號", "十號颶風信號", "每小時四十一至六十二公里", "每小時六十三至一百一十七公里", "每小時一百一十八公里或以上", "約八百公里", "攝氏二十六點五度或以上"]) assert.ok(tf.includes(s), `颱風: missing 「${s}」`);
  assert.ok(!/二號|四號|五號|六號|七號/.test(tf), "颱風: only the signals 1 / 3 / 8 / 9 / 10 are named");
  const cx = READING.find((y) => y.id === "chaoxi-weishenme-meitian-dou-you-zhangluo-v2").passage.join("");
  for (const s of ["十二小時二十五分", "約五十分鐘", "新月和滿月", "上弦月和下弦月", "大潮", "小潮", "約為月球的一半"]) assert.ok(cx.includes(s), `潮汐: missing 「${s}」`);
});

// 階段 10c-1 審核後修正: options are shuffled on every attempt, so an explanation must never point to an option by its position.
t("reading (all levels): no explanation points to an option by position (「第 N 句 / 項 / 個選項」, 「選項一」, 「最後一項」 …); 「第 N 段」 is a paragraph and is fine", () => {
  const byPosition = /第[一二三四五六七八九十\d]+(句|項|個選項|個答案|個選擇|選)|選項[一二三四五1-5]|最後一項|首項|上一項|下一項/;
  for (const x of READING) for (const q of readingQuestions(x)) {
    if (nonEmpty(q.explanation)) assert.ok(!byPosition.test(q.explanation), `${x.id}: explanation of 「${q.prompt}」 points to an option by position`);
  }
});

t("reading 10c-1 review fixes: 小潮 is 「部分互相抵消」 everywhere; the two 詞語運用 explanations quote the right sentence; 拐杖 (not 柺杖)", () => {
  const cx = READING.find((y) => y.id === "chaoxi-weishenme-meitian-dou-you-zhangluo-v2");
  const cxAll = [...cx.passage, ...readingQuestions(cx).flatMap(readingTexts)].join("\n");
  assert.ok(cxAll.includes("兩者的引力部分互相抵消，漲落的幅度最小"), "passage 4: 小潮 sentence");
  assert.ok(!cxAll.includes("引力互相抵消") && (cxAll.match(/互相抵消/g) || []).length === 4 && (cxAll.match(/部分互相抵消/g) || []).length === 4, "every 互相抵消 in the tide passage is 部分互相抵消");
  const q3 = cx.language[2];
  assert.equal(q3.prompt, "第四段「兩者的引力部分互相抵消」中，「抵消」的意思是");
  assert.ok(q3.explanation.includes("作用有一部分互相消去") && !q3.explanation.includes("作用互相消去"));
  const wrong = cx.comprehension[3].options;
  assert.ok(wrong.includes("太陽、月球和地球成直角，引力部分互相抵消") && wrong.includes("太陽、月球和地球大致排成一直線，兩者的引力互相配合"));
  assert.equal(cx.comprehension[3].options[cx.comprehension[3].answer], "太陽、月球和地球大致排成一直線，兩者的引力互相配合");
  assert.ok(cx.comprehension[4].explanation.includes("這時兩者的引力部分互相抵消，漲落的幅度最小"));
  const dl = READING.find((y) => y.id === "duli-sikao-yu-renyun-yiyun-v2").language[2];
  assert.ok(dl.explanation.includes("只有「大家都說這部電影好看，他沒有看過，也隨聲附和地稱讚了一番」的情況，符合這個意思。"));
  assert.equal(dl.options[dl.answer], "大家都說這部電影好看，他沒有看過，也隨聲附和地稱讚了一番。");
  const sq = READING.find((y) => y.id === "shenqing-tushuguan-dashi-xin-v2").language[1];
  assert.ok(sq.explanation.includes("只有「得悉學校將舉辦書展，我立即向老師查詢詳情」的用法正確。"));
  assert.equal(sq.options[sq.answer], "得悉學校將舉辦書展，我立即向老師查詢詳情。");
  const tb = READING.find((y) => y.id === "tibu-qiuyuan-v2").passage.join("");
  assert.ok(tb.includes("阿傑拄着拐杖") && !tb.includes("柺"));
  for (const x of s2Reading()) assert.ok(!s2ReadingStrings(x).some((s) => s.includes("柺")), `${x.id}: 柺`);
});

// ---- 階段 10c-2: the second batch of 8 中二 passages ----
t("reading 10c-2: the genres — 3 × 記敘文, 2 × 說明文, 2 × 議論文, 1 × 實用文（電郵）", () => {
  const genres = s2ReadingB().map((x) => x.genre).sort();
  assert.deepEqual(genres, ["實用文（電郵）", "記敘文", "記敘文", "記敘文", "說明文", "說明文", "議論文", "議論文"].sort());
});

t("reading 10c-2: the 實用文（電郵） has 收件人 / 主旨 / 稱呼 first, 結語 before 署名 and 日期 (un-numbered, right-aligned); every weekday written matches the 2026 calendar", () => {
  const x = READING.find((y) => y.id === "yaoqing-xiaoyou-fenxiang-shengxue-dianyou-v2");
  const n = x.passage.length;
  assert.ok(x.passage[0].startsWith("收件人：") && x.passage[1].startsWith("主旨：") && x.passage[2].endsWith("："), "收件人 / 主旨 / 稱呼");
  assert.deepEqual(x.passage[n - 2], { text: "朗悅中學學生會學術組組長　林芷晴　謹上", align: "right", numbered: false });
  assert.deepEqual(x.passage[n - 1], { text: "二〇二六年十一月十六日", align: "right", numbered: false });
  assert.ok(typeof x.passage[n - 3] === "string" && x.passage[n - 3].includes("敬禮"));
  const DIG = { 〇: 0, 零: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  const num = (str) => (str === "十" ? 10 : str.length === 1 ? DIG[str] : str[0] === "十" ? 10 + DIG[str[1]] : str.length === 2 && str[1] === "十" ? DIG[str[0]] * 10 : DIG[str[0]] * 10 + DIG[str[2]]);
  const text = x.passage.map(paraText).join("");
  let seen = 0;
  for (const m of text.matchAll(/二〇(二六|二七)年([一二三四五六七八九十]+)月([一二三四五六七八九十]+)日（星期([一二三四五六日])）/g)) {
    seen++;
    const date = new Date(Date.UTC(2026 + (m[1] === "二七" ? 1 : 0), num(m[2]) - 1, num(m[3])));
    assert.equal("日一二三四五六"[date.getUTCDay()], m[4], `${m[0]} is not a ${m[4]}`);
  }
  assert.ok(seen >= 1, "expected at least one dated weekday");
  const m2 = text.match(/十一月三十日（星期([一二三四五六日])）/);
  assert.ok(m2 && "日一二三四五六"[new Date(Date.UTC(2026, 10, 30)).getUTCDay()] === m2[1], "十一月三十日 weekday");
});

t("reading 10c-2: answer options of one mc have similar length (longest ≤ 1.35 × shortest) and the correct option is the single longest one in at most 50% of the mc questions", () => {
  let mcN = 0, longest = 0;
  const worst = [];
  for (const x of s2ReadingB()) for (const q of readingQuestions(x)) {
    if (q.kind !== "mc") continue;
    mcN++;
    const lens = q.options.map((o) => o.length), max = Math.max(...lens), min = Math.min(...lens);
    if (max / min > 1.35) worst.push(`${x.id}: ${q.prompt.slice(0, 20)} (${lens})`);
    if (lens[q.answer] === max && lens.filter((l) => l === max).length === 1) longest++;
  }
  assert.equal(mcN, 56);
  assert.deepEqual(worst, [], "options too different in length");
  assert.ok(longest / mcN <= 0.5, `correct option is the single longest in ${longest}/${mcN}`);
});

t("reading 10c-2: the correct mc answers are spread over the four positions (no position over 35%, none under 15%)", () => {
  const c = [0, 0, 0, 0];
  for (const x of s2ReadingB()) for (const q of readingQuestions(x)) if (q.kind === "mc") c[q.answer]++;
  const total = c.reduce((a, b) => a + b, 0);
  for (const k of c) assert.ok(k / total <= 0.35 && k / total >= 0.15, `positions ${c}`);
});

t("reading 10c-2: the two 說明文 facts — 聲音 numbers and wording, 米埔 wording — are the ones agreed with the sources; nothing uncertain (years, counts) is written", () => {
  const sy = READING.find((y) => y.id === "shengyin-shi-zenyang-chuanbo-de-v2").passage.join("");
  for (const s of ["聲音是由物體的振動產生的", "真空中，聲音就無法傳播", "固體中傳播得最快，液體次之，氣體最慢", "氣溫約攝氏十五度時，聲音每秒約傳播三百四十米", "每秒約一千五百米", "每秒數千米", "零點一秒", "至少要約十七米", "氣溫愈高，聲音傳播得愈快"]) assert.ok(sy.includes(s), `聲音: missing 「${s}」`);
  assert.ok(!/鋼鐵[^，。]*每秒[一二三四五六七八九十百]*千[一二三四五六七八九]?百/.test(sy), "no exact speed for steel is written");
  const mp = READING.find((y) => y.id === "maipu-de-houniao-v2").passage.join("");
  for (const s of ["位於香港新界西北", "由世界自然基金會香港分會管理", "《拉姆薩爾公約》", "東亞—澳大拉西亞遷飛路線", "黑臉琵鷺", "瀕危物種", "基圍本來是漁民養殖蝦的魚塘"]) assert.ok(mp.includes(s), `米埔: missing 「${s}」`);
  assert.ok(!/\d/.test(mp) && !/[一二三四五六七八九〇零]{4}年/.test(mp) && !/年起|年成立|年獲|年列/.test(mp), "米埔: no year or digit is written");
  assert.ok(!/[二三四五六七八九十百千萬]+隻|[二三四五六七八九十百千萬]+種(鳥|候鳥|水鳥)/.test(mp), "米埔: no bird counts are written");
});

t("reading 10c-2 review fixes: 搭車 paragraph 3 and the Q1 explanation agree (the letter was beside the 十七 and not noticed); 米埔 paragraph 8 has no 「從不間斷」", () => {
  const dc = READING.find((y) => y.id === "diyici-duzi-dache-v2");
  assert.ok(dc.passage[2].includes("車頭上方的顯示屏上，一個大大的「十七」十分顯眼，旁邊另有一個小小的字母，我匆忙間沒有留意。"), "paragraph 3");
  assert.ok(!dc.passage[2].includes("號碼牌"), "paragraph 3: no 號碼牌 any more");
  const q1 = dc.comprehension[0];
  assert.ok(q1.explanation.includes("作者只留意到車頭大大的「十七」，沒有留意旁邊的字母"), "Q1 explanation");
  assert.ok(!q1.explanation.includes("見車頭寫着"), "Q1 explanation: old wording gone");
  assert.equal(q1.options[q1.answer], "匆忙登車時只看了車頭的「十七」，沒有留意字母「A」", "Q1 correct option unchanged");
  assert.equal(q1.options.filter((o) => o.includes("沒有留意字母")).length, 1, "Q1 has exactly one option about the missed letter");
  const dcAll = [...dc.passage, ...readingQuestions(dc).flatMap(readingTexts)].join("\n");
  assert.ok(!dcAll.includes("號碼牌"), "no 號碼牌 anywhere in the passage");
  const mp = READING.find((y) => y.id === "maipu-de-houniao-v2");
  const p8 = mp.passage[7];
  assert.ok(p8.includes("牠們正在走一段橫跨數千公里的漫長旅程，") && !p8.includes("從不間斷"), "米埔 paragraph 8");
  assert.ok(p8.includes("漫長旅程"));
});

// ---- 成語學習 (idiomContent.jsx), 階段 8b ----
const ID = loadContent("idiomContent.jsx");
const IDIOMS = ID.IDIOM_ITEMS;
// 階段 8b (A): existing lightweight idioms that were given an `origin` (pinyin / meaning / clue / level untouched).
const IDIOM_8B_ORIGIN_ADDED = ["溫故知新", "有始有終", "九牛一毛", "鶴立雞群", "水落石出", "不翼而飛", "出人頭地", "得心應手", "有備無患", "舉一反三", "不恥下問", "後來居上", "廢寢忘食", "如魚得水", "三思而後行", "依樣畫葫蘆", "更上一層樓", "眾志成城", "不自量力", "自暴自棄", "飲水思源", "取長補短", "精益求精", "大同小異", "知己知彼", "打草驚蛇", "畫虎類犬", "羊質虎皮", "狼子野心", "遊刃有餘", "笑裏藏刀", "一諾千金", "忠言逆耳", "焦頭爛額", "如坐針氈", "生吞活剝", "世外桃源", "高山流水", "草木皆兵", "運籌帷幄", "妄自菲薄", "披荊斬棘", "未雨綢繆", "居安思危", "功虧一簣", "茅塞頓開", "青出於藍", "家徒四壁", "孤掌難鳴", "分道揚鑣", "食言而肥", "從善如流", "以管窺天", "引而不發"];
// 階段 8b (B): idioms added, every field present.
const IDIOM_8B_NEW = ["揠苗助長", "鑿壁偷光", "自相矛盾", "孟母三遷", "熟能生巧", "知足常樂", "事半功倍", "見賢思齊", "禮尚往來", "賓至如歸", "囊螢映雪", "驚弓之鳥", "螳螂捕蟬", "老馬識途", "閉門造車", "三顧茅廬", "畫餅充飢", "抱薪救火", "南轅北轍", "程門立雪", "洛陽紙貴", "一字千金", "聞雞起舞", "韋編三絕", "退避三舍", "約法三章", "管鮑之交", "桃園結義", "門庭若市", "三人成虎", "曲高和寡", "破鏡重圓", "一葉障目", "按圖索驥", "防微杜漸", "緣木求魚", "本末倒置", "謙謙君子", "黃粱一夢", "才高八斗", "江郎才盡", "入木三分", "大智若愚", "當頭棒喝", "一飯千金", "懸壺濟世", "兩袖清風", "安步當車", "溫柔敦厚", "返璞歸真", "妙筆生花", "栩栩如生", "口若懸河", "簞食瓢飲", "擇善而從", "乘風破浪", "傾蓋如故", "投鼠忌器"];
// Older entries whose `origin` / `clue` names the idiom itself — left as they were (the user decides), so they are listed here on purpose.
const IDIOM_OLD_ORIGIN_NAMES_IDIOM = ["半途而廢", "一鳴驚人", "罄竹難書", "尾大不掉", "司空見慣", "每況愈下", "刮目相待", "東窗事發", "孤注一擲", "炙手可熱", "恃強凌弱", "流連忘返", "唇槍舌劍", "鹿死誰手", "無濟於事", "義不容辭", "維妙維肖", "實事求是", "隨波逐流", "獨當一面", "獨佔鰲頭", "鞠躬盡瘁", "鍥而不捨", "豁然開朗", "覆水難收", "歸根結蒂", "躊躇滿志"];
const IDIOM_OLD_CLUE_NAMES_IDIOM = ["恩將仇報", "班門弄斧"];
const idiomByText = (s) => IDIOMS.find((x) => x.idiom === s);
const idiomSlices = (s) => { const r = []; for (let i = 0; i + 3 <= s.length; i++) r.push(s.slice(i, i + 3)); return r; };

t("idiom: 823 items (756 + 67 of 階段 10j), unique ids and unique idioms (variant characters 卧/臥, 裡/裏, 惟/維, 峰/峯 counted as the same)", () => {
  assert.strictEqual(IDIOMS.length, 823);
  assert.strictEqual(new Set(IDIOMS.map((x) => x.id)).size, IDIOMS.length, "duplicate id");
  assert.strictEqual(new Set(IDIOMS.map((x) => x.idiom)).size, IDIOMS.length, "duplicate idiom");
  const norm = (s) => s.replace(/卧/g, "臥").replace(/裡/g, "裏").replace(/爲/g, "為").replace(/惟/g, "維").replace(/峰/g, "峯").replace(/樑/g, "梁").replace(/彩/g, "綵");
  assert.strictEqual(new Set(IDIOMS.map((x) => norm(x.idiom))).size, IDIOMS.length, "duplicate idiom (variant character)");
});

t("idiom: base fields present, level valid, no comma, pinyin has one syllable per character", () => {
  for (const x of IDIOMS) {
    for (const f of ["id", "idiom", "pinyin", "level", "meaning", "clue"]) {
      assert.ok(typeof x[f] === "string" && x[f].length > 0, `${x.idiom}: missing ${f}`);
    }
    assert.ok(LEVELS.includes(x.level), `${x.idiom}: level ${x.level}`);
    assert.ok(!/[，,、。\s]/.test(x.idiom), `${x.idiom}: contains punctuation`);
    assert.strictEqual(x.pinyin.split(" ").length, x.idiom.length, `${x.idiom}: pinyin syllables`);
    assert.ok(!/[A-Z]/.test(x.pinyin), `${x.idiom}: pinyin must be lower case`);
  }
});

t("idiom 8b: 54 idioms gained an origin, 58 were added; 270 idioms had an origin after 8b (+ 31 from 階段 10f = 301, + 67 from 階段 10j = 368)", () => {
  assert.strictEqual(IDIOM_8B_ORIGIN_ADDED.length, 54);
  assert.strictEqual(IDIOM_8B_NEW.length, 58);
  assert.strictEqual(IDIOMS.filter((x) => x.origin).length, 158 + 54 + 58 + 31 + 67);
  for (const s of IDIOM_8B_ORIGIN_ADDED) {
    const x = idiomByText(s);
    assert.ok(x && x.origin && x.origin.length >= 20, `${s}: origin missing or too short`);
  }
});

t("idiom 8b: the 58 new idioms have every field, including origin", () => {
  for (const s of IDIOM_8B_NEW) {
    const x = idiomByText(s);
    assert.ok(x, `${s} missing`);
    for (const f of ["id", "idiom", "pinyin", "level", "meaning", "origin", "clue"]) {
      assert.ok(typeof x[f] === "string" && x[f].length > 0, `${s}: missing ${f}`);
    }
  }
  assert.ok(!IDIOM_8B_NEW.some((s) => IDIOM_8B_ORIGIN_ADDED.includes(s)), "an idiom is in both lists");
});

t("idiom 8b: origin and clue never contain the idiom or three consecutive characters of it (new / 補充 items)", () => {
  for (const s of [...IDIOM_8B_ORIGIN_ADDED, ...IDIOM_8B_NEW]) {
    const x = idiomByText(s);
    for (const f of ["origin", "clue"]) {
      for (const piece of [s, ...idiomSlices(s)]) {
        assert.ok(!x[f].includes(piece), `${s}: ${f} contains "${piece}"`);
      }
    }
  }
});

t("idiom: no origin names its idiom (older entries that still do are listed explicitly and must not grow)", () => {
  const offenders = Array.from(IDIOMS.filter((x) => x.origin && x.origin.includes(x.idiom)).map((x) => x.idiom)).sort();
  assert.deepStrictEqual(offenders, [...IDIOM_OLD_ORIGIN_NAMES_IDIOM].sort());
  const clueOffenders = Array.from(IDIOMS.filter((x) => x.clue.includes(x.idiom)).map((x) => x.idiom)).sort();
  assert.deepStrictEqual(clueOffenders, [...IDIOM_OLD_CLUE_NAMES_IDIOM].sort());
});

t("idiom 8b: new text is 書面語 (no 什麼 / 裡 / colloquial particles)", () => {
  for (const s of [...IDIOM_8B_ORIGIN_ADDED, ...IDIOM_8B_NEW]) {
    const x = idiomByText(s);
    for (const f of ["meaning", "origin", "clue"]) {
      if (!x[f]) continue;
      assert.ok(!/什麼|裡|嘅|咗|唔|喺|呢|咩|啲|冇|睇|佢/.test(x[f]), `${s}: ${f} looks colloquial`);
    }
  }
});

// ---- 成語學習 階段 10j: 67 new idioms (小五 +30, 中二 +37) — the request named 70, three were variants of old entries ----
const IDIOM_10J_P5 = ["草船借箭", "懸樑刺股", "滴水穿石", "開卷有益", "一言九鼎", "同舟共濟", "集思廣益", "專心致志", "自告奮勇", "名列前茅", "出類拔萃", "津津有味", "垂頭喪氣", "無精打采", "東張西望", "滔滔不絕", "異口同聲", "鴉雀無聲", "人山人海", "五彩繽紛", "傾盆大雨", "迫不及待", "爭先恐後", "歡天喜地", "憂心忡忡", "提心吊膽", "啼笑皆非", "眉飛色舞", "腳踏實地", "齊心協力"];
const IDIOM_10J_S2 = ["問鼎中原", "城下之盟", "假途滅虢", "鳩占鵲巢", "黃雀在後", "夜郎自大", "殺雞取卵", "三足鼎立", "胸有成竹", "曲突徙薪", "過河拆橋", "兔死狗烹", "鳥盡弓藏", "倚馬可待", "夢筆生花", "如履薄冰", "危如累卵", "進退維谷", "騎虎難下", "朝令夕改", "風雨飄搖", "明察秋毫", "洞若觀火", "坐井觀天", "鼠目寸光", "兢兢業業", "價值連城", "巧奪天工", "滿腹經綸", "出口成章", "字字珠璣", "力透紙背", "一氣呵成", "出神入化", "雲泥之別", "相形見絀", "黯然失色"];
// 「典」 = the origin tells a story / names a source; 「形」 = the origin is a usage note starting with 「用法說明：」 (no story). Kept in the file only as this list.
const IDIOM_10J_USAGE = ["自告奮勇", "津津有味", "垂頭喪氣", "無精打采", "東張西望", "滔滔不絕", "異口同聲", "鴉雀無聲", "人山人海", "五彩繽紛", "傾盆大雨", "迫不及待", "爭先恐後", "歡天喜地", "憂心忡忡", "提心吊膽", "啼笑皆非", "眉飛色舞", "腳踏實地", "齊心協力", "危如累卵", "過河拆橋", "明察秋毫", "洞若觀火", "坐井觀天", "鼠目寸光", "兢兢業業", "價值連城", "巧奪天工", "滿腹經綸", "出口成章", "字字珠璣", "力透紙背", "一氣呵成", "出神入化", "雲泥之別", "相形見絀", "黯然失色"];
// the three names of the request that are variant writings of idioms already in the library (not added, listed in the report)
const IDIOM_10J_SKIPPED = { "紙貴洛陽": "洛陽紙貴", "登峰造極": "登峯造極", "惟妙惟肖": "維妙維肖" };
const IDIOM_OLD_756_SHA256 = "788447640796088b8f93237e85661898d9f78f1644e5866b926997be9dd8e4a9";

// ---- 成語學習 階段 10f: 60 new 中二 (s2) idioms ----
const IDIOM_10F = ["圖窮匕見", "百步穿楊", "捲土重來", "項莊舞劍", "狡兔三窟", "馬革裹屍", "前車之鑑", "大義滅親", "一敗塗地", "老當益壯", "脫穎而出", "既往不咎", "出爾反爾", "患得患失", "舉棋不定", "剛愎自用", "明哲保身", "推心置腹", "開誠布公", "見異思遷", "朝秦暮楚", "左右逢源", "知難而退", "恃才傲物", "自欺欺人", "好為人師", "融會貫通", "觸類旁通", "一知半解", "不求甚解", "獨具匠心", "別出心裁", "剛正不阿", "忠心耿耿", "風度翩翩", "老態龍鍾", "神采奕奕", "氣宇軒昂", "亭亭玉立", "沉魚落雁", "層巒疊嶂", "崇山峻嶺", "萬紫千紅", "柳暗花明", "驚濤駭浪", "月明星稀", "斗轉星移", "白雲蒼狗", "一望無際", "熙熙攘攘", "鱗次櫛比", "欣欣向榮", "蒸蒸日上", "日薄西山", "世態炎涼", "層出不窮", "趨之若鶩", "人云亦云", "後生可畏", "水深火熱"];
// Cantonese readings that were looked up (jyut.net / words.hk / 漢典 via search summaries) before being written — no other annotation may be added without a check.
const IDIOM_10F_JYUTPING_CHECKED = { "見": "jin6", "穎": "wing6", "愎": "bik1", "恃": "ci5", "好": "hou3", "為": "wai4", "櫛": "zit3", "鶩": "mou6" };

t("idiom 10f: the 60 s2 idioms of 階段 10f are still all there (levels are now 130 / 333 / 263 / 97 after 階段 10j; see the 10j tests)", () => {
  const n = {};
  for (const x of IDIOMS) n[x.level] = (n[x.level] || 0) + 1;
  assert.deepStrictEqual(JSON.parse(JSON.stringify(n)), { p5: 130, p6: 333, s1: 263, s2: 97 });
  const s2 = IDIOMS.filter((x) => x.level === "s2" && !IDIOM_10J_S2.includes(x.idiom)); // 階段 10j's 37 are checked in their own tests
  assert.strictEqual(s2.length, 60);
  assert.strictEqual(IDIOM_10F.length, 60);
  assert.deepStrictEqual(Array.from(s2.map((x) => x.idiom)).sort(), IDIOM_10F.slice().sort());
  for (const lv of ["p5", "p6", "s1", "s2"]) assert.ok(IDIOMS.some((x) => x.level === lv), `成語學習 has no ${lv} idiom`);
});

t("idiom 10f: every s2 idiom is 4 characters without any punctuation, has one pinyin syllable per character, and the writing follows the 成語典 headword (no variant of an old entry)", () => {
  for (const s of IDIOM_10F) {
    const x = idiomByText(s);
    assert.ok(x, `${s} missing`);
    assert.strictEqual([...x.idiom].length, 4, `${s}: not 4 characters`);
    assert.ok(!/[，。、；：？！「」『』（）《》,.\s]/.test(x.idiom), `${s}: punctuation`);
    assert.strictEqual(x.pinyin.split(" ").length, 4, `${s}: pinyin syllables`);
    assert.ok(/^[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü ]+$/.test(x.pinyin), `${s}: pinyin characters`);
  }
  // 成語典 headwords that differ from the common writing (checked in the dictionary): 捲 (not 卷), the others are written as listed
  assert.ok(idiomByText("捲土重來") && !idiomByText("卷土重來"));
  // idioms that were considered but NOT added because the 成語典 headword is different / unverified
  for (const s of ["作壁上觀", "淡泊明志", "義正詞嚴", "姹紫嫣紅", "韜光養晦", "落英繽紛", "烏合之眾", "沐猴而冠"]) assert.ok(!idiomByText(s), `${s} must not be in the list (not verified)`);
});

t("idiom 10f: every s2 idiom has all base fields; meaning is one sentence ending in 。 and is unique in the whole library; clue is unique", () => {
  const meanings = new Map();
  const clues = new Set();
  for (const x of IDIOMS) {
    assert.ok(!meanings.has(x.meaning), `${x.idiom} and ${meanings.get(x.meaning)} share a meaning`);
    meanings.set(x.meaning, x.idiom);
    assert.ok(!clues.has(x.clue), `${x.idiom}: duplicate clue`);
    clues.add(x.clue);
  }
  for (const s of IDIOM_10F) {
    const x = idiomByText(s);
    for (const f of ["id", "idiom", "pinyin", "level", "meaning", "clue"]) assert.ok(typeof x[f] === "string" && x[f].length > 0, `${s}: missing ${f}`);
    assert.ok(x.meaning.endsWith("。") && x.meaning.indexOf("。") === x.meaning.length - 1, `${s}: meaning is not a single sentence`);
    assert.ok(/^[a-z0-9-]+$/.test(x.id), `${s}: id shape`);
  }
});

t("idiom 10f: clue and origin never contain the idiom or three consecutive characters of it (all 60)", () => {
  for (const s of IDIOM_10F) {
    const x = idiomByText(s);
    for (const f of ["origin", "clue"]) {
      if (!x[f]) continue;
      for (const piece of [s, ...idiomSlices(s)]) assert.ok(!x[f].includes(piece), `${s}: ${f} contains "${piece}"`);
    }
    assert.ok(![...s].every((c) => x.clue.includes(c)), `${s}: clue holds every character`);
  }
});

t("idiom 10f: 31 of the 60 carry an origin (only where the story was checked); 7 carry 8 annotation items and every Cantonese reading is one that was looked up", () => {
  const s2 = IDIOMS.filter((x) => x.level === "s2" && !IDIOM_10J_S2.includes(x.idiom));
  assert.strictEqual(s2.filter((x) => x.origin).length, 31);
  assert.strictEqual(s2.filter((x) => x.annotations).length, 7);
  assert.strictEqual(s2.reduce((n, x) => n + (x.annotations || []).length, 0), 8);
  for (const x of s2) {
    if (x.origin) assert.ok(x.origin.length >= 30, `${x.idiom}: origin too short`);
    for (const a of x.annotations || []) {
      assert.ok(x.idiom.includes(a.term), `${x.idiom}: annotation term ${a.term} is not in the idiom`);
      assert.strictEqual(IDIOM_10F_JYUTPING_CHECKED[a.term], a.jyutping, `${x.idiom}: ${a.term} ${a.jyutping} was not checked`);
      assert.ok(typeof a.meaning === "string" && a.meaning.length > 0);
    }
  }
});

t("idiom 10f: no 「中三」 / 「中二」 in any idiom field of the whole library; s2 text is 書面語 (no colloquial words, 「同」 only in ordinary compounds)", () => {
  for (const x of IDIOMS) {
    for (const f of ["idiom", "meaning", "clue", "origin"]) assert.ok(!x[f] || !/中三|中二/.test(x[f]), `${x.idiom}: ${f} mentions the level`);
    for (const a of x.annotations || []) assert.ok(!/中三|中二/.test(a.meaning + a.term));
  }
  const ok = /同學|同時|相同|共同|同情|不同|同類|同樣|同一|同行/;
  for (const s of IDIOM_10F) {
    const x = idiomByText(s);
    for (const f of ["meaning", "clue", "origin"]) {
      const txt = x[f] || "";
      assert.ok(!/什麼|裡|嘅|咗|唔|喺|哋|嘢|啲|佢|冇|乜|嚟|點解|邊個|而家|即刻|嗰|咁|好似|咩/.test(txt), `${s}: ${f} looks colloquial`);
      assert.ok(!/同/.test(txt.replace(ok, "")), `${s}: ${f} uses 同 outside an ordinary compound`);
    }
    for (const a of x.annotations || []) assert.ok(!/同/.test(a.meaning.replace(/同「現」|同類|不同/g, "")), `${s}: annotation uses 同`);
  }
});

t("idiom 10f review fixes: 圖窮匕見 keeps only the 「見」 annotation; 見異思遷 has no origin; 柳暗花明 says the 山西村 is a village name", () => {
  const a = idiomByText("圖窮匕見").annotations;
  assert.strictEqual(a.length, 1);
  assert.strictEqual(a[0].term, "見");
  assert.strictEqual(a[0].jyutping, "jin6");
  assert.ok(!JSON.stringify(a).includes("匕"), "匕 must not be annotated (its Cantonese reading is not settled)");
  const j = idiomByText("見異思遷");
  assert.ok(!("origin" in j), "見異思遷 must have no origin");
  assert.ok(j.meaning && j.clue && j.pinyin === "jiàn yì sī qiān");
  assert.ok(!IDIOMS.some((x) => x.origin && x.origin.includes("管子．小匡")), "no origin may still cite 《管子．小匡》");
  const l = idiomByText("柳暗花明").origin;
  assert.ok(l.includes("遊覽山西村（村名，不是山西省）時寫下詩句"));
  for (const piece of idiomSlices("柳暗花明")) assert.ok(!l.includes(piece), `origin contains "${piece}"`);
});

const IDIOM_10J = [...IDIOM_10J_P5, ...IDIOM_10J_S2];
t("idiom 10j: the old 756 idioms are untouched (SHA-256 of their JSON) and the 67 new ones come after them", () => {
  const crypto = require("crypto");
  const h = crypto.createHash("sha256").update(JSON.stringify(IDIOMS.slice(0, 756))).digest("hex");
  assert.strictEqual(h, IDIOM_OLD_756_SHA256);
  assert.deepStrictEqual(Array.from(IDIOMS.slice(756).map((x) => x.idiom)), IDIOM_10J);
});

t("idiom 10j: 67 new idioms, 小五 +30 (p5) and 中二 +37 (s2); levels now 130 / 333 / 263 / 97; the three variant duplicates of the request are not in the library", () => {
  assert.strictEqual(IDIOM_10J_P5.length, 30);
  assert.strictEqual(IDIOM_10J_S2.length, 37);
  const nw = IDIOMS.slice(756);
  assert.strictEqual(nw.length, 67);
  assert.ok(nw.slice(0, 30).every((x) => x.level === "p5"));
  assert.ok(nw.slice(30).every((x) => x.level === "s2"));
  const n = {};
  for (const x of IDIOMS) n[x.level] = (n[x.level] || 0) + 1;
  assert.deepStrictEqual(JSON.parse(JSON.stringify(n)), { p5: 130, p6: 333, s1: 263, s2: 97 });
  for (const [skipped, existing] of Object.entries(IDIOM_10J_SKIPPED)) {
    assert.ok(!idiomByText(skipped), `${skipped} must not be added (variant of ${existing})`);
    assert.ok(idiomByText(existing), `${existing} should still exist`);
  }
});

t("idiom 10j: every new idiom has all fields, 4 characters, one pinyin syllable per character, a unique id / meaning / clue, and no annotations", () => {
  const ids = new Set(IDIOMS.slice(0, 756).map((x) => x.id));
  const meanings = new Set(IDIOMS.slice(0, 756).map((x) => x.meaning));
  const clues = new Set(IDIOMS.slice(0, 756).map((x) => x.clue));
  for (const s of IDIOM_10J) {
    const x = idiomByText(s);
    for (const f of ["id", "idiom", "pinyin", "level", "meaning", "origin", "clue"]) assert.ok(typeof x[f] === "string" && x[f].length > 0, `${s}: missing ${f}`);
    assert.strictEqual([...x.idiom].length, 4, `${s}: not 4 characters`);
    assert.ok(!/[，。、；：？！「」『』（）《》,.\s]/.test(x.idiom), `${s}: punctuation`);
    assert.strictEqual(x.pinyin.split(" ").length, [...x.idiom].length, `${s}: pinyin syllables`);
    assert.ok(/^[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü ]+$/.test(x.pinyin), `${s}: pinyin characters`);
    assert.ok(/^[a-z0-9-]+$/.test(x.id) && !ids.has(x.id), `${s}: id`);
    ids.add(x.id);
    assert.ok(!meanings.has(x.meaning) && !clues.has(x.clue), `${s}: duplicate meaning / clue`);
    meanings.add(x.meaning);
    clues.add(x.clue);
    assert.ok(x.meaning.endsWith("。"), `${s}: meaning ends with 。`);
    assert.ok(!x.annotations, `${s}: no annotation may be added without a checked reading`);
  }
});

t("idiom 10j: origin and clue never contain the idiom or three consecutive characters of it; the clue never holds every character", () => {
  for (const s of IDIOM_10J) {
    const x = idiomByText(s);
    for (const f of ["origin", "clue"]) for (const piece of [s, ...idiomSlices(s)]) assert.ok(!x[f].includes(piece), `${s}: ${f} contains "${piece}"`);
    assert.ok(![...s].every((c) => x.clue.includes(c)), `${s}: clue holds every character`);
  }
});

t("idiom 10j: exactly the 38 「形」 idioms have an origin starting with 「用法說明：」 (37 + 過河拆橋 after the review); the 29 「典」 ones tell a story or name a source and never start with it", () => {
  const usage = IDIOMS.filter((x) => x.origin && x.origin.startsWith("用法說明：")).map((x) => x.idiom);
  assert.deepStrictEqual(Array.from(usage).sort(), IDIOM_10J_USAGE.slice().sort());
  assert.strictEqual(usage.length, 38);
  for (const x of IDIOMS.slice(0, 756)) assert.ok(!x.origin || !x.origin.startsWith("用法說明"), `${x.idiom}: an old idiom must not use the usage marker`);
  for (const s of IDIOM_10J) {
    const x = idiomByText(s);
    if (IDIOM_10J_USAGE.includes(s)) assert.ok(x.origin.length > 20, `${s}: usage note too short`);
    else assert.ok(/《|相傳|寓言|晁錯|小說/.test(x.origin), `${s}: a 典 origin must name a source or say 相傳`);
  }
});

t("idiom 10j review: 夜郎自大 no longer says 「從沒離開過」, 過河拆橋 is a usage note without the unchecked 《元史》 details", () => {
  const ylzd = idiomByText("夜郎自大").origin;
  assert.ok(!ylzd.includes("從沒離開過"));
  assert.ok(ylzd.includes("道路不通") && ylzd.includes("不知道漢朝有多大") && ylzd.includes("《史記．西南夷列傳》"));
  assert.ok(!ylzd.includes("夜郎"), "origin must not name the idiom or 「夜郎」");
  const ghcq = idiomByText("過河拆橋");
  assert.ok(ghcq.origin.startsWith("用法說明："));
  assert.ok(!/徹里帖木兒|許有壬|普化|科舉|《元史》/.test(ghcq.origin));
  assert.ok(!ghcq.origin.includes("過河拆橋") && !ghcq.origin.includes("拆橋"));
  assert.strictEqual(ghcq.id, "guo-he-chai-qiao");
  assert.strictEqual(idiomByText("夜郎自大").id, "ye-lang-zi-da");
});

t("idiom 10j: the settled facts of the 典 idioms (user-specified sources and the checked ones)", () => {
  const o = (s) => idiomByText(s).origin;
  assert.ok(o("名列前茅").includes("《左傳．宣公十二年》") && o("名列前茅").includes("茅草"));
  assert.ok(o("假途滅虢").includes("《左傳》僖公二年、五年") && o("假途滅虢").includes("宮之奇"));
  assert.ok(o("鳩占鵲巢").includes("維鵲有巢，維鳩居之") && !o("鳩占鵲巢").includes("維雀有巢"));
  assert.ok(o("曲突徙薪").includes("《漢書．霍光傳》") && o("曲突徙薪").includes("沒有請當初提醒他的那位客人"));
  assert.ok(o("倚馬可待").includes("阮瑀") && o("倚馬可待").includes("韓遂") && o("倚馬可待").includes("《藝文類聚》引《典略》") && o("倚馬可待").includes("袁虎"));
  assert.ok(o("兔死狗烹").includes("《史記．越王勾踐世家》") && o("鳥盡弓藏").includes("《史記．淮陰侯列傳》"));
  // 兔死狗烹 stresses 「用完即殺」, 鳥盡弓藏 stresses 「功成被棄」
  assert.ok(idiomByText("兔死狗烹").meaning.includes("用完即殺") && idiomByText("鳥盡弓藏").meaning.includes("功成被棄"));
  assert.ok(idiomByText("坐井觀天").meaning.includes("眼界狹窄") && idiomByText("坐井觀天").origin.includes("天地狹小"));
  assert.ok(o("城下之盟").includes("《左傳．桓公十二年》") && o("夜郎自大").includes("《史記．西南夷列傳》") && o("一言九鼎").includes("《史記．平原君虞卿列傳》"));
  assert.ok(o("滴水穿石").includes("《尸子》") && o("開卷有益").includes("《澠水燕談錄》") && o("集思廣益").includes("《三國志．蜀書．董和傳》"));
  assert.ok(o("草船借箭").includes("小說《三國演義》") && o("草船借箭").includes("並非正史記載"));
  // sources that disagree between 成語典 and 漢典 are NOT written as a book name
  assert.ok(!/《/.test(o("危如累卵")) && !/《/.test(o("騎虎難下")));
  // 階段 10k: 夢筆生花 and 胸有成竹 now cite a verified source at the end of the first sentence (用戶核實後)
  assert.ok(o("夢筆生花").includes("（見《開元天寶遺事》）") && !o("夢筆生花").includes("《雲仙雜記》"));
  assert.ok(o("胸有成竹").includes("（見蘇軾《文與可畫篔簹谷偃竹記》）") && o("胸有成竹").includes("相傳北宋畫家文與可"));
  assert.ok(!o("騎虎難下").includes("《晉書》") && !o("夢筆生花").includes("《雲仙雜記》"));
});

t("idiom 10j: no 「中三」 / 「中二」, no colloquial wording, and 「同」 only in ordinary compounds in any of the 67", () => {
  const ok = /同學|同時|相同|共同|同情|不同|同類|同樣|同一|同行/;
  for (const s of IDIOM_10J) {
    const x = idiomByText(s);
    for (const f of ["meaning", "clue", "origin"]) {
      assert.ok(!/中三|中二|教育局|屬於/.test(x[f]), `${s}: ${f} mentions a level`);
      assert.ok(!/什麼|裡|嘅|咗|唔|喺|哋|嘢|啲|佢|冇|乜|嚟|點解|邊個|而家|即刻|嗰|咁|好似|咩/.test(x[f]), `${s}: ${f} looks colloquial`);
      assert.ok(!/同/.test(x[f].replace(new RegExp(ok.source, "g"), "")), `${s}: ${f} uses 同 outside an ordinary compound`);
    }
  }
  assert.ok(idiomByText("懸樑刺股") && !IDIOMS.some((x) => /悬梁|懸梁/.test(x.idiom)), "use 樑, not the simplified / variant writing");
});

// ---- 歷史故事 (historyContent.jsx), 階段 8c ----
const HI = loadContent("historyContent.jsx");
const HISTORY = HI.HISTORY_ITEMS;
const POEMS_FOR_HISTORY = loadContent("poetryContent.jsx").POETRY_ITEMS;
const HISTORY_8C_NEW = ["xuan-zang-xi-xing", "wang-zhao-jun-chu-sai", "bei-jiu-shi-bing-quan", "li-bing-du-jiang-yan", "wei-xiao-wen-di-qian-du", "yan-zhao-wang-qian-jin-mai-gu", "zhou-ya-fu-xi-liu-ying", "wen-tian-xiang-kang-yuan", "guo-zi-yi-dan-qi-tui-hui-he", "han-xin-bei-shui-yi-zhan", "mao-sui-zi-jian", "chu-long-shuo-zhao-tai-hou"];
const HISTORY_CATEGORY_COUNTS = { "戰爭故事": 26, "治國與時代發展": 25, "計謀": 26, "品德與勵志": 28 };

t("history: 105 stories (階段 10h), unique ids, category counts 戰爭 26 / 治國 25 / 計謀 26 / 品德 28", () => {
  assert.strictEqual(HISTORY.length, 105);
  assert.strictEqual(new Set(HISTORY.map((x) => x.id)).size, HISTORY.length, "duplicate id");
  assert.strictEqual(new Set(HISTORY.map((x) => x.title)).size, HISTORY.length, "duplicate title");
  const n = {};
  for (const s of HISTORY) n[s.category] = (n[s.category] || 0) + 1;
  assert.deepStrictEqual(JSON.parse(JSON.stringify(n)), HISTORY_CATEGORY_COUNTS);
});

t("history: every story has all fields; category / source / level valid; 2-4 characters", () => {
  for (const s of HISTORY) {
    for (const f of ["id", "title", "period", "level", "category", "source", "sourceRef", "lesson", "story"]) {
      assert.ok(typeof s[f] === "string" && s[f].length > 0, `${s.id}: missing ${f}`);
    }
    assert.ok(typeof s.sortYear === "number" && Number.isFinite(s.sortYear), `${s.id}: sortYear`);
    assert.ok(LEVELS.includes(s.level), `${s.id}: level ${s.level}`);
    assert.ok(Array.from(HI.HISTORY_SOURCES).includes(s.source), `${s.id}: source ${s.source}`);
    assert.ok(Object.prototype.hasOwnProperty.call(HISTORY_CATEGORY_COUNTS, s.category), `${s.id}: category ${s.category}`);
    assert.ok(Array.isArray(s.characters) && s.characters.length >= 2 && s.characters.length <= 4, `${s.id}: characters`);
    if (s.sourceNote !== undefined) assert.ok(typeof s.sourceNote === "string" && s.sourceNote.length > 0, `${s.id}: sourceNote`);
  }
});

t("history: every question has a prompt, 4 different non-empty options and an in-range correctIndex", () => {
  for (const s of HISTORY) {
    assert.ok(Array.isArray(s.questions) && s.questions.length >= 2, `${s.id}: questions`);
    for (const q of s.questions) {
      assert.ok(typeof q.prompt === "string" && q.prompt.length > 0, `${s.id}: prompt`);
      assert.strictEqual(q.options.length, 4, `${s.id}: options`);
      assert.strictEqual(new Set(q.options).size, 4, `${s.id}: duplicate options in "${q.prompt}"`);
      for (const o of q.options) assert.ok(typeof o === "string" && o.length > 0, `${s.id}: empty option`);
      assert.ok(Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4, `${s.id}: correctIndex`);
    }
  }
});

t("history 8c: the 12 new stories are present at the end, 3 questions each, in 書面語", () => {
  assert.deepStrictEqual(Array.from(HISTORY.slice(78, 90).map((x) => x.id)), HISTORY_8C_NEW);
  const allowedTong = /不同|相同|共同|同樣|同一|同行|同盟|同時|同意|同學|同情|同類|同等/g;
  for (const id of HISTORY_8C_NEW) {
    const s = HISTORY.find((x) => x.id === id);
    assert.strictEqual(s.questions.length, 3, `${id}: 3 questions`);
    assert.ok(s.story.length >= 200, `${id}: story too short`);
    const text = JSON.stringify(s);
    assert.ok(!/什麼|裡|嘅|咗|唔|喺|呢|咩|啲|冇|睇|佢/.test(text), `${id}: colloquial wording`);
    assert.ok(!text.replace(allowedTong, "").includes("同"), `${id}: 同 used as "and"?`);
  }
});

// ---- 階段 10h: 15 new 中二 (s2) stories --------------------------------------------------------------------------------------
const HISTORY_10H = ["xi-men-bao-zhi-ye", "zi-chan-bu-hui-xiang-xiao", "wei-zheng-jian-tang-tai-zong", "xin-ling-jun-qie-fu-jiu-zhao", "mian-chi-zhi-hui", "xiao-he-zhui-han-xin", "zhang-liang-yi-qiao-jin-lu", "ban-chao-tou-bi-cong-rong", "zu-ti-wen-ji-qi-wu", "yang-zhen-si-zhi", "ji-zha-gua-jian", "kun-yang-zhi-zhan", "yi-ling-zhi-zhan", "zheng-cheng-gong-shou-fu-tai-wan", "deng-shi-chang-yu-huang-hai-hai-zhan"];
const HISTORY_10H_PENDING = ["zu-ti-wen-ji-qi-wu", "kun-yang-zhi-zhan", "zheng-cheng-gong-shou-fu-tai-wan", "deng-shi-chang-yu-huang-hai-hai-zhan"];
const h10 = (id) => HISTORY.find((x) => x.id === id);
const h10Text = (id) => JSON.stringify([h10(id).story, h10(id).questions, h10(id).lesson, h10(id).characters, h10(id).sourceRef, h10(id).sourceNote || ""]);

t("history 10h: the 15 new stories are at the end, all level s2, source 史書記載, 3 questions each, 類別 3 / 4 / 4 / 4, level counts 16 / 40 / 34 / 15", () => {
  assert.deepStrictEqual(Array.from(HISTORY.slice(90).map((x) => x.id)), HISTORY_10H);
  const cat = {};
  for (const id of HISTORY_10H) {
    const s = h10(id);
    assert.strictEqual(s.level, "s2", id);
    assert.strictEqual(s.source, "史書記載", id);
    assert.strictEqual(s.questions.length, 3, id);
    assert.ok(s.story.length >= 120, `${id}: story too short`);
    cat[s.category] = (cat[s.category] || 0) + 1;
  }
  assert.deepStrictEqual(JSON.parse(JSON.stringify(cat)), { "治國與時代發展": 3, "計謀": 4, "品德與勵志": 4, "戰爭故事": 4 });
  const lv = {};
  for (const s of HISTORY) lv[s.level] = (lv[s.level] || 0) + 1;
  assert.deepStrictEqual(JSON.parse(JSON.stringify(lv)), { p5: 16, p6: 40, s1: 34, s2: 15 });
});

t("history 10h: the existing 90 stories are untouched (SHA-256 of their JSON equals master's before 階段 10h)", () => {
  const crypto = require("crypto");
  const h = crypto.createHash("sha256").update(JSON.stringify(HISTORY.slice(0, 90))).digest("hex");
  assert.strictEqual(h, "c473b67f3f174c009b1301d4d89360103202672e5c241ba7210ad29c03175d8f");
  assert.ok(HISTORY.slice(0, 90).every((x) => x.level !== "s2"));
});

t("history 10h: 書面語, no 「中三」 / 「教育局」 / 「屬於中二」, 「同」 only in ordinary compounds", () => {
  const allowedTong = /不同|相同|共同|同樣|同一|同行|同盟|同時|同意|同學|同情|同類|同等/g;
  for (const id of HISTORY_10H) {
    const text = JSON.stringify(h10(id));
    assert.ok(!/什麼|裡|嘅|咗|唔|喺|呢|咩|啲|冇|睇|佢|點解|邊個|嗰|咁/.test(text), `${id}: colloquial wording`);
    assert.ok(!text.replace(allowedTong, "").includes("同"), `${id}: 同 used as "and"?`);
    assert.ok(!/中三|教育局|屬於中二|中二程度|中二的故事/.test(text), `${id}: level / authority wording`);
  }
});

t("階段 10k: 懸樑刺股 says 漢代孫敬 (not 東漢), 祖逖 opens 「祖逖年輕時，和朋友劉琨…」 and names 劉琨 once before 踢醒; 西門豹 / 張良 say 情節已對照《史記》原文", () => {
  const xl = idiomByText("懸樑刺股").origin;
  assert.ok(xl.includes("相傳漢代孫敬讀書時") && !xl.includes("東漢孫敬") && xl.includes("戰國時，蘇秦讀書疲倦想睡"));
  const zt = HISTORY.find((x) => x.id === "zu-ti-wen-ji-qi-wu");
  assert.ok(zt.story.startsWith("祖逖年輕時，和朋友劉琨睡在同一張被子裏。") && !zt.story.includes("東晉時，祖逖") && zt.story.includes("就把劉琨踢醒") && !zt.story.includes("朋友劉琨踢醒"));
  assert.strictEqual(zt.period, "東晉／十六國");
  assert.strictEqual(zt.sortYear, 313);
  assert.strictEqual(zt.sourceRef, "《晉書．祖逖傳》");
  for (const id of ["xi-men-bao-zhi-ye", "zhang-liang-yi-qiao-jin-lu"]) {
    const h = HISTORY.find((x) => x.id === id);
    assert.ok(h.sourceNote.includes("情節已對照《史記》原文") && !/待核/.test(h.sourceNote + h.sourceRef));
  }
  assert.ok(HISTORY.find((x) => x.id === "xi-men-bao-zhi-ye").story.includes("引漳水") || HISTORY.find((x) => x.id === "xi-men-bao-zhi-ye").sourceNote.includes("引漳水"), "西門豹: 引漳水 unchanged");
});

t("history 10h: 待核 stories (祖逖, 昆陽, 鄭成功, 鄧世昌; 西門豹 and 張良 were checked against 《史記》 in 階段 10k) say 待核 in sourceNote or sourceRef", () => {
  for (const id of HISTORY_10H_PENDING) {
    const s = h10(id);
    assert.ok(/待核/.test((s.sourceNote || "") + s.sourceRef), `${id}: 待核 missing`);
  }
  // the other nine are the verified ones and do not claim 待核
  for (const id of HISTORY_10H.filter((x) => !HISTORY_10H_PENDING.includes(x))) assert.ok(!/待核/.test(h10(id).sourceRef), `${id}: sourceRef`);
  assert.ok(/褚少孫/.test(h10("xi-men-bao-zhi-ye").sourceNote + h10("xi-men-bao-zhi-ye").sourceRef));
  for (const id of ["xi-men-bao-zhi-ye", "zhang-liang-yi-qiao-jin-lu"]) assert.ok(h10(id).sourceNote.includes("情節已對照《史記》原文") && !/待核/.test(h10(id).sourceNote + h10(id).sourceRef), `${id}: checked against 《史記》`);
  assert.ok(/《清史稿》/.test(h10("deng-shi-chang-yu-huang-hai-hai-zhan").sourceRef) && /原文待核/.test(h10("deng-shi-chang-yu-huang-hai-hai-zhan").sourceRef));
  assert.ok(/出處待核/.test(h10("zheng-cheng-gong-shou-fu-tai-wan").sourceRef));
});

t("history 10h: details that were deliberately NOT written stay out (愛犬, 吉野, 始吾心已許之, 七百里 as fact, 黃石公, 十三年後穀城山下, 昆陽 troop numbers)", () => {
  const deng = h10("deng-shi-chang-yu-huang-hai-hai-zhan");
  assert.ok(!/愛犬|吉野|撞/.test(JSON.stringify([deng.story, deng.questions, deng.lesson, deng.sourceNote])), "鄧世昌");
  assert.ok(!/始吾心已許之|豈以死倍吾心/.test(h10Text("ji-zha-gua-jian")), "季札");
  assert.ok(/《新序．節士》/.test(h10("ji-zha-gua-jian").sourceNote) && /系之徐君冢樹而去/.test(h10("ji-zha-gua-jian").sourceNote), "季札 sourceNote");
  const yl = h10("yi-ling-zhi-zhan");
  assert.ok(!/七百里/.test(JSON.stringify([yl.story, yl.questions, yl.lesson])), "夷陵: 七百里 is not fact");
  assert.ok(/七百里/.test(yl.sourceNote) && /文學/.test(yl.sourceNote) && /誇張/.test(yl.sourceNote), "夷陵 sourceNote explains 七百里");
  assert.ok(!/黃石公|穀城|十三年/.test(h10Text("zhang-liang-yi-qiao-jin-lu")), "張良");
  assert.ok(/《太公兵法》（據《史記》）|《太公兵法》。/.test(h10("zhang-liang-yi-qiao-jin-lu").story) && /據《史記》/.test(h10("zhang-liang-yi-qiao-jin-lu").story), "張良: 太公兵法 據史記");
  const ky = h10("kun-yang-zhi-zhan");
  assert.ok(/一百萬/.test(ky.story) && /眾寡懸殊/.test(ky.story), "昆陽: 號稱一百萬, 眾寡懸殊");
  assert.ok(!/[0-9一二兩三四五六七八九十]+萬|[0-9一二三四五六七八九十]+千/.test(ky.story.replace(/一百萬/g, "")), "昆陽: no other troop numbers in the story");
});

t("history 10h: quotations and wording that were specified", () => {
  const wz = h10("wei-zheng-jian-tang-tai-zong").story;
  assert.ok(wz.includes("以銅為鑒，可正衣冠；以古為鑒，可知興替；以人為鑒，可明得失") && !wz.includes("為鏡"), "魏徵: 鑒");
  assert.ok(wz.includes("一鑒亡矣"));
  assert.ok(h10("ban-chao-tou-bi-cong-rong").story.includes("安能久事筆研閒乎") && h10("ban-chao-tou-bi-cong-rong").story.includes("不入虎穴，不得虎子"));
  const yz = h10("yang-zhen-si-zhi").story;
  assert.ok(yz.includes("暮夜無知者") && yz.includes("天知，神知，我知，子知。何謂無知！"), "楊震: original quotation");
  const zc = h10("zi-chan-bu-hui-xiang-xiao").story;
  assert.ok(zc.includes("其所善者，吾則行之；其所惡者，吾則改之，是吾師也，若之何毀之") && zc.includes("我聞忠善以損怨，不聞作威以防怨"), "子產: original quotation");
  assert.ok(h10("mian-chi-zhi-hui").story.includes("五步之內，相如請得以頸血濺大王矣"), "澠池: original quotation");
  assert.ok(h10("xiao-he-zhui-han-xin").story.includes("國士無雙") && h10("xiao-he-zhui-han-xin").story.includes("王必欲長王漢中，無所事信；必欲爭天下，非信無所與計事者"), "蕭何: original quotation");
  assert.ok(h10("zu-ti-wen-ji-qi-wu").story.includes("此非惡聲也") && h10("zu-ti-wen-ji-qi-wu").story.includes("祖逖不能清中原而復濟者，有如大江"), "祖逖: original quotation");
  assert.ok(h10("zheng-cheng-gong-shou-fu-tai-wan").story.includes("二月一日") && h10("zheng-cheng-gong-shou-fu-tai-wan").story.includes("揆一"));
  assert.ok(/二百多名/.test(h10("deng-shi-chang-yu-huang-hai-hai-zhan").story) && h10("deng-shi-chang-yu-huang-hai-hai-zhan").story.includes("九月十七日"));
  assert.ok(!/盜得晉鄙的兵符/.test(h10("xin-ling-jun-qie-fu-jiu-zhao").story), "信陵君: the 兵符 is the king's, not 晉鄙's");
});

t("history 10h 審核後修正: 蕭何 (no 情緒), 季札 (北方的國家, 晉國 only in sourceNote), 祖逖 (起舞 / 敲擊着船槳, no 舞劍 / 練劍 outside sourceNote), 張良 (no 故意)", () => {
  const main = (id) => JSON.stringify([h10(id).title, h10(id).story, h10(id).lesson, h10(id).questions, h10(id).characters, h10(id).sourceRef]);
  // 蕭何追韓信: 《史記》 says 「且怒且喜」, so no emotion is written
  const xh = h10("xiao-he-zhui-han-xin");
  assert.ok(xh.story.includes("劉邦知道以後，責問蕭何為甚麼逃走。"));
  assert.ok(!/憤怒|懷疑|憤|疑/.test(main("xiao-he-zhui-han-xin") + (xh.sourceNote || "")), "蕭何: no emotion wording");
  // 季札掛劍: 「晉國」 comes from 《新序》 only
  const jz = h10("ji-zha-gua-jian");
  assert.ok(jz.story.includes("吳國的季札出使北方的國家，路過徐國"));
  assert.ok(!/晉國/.test(main("ji-zha-gua-jian")), "季札: no 晉國 outside sourceNote");
  assert.ok(jz.sourceNote.includes("《新序．節士》也記載這件事，但細節稍有不同，故事沒有採用。") && jz.sourceNote.includes("《新序》說季札出使晉國，故事沒有採用。"), "季札 sourceNote sentences");
  assert.strictEqual(jz.sourceNote.split("晉國").length - 1, 1);
  // 祖逖聞雞起舞: 《晉書》 only says 「起舞」, 擊楫 = beating the oar
  const zt = h10("zu-ti-wen-ji-qi-wu");
  assert.ok(zt.story.includes("兩個人便起床起舞。") && zt.story.includes("他敲擊着船槳，立下誓言") && zt.story.includes("從半夜起床起舞，到江中立誓"));
  assert.ok(zt.questions[0].prompt.includes("就起床起舞？"));
  assert.ok(!/舞劍|練劍|船身/.test(main("zu-ti-wen-ji-qi-wu")), "祖逖: no 舞劍 / 練劍 outside sourceNote");
  assert.ok(zt.sourceNote.includes("《晉書》原文只寫「起舞」，故事不寫成舞劍"), "祖逖 sourceNote sentence");
  // 張良圯橋進履: 《史記》 does not say 故意
  const zl = h10("zhang-liang-yi-qiao-jin-lu");
  assert.ok(zl.story.includes("老人把鞋子掉到橋下，叫張良去把鞋子撿起來"));
  assert.ok(zl.questions[0].options.includes("把鞋子掉下橋，叫他撿起來"));
  assert.ok(!/故意/.test(h10Text("zhang-liang-yi-qiao-jin-lu")), "張良: no 故意");
});

t("history 10h: correct answers of the 45 new questions are spread over the four slots (each 18–32 %), and the right option is the strictly longest in at most 12 of 45", () => {
  const pos = [0, 0, 0, 0];
  let longest = 0;
  let n = 0;
  for (const id of HISTORY_10H) {
    for (const q of h10(id).questions) {
      n++;
      pos[q.correctIndex]++;
      const L = q.options.map((o) => o.length);
      const m = Math.max(...L);
      if (L[q.correctIndex] === m && L.filter((x) => x === m).length === 1) longest++;
    }
  }
  assert.strictEqual(n, 45);
  pos.forEach((c, i) => assert.ok(c / n >= 0.18 && c / n <= 0.32, `slot ${i}: ${c}`));
  assert.ok(longest <= 12, `strictly longest correct option: ${longest}`);
});

t("history 10h: the new period strings have their own HISTORY_PERIOD_NORM labels and the new 三老 / 巫婆 / 老人 / 鄯善王 / 匈奴使者 / 致遠艦官兵 are generic (never options)", () => {
  assert.deepStrictEqual(JSON.parse(JSON.stringify(HI.HISTORY_PERIOD_NORM["新朝末年"])), { label: "新朝末年", families: ["qinhan"] });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(HI.HISTORY_PERIOD_NORM["明末清初"])), { label: "明末清初", families: ["ming", "qing"] });
  for (const g of ["三老", "巫婆", "老人", "鄯善王", "匈奴使者", "致遠艦官兵"]) assert.ok(Array.from(HI.HISTORY_GENERIC_CHARACTERS).includes(g), g);
});

t("history 8c: 玄奘 / 昭君 / 文天祥 follow the agreed caveats", () => {
  const get = (id) => HISTORY.find((x) => x.id === id);
  const xz = get("xuan-zang-xi-xing");
  assert.ok(/627|六二七/.test(xz.sourceNote) && /629|六二九/.test(xz.sourceNote), "玄奘: both 627 and 629 in sourceNote");
  assert.ok(!/西遊記|孫悟空/.test(xz.story), "玄奘: story must not use 西遊記 plot");
  const zj = get("wang-zhao-jun-chu-sai");
  assert.ok(!/毛延壽|落雁/.test(zj.story), "昭君: 毛延壽 / 落雁 only in sourceNote");
  assert.ok(/毛延壽/.test(zj.sourceNote) && /落雁/.test(zj.sourceNote), "昭君: sourceNote mentions them as 相傳");
  const xw = get("wei-xiao-wen-di-qian-du");
  assert.ok(xw.story.includes("北魏") && xw.period === "北魏", "孝文帝: dynasty stated");
  const cl = get("chu-long-shuo-zhao-tai-hou");
  assert.ok(/觸讋/.test(cl.sourceNote) && /觸龍/.test(cl.sourceNote), "觸龍: both spellings in sourceNote");
  const wt = get("wen-tian-xiang-kang-yuan");
  assert.ok(!/斬|砍頭|鮮血|血/.test(wt.story), "文天祥: no gore");
});

t("history 8c: only 文天祥 is paired with a poem (過零丁洋); links are well-formed", () => {
  const poemIds = new Set(Array.from(POEMS_FOR_HISTORY.map((p) => p.id)));
  const storyIds = new Set(Array.from(HISTORY.map((s) => s.id)));
  const rel = ["事件背景", "詩中所詠", "同一時代", "同一主題"];
  for (const l of HI.HISTORY_POEM_STORY_LINKS) {
    assert.ok(poemIds.has(l.poemId), `link: unknown poem ${l.poemId}`);
    assert.ok(storyIds.has(l.storyId), `link: unknown story ${l.storyId}`);
    assert.ok(rel.includes(l.relation), `link: relation ${l.relation}`);
    assert.ok(typeof l.note === "string" && l.note.length > 0, "link: note");
  }
  const forNew = Array.from(HI.HISTORY_POEM_STORY_LINKS).filter((l) => HISTORY_8C_NEW.includes(l.storyId));
  assert.strictEqual(forNew.length, 1);
  assert.strictEqual(forNew[0].poemId, "guo-lingdingyang");
  assert.strictEqual(forNew[0].storyId, "wen-tian-xiang-kang-yuan");
  for (const id of HI.HISTORY_WAR_POEM_IDS) assert.ok(poemIds.has(id), `war poem ${id} missing`);
});

// ---------------------------------------------------------------- 階段 10g 詩詞 (中二)
// 第一批 7 首 + 第二批 3 首（木蘭詩、兵車行、滿江紅）= 中二 10 首，詩詞共 84 首
const PO = loadContent("poetryContent.jsx");
const POETRY = PO.POETRY_ITEMS;
const POETRY_S2 = POETRY.filter((p) => p.level === "s2");
const POETRY_10G_1 = {
  "xing-xing-chong-xing-xing": { title: "行行重行行（古詩十九首）", author: "佚名", dynasty: "漢", form: "五言古詩" },
  "tiao-tiao-qian-niu-xing": { title: "迢迢牽牛星（古詩十九首）", author: "佚名", dynasty: "漢", form: "五言古詩" },
  "song-du-shaofu-zhi-ren-shuzhou": { title: "送杜少府之任蜀州", author: "王勃", dynasty: "唐", form: "五言律詩" },
  "yan-shi": { title: "燕詩", author: "白居易", dynasty: "唐", form: "五言古詩" },
  "ci-wu-ye-ti": { title: "慈烏夜啼", author: "白居易", dynasty: "唐", form: "五言古詩" },
  "yu-mei-ren-chun-hua-qiu-yue": { title: "虞美人（春花秋月何時了）", author: "李煜", dynasty: "五代", form: "詞" },
  "tian-jing-sha-qiu-si": { title: "天淨沙．秋思", author: "馬致遠", dynasty: "元", form: "曲" },
  // 第二批（階段 10g second batch）
  "mu-lan-shi": { title: "木蘭詩", author: "佚名", dynasty: "南北朝", form: "樂府民歌" },
  "bing-che-xing": { title: "兵車行", author: "杜甫", dynasty: "唐", form: "七言古詩" },
  "man-jiang-hong-nu-fa-chong-guan": { title: "滿江紅（怒髮衝冠）", author: "岳飛", dynasty: "宋", form: "詞" },
};
const PO_PUNC = /[，。？！：；、「」]/g;
const poHanzi = (l) => l.replace(PO_PUNC, "").length;
const poSyllables = (py) => py.replace(PO_PUNC, "").split(/\s+/).filter(Boolean).length;

t("階段 10g／10i: 詩詞 has 97 poems (84 + 13 of 階段 10i: 9 p5 + 4 p6); per-level counts add up, every level tag is known, ids and titles are unique", () => {
  assert.strictEqual(POETRY.length, 97);
  const n = {};
  POETRY.forEach((p) => { assert.ok(LEVELS.includes(p.level), p.id + " " + p.level); n[p.level] = (n[p.level] || 0) + 1; });
  assert.strictEqual(Object.values(n).reduce((a, b) => a + b, 0), 97);
  assert.deepStrictEqual({ p5: n.p5, p6: n.p6, s1: n.s1, s2: n.s2 }, { p5: 20, p6: 34, s1: 33, s2: 10 });
  assert.strictEqual(new Set(POETRY.map((p) => p.id)).size, POETRY.length);
  assert.strictEqual(new Set(POETRY.map((p) => p.title)).size, POETRY.length);
  for (const lv of [...FILLED_LEVELS, "s2"]) assert.ok(POETRY.some((p) => p.level === lv), `詩詞 has no ${lv} poem`);
  assert.strictEqual(PO.POETRY_LEVEL_LABEL.s2, "中二");
});

t("階段 10g: the 10 中二 poems are exactly the approved two batches (id, title, author, dynasty, form), all type poem, and 水調歌頭 was not added twice", () => {
  assert.deepStrictEqual(Array.from(POETRY_S2.map((p) => p.id)).sort(), Object.keys(POETRY_10G_1).sort());
  for (const p of POETRY_S2) {
    const w = POETRY_10G_1[p.id];
    assert.strictEqual(p.type, "poem", p.id);
    for (const k of ["title", "author", "dynasty", "form"]) assert.strictEqual(p[k], w[k], p.id + " " + k);
  }
  assert.strictEqual(POETRY.filter((p) => /水調歌頭/.test(p.title)).length, 1);
  assert.strictEqual(POETRY_S2.filter((p) => p.form === "詞").every((p) => !!p.ciTune), true);
});

t("階段 10g: every 中二 poem has lines and pinyin of equal length, one pinyin syllable per Chinese character in every line, and every line ends with punctuation", () => {
  for (const p of POETRY_S2) {
    assert.ok(Array.isArray(p.lines) && p.lines.length > 0, p.id);
    assert.strictEqual(p.pinyin.length, p.lines.length, p.id);
    p.lines.forEach((l, i) => {
      assert.ok(/[，。？！：；]」?$/.test(l), `${p.id} line ${i + 1} must end with punctuation (a closing 」 may follow it): ${l}`);
      assert.ok(!/[\r\n]/.test(l) && l.trim() === l, `${p.id} line ${i + 1}`);
      assert.ok(/^[一-鿿，。？！：；、「」]+$/.test(l), `${p.id} line ${i + 1} has a stray character: ${l}`);
      assert.strictEqual(poSyllables(p.pinyin[i]), poHanzi(l), `${p.id} line ${i + 1}: ${l} | ${p.pinyin[i]}`);
      assert.ok(/^[\p{L}\s，。？！：；、「」]+$/u.test(p.pinyin[i]), `${p.id} line ${i + 1} pinyin has a stray character`);
    });
  }
});

t("階段 10g: every 中二 poem has all fields; 3–6 annotations whose term occurs in the poem's lines, no two meanings of one poem share a two-character word, and no jyutping (none was verified)", () => {
  for (const p of POETRY_S2) {
    for (const k of ["explanation", "translation", "background", "meaningQuiz"]) assert.ok(typeof p[k] === "string" && p[k].length > 5, p.id + " " + k);
    assert.notStrictEqual(p.meaningQuiz, p.explanation, p.id + " meaningQuiz must be worded differently from explanation");
    assert.ok(p.annotations.length >= 3 && p.annotations.length <= 6, p.id + " annotations: " + p.annotations.length);
    const all = p.lines.join("");
    const terms = p.annotations.map((a) => a.term);
    assert.strictEqual(new Set(terms).size, terms.length, p.id);
    p.annotations.forEach((a) => {
      assert.ok(all.includes(a.term), `${p.id}: annotation term "${a.term}" is not in the lines`);
      assert.ok(a.meaning && a.meaning.length > 1, p.id + " " + a.term);
      assert.ok(!("jyutping" in a), `${p.id}: "${a.term}" has jyutping that was not verified`);
    });
    const ms = p.annotations.map((a) => a.meaning.replace(/[，。「」『』、（）\s]/g, ""));
    for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) {
      for (let k = 0; k + 2 <= ms[i].length; k++) {
        const w = ms[i].slice(k, k + 2);
        // the one approved exception: the 教育局 wording the user dictated for 城闕 and 五津 (階段 10g review) both say 「這裏借…」; poetryQuiz.jsx
        // already never offers one meaning as a wrong option of a term whose own meaning shares a word with it, so the question stays unambiguous
        if (p.id === "song-du-shaofu-zhi-ren-shuzhou" && ["這裏", "裏借"].includes(w) && ["城闕", "五津"].includes(p.annotations[i].term) && ["城闕", "五津"].includes(p.annotations[j].term)) continue;
        assert.ok(!ms[j].includes(w), `${p.id}: meanings of "${p.annotations[i].term}" and "${p.annotations[j].term}" share "${w}"`);
      }
    }
  }
});

t("階段 10g: the whole library never says 「中三」, and the 中二 poems contain no colloquial Cantonese and no 「同」 outside ordinary compounds", () => {
  assert.ok(!JSON.stringify(POETRY).includes("中三"));
  assert.ok(!JSON.stringify(PO.POETRY_LEVEL_LABEL).includes("中三"));
  const colloquial = /呢個|咩|嘅|咗|唔|喺|哋|嘢|啲|佢|冇|乜|嚟|點解|邊個|而家|即刻|嗰|咁|好似/;
  for (const p of POETRY_S2) {
    // the poem text itself is 原文 (e.g. 同是宦遊人); only the explanatory fields are 書面語 text written for the app
    const own = [p.explanation, p.translation, p.background, p.meaningQuiz, ...p.annotations.map((a) => a.meaning)].join("|");
    assert.ok(!colloquial.test(own), p.id + ": " + (own.match(colloquial) || [])[0]);
    const tongs = own.replace(/同(學|時|情|等|樣|一|類|鄉|窗|意|是)|同「|相同|共同|不同|如同|一視同仁/g, "");
    assert.ok(!tongs.includes("同"), p.id + ": 同 used outside an ordinary compound");
    assert.ok(!/中二|中三/.test(own), p.id + ": the level must not be claimed in the text");
  }
});

t("階段 10g: the settled wording of the points that follow the 教育局 printed text as far as it could be seen (依 in 胡馬依北風, the punctuation of 會面安可知？ / 越鳥巢南枝！) — see the open 待核對 list in CLAUDE.md", () => {
  const lines = POETRY.find((p) => p.id === "xing-xing-chong-xing-xing").lines;
  assert.ok(lines.includes("胡馬依北風，") && lines.includes("會面安可知？") && lines.includes("越鳥巢南枝！"));
  assert.strictEqual(lines.length, 16);
  assert.strictEqual(POETRY.find((p) => p.id === "tiao-tiao-qian-niu-xing").lines.length, 10);
  assert.strictEqual(POETRY.find((p) => p.id === "yan-shi").lines.length, 30);
  assert.strictEqual(POETRY.find((p) => p.id === "ci-wu-ye-ti").lines.length, 18);
  assert.strictEqual(POETRY.find((p) => p.id === "song-du-shaofu-zhi-ren-shuzhou").lines.length, 8);
});

t("階段 10g 教育局 PDF 對照（虞美人 KS3_13、慈烏夜啼 ks3_11b_text、天淨沙 KS3_19）: 用字及標點全部跟教育局版，舊寫法不得留下", () => {
  const get = (id) => POETRY.find((p) => p.id === id);
  assert.deepStrictEqual(Array.from(get("yu-mei-ren-chun-hua-qiu-yue").lines), ["春花秋月何時了？往事知多少！", "小樓昨夜又東風，故國不堪回首月明中！", "雕闌玉砌應猶在，只是朱顏改。", "問君能有幾多愁？恰似一江春水向東流！"]);
  assert.deepStrictEqual(Array.from(get("ci-wu-ye-ti").lines), ["慈烏失其母，", "啞啞吐哀音。", "晝夜不飛去，", "經年守故林。", "夜夜夜半啼，", "聞者為霑襟。", "聲中如告訴，", "未盡反哺心。", "百鳥豈無母？", "爾獨哀怨深。", "應是母慈重，", "使爾悲不任。", "昔有吳起者，", "母歿喪不臨。", "嗟哉斯徒輩，", "其心不如禽！", "慈烏復慈烏，", "鳥中之曾參。"]);
  assert.deepStrictEqual(Array.from(get("tian-jing-sha-qiu-si").lines), ["枯藤老樹昏鴉，", "小橋流水人家，", "古道西風瘦馬。", "夕陽西下，", "斷腸人在天涯。"]);
  for (const id of ["yu-mei-ren-chun-hua-qiu-yue", "ci-wu-ye-ti", "tian-jing-sha-qiu-si"]) {
    const p = get(id);
    const all = p.lines.join("");
    assert.ok(!/雕欄玉砌|沾襟/.test(all), id);
    // the pinyin line ends with the same punctuation mark as its line
    p.lines.forEach((l, i) => assert.strictEqual(l.slice(-1), p.pinyin[i].slice(-1), `${id} line ${i + 1}`));
    p.annotations.forEach((a) => assert.ok(all.includes(a.term), id + " " + a.term));
  }
  assert.ok(get("ci-wu-ye-ti").annotations.some((a) => a.term === "霑襟"));
  assert.ok(get("yu-mei-ren-chun-hua-qiu-yue").annotations.some((a) => a.term === "雕闌玉砌"));
});

t("階段 10g 第一批審核後修正（教育局 Booklet 逐字對照）: 原文、標點、拼音、註釋、譯文、背景", () => {
  const get = (id) => POETRY.find((p) => p.id === id);
  const ann = (p, term) => (p.annotations.find((a) => a.term === term) || {}).meaning;
  // pinyin line ends with the same punctuation mark as its line — for all 7
  for (const p of POETRY_S2) p.lines.forEach((l, i) => assert.strictEqual(l.slice(-1), p.pinyin[i].slice(-1), `${p.id} line ${i + 1}`));
  // 行行重行行：末句 ！
  const xx = get("xing-xing-chong-xing-xing");
  assert.strictEqual(xx.lines[15], "努力加餐飯！");
  assert.strictEqual(xx.pinyin[15], "Nǔ lì jiā cān fàn！");
  // 迢迢牽牛星：第 8 行 。 ; 章 ; 譯文
  const tt = get("tiao-tiao-qian-niu-xing");
  assert.strictEqual(tt.lines[7], "相去復幾許。");
  assert.strictEqual(tt.pinyin[7], "Xiāng qù fù jǐ xǔ。");
  assert.strictEqual(ann(tt, "章"), "布的經緯紋理。『終日不成章』指整天織布，卻織不出整幅的布來。");
  assert.ok(tt.translation.includes("整天也織不出整幅的布") && !tt.translation.includes("花紋"));
  assert.ok(!tt.annotations.some((a) => /花紋/.test(a.meaning)) && !/花紋/.test(tt.explanation + tt.meaningQuiz + tt.background));
  // 送杜少府：原文不變；註釋
  const sd = get("song-du-shaofu-zhi-ren-shuzhou");
  assert.deepStrictEqual(Array.from(sd.lines), ["城闕輔三秦，", "風煙望五津。", "與君離別意，", "同是宦遊人。", "海內存知己，", "天涯若比鄰。", "無為在歧路，", "兒女共沾巾。"]);
  assert.strictEqual(ann(sd, "城闕"), "宮門前的望樓，這裏借指長安。");
  assert.strictEqual(ann(sd, "五津"), "長江流經蜀中，其中一段有五個渡口，這裏借代蜀中。");
  // 燕詩
  const ys = get("yan-shi");
  assert.strictEqual(ys.lines[8], "嘴爪雖欲敝，");
  assert.strictEqual(ys.pinyin[8], "Zuǐ zhǎo suī yù bì，");
  assert.strictEqual(ys.lines[16], "一旦羽翼成，");
  assert.strictEqual(ys.pinyin[16], "Yī dàn yǔ yì chéng，");
  assert.strictEqual(ys.lines[25], "爾當反自思：");
  assert.strictEqual(ys.pinyin[25], "Ěr dāng fǎn zì sī：");
  assert.strictEqual(ys.lines[29], "今日爾應知！");
  assert.strictEqual(ys.pinyin[29], "Jīn rì ěr yīng zhī！");
  assert.ok(!/觜|弊|一朝|返自思/.test(ys.lines.join("") + ys.pinyin.join("")));
  assert.strictEqual(ann(ys, "敝"), "毀壞，指殘損。");
  assert.ok(!ys.annotations.some((a) => a.term === "觜"));
  assert.strictEqual(ann(ys, "孜孜"), "雛鳥鳴叫之聲。");
  assert.strictEqual(ann(ys, "椽"), "架在屋梁橫木上，用來承接木條及屋頂的木材。");
  assert.strictEqual(ys.background, "此詩原題《燕詩示劉叟》，白居易作。教育局篇章附有序文，大意是：有位老人的愛子背着他離家出走，他十分悲傷思念；而他年少時也曾這樣，所以詩人作《燕詩》來勸喻。");
  // 「劉叟」 only in the sentence that gives the original title
  assert.strictEqual((JSON.stringify(ys).match(/劉叟/g) || []).length, 1);
  // 慈烏夜啼：任 讀平聲 rén
  const cw = get("ci-wu-ye-ti");
  assert.strictEqual(cw.lines[11], "使爾悲不任。");
  assert.strictEqual(cw.pinyin[11], "Shǐ ěr bēi bù rén。");
  assert.ok(!cw.pinyin.join(" ").includes("rèn"));
  assert.strictEqual(ann(cw, "不任"), "承受不了。因叶韻讀平聲。");
  // 天淨沙：末句還原為句號，待核對（Booklet 句號，KS3_19 歎號）
  const ts = get("tian-jing-sha-qiu-si");
  assert.strictEqual(ts.lines[4], "斷腸人在天涯。");
  assert.strictEqual(ts.pinyin[4], "Duàn cháng rén zài tiān yá。");
  // 全部 7 首：background 不得有「某字又作某字，此處採用／依……寫法」
  for (const p of POETRY_S2) assert.ok(!/又作|又有版本|一作|此處採用|此處依|寫法/.test(p.background), p.id + " background still has a variant sentence");
  // 譯文 / 說明與註釋沒有互相矛盾：註釋裏的詞仍在譯文／說明裏找到對應（抽查三處）
  assert.ok(ys.translation.includes("嘴和爪") && ann(ys, "敝").includes("毀壞"));
  assert.ok(sd.translation.includes("長安") && ann(sd, "城闕").includes("長安"));
});

// ---------------------------------------------------------------- 階段 10g 第二批 (木蘭詩、兵車行、滿江紅)
// 原文 below is the text the user copied page by page from the 教育局 Booklet (KS3_uploadver2); the lines of each poem must equal it character for character.
const MULAN_PARAGRAPHS = [
  "唧唧復唧唧，木蘭當戶織。不聞機杼聲，惟聞女歎息。問女何所思，問女何所憶。「女亦無所思，女亦無所憶。昨夜見軍帖，可汗大點兵。軍書十二卷，卷卷有爺名。阿爺無大兒，木蘭無長兄。願為市鞍馬，從此替爺征。」",
  "東市買駿馬，西市買鞍韉，南市買轡頭，北市買長鞭。旦辭爺娘去，暮宿黃河邊。不聞爺娘喚女聲，但聞黃河流水鳴濺濺。旦辭黃河去，暮至黑山頭。不聞爺娘喚女聲，但聞燕山胡騎聲啾啾。",
  "萬里赴戎機，關山度若飛。朔氣傳金柝，寒光照鐵衣。將軍百戰死，壯士十年歸。",
  "歸來見天子，天子坐明堂。策勳十二轉，賞賜百千彊。可汗問所欲，「木蘭不用尚書郎，願借明駝千里足，送兒還故鄉。」",
  "爺娘聞女來，出郭相扶將。阿姊聞妹來，當戶理紅妝。小弟聞姊來，磨刀霍霍向豬羊。開我東閣門，坐我西閣牀；脫我戰時袍，著我舊時裳；當窗理雲鬢，對鏡帖花黃。出門看火伴，火伴皆驚惶：「同行十二年，不知木蘭是女郎！」",
  "雄兔腳撲朔，雌兔眼迷離。兩兔傍地走，安能辨我是雄雌？",
];
const BING_PRINTED = [
  "車轔轔，馬蕭蕭，行人弓箭各在腰。", "爺娘妻子走相送，塵埃不見咸陽橋。", "牽衣頓足攔道哭，哭聲直上干雲霄。", "道旁過者問行人，行人但云點行頻。",
  "或從十五北防河，便至四十西營田。", "去時里正與裹頭，歸來頭白還戍邊。", "邊庭流血成海水，武皇開邊意未已。", "君不聞漢家山東二百州，千村萬落生荊杞。",
  "縱有健婦把鋤犁，禾生隴畝無東西。", "況復秦兵耐苦戰，被驅不異犬與雞。", "長者雖有問，役夫敢伸恨？", "且如今年冬，未休關西卒。",
  "縣官急索租，租稅從何出？", "信知生男惡，反是生女好；", "生女猶得嫁比鄰，生男埋沒隨百草。", "君不見青海頭，古來白骨無人收，", "新鬼煩冤舊鬼哭，天陰雨濕聲啾啾！",
];
const MANJIANGHONG_LINES = [
  "怒髮衝冠，憑闌處、瀟瀟雨歇。", "抬望眼、仰天長嘯，壯懷激烈。", "三十功名塵與土，八千里路雲和月。", "莫等閒、白了少年頭，空悲切。",
  "靖康恥，猶未雪；臣子恨，何時滅！", "駕長車、踏破賀蘭山缺。", "壯志飢餐胡虜肉，笑談渴飲匈奴血。", "待從頭、收拾舊山河，朝天闕。",
];
// one line per 句讀 clause, a closing 」 stays on the line it closes and an opening 「 on the line it opens
const splitClauses = (text) => text.match(/「?[^，。？！；：」]*[，。？！；：]」?/g) || [];
const POETRY_BY = (id) => POETRY.find((p) => p.id === id);
const annOf = (p, term) => (p.annotations.find((a) => a.term === term) || {}).meaning;

t("階段 10g 第二批: 木蘭詩、兵車行、滿江紅 lines equal the 教育局 Booklet text exactly (木蘭詩 62 lines by 句讀, 兵車行 35, 滿江紅 8), in the agreed 句讀 split", () => {
  const mulanText = MULAN_PARAGRAPHS.join("");
  const mulan = MULAN_PARAGRAPHS.flatMap(splitClauses);
  assert.strictEqual(mulan.join(""), mulanText, "the split must lose nothing");
  assert.strictEqual(mulan.length, 62); // 16 + 12 + 6 + 8 + 16 + 4 (the request said 64; a count by punctuation gives 62, nothing was invented)
  assert.deepStrictEqual(Array.from(POETRY_BY("mu-lan-shi").lines), mulan);
  assert.strictEqual(POETRY_BY("mu-lan-shi").lines.join(""), mulanText);
  const bing = BING_PRINTED.flatMap((l) => l.match(/[^，。？！；：]*[，。？！；：]/g));
  assert.strictEqual(bing.join(""), BING_PRINTED.join(""));
  assert.strictEqual(bing.length, 35); // 3 + 16 × 2
  assert.deepStrictEqual(Array.from(POETRY_BY("bing-che-xing").lines), bing);
  assert.deepStrictEqual(Array.from(POETRY_BY("bing-che-xing").lines.slice(0, 3)), ["車轔轔，", "馬蕭蕭，", "行人弓箭各在腰。"]);
  assert.deepStrictEqual(Array.from(POETRY_BY("man-jiang-hong-nu-fa-chong-guan").lines), MANJIANGHONG_LINES);
  // the 木蘭詩 quotation marks sit on the right lines
  const mu = POETRY_BY("mu-lan-shi").lines;
  assert.deepStrictEqual(Array.from(mu.map((l, i) => (/「/.test(l) ? i : -1)).filter((i) => i >= 0)), [6, 39, 56]);
  assert.deepStrictEqual(Array.from(mu.map((l, i) => (/」/.test(l) ? i : -1)).filter((i) => i >= 0)), [15, 41, 57]);
  assert.strictEqual(mu.filter((l) => l === "不聞爺娘喚女聲，").length, 2);
  // 教育局's variants are not written
  assert.ok(!mu.join("").includes("流水聲濺濺") && !mu.join("").includes("胡騎鳴啾啾"));
});

t("階段 10g 第二批: pinyin — one syllable per character, the line's closing punctuation (incl. 」) repeated, the polyphones the user listed, and 「點行」 written háng (待核對)", () => {
  for (const id of ["mu-lan-shi", "bing-che-xing", "man-jiang-hong-nu-fa-chong-guan"]) {
    const p = POETRY_BY(id);
    assert.strictEqual(p.pinyin.length, p.lines.length, id);
    p.lines.forEach((l, i) => {
      assert.strictEqual(poSyllables(p.pinyin[i]), poHanzi(l), `${id} ${i + 1}: ${l} | ${p.pinyin[i]}`);
      assert.strictEqual(l.slice(-1), p.pinyin[i].slice(-1), `${id} line ${i + 1} closing mark`);
      assert.strictEqual(l.slice(0, 1) === "「", p.pinyin[i].slice(0, 1) === "「", `${id} line ${i + 1} opening quote`);
    });
  }
  // [poem, line text, expected syllables of the whole line without punctuation]
  const mustBe = [
    ["mu-lan-shi", "可汗大點兵。", "kè hán dà diǎn bīng"], ["mu-lan-shi", "可汗問所欲，", "kè hán wèn suǒ yù"],
    ["mu-lan-shi", "爺娘聞女來，", "yé niáng wén nǚ lái"], ["mu-lan-shi", "西市買鞍韉，", "xī shì mǎi ān jiān"], ["mu-lan-shi", "南市買轡頭，", "nán shì mǎi pèi tóu"],
    ["mu-lan-shi", "但聞黃河流水鳴濺濺。", "dàn wén huáng hé liú shuǐ míng jiān jiān"], ["mu-lan-shi", "朔氣傳金柝，", "shuò qì chuán jīn tuò"],
    ["mu-lan-shi", "策勳十二轉，", "cè xūn shí èr zhuǎn"], ["mu-lan-shi", "賞賜百千彊。", "shǎng cì bǎi qiān qiáng"], ["mu-lan-shi", "出郭相扶將。", "chū guō xiāng fú jiāng"],
    ["mu-lan-shi", "磨刀霍霍向豬羊。", "mó dāo huò huò xiàng zhū yáng"], ["mu-lan-shi", "著我舊時裳；", "zhuó wǒ jiù shí cháng"], ["mu-lan-shi", "對鏡帖花黃。", "duì jìng tiē huā huáng"],
    ["mu-lan-shi", "雄兔腳撲朔，", "xióng tù jiǎo pū shuò"], ["mu-lan-shi", "兩兔傍地走，", "liǎng tù bàng dì zǒu"], ["mu-lan-shi", "木蘭無長兄。", "mù lán wú zhǎng xiōng"],
    ["mu-lan-shi", "北市買長鞭。", "běi shì mǎi cháng biān"], ["mu-lan-shi", "送兒還故鄉。」", "sòng ér huán gù xiāng"], ["mu-lan-shi", "但聞燕山胡騎聲啾啾。", "dàn wén yàn shān hú jì shēng jiū jiū"],
    ["bing-che-xing", "行人弓箭各在腰。", "xíng rén gōng jiàn gè zài yāo"], ["bing-che-xing", "哭聲直上干雲霄。", "kū shēng zhí shàng gān yún xiāo"], ["bing-che-xing", "行人但云點行頻。", "xíng rén dàn yún diǎn háng pín"],
    ["bing-che-xing", "去時里正與裹頭，", "qù shí lǐ zhèng yǔ guǒ tóu"], ["bing-che-xing", "歸來頭白還戍邊。", "guī lái tóu bái hái shù biān"], ["bing-che-xing", "千村萬落生荊杞。", "qiān cūn wàn luò shēng jīng qǐ"],
    ["bing-che-xing", "禾生隴畝無東西。", "hé shēng lǒng mǔ wú dōng xī"], ["bing-che-xing", "況復秦兵耐苦戰，", "kuàng fù qín bīng nài kǔ zhàn"], ["bing-che-xing", "信知生男惡，", "xìn zhī shēng nán è"],
    ["bing-che-xing", "生女猶得嫁比鄰，", "shēng nǚ yóu dé jià bǐ lín"], ["bing-che-xing", "生男埋沒隨百草。", "shēng nán mái mò suí bǎi cǎo"], ["bing-che-xing", "新鬼煩冤舊鬼哭，", "xīn guǐ fán yuān jiù guǐ kū"],
    ["bing-che-xing", "天陰雨濕聲啾啾！", "tiān yīn yǔ shī shēng jiū jiū"],
    ["man-jiang-hong-nu-fa-chong-guan", "怒髮衝冠，憑闌處、瀟瀟雨歇。", "nù fà chōng guān píng lán chù xiāo xiāo yǔ xiē"], ["man-jiang-hong-nu-fa-chong-guan", "抬望眼、仰天長嘯，壯懷激烈。", "tái wàng yǎn yǎng tiān cháng xiào zhuàng huái jī liè"],
    ["man-jiang-hong-nu-fa-chong-guan", "莫等閒、白了少年頭，空悲切。", "mò děng xián bái le shào nián tóu kōng bēi qiè"], ["man-jiang-hong-nu-fa-chong-guan", "駕長車、踏破賀蘭山缺。", "jià cháng chē tà pò hè lán shān quē"],
    ["man-jiang-hong-nu-fa-chong-guan", "壯志飢餐胡虜肉，笑談渴飲匈奴血。", "zhuàng zhì jī cān hú lǔ ròu xiào tán kě yǐn xiōng nú xuè"], ["man-jiang-hong-nu-fa-chong-guan", "待從頭、收拾舊山河，朝天闕。", "dài cóng tóu shōu shí jiù shān hé cháo tiān què"],
  ];
  for (const [id, line, py] of mustBe) {
    const p = POETRY_BY(id);
    const i = p.lines.indexOf(line);
    assert.ok(i >= 0, `${id}: ${line}`);
    const got = p.pinyin[i].replace(PO_PUNC, "").trim().split(/\s+/).map((x) => x.toLowerCase()).join(" ");
    assert.strictEqual(got, py, `${id}: ${line}`);
  }
});

t("階段 10g 第二批: fields, annotations (教育局 wording, exactly the chosen ones), form pill / formNote / ciTune and the background facts of the three poems", () => {
  const mu = POETRY_BY("mu-lan-shi");
  const bc = POETRY_BY("bing-che-xing");
  const mj = POETRY_BY("man-jiang-hong-nu-fa-chong-guan");
  assert.deepStrictEqual(Array.from(mu.annotations.map((a) => a.term)), ["唧唧", "可汗", "軍書", "戎機", "策勳", "撲朔"]);
  assert.strictEqual(annOf(mu, "唧唧"), "歎息聲，一說為織布機運作時發出的聲音。");
  assert.strictEqual(annOf(mu, "軍書"), "徵兵名冊，十二表示數目多，不一定確指十二。");
  assert.strictEqual(annOf(mu, "撲朔"), "跳躍的樣子。");
  assert.deepStrictEqual(Array.from(bc.annotations.map((a) => a.term)), ["點行", "營田", "武皇", "無東西", "縣官", "青海頭"]);
  assert.strictEqual(annOf(bc, "點行"), "依名冊徵召服兵役（「行」一解作「行陣」，普 háng；另一解作「行軍」，普 xíng）。");
  assert.strictEqual(annOf(bc, "青海頭"), "即青海邊，唐軍與吐蕃的交戰之地。");
  assert.deepStrictEqual(Array.from(mj.annotations.map((a) => a.term)), ["瀟瀟", "長嘯", "三十功名塵與土", "靖康", "賀蘭山", "餐"]);
  assert.strictEqual(annOf(mj, "三十功名塵與土"), "多年來所建立的功業和名聲，就像塵土一樣微不足道。");
  assert.strictEqual(annOf(mj, "餐"), "吃，作動詞用。");
  // 兵車行: 新題樂府 (formNote, shown by no screen); 滿江紅: 詞 with its tune; 木蘭詩: 樂府民歌
  assert.strictEqual(bc.formNote, "新題樂府");
  assert.strictEqual(mj.ciTune, "滿江紅");
  assert.ok(!("formNote" in mu) && !("formNote" in mj) && !("ciTune" in mu) && !("ciTune" in bc));
  // backgrounds: only the 教育局 facts, no variant sentences, nothing about authorship or composition year of 滿江紅
  assert.ok(mu.background.includes("作者不詳") && mu.background.includes("魏晉南北朝時北朝的民歌") && mu.background.includes("郭茂倩") && mu.background.includes("《樂府詩集》") && mu.background.includes("《梁鼓角橫吹曲》"));
  assert.ok(bc.background.includes("新題樂府") && bc.background.includes("感於哀樂，緣事而發") && bc.background.includes("即事名篇") && bc.background.includes("712") && bc.background.includes("770") && bc.background.includes("詩聖"));
  assert.ok(mj.background.includes("1103") && mj.background.includes("1142") && mj.background.includes("岳家軍") && mj.background.includes("朱仙鎮") && mj.background.includes("金字牌") && mj.background.includes("莫須有") && mj.background.includes("《岳武穆集》"));
  assert.ok(!/偽|真偽|僞|創作年份|作於|寫於|所作|相傳/.test(mj.background + mj.explanation + mj.meaningQuiz + mj.translation), "滿江紅: nothing about authenticity or when it was written");
  for (const p of [mu, bc, mj]) assert.ok(!/又作|又有版本|一作|此處採用|此處依|寫法|異文/.test(p.background), p.id);
  // 點行 is the 教育局's first reading (háng) — listed as 待核對, not settled
  assert.strictEqual(bc.pinyin[8], "Xíng rén dàn yún diǎn háng pín。");
});

t("階段 10g 第二批審核後修正: 譯文 (兵車行 北邊防守黃河一帶, 木蘭詩 歎息聲 / 東邊房間, 滿江紅 no 獨自), 兵車行「歸來頭白還戍邊」 的「還」 = hái (待核對), 「送兒還故鄉」 stays huán, the explanation / meaningQuiz / annotations do not contradict", () => {
  const mu = POETRY_BY("mu-lan-shi");
  const bc = POETRY_BY("bing-che-xing");
  const mj = POETRY_BY("man-jiang-hong-nu-fa-chong-guan");
  // 兵車行: 北防河 = 北邊防守黃河一帶 (教育局: 防河 = defending the land west of the Yellow River, north of 長安)
  assert.ok(bc.translation.includes("有人十五歲就被派去北邊防守黃河一帶"));
  assert.ok(!bc.translation.includes("黃河以北"));
  assert.ok(bc.translation.includes("頭髮已經白了，卻還要去戍守邊疆")); // 還戍邊 = 還要 (hái), unchanged
  // 木蘭詩
  assert.ok(mu.translation.startsWith("歎息聲一聲接着一聲，木蘭正對着門織布。聽不到織布機的聲音，只聽到她在歎息。"));
  assert.ok(!mu.translation.includes("唧唧的聲音") && !mu.translation.includes("可是聽不到"));
  assert.ok(mu.translation.includes("打開我東邊房間的門，坐在我西邊房間的床上"));
  assert.ok(!mu.translation.includes("閣樓") && !mu.translation.includes("閣"));
  assert.strictEqual(annOf(mu, "唧唧"), "歎息聲，一說為織布機運作時發出的聲音。"); // unchanged
  // 滿江紅: the original has no 獨自
  assert.ok(mj.translation.startsWith("我怒髮衝冠，靠着欄杆站立，"));
  assert.ok(!mj.translation.includes("獨自"));
  assert.ok(!/登高/.test(mj.translation + mj.explanation + mj.meaningQuiz), "憑闌 is leaning on the balustrade, not 登高");
  assert.ok(mj.meaningQuiz.includes("憑欄長嘯"));
  // 兵車行「還」: 歸來頭白還戍邊 = hái (仍然、還要; the 教育局 gives no reading — 待核對); 送兒還故鄉 (木蘭詩) = huán
  assert.strictEqual(bc.pinyin[POETRY_BY("bing-che-xing").lines.indexOf("歸來頭白還戍邊。")], "Guī lái tóu bái hái shù biān。");
  assert.ok(!bc.pinyin.join(" ").replace(/[，。？！：；]/g, "").split(/\s+/).map((x) => x.toLowerCase()).includes("huán"));
  assert.strictEqual(mu.pinyin[mu.lines.indexOf("送兒還故鄉。」")], "Sòng ér huán gù xiāng。」");
  // explanation / meaningQuiz of the three keep their points
  assert.ok(mu.explanation.includes("代父出征") && mu.meaningQuiz.includes("與親人團聚"));
  assert.ok(bc.explanation.includes("連年開邊用兵"));
});

t("階段 10g 第二批審核後修正: the 戰爭詩詞 tab list is 12 poems — 兵車行 and 滿江紅 added (中二), 木蘭詩 not; ids unique, all in the library, order = the list's own chronological order, the two new poems have no story pairing", () => {
  const ids = Array.from(HI.HISTORY_WAR_POEM_IDS);
  assert.strictEqual(ids.length, 12);
  assert.strictEqual(new Set(ids).size, 12);
  assert.ok(ids.includes("bing-che-xing") && ids.includes("man-jiang-hong-nu-fa-chong-guan"));
  assert.ok(!ids.includes("mu-lan-shi"));
  for (const id of ids) assert.ok(POETRY.some((p) => p.id === id), id);
  // 兵車行 (≈ 751) sits before 春望 (757), 滿江紅 (岳飛, d. 1142) between 夏日絕句 and 破陣子
  assert.ok(ids.indexOf("bing-che-xing") < ids.indexOf("chunwang"));
  assert.ok(ids.indexOf("xia-ri-jue-ju") < ids.indexOf("man-jiang-hong-nu-fa-chong-guan") && ids.indexOf("man-jiang-hong-nu-fa-chong-guan") < ids.indexOf("pozhenzi-wei-chen-tongfu"));
  assert.deepStrictEqual(Array.from(ids.filter((id) => POETRY.find((p) => p.id === id).level === "s2")).sort(), ["bing-che-xing", "man-jiang-hong-nu-fa-chong-guan"]);
  assert.strictEqual(Array.from(HI.HISTORY_POEM_STORY_LINKS).filter((l) => ids.slice(0, 0).concat(["bing-che-xing", "man-jiang-hong-nu-fa-chong-guan"]).includes(l.poemId)).length, 0);
});



// ---------------------------------------------------------------------------------------------------------------------------
// 階段 10i — 詩詞新增 13 首（9 首 p5、4 首 p6）。level 只是程式內部的篩選標記，不是教育局官方分級。
const POETRY_10I = {
  "jiang-nan": { title: "江南", author: "佚名", dynasty: "漢", level: "p5", form: "樂府民歌", n: 7 },
  "qi-bu-shi": { title: "七步詩", author: "曹植", dynasty: "三國", level: "p5", form: "五言古詩", n: 6 },
  "yong-e": { title: "詠鵝", author: "駱賓王", dynasty: "唐", level: "p5", form: "五言古詩", n: 4 },
  "hui-xiang-ou-shu": { title: "回鄉偶書（其一）", author: "賀知章", dynasty: "唐", level: "p5", form: "七言絕句", n: 4 },
  "jin-lu-yi": { title: "金縷衣", author: "杜秋娘", dynasty: "唐", level: "p5", form: "七言絕句", n: 4 },
  "feng": { title: "蜂", author: "羅隱", dynasty: "唐", level: "p5", form: "七言絕句", n: 4 },
  "xiao-chi": { title: "小池", author: "楊萬里", dynasty: "宋", level: "p5", form: "七言絕句", n: 4 },
  "hua-ji": { title: "畫雞", author: "唐寅", dynasty: "明", level: "p5", form: "七言絕句", n: 4 },
  "yong-xue": { title: "詠雪", author: "鄭燮", dynasty: "清", level: "p5", form: "七言絕句", n: 4 },
  "song-yuan-er-shi-an-xi": { title: "送元二使安西", author: "王維", dynasty: "唐", level: "p6", form: "七言絕句", n: 4 },
  "ke-zhi": { title: "客至", author: "杜甫", dynasty: "唐", level: "p6", form: "七言律詩", n: 8 },
  "shi-hui-yin": { title: "石灰吟", author: "于謙", dynasty: "明", level: "p6", form: "七言絕句", n: 4 },
  "ming-ri-ge": { title: "明日歌", author: "錢福", dynasty: "明", level: "p6", form: "雜言古詩", n: 10 },
};
const POETRY_NEW13 = POETRY.slice(84);
const POETRY_OLD84_SHA256 = "9ad284eff7e5bdec6522e1fc663c30e751de0d5f9dc0394b42342020ef591868";

t("階段 10i: the old 84 poems are untouched (SHA-256 of their JSON, order and level included) and the 13 new ones are appended after them", () => {
  const crypto = require("crypto");
  assert.strictEqual(crypto.createHash("sha256").update(JSON.stringify(POETRY.slice(0, 84))).digest("hex"), POETRY_OLD84_SHA256);
  assert.deepStrictEqual(Array.from(POETRY_NEW13.map((p) => p.id)), Object.keys(POETRY_10I));
});

t("階段 10i: 13 new poems — 9 p5 + 4 p6 with the agreed id / title / author / dynasty / level / form; none is s1 / s2; ids and titles unique in the whole library", () => {
  assert.strictEqual(POETRY_NEW13.length, 13);
  for (const p of POETRY_NEW13) {
    const w = POETRY_10I[p.id];
    assert.ok(w, p.id);
    assert.strictEqual(p.type, "poem");
    for (const k of ["title", "author", "dynasty", "level", "form"]) assert.strictEqual(p[k], w[k], p.id + " " + k);
    assert.strictEqual(p.lines.length, w.n, p.id + " line count");
  }
  assert.strictEqual(POETRY_NEW13.filter((p) => p.level === "p5").length, 9);
  assert.strictEqual(POETRY_NEW13.filter((p) => p.level === "p6").length, 4);
  assert.strictEqual(new Set(POETRY.map((p) => p.id)).size, 97);
  assert.strictEqual(new Set(POETRY.map((p) => p.title)).size, 97);
});

t("階段 10i: lines / pinyin equal length, one pinyin syllable per Chinese character, each pinyin line ends with the same punctuation mark as its line; no 「……」", () => {
  for (const p of POETRY_NEW13) {
    assert.strictEqual(p.pinyin.length, p.lines.length, p.id);
    p.lines.forEach((l, i) => {
      assert.strictEqual(poSyllables(p.pinyin[i]), poHanzi(l), `${p.id} line ${i + 1}: ${l} / ${p.pinyin[i]}`);
      assert.ok(/[，。？！：；]$/.test(l), `${p.id} line ${i + 1} must end with punctuation`);
      assert.strictEqual(l.slice(-1), p.pinyin[i].slice(-1), `${p.id} line ${i + 1}`);
      assert.ok(/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüǹńň]/.test(p.pinyin[i]) || /\b(le|de|me)\b/.test(p.pinyin[i]), `${p.id} line ${i + 1} has no tone mark`);
    });
    assert.ok(!p.lines.some((l) => l.includes("……")), p.id);
  }
});

t("階段 10i: every new poem has all fields (explanation / translation / background / meaningQuiz, meaningQuiz differs from explanation); 3–6 annotations, term occurs in the lines, no two meanings of one poem share a two-character word; NO jyutping", () => {
  const bigrams = (s) => { const r = new Set(); const x = s.replace(PO_PUNC, ""); for (let i = 0; i + 2 <= x.length; i++) r.add(x.slice(i, i + 2)); return r; };
  for (const p of POETRY_NEW13) {
    for (const k of ["explanation", "translation", "background", "meaningQuiz"]) assert.ok(typeof p[k] === "string" && p[k].length >= 10, p.id + " " + k);
    assert.notStrictEqual(p.meaningQuiz, p.explanation, p.id);
    assert.ok(p.annotations.length >= 3 && p.annotations.length <= 6, p.id + " annotations " + p.annotations.length);
    const all = p.lines.join("");
    p.annotations.forEach((a) => {
      assert.ok(all.includes(a.term), `${p.id}: term ${a.term} not in lines`);
      assert.ok(a.meaning && a.meaning.length >= 2, `${p.id} ${a.term}`);
      assert.ok(!("jyutping" in a), `${p.id} ${a.term}: no jyutping may be added without a verified reading`);
    });
    assert.strictEqual(new Set(p.annotations.map((a) => a.term)).size, p.annotations.length, p.id);
    for (let i = 0; i < p.annotations.length; i++) for (let j = i + 1; j < p.annotations.length; j++) {
      const A = bigrams(p.annotations[i].meaning);
      for (const g of bigrams(p.annotations[j].meaning)) assert.ok(!A.has(g), `${p.id}: meanings of ${p.annotations[i].term} and ${p.annotations[j].term} share "${g}"`);
    }
  }
  assert.ok(!JSON.stringify(POETRY_NEW13).includes("jyutping"));
});

t("階段 10i: 書面語 — no colloquial Cantonese, 「同」 only in ordinary compounds, no 「中三」 and no claim of a level / 教育局 grading anywhere in the explanatory text", () => {
  const colloquial = /呢個|咩|嘅|咗|唔|喺|哋|嘢|啲|佢|冇|乜|嚟|點解|邊個|而家|即刻|嗰|咁|好似/;
  for (const p of POETRY_NEW13) {
    const own = [p.explanation, p.translation, p.background, p.meaningQuiz, ...p.annotations.map((a) => a.meaning)].join("|");
    assert.ok(!colloquial.test(own), p.id + ": " + (own.match(colloquial) || [])[0]);
    const tongs = own.replace(/同(學|時|情|等|樣|一|類|鄉|窗|意|是)|同「|相同|共同|不同|如同|一視同仁/g, "");
    assert.ok(!tongs.includes("同"), p.id + ": 同 used outside an ordinary compound");
    assert.ok(!/中二|中三|小五|小六|中一|教育局|指定|屬於/.test(own), p.id + ": the text must not claim a level / 教育局 grading");
  }
  assert.ok(!JSON.stringify(POETRY).includes("中三"));
});

t("階段 10i: the settled wording (the 教育局 printed wording as far as it could be seen; variants are recorded in the 背景, not used in the lines)", () => {
  const get = (id) => POETRY.find((p) => p.id === id);
  const L = (id) => get(id).lines.join("");
  assert.strictEqual(L("jiang-nan"), "江南可採蓮，蓮葉何田田。魚戲蓮葉間。魚戲蓮葉東，魚戲蓮葉西，魚戲蓮葉南，魚戲蓮葉北。");
  assert.strictEqual(L("qi-bu-shi"), "煮豆持作羹，漉豉以為汁。萁在釜下燃，豆在釜中泣。本是同根生，相煎何太急？"); // 六句版本，不是四句的「煮豆燃豆萁」
  assert.ok(!L("qi-bu-shi").includes("燃豆萁"));
  assert.strictEqual(L("yong-e"), "鵝鵝鵝，曲項向天歌。白毛浮綠水，紅掌撥清波。");
  assert.strictEqual(L("hui-xiang-ou-shu"), "少小離家老大回，鄉音無改鬢毛衰。兒童相見不相識，笑問客從何處來？"); // 鬢毛衰（非「摧」）
  assert.strictEqual(L("jin-lu-yi"), "勸君莫惜金縷衣，勸君惜取少年時！花開堪折直須折，莫待無花空折枝。");
  assert.strictEqual(L("feng"), "不論平地與山尖，無限風光盡被占。採得百花成蜜後，為誰辛苦為誰甜！");
  assert.strictEqual(L("xiao-chi"), "泉眼無聲惜細流，樹陰照水愛晴柔。小荷才露尖尖角，早有蜻蜓立上頭。");
  assert.strictEqual(L("hua-ji"), "頭上紅冠不用裁，滿身雪白走將來。平生不敢輕言語，一叫千門萬戶開。");
  assert.strictEqual(L("yong-xue"), "一片兩片三四片，五六七八九十片。千片萬片無數片，飛入梅花都不見。"); // 梅花（不是「蘆花」）
  assert.ok(get("yong-xue").background.includes("蘆花"));
  assert.strictEqual(L("song-yuan-er-shi-an-xi"), "渭城朝雨裛輕塵，客舍青青柳色新。勸君更盡一杯酒，西出陽關無故人。"); // 裛（不是「浥」）
  assert.strictEqual(L("ke-zhi"), "舍南舍北皆春水，但見群鷗日日來。花徑不曾緣客掃，蓬門今始為君開。盤飧市遠無兼味，樽酒家貧只舊醅。肯與鄰翁相對飲，隔籬呼取盡餘杯。");
  assert.strictEqual(L("shi-hui-yin"), "千錘萬擊出深山，烈火焚燒若等閑。粉骨碎身全不怕，要留清白在人間。"); // 擊 / 閑 / 全
  assert.strictEqual(L("ming-ri-ge"), "明日復明日，明日何其多！我生待明日，萬事成蹉跎。世人苦被明日累，春去秋來老將至。朝看水東流，暮看日西墜。百年明日能幾何？請君聽我明日歌。"); // 苦被（不是「若被」）
  assert.ok(get("ming-ri-ge").background.includes("世人若被明日累"));
  assert.ok(get("qi-bu-shi").background.includes("四句"));
  assert.ok(get("shi-hui-yin").background.includes("千錘萬鑿"));
});

t("階段 10i 審核後修正: 明日歌 background 不含「履園叢話」（核對不到出處），石灰吟 background 補「渾不怕」異文且詩句不變", () => {
  const get = (id) => POETRY.find((p) => p.id === id);
  const mrg = get("ming-ri-ge").background, shy = get("shi-hui-yin").background;
  assert.ok(!mrg.includes("履園叢話") && !mrg.includes("錢泳") && !mrg.includes("最妙"));
  assert.ok(mrg.includes("不要拖延。第五句另有版本作「世人若被明日累」") && !/\s/.test(mrg));
  assert.ok(shy.includes("第一句另有作「千錘萬鑿」的版本，第三句另有作「渾不怕」的版本；這首詩寫於何時"));
  assert.ok(shy.includes("渾不怕"));
  assert.ok(get("shi-hui-yin").lines.join("").includes("粉骨碎身全不怕"));
});

t("階段 10i: pinyin of the polyphones / tone changes (豉 chǐ, 衰 cuī, 裛 yì, 累 lěi, 一 sandhi, 不 sandhi, 朝 zhāo, 將 jiāng, 樽 zūn)", () => {
  const py = (id) => POETRY.find((p) => p.id === id).pinyin.join(" ");
  assert.ok(py("qi-bu-shi").includes("lù chǐ yǐ wéi zhī"));
  assert.ok(py("hui-xiang-ou-shu").includes("bìn máo cuī") && py("hui-xiang-ou-shu").includes("Shào xiǎo"));
  assert.ok(py("song-yuan-er-shi-an-xi").includes("zhāo yǔ yì qīng chén") && py("song-yuan-er-shi-an-xi").includes("yì bēi jiǔ"));
  assert.ok(py("ming-ri-ge").includes("míng rì lěi") && py("ming-ri-ge").includes("lǎo jiāng zhì") && py("ming-ri-ge").includes("zhāo kàn"));
  assert.ok(py("yong-xue").includes("Yí piàn") && py("yong-xue").includes("bú jiàn"));
  assert.ok(py("hua-ji").includes("zǒu jiāng lái") && py("hua-ji").includes("yí jiào"));
  assert.ok(py("ke-zhi").includes("zūn jiǔ") && py("ke-zhi").includes("pán sūn") && py("ke-zhi").includes("jiù pēi"));
  assert.ok(py("shi-hui-yin").includes("quán bú pà"));
  assert.ok(py("yong-e").startsWith("É é é"));
});

t("階段 10i: 作者 / 朝代 data — 佚名 only for 江南 (never asked an 作者題 / 朝代題), every other new poem has a named author; the old 84 level counts are unchanged and the new level counts are 20 / 34 / 33 / 10", () => {
  assert.deepStrictEqual(Array.from(POETRY_NEW13.filter((p) => p.author === "佚名").map((p) => p.id)), ["jiang-nan"]);
  const n = {};
  POETRY.forEach((p) => { n[p.level] = (n[p.level] || 0) + 1; });
  assert.deepStrictEqual({ p5: n.p5, p6: n.p6, s1: n.s1, s2: n.s2 }, { p5: 20, p6: 34, s1: 33, s2: 10 });
  const old = POETRY.slice(0, 84);
  const c = {};
  old.forEach((p) => { c[p.level] = (c[p.level] || 0) + 1; });
  assert.deepStrictEqual({ p5: c.p5, p6: c.p6, s1: c.s1, s2: c.s2 }, { p5: 11, p6: 30, s1: 33, s2: 10 });
});

t("階段 10i: 戰爭詩詞 list of 歷史故事 is unchanged (12 poems) and holds none of the 13 new poems", () => {
  const H = loadContent("historyContent.jsx");
  const ids = Array.from(H.HISTORY_WAR_POEM_IDS);
  assert.strictEqual(ids.length, 12);
  for (const id of Object.keys(POETRY_10I)) assert.ok(!ids.includes(id), id);
  for (const l of H.HISTORY_POEM_STORY_LINKS) assert.ok(!(l.poemId in POETRY_10I), l.poemId);
});

t.done();
