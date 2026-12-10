// 階段 9e — tests for the 文言文選讀 綜合練習 generator (src/classicalProseQuiz.jsx, src/quizPlan.jsx) on the REAL 39 passages.
// Runs — node tests/classical-quiz.test.js
// The generator is plain JavaScript with no screen code, so it is loaded into a node:vm sandbox exactly as the browser loads it and run
// hundreds of times per level with a seeded Math.random; every generated question is checked for exactly one defensible answer. The checks
// are written independently of the generator's own helpers (own Han-text / n-gram / quotation logic).
// CLASSICAL_QUIZ_FILE (optional env var) points at another copy of classicalProseQuiz.jsx — used for the mutation checks only.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { makeRunner } = require("./helpers");
const t = makeRunner("classical-quiz");

const QUIZ_FILE = process.env.CLASSICAL_QUIZ_FILE || path.join(__dirname, "..", "src", "classicalProseQuiz.jsx");

function load(seed) {
  const ctx = { window: { App: {} } };
  vm.createContext(ctx);
  let s = seed >>> 0;
  ctx.Math = Object.create(Math);
  ctx.Math.random = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (const f of ["quizUtils.jsx", "quizPlan.jsx", "content/classicalProseContent.jsx"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8"), ctx);
  }
  vm.runInContext(fs.readFileSync(QUIZ_FILE, "utf8"), ctx);
  return ctx.window.App;
}

const App = load(20261210);
const ITEMS = App.Content.CLASSICAL_PROSE_ITEMS;
const Q = App.ClassicalProseQuiz;
const KINDS = ["title", "vernacular", "word", "comprehension", "translation"];
const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
const POOLS = {
  p5: ITEMS.filter((i) => i.level === "p5"),
  p6: ITEMS.filter((i) => i.level === "p6"),
  s1: ITEMS.filter((i) => i.level === "s1"),
  s2: ITEMS.filter((i) => i.level === "s2"),
  all: ITEMS,
};
const SESSIONS = 300;

// ---- independent helpers ----------------------------------------------------------------------------------------------
const han = (s) => Array.from(s).filter((c) => /[㐀-鿿豈-﫿]|[\u{20000}-\u{3ffff}]/u.test(c)).join("");
const hanLen = (s) => Array.from(han(s)).length;
const ngrams = (s, n) => {
  const a = Array.from(han(s));
  const out = new Set();
  for (let i = 0; i + n <= a.length; i++) out.add(a.slice(i, i + n).join(""));
  return out;
};
const share = (a, b) => [...a].some((x) => b.has(x));
const hasQuote = (s) => /[「」『』]/.test(s);
const kindOfQuestion = (q) => (/^字詞解釋/.test(q.prompt) ? "word" : /^語譯/.test(q.prompt) ? "translation" : "comprehension");
const lineSharesOther = (it, line) => {
  const g = ngrams(line, 6);
  return ITEMS.some((o) => o.id !== it.id && o.lines.some((l) => share(g, ngrams(l, 6))));
};
const passageHas6 = (it, line) => {
  const g = ngrams(line, 6);
  return it.lines.some((l) => share(g, ngrams(l, 6)));
};

function sessions(pool, n, seedLabel) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(Q.buildQuestions(pool, Q.QUESTION_COUNT));
  return out;
}

// ---- data ----------------------------------------------------------------------------------------------------------------
t("the library: 39 passages; every one has 1 字詞解釋, >= 1 語譯 and >= 1 理解 question (the three reviewed kinds can be asked for each)", () => {
  assert.strictEqual(ITEMS.length, 39);
  ITEMS.forEach((it) => {
    const c = { word: 0, translation: 0, comprehension: 0 };
    it.questions.forEach((q) => c[kindOfQuestion(q)]++);
    assert.strictEqual(c.word, 1, it.id + " word");
    assert.ok(c.translation >= 1, it.id + " translation");
    assert.ok(c.comprehension >= 1, it.id + " comprehension");
  });
  // the generator recognises the same prompts
  ITEMS.forEach((it) => it.questions.forEach((q) => assert.strictEqual(Q.classifyQuestion(q), kindOfQuestion(q))));
});

