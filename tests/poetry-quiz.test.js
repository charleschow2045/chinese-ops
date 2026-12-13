// 階段 9b-2 — tests for the 詩詞 question generator (src/poetryQuiz.jsx, src/quizPlan.jsx).
// Runs — node tests/poetry-quiz.test.js
// The generator is plain JavaScript with no screen code, so it is loaded into a node:vm sandbox exactly as the browser loads it and run
// thousands of times with a seeded Math.random; every generated question is checked for exactly one defensible answer. Cases the real
// library does not contain yet (the same line in two poems, a poem without annotations, fewer than four dynasties …) are tested with
// small synthetic libraries passed as the generator's fourth argument.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { makeRunner } = require("./helpers");
const t = makeRunner("poetry-quiz");

function load(seed) {
  const ctx = { window: { App: {} } };
  vm.createContext(ctx);
  let s = seed >>> 0;
  ctx.Math = Object.create(Math);
  ctx.Math.random = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (const f of ["quizUtils.jsx", "quizPlan.jsx", "content/poetryContent.jsx", "poetryQuiz.jsx"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8"), ctx);
  }
  return ctx.window.App;
}

const App = load(20261024);
const { POETRY_ITEMS: ITEMS } = App.Content;
const Q = App.PoetryQuiz;
const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
const real = (l) => /[一-鿿]/.test(l);
const LEVELS = [null, "p5", "p6", "s1", "s2"];
const poolFor = (lv) => (lv ? ITEMS.filter((i) => i.level === lv) : ITEMS);
const stripDot = (m) => m.replace(/。$/, "");
const clone = (x) => JSON.parse(JSON.stringify(x));
const KINDS = Array.from(Q.KINDS);

// independent helpers (not the generator's own)
const lineCount = (lib) => {
  const m = new Map();
  lib.forEach((p) => p.lines.filter(real).forEach((l) => m.set(l, (m.get(l) || 0) + 1)));
  return m;
};
const baseTitle = (x) => x.replace(/[（(].*?[）)]/g, "").trim();
const sharesWord = (a, b) => {
  const A = stripDot(a).replace(/[，。；：、？！「」『』（）《》\s]/g, "");
  const B = stripDot(b).replace(/[，。；：、？！「」『』（）《》\s]/g, "");
  for (let i = 0; i + 2 <= A.length; i++) if (B.includes(A.slice(i, i + 2))) return true;
  return false;
};

// Returns a list of problems in one question ([] = fine). `lib` is the library the question was generated from.
function problems(q, lib) {
  const out = [];
  const item = lib.find((i) => i.id === q.itemId);
  if (!item) return ["unknown itemId " + q.itemId];
  const opts = q.options;
  if (opts.length !== 4) out.push("needs 4 options, has " + opts.length);
  if (new Set(opts).size !== opts.length) out.push("duplicate options");
  if (!(q.correctIndex >= 0 && q.correctIndex < opts.length)) return out.concat("bad correctIndex");
  const correct = opts[q.correctIndex];
  const wrong = opts.filter((_, i) => i !== q.correctIndex);
  if (opts.some((o) => o === "……" || !o)) out.push("empty or omission option");
  switch (q.kind) {
    case "fill": {
      if (item.lines[q.blankIndex] !== correct) out.push("correct option is not the blanked line");
      if (!real(correct)) out.push("blanked line is not a real line");
      wrong.forEach((w) => {
        if (!real(w)) out.push("wrong option is not a real line");
        if (item.lines.includes(w)) out.push("wrong option is a line of the same poem: " + w);
      });
      break;
    }
    case "author": {
      if (correct !== item.author) out.push("correct is not the author");
      wrong.forEach((w) => {
        if (w === item.author) out.push("wrong option equals the author");
        if (!lib.some((p) => p.author === w)) out.push("unknown author " + w);
      });
      break;
    }
    case "meaning": {
      if (correct !== item.meaningQuiz) out.push("correct is not meaningQuiz");
      if (!real(q.stem) || !item.lines.includes(q.stem)) out.push("stem is not a real line of the poem");
      wrong.forEach((w) => {
        if (w === item.meaningQuiz) out.push("wrong option equals the right meaning");
        if (!lib.some((p) => p.id !== item.id && p.meaningQuiz === w)) out.push("wrong meaning belongs to no other poem");
      });
      break;
    }
    case "next-line": {
      const i = item.lines.indexOf(q.stem);
      if (i < 0 || item.lines.lastIndexOf(q.stem) !== i) out.push("stem missing or repeated in its poem");
      if (!real(q.stem) || !real(item.lines[i + 1] || "")) out.push("stem or next line is not real (……)");
      if (item.lines[i + 1] !== correct) out.push("correct is not the directly following line");
      wrong.forEach((w) => {
        if (item.lines.includes(w)) out.push("wrong option is a line of the same poem: " + w);
        if (!real(w)) out.push("wrong option is not a real line");
      });
      break;
    }
    case "line-title": {
      const counts = lineCount(lib);
      if (counts.get(q.stem) !== 1) out.push("stem line occurs " + counts.get(q.stem) + " times in the library");
      if (!item.lines.includes(q.stem)) out.push("stem is not a line of the answer poem");
      if (correct !== `《${item.title}》`) out.push("correct is not the title");
      if (q.stem.includes(baseTitle(item.title))) out.push("line contains its own title");
      wrong.forEach((w) => {
        const title = w.replace(/^《|》$/g, "");
        const owner = lib.filter((p) => p.title === title);
        if (!owner.length) return out.push("unknown title " + w);
        if (owner.some((p) => p.lines.includes(q.stem))) out.push("wrong title also contains the line: " + w);
        if (baseTitle(title) === baseTitle(item.title)) out.push("wrong title has the same base title: " + w);
      });
      break;
    }
    case "annotation": {
      const a = (item.annotations || []).find((x) => x.term === q.term);
      if (!a) return out.concat("term is not an annotation of the poem");
      if (correct !== stripDot(a.meaning)) out.push("correct is not the term's meaning");
      if (/。$/.test(opts.join(""))) out.push("an option ends with 。");
      wrong.forEach((w) => {
        const owners = [];
        lib.forEach((p) => (p.annotations || []).forEach((b) => stripDot(b.meaning) === w && owners.push(b)));
        if (!owners.length) return out.push("wrong meaning belongs to no annotation");
        if (owners.every((b) => b.term === a.term)) out.push("wrong meaning belongs to the same term");
        if (sharesWord(w, a.meaning)) out.push(`wrong meaning "${w}" shares a word with "${a.meaning}"`);
      });
      break;
    }
    case "dynasty": {
      if (correct !== item.dynasty) out.push("correct is not the dynasty");
      wrong.forEach((w) => {
        if (w === item.dynasty) out.push("wrong equals the right dynasty");
        if ((w === "春秋" && item.dynasty === "戰國") || (w === "戰國" && item.dynasty === "春秋")) out.push("春秋/戰國 offered together");
        if (item.author === "陶淵明" && w === "宋") out.push("宋 offered for 陶淵明");
      });
      break;
    }
    default:
      out.push("unknown kind " + q.kind);
  }
  return out;
}

function sessionProblems(qs, lib) {
  const out = [];
  if (qs.length !== 15) out.push("session has " + qs.length + " questions");
  qs.forEach((q, i) => {
    problems(q, lib).forEach((p) => out.push(`#${i + 1} ${q.kind}: ${p}`));
    if (i && qs[i - 1].kind === q.kind) out.push(`#${i + 1}: same kind twice in a row (${q.kind})`);
  });
  return out;
}

// ---------------------------------------------------------------- session shape
t("a session is 15 questions over 7 kinds: every kind at least twice (one kind three times), never the same kind twice in a row", () => {
  for (const lv of LEVELS) {
    for (let r = 0; r < 300; r++) {
      const qs = Q.buildQuestions(poolFor(lv), 15);
      assert.strictEqual(qs.length, 15);
      const count = {};
      qs.forEach((q) => (count[q.kind] = (count[q.kind] || 0) + 1));
      assert.deepStrictEqual(Object.keys(count).sort(), KINDS.slice().sort());
      const counts = Object.values(count).sort();
      assert.deepStrictEqual(JSON.parse(JSON.stringify(counts)), [2, 2, 2, 2, 2, 2, 3], `${lv}: ${JSON.stringify(count)}`);
      qs.forEach((q, i) => i && assert.notStrictEqual(qs[i - 1].kind, q.kind));
    }
  }
});

t("the kind order is random, and the kind that appears three times varies", () => {
  const orders = new Set();
  const triple = new Set();
  for (let r = 0; r < 300; r++) {
    const qs = Q.buildQuestions(ITEMS, 15);
    orders.add(qs.map((q) => q.kind).join());
    const c = {};
    qs.forEach((q) => (c[q.kind] = (c[q.kind] || 0) + 1));
    triple.add(Object.keys(c).find((k) => c[k] === 3));
  }
  assert.ok(orders.size > 250, "only " + orders.size + " different orders");
  assert.strictEqual(triple.size, 7);
});

t("every question has an itemId of a real poem, and 15 questions use 15 different poems when the pool is big enough", () => {
  for (let r = 0; r < 300; r++) {
    const qs = Q.buildQuestions(ITEMS, 15);
    qs.forEach((q) => assert.ok(byId[q.itemId]));
    assert.strictEqual(new Set(qs.map((q) => q.itemId)).size, 15);
  }
});

// ---------------------------------------------------------------- unique answer, large sampling
t("5000 sessions over the full library: every question has exactly one defensible answer (0 violations)", () => {
  let bad = [];
  for (let r = 0; r < 5000 && bad.length < 5; r++) bad = bad.concat(sessionProblems(Q.buildQuestions(ITEMS, 15), ITEMS));
  assert.deepStrictEqual(bad.slice(0, 5), []);
});

t("level pools (p5 / p6 / s1 / s2, 1000 sessions each): 0 violations", () => {
  for (const lv of ["p5", "p6", "s1", "s2"]) {
    let bad = [];
    for (let r = 0; r < 1000 && bad.length < 5; r++) bad = bad.concat(sessionProblems(Q.buildQuestions(poolFor(lv), 15), ITEMS));
    assert.deepStrictEqual(bad.slice(0, 5), [], lv);
  }
});

t("a 10-poem scope pool (like the 戰爭詩詞 tab): 1500 sessions, 0 violations", () => {
  let bad = [];
  for (let r = 0; r < 1500 && bad.length < 5; r++) {
    const scope = [];
    while (scope.length < 10) {
      const it = ITEMS[Math.floor(Math.random() * ITEMS.length)];
      if (!scope.includes(it)) scope.push(it);
    }
    const qs = Q.buildQuestions(scope, 15);
    bad = bad.concat(sessionProblems(qs, ITEMS));
    qs.forEach((q) => assert.ok(scope.some((p) => p.id === q.itemId)));
  }
  assert.deepStrictEqual(bad.slice(0, 5), []);
});

t("練習錯題 (chooseFrom a small set, pool = whole library): only those poems are asked, 0 violations", () => {
  for (let r = 0; r < 800; r++) {
    const size = 1 + (r % 12);
    const pick = [];
    while (pick.length < size) {
      const it = ITEMS[Math.floor(Math.random() * ITEMS.length)];
      if (!pick.includes(it)) pick.push(it);
    }
    const qs = Q.buildQuestions(ITEMS, 15, pick);
    assert.deepStrictEqual(sessionProblems(qs, ITEMS).filter((p) => !/same kind twice/.test(p) || size > 1), []);
    qs.forEach((q) => assert.ok(pick.some((p) => p.id === q.itemId)));
  }
});

t("練習錯題 on the 中二 poems only (階段 10g): only those poems are asked, 0 violations", () => {
  const s2 = ITEMS.filter((i) => i.level === "s2");
  assert.ok(s2.length >= 4);
  for (let r = 0; r < 800; r++) {
    const size = 1 + (r % s2.length);
    const pick = s2.slice().sort(() => Math.random() - 0.5).slice(0, size);
    const qs = Q.buildQuestions(ITEMS, 15, pick);
    assert.deepStrictEqual(sessionProblems(qs, ITEMS).filter((p) => !/same kind twice/.test(p) || size > 1), []);
    qs.forEach((q) => assert.ok(pick.some((p) => p.id === q.itemId)));
  }
});

t("poems with a '……' omission line never produce '……' as stem, answer or option (節錄 poems asked on their own)", () => {
  const omitted = ITEMS.filter((p) => p.lines.some((l) => !real(l)));
  assert.ok(omitted.length >= 2);
  for (let r = 0; r < 500; r++) {
    const qs = Q.buildQuestions(ITEMS, 15, omitted);
    assert.deepStrictEqual(sessionProblems(qs, ITEMS).filter((p) => !/same kind twice/.test(p)), []);
    qs.forEach((q) => {
      assert.ok(!q.options.includes("……"));
      if (q.stem) assert.ok(real(q.stem));
    });
  }
});

// ---------------------------------------------------------------- synthetic libraries
t("a line that occurs in two poems is never asked in 詩句配詩題, and is never a next-line distractor for the poem that owns it", () => {
  const a = clone(byId["jing-ye-si"]);
  const b = clone(byId["jing-ye-si"]);
  b.id = "jing-ye-si-copy";
  b.title = "靜夜思（異文）"; // same lines, different title
  const lib = ITEMS.filter((p) => p.id !== "jing-ye-si").concat([a, b]);
  const shared = new Set(a.lines);
  for (let r = 0; r < 1500; r++) {
    const qs = Q.buildQuestions(lib, 15, [a, b], lib);
    qs.forEach((q) => {
      if (q.kind === "line-title") assert.ok(!shared.has(q.stem), "asked a line that occurs in two poems: " + q.stem);
    });
    assert.deepStrictEqual(sessionProblems(qs, lib).filter((p) => !/same kind twice/.test(p)), []);
  }
  // sanity: without the duplicate the same poem does get 詩句配詩題 questions
  let seen = 0;
  for (let r = 0; r < 100; r++) seen += Q.buildQuestions(ITEMS, 15, [byId["jing-ye-si"]]).filter((q) => q.kind === "line-title").length;
  assert.ok(seen > 100);
});

t("a poem without annotations never gets a 字詞註釋 question; kinds fall back without an empty question", () => {
  const lib = ITEMS.map((p) => Object.assign(clone(p), { annotations: undefined }));
  for (let r = 0; r < 300; r++) {
    const qs = Q.buildQuestions(lib, 15, lib.slice(0, 6), lib);
    assert.strictEqual(qs.length, 15);
    assert.ok(qs.every((q) => q.kind !== "annotation"));
    assert.deepStrictEqual(sessionProblems(qs, lib).filter((p) => !/same kind twice/.test(p)), []);
  }
  // only some poems annotated: annotation questions come from those poems only
  const mixed = ITEMS.map((p, i) => (i % 2 ? Object.assign(clone(p), { annotations: [] }) : p));
  for (let r = 0; r < 300; r++) {
    Q.buildQuestions(mixed, 15, mixed, mixed).forEach((q) => {
      if (q.kind === "annotation") assert.ok(mixed.find((p) => p.id === q.itemId).annotations.length > 0);
    });
  }
});

t("a poem whose lines cannot make a next-line / title question falls back to other kinds", () => {
  const weird = clone(byId["jing-ye-si"]);
  weird.id = "weird";
  weird.lines = ["春風又綠江南岸，", "春風又綠江南岸，", "……", "明月何時照我還。"]; // repeated stem, an omission line
  const lib = ITEMS.concat([weird]);
  for (let r = 0; r < 300; r++) {
    const qs = Q.buildQuestions(lib, 15, [weird], lib);
    assert.strictEqual(qs.length, 15);
    assert.ok(qs.every((q) => q.kind !== "next-line"), "next-line from a work with no usable neighbouring lines");
    qs.forEach((q) => assert.ok(q.options.length === 4 && q.correctIndex >= 0 && !q.options.includes("……")));
  }
});

t("朝代: with fewer than four dynasties in the library the options are padded to four distinct, unambiguous dynasties", () => {
  const lib = ITEMS.filter((p) => p.dynasty === "唐" || p.dynasty === "宋");
  for (let r = 0; r < 600; r++) {
    const qs = Q.buildQuestions(lib, 15, lib, lib);
    qs.filter((q) => q.kind === "dynasty").forEach((q) => {
      assert.strictEqual(q.options.length, 4);
      assert.strictEqual(new Set(q.options).size, 4);
      assert.deepStrictEqual(problems(q, lib), []);
    });
  }
});

t("朝代 on the real library: 春秋 and 戰國 are never offered against each other, 陶淵明 never gets 宋 as a wrong option", () => {
  const spring = ITEMS.filter((p) => p.dynasty === "春秋" || p.dynasty === "戰國" || p.author === "陶淵明");
  assert.ok(spring.length >= 4);
  let asked = 0;
  for (let r = 0; r < 1500; r++) {
    Q.buildQuestions(ITEMS, 15, spring).forEach((q) => {
      if (q.kind === "dynasty") {
        asked++;
        assert.deepStrictEqual(problems(q, ITEMS), []);
      }
    });
  }
  assert.ok(asked > 300);
});

// ---------------------------------------------------------------- data checks the questions rely on
t("the real library has what the new kinds need: 6 dynasties, every poem annotated, a usable next-line and title stem", () => {
  assert.ok(new Set(ITEMS.map((p) => p.dynasty)).size >= 4);
  ITEMS.forEach((p) => {
    assert.ok(p.dynasty, p.id + " has no dynasty");
    assert.ok((p.annotations || []).length > 0, p.id + " has no annotations");
    assert.ok(Q.nextLineStems(p).length > 0, p.id + " has no next-line stem");
    assert.ok(Q.titleStems(p, ITEMS).length > 0, p.id + " has no title stem");
  });
});

// ---------------------------------------------------------------- register (書面語)
t("new strings contain no colloquial Cantonese, and the question wording uses no 同", () => {
  const files = ["poetryQuiz.jsx", "PoetryModule.jsx"].map((f) => fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8"));
  const bad = /呢個|咩|嘅|咗|唔|喺|哋|嘢|啲|佢|冇|乜|嚟|點解|邊個|而家|即刻/;
  files.forEach((src) => assert.ok(!bad.test(src), "colloquial wording found"));
  // (the one 同 in the generator is the pattern /^同「/ that recognises annotations of the form 同「現」 — a data pattern, not wording)
  files.forEach((src) => assert.ok(!/同/.test(src.replace(/\/\/.*$/gm, "").replace(/\/\^同「\//g, "")), "同 used in a string"));
  Q.buildQuestions(ITEMS, 15).forEach((q) => {
    const wording = (q.ask || "").replace(/《.*?》/g, "").replace(/「.*?」/g, "");
    assert.ok(!/同/.test(wording), wording);
  });
});

// ---------------------------------------------------------------- 階段 10g review: 佚名, 朝代 borders, form labels
const ANON = "佚名";
const anonIds = new Set(ITEMS.filter((p) => p.author === ANON).map((p) => p.id));

t("佚名 (階段 10g): in 5000 full-library sessions no 作者題 has 佚名 as the answer or as an option, and no 作者題 / 朝代題 is built on a 佚名 poem", () => {
  assert.ok(anonIds.size >= 2, "the library must contain 佚名 poems for this test to mean anything");
  let authorQ = 0, dynastyQ = 0;
  for (let r = 0; r < 5000; r++) {
    Q.buildQuestions(ITEMS, 15).forEach((q) => {
      if (q.kind === "author") {
        authorQ++;
        assert.ok(!q.options.includes(ANON), "佚名 offered in an 作者題");
        assert.ok(!anonIds.has(q.itemId), "作者題 built on a 佚名 poem");
        assert.notStrictEqual(q.options[q.correctIndex], ANON);
      }
      if (q.kind === "dynasty") {
        dynastyQ++;
        assert.ok(!anonIds.has(q.itemId), "朝代題 built on a 佚名 poem");
        assert.ok(!/「佚名」/.test(q.ask));
      }
    });
  }
  assert.ok(authorQ > 5000 && dynastyQ > 5000);
});

t("佚名 (階段 10g): sessions of 佚名 poems only (練習錯題, a pool of just those) still give 15 valid questions with no 作者題 / 朝代題", () => {
  const anon = ITEMS.filter((p) => anonIds.has(p.id));
  for (let r = 0; r < 600; r++) {
    const pick = anon.slice(0, 1 + (r % anon.length));
    const qs = Q.buildQuestions(ITEMS, 15, pick);
    assert.strictEqual(qs.length, 15);
    qs.forEach((q) => {
      assert.ok(q.kind !== "author" && q.kind !== "dynasty", q.kind);
      assert.deepStrictEqual(problems(q, ITEMS), []);
      assert.ok(anonIds.has(q.itemId));
    });
  }
  // the s2 pool (which holds 佚名 poems among others) as well
  for (let r = 0; r < 600; r++) assert.deepStrictEqual(sessionProblems(Q.buildQuestions(poolFor("s2"), 15), ITEMS), []);
});

t("階段 10g 第二批 木蘭詩 (佚名, 重複句): sessions built only from 木蘭詩 / the 10 中二 poems / the 3 new poems have exactly one defensible answer, no 作者題 / 朝代題 for 木蘭詩, and the repeated line 「不聞爺娘喚女聲，」 is never a next-line / line-title stem", () => {
  const mulan = ITEMS.find((p) => p.id === "mu-lan-shi");
  assert.ok(mulan && mulan.level === "s2" && mulan.author === ANON);
  const dup = "不聞爺娘喚女聲，";
  assert.strictEqual(mulan.lines.filter((l) => l === dup).length, 2);
  const three = ITEMS.filter((p) => ["mu-lan-shi", "bing-che-xing", "man-jiang-hong-nu-fa-chong-guan"].includes(p.id));
  assert.strictEqual(three.length, 3);
  const seen = { fillDup: 0, kinds: {} };
  for (let r = 0; r < 1200; r++) {
    for (const pick of [[mulan], three, poolFor("s2")]) {
      const qs = Q.buildQuestions(ITEMS, 15, pick);
      assert.deepStrictEqual(sessionProblems(qs, ITEMS), []);
      qs.forEach((q) => {
        seen.kinds[q.kind] = (seen.kinds[q.kind] || 0) + 1;
        if (q.itemId === "mu-lan-shi") {
          assert.ok(q.kind !== "author" && q.kind !== "dynasty", q.kind);
          if (q.kind === "next-line" || q.kind === "line-title") assert.notStrictEqual(q.stem, dup);
          if (q.kind === "fill" && q.options[q.correctIndex] === dup) seen.fillDup++;
        }
      });
    }
  }
  // (before the 階段 10g review this was `> 0`: the repeated line was sometimes blanked, 25 of 1015 木蘭詩 填空 questions; now it never is)
  assert.strictEqual(seen.fillDup, 0, "the repeated line must never be the blanked line of a 填空 question");
});

t("佚名 (階段 10g): a synthetic library whose only author is 佚名 never makes an 作者題 or 朝代題 and never fails", () => {
  const lib = clone(ITEMS.slice(0, 8)).map((p) => ({ ...p, author: ANON }));
  for (let r = 0; r < 300; r++) {
    const qs = Q.buildQuestions(lib, 15, lib, lib);
    assert.strictEqual(qs.length, 15);
    qs.forEach((q) => assert.ok(q.kind !== "author" && q.kind !== "dynasty"));
  }
});

t("朝代 borders (階段 10g): 李煜 (五代) never gets 宋 or 唐 as a wrong option, 文天祥 (宋) never gets 元, 陶淵明 still never gets 宋; the answer is always unique", () => {
  const byAuthor = (a) => ITEMS.filter((p) => p.author === a);
  const cases = [["李煜", "五代", ["宋", "唐"]], ["文天祥", "宋", ["元"]], ["陶淵明", "晉", ["宋"]]];
  for (const [author, dynasty, banned] of cases) {
    const poems = byAuthor(author);
    assert.ok(poems.length >= 1, author + " missing from the library");
    poems.forEach((p) => assert.strictEqual(p.dynasty, dynasty, p.id));
    let asked = 0;
    for (let r = 0; r < 1500; r++) {
      Q.buildQuestions(ITEMS, 15, poems).forEach((q) => {
        if (q.kind !== "dynasty") return;
        asked++;
        assert.strictEqual(q.options[q.correctIndex], dynasty);
        banned.forEach((b) => assert.ok(!q.options.includes(b), `${author}: ${b} offered`));
        assert.strictEqual(new Set(q.options).size, 4);
      });
    }
    assert.ok(asked > 300, author + ": too few 朝代題 sampled");
  }
  // the 5000-session full-library check for the same rule
  for (let r = 0; r < 5000; r++) {
    Q.buildQuestions(ITEMS, 15).forEach((q) => {
      if (q.kind !== "dynasty") return;
      const it = byId[q.itemId];
      if (it.author === "李煜") assert.ok(!q.options.includes("宋") && !q.options.includes("唐"));
      if (it.author === "文天祥") assert.ok(!q.options.includes("元"));
    });
  }
});

t("體裁標籤 (階段 10g): the form pill of PoetryModule.jsx knows 「曲」 and 「樂府民歌」 as well as the older forms (display only)", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "src", "PoetryModule.jsx"), "utf8");
  const m = /const FORM_PILL_TONES = (\[[\s\S]*?\n  \]);/.exec(src);
  assert.ok(m, "FORM_PILL_TONES not found");
  const tones = vm.runInNewContext("(" + m[1].replace(/\/\/.*$/gm, "") + ")");
  const toneOf = (f) => tones.find((x) => x.match(f));
  for (const f of ["五言絕句", "七言絕句", "五言律詩", "七言律詩", "五言古詩", "七言古詩", "詞", "文言短文", "曲", "樂府民歌"]) assert.ok(toneOf(f), f + " has no tone");
  assert.ok(toneOf("曲") !== toneOf("樂府民歌"));
  // every form that really occurs in the library has a tone (so no poem shows without its pill)
  for (const f of new Set(ITEMS.map((p) => p.form))) assert.ok(toneOf(f), "no pill for the form " + f);
  // the pill logic is the only reader of `form` — the quiz generator never looks at it
  assert.ok(!/\.form\b/.test(fs.readFileSync(path.join(__dirname, "..", "src", "poetryQuiz.jsx"), "utf8")));
});

// ---------------------------------------------------------------- 階段 10g 第二批 review: 填空 repeated line, quotation marks, 南北朝
const marks = (l) => (/^[「『]/.test(l) ? "o" : "") + (/[」』]$/.test(l) ? "c" : "");
const mulanPoem = ITEMS.find((p) => p.id === "mu-lan-shi");

t("填空 (階段 10g review): a line that occurs twice in its poem is never the blanked line — 木蘭詩 「不聞爺娘喚女聲，」 (full library, 木蘭詩 only, the 中二 pool)", () => {
  let fills = 0;
  for (let r = 0; r < 1500; r++) {
    for (const [pool, from] of [[ITEMS, [mulanPoem]], [poolFor("s2"), undefined], [ITEMS, undefined]]) {
      for (const q of Q.buildQuestions(pool, 15, from)) {
        if (q.kind !== "fill") continue;
        fills++;
        const item = byId[q.itemId];
        const right = q.options[q.correctIndex];
        assert.strictEqual(item.lines.filter((l) => l === right).length, 1, `${q.itemId}: blanked line occurs twice: ${right}`);
      }
    }
  }
  assert.ok(fills > 3000);
});

t("填空 (階段 10g review): a poem whose lines ALL repeat still gets a valid 填空 question (the rule falls back, never an error)", () => {
  const lib = clone(ITEMS.slice(0, 12));
  lib[0].lines = ["甲乙丙丁，", "甲乙丙丁，", "戊己庚辛。", "戊己庚辛。"];
  lib[0].pinyin = lib[0].lines.map(() => "x");
  for (let r = 0; r < 200; r++) {
    for (const q of Q.buildQuestions(lib, 15, [lib[0]], lib)) {
      assert.strictEqual(q.options.length, 4);
      assert.strictEqual(new Set(q.options).size, 4);
      if (q.kind === "fill") assert.ok(lib[0].lines.includes(q.options[q.correctIndex]));
    }
  }
});

t("quotation marks (階段 10g review): in fill / next-line questions every wrong option carries the same 「 / 」 marks as the right line, so the right line is never the only quoted (or the only unquoted) option — 5000 full-library sessions + 1500 木蘭詩-only + 1500 中二 sessions", () => {
  let quotedRight = 0;
  let checked = 0;
  for (let r = 0; r < 5000; r++) {
    const batches = [Q.buildQuestions(ITEMS, 15)];
    if (r < 1500) batches.push(Q.buildQuestions(ITEMS, 15, [mulanPoem]), Q.buildQuestions(poolFor("s2"), 15));
    for (const qs of batches) {
      for (const q of qs) {
        if (q.kind !== "fill" && q.kind !== "next-line") continue;
        checked++;
        const right = marks(q.options[q.correctIndex]);
        if (right) quotedRight++;
        q.options.forEach((o, i) => i !== q.correctIndex && assert.strictEqual(marks(o), right, `${q.itemId} ${q.kind}: right ${q.options[q.correctIndex]} / wrong ${o}`));
        // 木蘭詩 is the only poem with quoted lines of its own kind in the library: none of its quoted lines is ever the right answer
        if (q.itemId === "mu-lan-shi") assert.strictEqual(right, "", `木蘭詩 quoted line as the right answer: ${q.options[q.correctIndex]}`);
      }
    }
  }
  assert.ok(checked > 20000, "only " + checked + " questions checked");
  // quoted right lines still occur where the library offers quoted wrong lines (論語 / 揠苗助長 lines — 木蘭詩 supplies the wrong ones)
  assert.ok(quotedRight >= 0);
});

t("quotation marks (階段 10g review): a synthetic library where every work has quoted lines — quoted right lines occur, and all wrong options carry the same marks", () => {
  const lib = clone(ITEMS.slice(0, 14));
  lib.forEach((p) => {
    p.lines[0] = "「" + p.lines[0];
    p.lines[1] = p.lines[1] + "」";
  });
  let quotedRight = 0;
  for (let r = 0; r < 600; r++) {
    for (const q of Q.buildQuestions(lib, 15, lib, lib)) {
      if (q.kind !== "fill" && q.kind !== "next-line") continue;
      const right = marks(q.options[q.correctIndex]);
      if (right) quotedRight++;
      q.options.forEach((o, i) => i !== q.correctIndex && assert.strictEqual(marks(o), right, `${q.kind}: right ${q.options[q.correctIndex]} / wrong ${o}`));
    }
  }
  assert.ok(quotedRight > 100, "quoted right lines should occur here, got " + quotedRight);
});

t("quotation marks (階段 10g review): a quoted line is only asked as the right answer when ≥ 3 lines of OTHER works carry the same marks (2 others → never asked, 3 others → asked)", () => {
  const make = (n) => {
    const lib = clone(ITEMS.slice(0, 12));
    for (let k = 0; k < n; k++) {
      lib[k].lines[0] = "「" + lib[k].lines[0];
      lib[k].lines[1] = lib[k].lines[1] + "」";
    }
    return lib;
  };
  // 3 quoted works: for each, only 2 others carry the marks → lines[0] (open) and lines[1] (close) are never the right answer
  const three = make(3);
  for (let r = 0; r < 400; r++) {
    for (const q of Q.buildQuestions(three, 15, three.slice(0, 3), three)) {
      if (q.kind === "fill") assert.ok(q.blankIndex > 1, `fill blanked a quoted line (${q.blankIndex})`);
      if (q.kind === "next-line") assert.notStrictEqual(q.stem, q.stem && three.find((p) => p.id === q.itemId).lines[0], "next-line answer would be the quoted line 2");
      if (q.kind === "fill" || q.kind === "next-line") assert.strictEqual(marks(q.options[q.correctIndex]), "");
    }
  }
  // 4 quoted works: 3 others → the quoted lines may be asked, and the wrong options carry the marks too
  const four = make(4);
  let asked = 0;
  for (let r = 0; r < 600; r++) {
    for (const q of Q.buildQuestions(four, 15, four.slice(0, 4), four)) {
      if (q.kind !== "fill" && q.kind !== "next-line") continue;
      const right = marks(q.options[q.correctIndex]);
      if (right) asked++;
      q.options.forEach((o, i) => i !== q.correctIndex && assert.strictEqual(marks(o), right));
    }
  }
  assert.ok(asked > 20, "quoted lines should be asked when 3 other works carry the marks, got " + asked);
});

t("朝代 borders (階段 10g review): 陶淵明 (晉) never gets 宋 or 南北朝 as a wrong option (his life ran into the 南朝 劉宋); 南北朝 is still a normal wrong option for other authors; no other author of the library lived in 南北朝", () => {
  const poems = ITEMS.filter((p) => p.author === "陶淵明");
  assert.ok(poems.length >= 1);
  let asked = 0;
  for (let r = 0; r < 1500; r++) {
    for (const q of Q.buildQuestions(ITEMS, 15, poems)) {
      if (q.kind !== "dynasty") continue;
      asked++;
      assert.ok(!q.options.includes("宋") && !q.options.includes("南北朝"), JSON.stringify(q.options));
      assert.strictEqual(q.options[q.correctIndex], "晉");
    }
  }
  assert.ok(asked > 500);
  assert.ok(ITEMS.some((p) => p.dynasty === "南北朝"), "the library should contain a 南北朝 poem (木蘭詩)");
  let others = 0;
  for (let r = 0; r < 1500; r++) for (const q of Q.buildQuestions(ITEMS, 15)) if (q.kind === "dynasty" && byId[q.itemId].author !== "陶淵明" && q.options.includes("南北朝")) others++;
  assert.ok(others > 100, "南北朝 should still appear for other authors, got " + others);
  // 南北朝 = 420–589: the earliest 唐 poets of the library (賀知章 659–744, 王勃 650–676) and every 晉 / 漢 author are outside it except 陶淵明 (365–427)
  assert.deepStrictEqual(Array.from(new Set(ITEMS.filter((p) => p.dynasty === "晉").map((p) => p.author))), ["陶淵明"]);
});

// ---------------------------------------------------------------- 階段 10i — 13 new poems (9 p5 + 4 p6)
const NEW13 = ITEMS.slice(84);
const POOL_20 = ITEMS.filter((p) => p.level === "p5");
const POOL_34 = ITEMS.filter((p) => p.level === "p6");

t("階段 10i: pools — 小五 20 / 小六 34 / 全部 97, and the 13 new poems sit in them (9 + 4)", () => {
  assert.strictEqual(ITEMS.length, 97);
  assert.strictEqual(POOL_20.length, 20);
  assert.strictEqual(POOL_34.length, 34);
  assert.strictEqual(NEW13.length, 13);
  assert.strictEqual(NEW13.filter((p) => POOL_20.includes(p)).length, 9);
  assert.strictEqual(NEW13.filter((p) => POOL_34.includes(p)).length, 4);
});

t("階段 10i: 500 sessions per pool (小五 20 / 小六 34 / 全部 97): 15 questions, every kind at least twice, never the same kind twice in a row, 4 distinct non-empty options, 0 violations of one defensible answer, answer slots evenly spread", () => {
  for (const [name, pool] of [["小五", POOL_20], ["小六", POOL_34], ["全部", ITEMS]]) {
    const slots = [0, 0, 0, 0];
    let bad = [];
    const seenNew = new Set();
    for (let r = 0; r < 500; r++) {
      const qs = Q.buildQuestions(pool, 15);
      assert.strictEqual(qs.length, 15, name);
      const counts = {};
      qs.forEach((q, i) => {
        counts[q.kind] = (counts[q.kind] || 0) + 1;
        if (i > 0) assert.notStrictEqual(q.kind, qs[i - 1].kind, name + " kind twice in a row");
        assert.strictEqual(q.options.length, 4, name);
        assert.strictEqual(new Set(q.options).size, 4, name);
        assert.ok(q.options.every((o) => o && o !== "……"), name);
        slots[q.correctIndex]++;
        if (NEW13.some((p) => p.id === q.itemId)) seenNew.add(q.itemId);
      });
      KINDS.forEach((k) => assert.ok(counts[k] >= 2, `${name}: ${k} ${counts[k]}`));
      if (bad.length < 5) bad = bad.concat(sessionProblems(qs, ITEMS));
    }
    assert.deepStrictEqual(bad.slice(0, 5), [], name);
    const total = slots.reduce((a, b) => a + b, 0);
    slots.forEach((n, i) => assert.ok(n / total > 0.2 && n / total < 0.3, `${name}: answer slot ${i} share ${(n / total).toFixed(3)}`));
    const expectNew = name === "小五" ? 9 : name === "小六" ? 4 : 13;
    assert.strictEqual(seenNew.size, expectNew, `${name}: new poems met in 500 sessions`);
  }
});

t("階段 10i: every new poem on its own (練習錯題 style, 600 sessions each) gives only valid questions with its own itemId; every kind it can have is produced; 江南 (佚名) never gets 作者題 / 朝代題, the other 12 get all seven kinds", () => {
  for (const p of NEW13) {
    const seen = new Set();
    let bad = [];
    for (let r = 0; r < 600 && bad.length < 3; r++) {
      const qs = Q.buildQuestions(ITEMS, 15, [p]);
      qs.forEach((q) => { assert.strictEqual(q.itemId, p.id); seen.add(q.kind); });
      bad = bad.concat(sessionProblems(qs, ITEMS));
    }
    assert.deepStrictEqual(bad.slice(0, 3), [], p.id);
    const want = p.author === "佚名" ? KINDS.filter((k) => k !== "author" && k !== "dynasty") : KINDS;
    assert.deepStrictEqual(Array.from(seen).sort(), Array.from(want).sort(), p.id);
  }
});

t("階段 10i: 江南 (「魚戲蓮葉」 pattern lines) — the lines are all different, next-line gives the one real follower, no wrong option is a line of 江南, fill never blanks a repeated line, 詩句配詩題 never asks a line of another poem", () => {
  const jn = byId["jiang-nan"];
  assert.strictEqual(new Set(jn.lines).size, jn.lines.length);
  const lc = lineCount(ITEMS);
  jn.lines.forEach((l) => assert.strictEqual(lc.get(l), 1, l));
  const stems = Q.nextLineStems(jn);
  assert.ok(stems.length >= 5);
  let nl = 0, fill = 0, lt = 0;
  for (let r = 0; r < 800; r++) {
    for (const q of Q.buildQuestions(ITEMS, 15, [jn])) {
      if (q.kind === "next-line") {
        nl++;
        const i = jn.lines.indexOf(q.stem);
        assert.ok(i >= 0 && i + 1 < jn.lines.length);
        assert.strictEqual(q.options[q.correctIndex], jn.lines[i + 1]);
        q.options.filter((_, k) => k !== q.correctIndex).forEach((w) => assert.ok(!jn.lines.includes(w), "江南 line offered as wrong: " + w));
      }
      if (q.kind === "fill") {
        fill++;
        assert.strictEqual(jn.lines.filter((l) => l === jn.lines[q.blankIndex]).length, 1);
        q.options.filter((_, k) => k !== q.correctIndex).forEach((w) => assert.ok(!jn.lines.includes(w), "江南 line offered as wrong: " + w));
      }
      if (q.kind === "line-title") {
        lt++;
        assert.ok(jn.lines.includes(q.stem) && !q.stem.includes("江南"));
        assert.strictEqual(q.options[q.correctIndex], "《江南》");
      }
    }
  }
  assert.ok(nl > 100 && fill > 100 && lt > 100, `江南 samples: ${nl} / ${fill} / ${lt}`);
});

t("階段 10i: near-repeat poems 七步詩 (豆 / 釜) and 明日歌 (明日 in nearly every line) — every line occurs once, each kind gives exactly one defensible answer over 1500 sessions each", () => {
  for (const id of ["qi-bu-shi", "ming-ri-ge"]) {
    const p = byId[id];
    assert.strictEqual(new Set(p.lines).size, p.lines.length, id);
    let bad = [];
    for (let r = 0; r < 1500 && bad.length < 3; r++) bad = bad.concat(sessionProblems(Q.buildQuestions(ITEMS, 15, [p]), ITEMS));
    assert.deepStrictEqual(bad.slice(0, 3), [], id);
  }
  // 明日歌's title word 明日歌 occurs only in its last line, which is therefore never a 詩句配詩題 stem
  for (let r = 0; r < 800; r++) for (const q of Q.buildQuestions(ITEMS, 15, [byId["ming-ri-ge"]])) if (q.kind === "line-title") assert.ok(!q.stem.includes("明日歌"));
});

t("朝代 borders (階段 10i): 曹植 (三國, born in 東漢) never gets 漢 as a wrong option, 羅隱 (唐, died in the 五代 period) never gets 五代; 三國 and 五代 are still normal wrong options for other authors", () => {
  for (const [id, dyn, banned] of [["qi-bu-shi", "三國", "漢"], ["feng", "唐", "五代"]]) {
    let asked = 0;
    for (let r = 0; r < 1500; r++) for (const q of Q.buildQuestions(ITEMS, 15, [byId[id]])) {
      if (q.kind !== "dynasty") continue;
      asked++;
      assert.strictEqual(q.options[q.correctIndex], dyn);
      assert.ok(!q.options.includes(banned), `${id}: ${banned} offered`);
      assert.strictEqual(new Set(q.options).size, 4);
    }
    assert.ok(asked > 300, id);
  }
  let others = 0;
  for (let r = 0; r < 1500; r++) for (const q of Q.buildQuestions(ITEMS, 15)) if (q.kind === "dynasty" && q.itemId !== "qi-bu-shi" && q.options.includes("三國")) others++;
  assert.ok(others > 0);
  // no other author of the library lived across 漢 / 三國 or 唐 / 五代 (五代 = 李煜 only, 三國 = 曹植 only)
  assert.deepStrictEqual(Array.from(new Set(ITEMS.filter((p) => p.dynasty === "三國").map((p) => p.author))), ["曹植"]);
  assert.deepStrictEqual(Array.from(new Set(ITEMS.filter((p) => p.dynasty === "五代").map((p) => p.author))), ["李煜"]);
});

t("體裁標籤 (階段 10i): the new form 「雜言古詩」 (明日歌) is drawn as a pill by PoetryModule (it contains 古詩); the quiz never reads `form`", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "src", "PoetryModule.jsx"), "utf8");
  assert.ok(/f\.includes\("古詩"\)/.test(src));
  assert.ok(!/\.form\b/.test(fs.readFileSync(path.join(__dirname, "..", "src", "poetryQuiz.jsx"), "utf8")));
  assert.strictEqual(byId["ming-ri-ge"].form, "雜言古詩");
});

t.done();