t("the real pools: 小五 9 / 小六 9 / 中一 9 / 中二 12 / 全部 39", () => {
  assert.deepStrictEqual([POOLS.p5.length, POOLS.p6.length, POOLS.s1.length, POOLS.s2.length, POOLS.all.length], [9, 9, 9, 12, 39]);
  assert.strictEqual(Q.QUESTION_COUNT, 10);
  assert.deepStrictEqual(Array.from(Q.KINDS).sort(), KINDS.slice().sort());
});

t("every passage has at least one line that can be a 文句猜篇名 stem and one that can be a 白話配原文 stem; no line is excluded by a 6-character repeat in the current library", () => {
  ITEMS.forEach((it) => {
    const tp = ngrams(it.title, 2);
    const titleLines = it.lines.filter((l) => hanLen(l) >= 8 && !share(tp, ngrams(l, 2)) && !lineSharesOther(it, l));
    const vernLines = it.lines.filter((l, i) => hanLen(l) >= 8 && it.lineExplanations[i] && !lineSharesOther(it, l));
    assert.ok(titleLines.length >= 1, it.id + " title lines");
    assert.ok(vernLines.length >= 1, it.id + " vernacular lines");
    // the generator agrees
    assert.deepStrictEqual(
      Q.titleLinesOf(it).sort((a, b) => a - b),
      it.lines.map((l, i) => i).filter((i) => titleLines.includes(it.lines[i]))
    );
    assert.deepStrictEqual(
      Q.vernLinesOf(it).sort((a, b) => a - b),
      it.lines.map((l, i) => i).filter((i) => vernLines.includes(it.lines[i]))
    );
  });
});

// ---- session shape (every level, >= 300 sessions each) -----------------------------------------------------------------------
Object.keys(POOLS).forEach((lv) => {
  t(`${lv} (${POOLS[lv].length} passages): ${SESSIONS} sessions — 10 questions, 5 kinds x 2, never the same kind twice in a row, valid options`, () => {
    const pool = POOLS[lv];
    const ids = new Set(pool.map((p) => p.id));
    sessions(pool, SESSIONS).forEach((qs) => {
      assert.strictEqual(qs.length, 10);
      const per = {};
      qs.forEach((q) => {
        assert.ok(q, "question exists");
        per[q.kind] = (per[q.kind] || 0) + 1;
      });
      KINDS.forEach((k) => assert.strictEqual(per[k], 2, k + " x2"));
      for (let i = 0; i + 1 < qs.length; i++) assert.notStrictEqual(qs[i].kind, qs[i + 1].kind, "adjacent kind");
      qs.forEach((q) => {
        assert.strictEqual(q.options.length, 4);
        assert.strictEqual(new Set(q.options).size, 4, "options differ");
        assert.ok(Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4);
        assert.ok(ids.has(q.itemId), "itemId in pool");
      });
      // passages: at most once with >= 10 in the pool; with 9, at most one passage twice, kinds differ and not adjacent
      const at = {};
      qs.forEach((q, i) => (at[q.itemId] = (at[q.itemId] || []).concat(i)));
      const repeated = Object.entries(at).filter(([, v]) => v.length > 1);
      if (pool.length >= 10) assert.strictEqual(repeated.length, 0, "each passage at most once");
      else {
        assert.ok(repeated.length <= 1, "at most one passage twice");
        repeated.forEach(([, v]) => {
          assert.strictEqual(v.length, 2);
          assert.notStrictEqual(qs[v[0]].kind, qs[v[1]].kind, "same passage, different kinds");
          assert.ok(v[1] - v[0] >= 2, "same passage, not adjacent");
        });
      }
    });
  });
});

t("kinds and passages come in random order / every (passage, kind) pair is asked at some point (全部, 3000 sessions)", () => {
  const seen = new Set();
  const firstKinds = new Set();
  sessions(POOLS.all, 3000).forEach((qs) => {
    firstKinds.add(qs[0].kind);
    qs.forEach((q) => seen.add(q.kind + "|" + q.itemId));
  });
  assert.strictEqual(firstKinds.size, 5, "any kind can open a session");
  ITEMS.forEach((it) => KINDS.forEach((k) => assert.ok(seen.has(k + "|" + it.id), `${k} for ${it.id} never asked`)));
});

// ---- title ------------------------------------------------------------------------------------------------------------------
t("title: the stem line is >= 8 Han characters, shows no pair of its title's characters, repeats nowhere else; wrong titles are other passages of the pool and share no pair with the line", () => {
  Object.entries(POOLS).forEach(([lv, pool]) => {
    const poolTitles = new Set(pool.map((p) => p.title));
    let n = 0;
    sessions(pool, SESSIONS).forEach((qs) =>
      qs
        .filter((q) => q.kind === "title")
        .forEach((q) => {
          n++;
          const it = byId[q.itemId];
          assert.ok(it.lines.includes(q.line), "the stem is a whole line of the passage");
          assert.ok(hanLen(q.line) >= 8, "stem >= 8 characters");
          assert.ok(!share(ngrams(it.title, 2), ngrams(q.line, 2)), `${it.title} leaks into ${q.line}`);
          assert.ok(!han(q.line).includes(han(it.title)));
          assert.ok(!lineSharesOther(it, q.line), "no 6-run shared with another passage");
          assert.strictEqual(q.options[q.correctIndex], it.title);
          q.options.forEach((o, i) => {
            assert.ok(poolTitles.has(o), "title belongs to the pool");
            if (i !== q.correctIndex) {
              assert.notStrictEqual(o, it.title);
              assert.ok(!share(ngrams(o, 2), ngrams(q.line, 2)), `wrong title ${o} leaks into ${q.line}`);
            }
          });
          // the wrong titles are different passages
          assert.strictEqual(new Set(q.options.map((o) => ITEMS.find((p) => p.title === o).id)).size, 4);
        })
    );
    assert.ok(n >= SESSIONS * 2 - 1, lv + " asked title questions");
  });
});

t("title: wrong titles of the same book are preferred (全部 pool: a passage whose book has >= 3 other passages gets only same-book wrong titles)", () => {
  const book = (s) => (s.match(/《([^．》]*)/) || [, s])[1];
  let checked = 0;
  sessions(POOLS.all, 600).forEach((qs) =>
    qs
      .filter((q) => q.kind === "title")
      .forEach((q) => {
        const it = byId[q.itemId];
        const sameBook = ITEMS.filter((p) => p.id !== it.id && book(p.source) === book(it.source));
        // only when 3 same-book passages are free of leaks does the rule force all three
        const free = sameBook.filter((p) => !share(ngrams(p.title, 2), ngrams(q.line, 2)));
        if (free.length >= 3) {
          checked++;
          q.options.forEach((o, i) => {
            if (i !== q.correctIndex) assert.strictEqual(book(ITEMS.find((p) => p.title === o).source), book(it.source));
          });
        }
      })
  );
  assert.ok(checked > 0, "the case occurs");
});

// ---- vernacular -----------------------------------------------------------------------------------------------------------
t("vernacular: the 白話 is the passage's own 白話 of the right line; wrong lines are lines of OTHER passages of the pool, share no 6-run with the right passage, are within +-30 % (or +-50 %, recorded) of its length", () => {
  Object.entries(POOLS).forEach(([lv, pool]) => {
    let n = 0;
    let relaxed = 0;
    sessions(pool, SESSIONS).forEach((qs) =>
      qs
        .filter((q) => q.kind === "vernacular")
        .forEach((q) => {
          n++;
          const it = byId[q.itemId];
          const right = q.options[q.correctIndex];
          const li = it.lines.indexOf(right);
          assert.ok(li >= 0, "the right option is a line of the passage");
          assert.strictEqual(q.vernacular, it.lineExplanations[li]);
          assert.ok(hanLen(right) >= 8);
          assert.ok(!lineSharesOther(it, right));
          assert.ok([0.3, 0.5].includes(q.tolerance));
          if (q.tolerance === 0.5) relaxed++;
          const poolOthers = pool.filter((p) => p.id !== it.id);
          q.options.forEach((o, i) => {
            if (i === q.correctIndex) return;
            const owner = poolOthers.find((p) => p.lines.includes(o));
            assert.ok(owner, "wrong line belongs to another passage of the pool: " + o);
            assert.ok(!passageHas6(it, o), "wrong line shares a 6-run with the right passage");
            assert.ok(!it.lines.includes(o));
            const diff = Math.abs(hanLen(o) - hanLen(right)) / hanLen(right);
            assert.ok(diff <= q.tolerance + 1e-9, `length ${hanLen(o)} vs ${hanLen(right)} (tolerance ${q.tolerance})`);
          });
        })
    );
    assert.ok(n >= SESSIONS * 2 - 1, lv + " asked vernacular questions");
    if (lv === "all") assert.ok(relaxed < n * 0.05, "the 全部 pool seldom needs the +-50 % step");
  });
});

t("vernacular: quotation marks never single out the right line (right line quoted -> >= 1 wrong line quoted; right line unquoted -> not all 3 wrong lines quoted)", () => {
  let quotedRight = 0;
  let unquotedRight = 0;
  Object.values(POOLS).forEach((pool) =>
    sessions(pool, SESSIONS).forEach((qs) =>
      qs
        .filter((q) => q.kind === "vernacular")
        .forEach((q) => {
          const right = q.options[q.correctIndex];
          const wrong = q.options.filter((_, i) => i !== q.correctIndex);
          if (hasQuote(right)) {
            quotedRight++;
            assert.ok(wrong.some(hasQuote), "the right line is the only quoted option: " + right);
          } else {
            unquotedRight++;
            assert.ok(!wrong.every(hasQuote), "every wrong line is quoted but the right one is not: " + right);
          }
        })
    )
  );
  assert.ok(quotedRight > 0 && unquotedRight > 0, "both cases occurred");
});

// ---- word / comprehension / translation ---------------------------------------------------------------------------------------
t("word / comprehension / translation: prompt and option texts are the passage's reviewed question, only the option order differs, the right answer text is unchanged", () => {
  const counts = { word: 0, comprehension: 0, translation: 0 };
  let moved = 0;
  Object.values(POOLS).forEach((pool) =>
    sessions(pool, SESSIONS).forEach((qs) =>
      qs
        .filter((q) => ["word", "comprehension", "translation"].includes(q.kind))
        .forEach((q) => {
          counts[q.kind]++;
          const it = byId[q.itemId];
          const orig = it.questions[q.questionIndex];
          assert.ok(orig, "questionIndex");
          assert.strictEqual(q.prompt, orig.prompt);
          assert.strictEqual(q.title, it.title);
          assert.strictEqual(kindOfQuestion(orig), q.kind);
          assert.deepStrictEqual(q.options.slice().sort(), orig.options.slice().sort());
          assert.strictEqual(q.options[q.correctIndex], orig.options[orig.correctIndex]);
          if (q.correctIndex !== orig.correctIndex) moved++;
        })
    )
  );
  KINDS.slice(2).forEach((k) => assert.ok(counts[k] > 0));
  assert.ok(moved > 0, "the answer position is reshuffled");
});

t("comprehension: any of the passage's 理解 questions can be chosen (全部, 3000 sessions: every passage with >= 2 理解 questions shows >= 2 of them)", () => {
  const seen = {};
  sessions(POOLS.all, 3000).forEach((qs) =>
    qs.filter((q) => q.kind === "comprehension").forEach((q) => ((seen[q.itemId] = seen[q.itemId] || new Set()).add(q.questionIndex)))
  );
  ITEMS.forEach((it) => {
    const n = it.questions.filter((q) => kindOfQuestion(q) === "comprehension").length;
    assert.strictEqual(seen[it.id].size, n, it.id);
  });
});

t("the answer position is spread over the four slots for every kind (全部, 3000 sessions)", () => {
  const pos = {};
  sessions(POOLS.all, 3000).forEach((qs) =>
    qs.forEach((q) => {
      pos[q.kind] = pos[q.kind] || [0, 0, 0, 0];
      pos[q.kind][q.correctIndex]++;
    })
  );
  KINDS.forEach((k) => {
    const total = pos[k].reduce((a, b) => a + b, 0);
    pos[k].forEach((n) => assert.ok(n / total > 0.2 && n / total < 0.3, `${k} ${pos[k]}`));
  });
});

// ---- small pools ----------------------------------------------------------------------------------------------------------
t("a small pool (4 to 8 passages) still gives 10 valid questions: kinds 2 each, never twice in a row, same passage never the same kind twice", () => {
  [4, 5, 6, 7, 8].forEach((n) => {
    const pool = ITEMS.slice(0, n);
    sessions(pool, 100).forEach((qs) => {
      assert.strictEqual(qs.length, 10);
      const per = {};
      qs.forEach((q) => (per[q.kind] = (per[q.kind] || 0) + 1));
      KINDS.forEach((k) => assert.strictEqual(per[k], 2));
      for (let i = 0; i + 1 < qs.length; i++) assert.notStrictEqual(qs[i].kind, qs[i + 1].kind);
      const at = {};
      qs.forEach((q) => ((at[q.itemId] = at[q.itemId] || []).push(q.kind)));
      Object.values(at).forEach((ks) => assert.strictEqual(new Set(ks).size, ks.length));
      qs.forEach((q) => assert.strictEqual(new Set(q.options).size, 4));
    });
  });
});

t("a pool of fewer than 4 passages: canPractice says no, and the generator still never returns a broken question (no 文句猜篇名, which needs 3 other passages)", () => {
  assert.strictEqual(Q.canPractice(ITEMS.slice(0, 3)), false);
  assert.strictEqual(Q.canPractice(ITEMS.slice(0, 4)), true);
  [1, 2, 3].forEach((n) => {
    const pool = ITEMS.slice(0, n);
    sessions(pool, 50).forEach((qs) => {
      assert.ok(qs.length >= 1 && qs.length <= 10);
      qs.forEach((q) => {
        assert.ok(q.kind !== "title", "title needs 3 other passages");
        assert.strictEqual(new Set(q.options).size, 4);
        assert.ok(q.correctIndex >= 0 && q.correctIndex < 4);
      });
      for (let i = 0; i + 1 < qs.length; i++) assert.notStrictEqual(qs[i].kind, qs[i + 1].kind);
    });
  });
  assert.strictEqual(Q.buildQuestions([], 10).length, 0);
});

t("a line repeated in two passages (the real library has none, so one real line is copied into a second real passage): it is never a stem, and never a wrong option for the passage it came from", () => {
  const lib = JSON.parse(JSON.stringify(ITEMS));
  const pool = lib.filter((i) => i.level === "p5");
  const A = pool[0];
  const B = pool[1];
  const shared = A.lines.slice().sort((x, y) => hanLen(y) - hanLen(x))[0];
  assert.ok(shared);
  B.lines.push(shared);
  B.lineExplanations.push(A.lineExplanations[A.lines.indexOf(shared)]);
  let asked = 0;
  for (let i = 0; i < 400; i++) {
    Q.buildQuestions(pool, 10, lib).forEach((q) => {
      asked++;
      if (q.kind === "title") assert.notStrictEqual(q.line, shared, "a repeated line is never a title stem");
      if (q.kind === "vernacular") {
        const right = q.options[q.correctIndex];
        assert.notStrictEqual(right, shared, "a repeated line is never the right answer");
        // A's own questions never offer the copy that sits in B
        if (q.itemId === A.id) assert.ok(!q.options.includes(shared));
        if (q.itemId === B.id) assert.ok(!q.options.includes(shared));
      }
    });
  }
  assert.strictEqual(asked, 4000);
});

t("書面語: nothing the generator writes itself uses colloquial wording, 「中三」 or a level other than the four", () => {
  const texts = new Set();
  Object.values(POOLS).forEach((pool) =>
    sessions(pool, 20).forEach((qs) => qs.forEach((q) => q.ask && texts.add(q.ask)))
  );
  texts.forEach((s) => {
    assert.ok(!/[呢咩嘅咗唔喺哋嘢啲佢冇乜嚟]/.test(s), s);
    assert.ok(!s.includes("中三"), s);
    assert.ok(!/同/.test(s), s);
  });
  assert.strictEqual(texts.size, 2);
});

t.done();
