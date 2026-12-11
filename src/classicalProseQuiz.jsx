// 階段 9e — question generation for the 文言文選讀 綜合練習, kept free of any screen code (no JSX, no React) so that
// tests/classical-quiz.test.js can run it in a node:vm sandbox thousands of times and check that every question has exactly one
// defensible answer. ClassicalProseModule.jsx only turns the plain objects returned here into screens (same split as historyQuiz.jsx).
//
// A session is 10 questions: 5 kinds x 2, in a random order (dealt by quizPlan.jsx's planKinds, never the same kind twice in a row).
// Every question is about ONE passage (`itemId`). The passages come from `pool` = the passages of the level chosen on the list screen.
//   title          文句猜篇名   one whole line of 原文 -> 「這句文言文出自哪一篇？」 options = 4 titles of the pool
//   vernacular     白話配原文   the 白話 of one line -> 「對應哪一句原文？」 options = 4 whole lines of 原文 (the 3 wrong ones from the same passage first)
//   word           字詞解釋     the passage's own reviewed 「字詞解釋：…」 question (options shuffled again)
//   comprehension  理解題       one of the passage's own reviewed 理解 questions (random, options shuffled again)
//   translation    語譯填空     the passage's own reviewed 「語譯填空：…」 / 「語譯：…」 question (options shuffled again)
// word / comprehension / translation use the hand-authored questions of classicalProseContent.jsx unchanged (prompt and option texts are
// never altered, only the option ORDER is shuffled and correctIndex recomputed). Their prompts are recognised by the start of the prompt:
// 「字詞解釋」, 「語譯」 (the 28 newer passages write 「語譯填空：」, 11 older ones 「語譯：」); everything else is a 理解題.
//
// Rules that keep an answer unambiguous (all checked again, independently, by the tests). "Han text" = the characters without punctuation.
//  - title: the line has >= 8 Han characters, shows no two consecutive characters of its own title, and has no run of 6 Han characters in
//    common with any line of another passage of the whole library (so no other passage could claim it). The three wrong titles are other
//    passages of the pool (so a pool of at least 4 passages is needed), pairwise different, and none of their consecutive character pairs
//    occurs in the line. Wrong titles of the same book (《韓非子》, 《世說新語》 …) are preferred.
//  - vernacular: the line is >= 8 Han characters and has no 6-run in common with another passage (same test as title). The three wrong
//    lines come first from the SAME passage (階段 9e review: lines of other passages could be ruled out by the topic alone, and the
//    《篇名》 is shown above the question), then, only for what is missing, from other passages. A wrong line of the same passage:
//      a. is not the right line and shares no 6-run with it (nor with another wrong line);
//      b. is as long as the right line (+-30 %, relaxed to +-50 % when fewer than 3 such lines exist; the question records which);
//      c. has >= 6 Han characters (so no 「曰：」 / 「善。」);
//      d. its own 白話 is not too close to the stem 白話: bigram overlap (shared 2-character groups / the smaller group count) < 0.35,
//         so two options cannot both "fit" the stem (e.g. a repeated pattern 「子又生孫，孫又生子」);
//      e. the four options are four different texts (never two that differ only in punctuation), and a line that also occurs in another
//         passage of the library is not used.
//    Missing lines are filled with lines of OTHER passages of the pool that share no 6-run with any line of the right passage, are
//    different from each other, >= 6 Han characters, within the same length tolerance, and (the stem shows 《篇名》) carry no 2-character
//    group of the title / book name that also appears in the stem. Quotation marks must not give the answer away (for the whole option
//    set): a right line with 「」 / 『』 always has at least one wrong line with quotation marks, a right line without never has three;
//    the wrong lines are also chosen to look alike (opens with 「, ends with 」, quotes inside). Wrong lines that share more characters
//    with the 白話 are preferred, so the right line is not the only one that repeats words of it.
//  - a session asks each passage at most once when the pool has 10 or more passages; with fewer (小五 / 小六 / 中一 have 9) the passages
//    repeat as little as possible, and two questions about the same passage always have different kinds and are never next to each other.
// 答錯 -> ClassicalProseModule puts `itemId` into the 文言文選讀 錯題本; a correct answer deliberately never removes it (see 階段 9d).
window.App = window.App || {};

(function () {
  const { shuffle } = window.App.QuizUtils;
  const { planKinds } = window.App.QuizPlan;
  const ITEMS = window.App.Content.CLASSICAL_PROSE_ITEMS;

  const QUESTION_COUNT = 10;
  const KINDS = ["title", "vernacular", "word", "comprehension", "translation"];
  const MIN_POOL = 4; // a title / vernacular question needs 3 other passages
  const MIN_HAN = 8; // shortest line used as the stem / the right answer (Han characters)
  const GRAM = 6; // a run this long in common makes two lines "the same" for the purpose of the rules above
  const MIN_WRONG_HAN = 6; // shortest line offered as a WRONG option (Han characters)
  const TOLERANCES = [0.3, 0.5];
  const OVERLAP_WEIGHT = 1.5; // score bonus per 2-character group a wrong line shares with the stem 白話 (capped at 6 groups)
  const MAX_VERN_OVERLAP = 0.35; // rule d: a wrong same-passage line's own 白話 must overlap the stem 白話 by less than this

  // ---- text -------------------------------------------------------------------------------------------------------------
  const han = (s) => String(s).replace(/[^㐀-鿿豈-﫿\u{20000}-\u{3ffff}]/gu, "");
  function grams(h, n) {
    const a = Array.from(h);
    const out = new Set();
    for (let i = 0; i + n <= a.length; i++) out.add(a.slice(i, i + n).join(""));
    return out;
  }
  const intersects = (a, b) => {
    const [small, big] = a.size <= b.size ? [a, b] : [b, a];
    for (const x of small) if (big.has(x)) return true;
    return false;
  };
  const countShared = (a, b) => {
    let n = 0;
    for (const x of a) if (b.has(x)) n++;
    return n;
  };
  const hasQuote = (s) => /[「」『』]/.test(s);
  function quoteShape(s) {
    const inner = Array.from(s).slice(1, -1).join("");
    return [/^[「『]/.test(s), /[」』]$/.test(s), /[「」『』]/.test(inner)];
  }
  // the book of a 《書名．篇名》 source, or the whole source for an author-named essay
  const bookOf = (source) => ((String(source).match(/《([^．》]*)/) || [])[1] || String(source)).trim();

  // ---- the question kinds the passage already carries -------------------------------------------------------------------------
  function classifyQuestion(q) {
    if (/^字詞解釋/.test(q.prompt)) return "word";
    if (/^語譯/.test(q.prompt)) return "translation";
    return "comprehension";
  }

  // ---- per-library index (built once per `items` array) ---------------------------------------------------------------------
  const indexCache = new WeakMap();
  function libraryIndex(all) {
    let ix = indexCache.get(all);
    if (ix) return ix;
    ix = { entries: new Map(), owners: new Map() };
    all.forEach((it) => {
      const e = makeEntry(it);
      ix.entries.set(it.id, e);
      e.grams.forEach((g) => {
        if (!ix.owners.has(g)) ix.owners.set(g, new Set());
        ix.owners.get(g).add(it.id);
      });
    });
    indexCache.set(all, ix);
    return ix;
  }
  function makeEntry(it) {
    const lines = it.lines.map((text, index) => {
      const h = han(text);
      return {
        text,
        index,
        han: h,
        len: Array.from(h).length,
        bigrams: grams(h, 2),
        grams: grams(h, GRAM),
        shape: quoteShape(text),
        quoted: hasQuote(text),
        vernacular: (it.lineExplanations || [])[index] || "",
        vbigrams: grams(han((it.lineExplanations || [])[index] || ""), 2),
      };
    });
    const allGrams = new Set();
    lines.forEach((l) => l.grams.forEach((g) => allGrams.add(g)));
    // a line that shares a 6-run with another line of its own passage (a repeated phrase) is never a wrong option for that passage
    lines.forEach((l) => {
      l.echoed = lines.some((o) => o !== l && intersects(o.grams, l.grams));
    });
    const byKind = { word: [], comprehension: [], translation: [] };
    (it.questions || []).forEach((q, i) => byKind[classifyQuestion(q)].push(i));
    return { item: it, lines, grams: allGrams, titlePairs: grams(han(it.title), 2), book: bookOf(it.source), byKind };
  }
  const entryOf = (ix, it) => ix.entries.get(it.id) || makeEntry(it);

  // no other passage of the library has a run of GRAM Han characters in common with this line
  function uniqueInLibrary(ix, line, id) {
    for (const g of line.grams) {
      const owners = ix.owners.get(g);
      if (owners && Array.from(owners).some((o) => o !== id)) return false;
    }
    return true;
  }
  const titleLineOk = (ix, e, l) => l.len >= MIN_HAN && !intersects(e.titlePairs, l.bigrams) && uniqueInLibrary(ix, l, e.item.id);
  const vernLineOk = (ix, e, l) => l.len >= MIN_HAN && l.vernacular.trim() !== "" && uniqueInLibrary(ix, l, e.item.id);

  // ---- builders: each returns a question object or null -----------------------------------------------------------------------
  function buildTitle(it, pool, ix) {
    const e = entryOf(ix, it);
    const others = pool.filter((p) => p.id !== it.id && p.title !== it.title);
    for (const l of shuffle(e.lines.filter((x) => titleLineOk(ix, e, x)))) {
      const seen = new Set();
      const cand = others.filter((p) => {
        if (seen.has(p.title) || intersects(entryOf(ix, p).titlePairs, l.bigrams)) return false;
        seen.add(p.title);
        return true;
      });
      if (cand.length < 3) continue;
      const near = shuffle(cand.filter((p) => entryOf(ix, p).book === e.book));
      const far = shuffle(cand.filter((p) => entryOf(ix, p).book !== e.book));
      const wrong = near.concat(far).slice(0, 3);
      const options = shuffle([it.title].concat(wrong.map((p) => p.title)));
      return {
        kind: "title",
        itemId: it.id,
        ask: "以下這句文言文，出自哪一篇？",
        line: l.text,
        lineIndex: l.index,
        options,
        correctIndex: options.indexOf(it.title),
      };
    }
    return null;
  }

  // rule d: shared 2-character groups / the smaller group count (0 when either 白話 is empty -> treated as "too close")
  function vernOverlap(a, b) {
    const m = Math.min(a.size, b.size);
    return m === 0 ? 1 : countShared(a, b) / m;
  }
  // wrong lines must be four different texts, never two that differ only in punctuation, and share no 6-run with each other
  const clashes = (c, chosen) => chosen.some((x) => x.han === c.han || x.text === c.text || intersects(x.grams, c.grams));
  // greedy pick of up to `need` lines from a scored list, skipping lines that clash with the already chosen ones
  function greedy(list, chosen, need) {
    const out = [];
    for (const x of list) {
      if (out.length >= need) break;
      if (!clashes(x.c, chosen.concat(out.map((y) => y.c)))) out.push(x);
    }
    return out;
  }

  function buildVernacular(it, pool, ix) {
    const e = entryOf(ix, it);
    const others = pool.filter((p) => p.id !== it.id);
    // 2-character groups of the title / book name of the right passage: when the stem shows one, no line of another passage may carry it
    const nameGrams = new Set(e.titlePairs);
    grams(han(e.book), 2).forEach((g) => nameGrams.add(g));
    const tryLine = (l) => {
      const stem = grams(han(l.vernacular), 2);
      const stemNames = Array.from(nameGrams).filter((g) => stem.has(g));
      const score = (c) => {
        const mismatch = c.shape.reduce((n, v, i) => n + (v !== l.shape[i] ? 1 : 0), 0);
        return mismatch * 30 + (Math.abs(c.len - l.len) / l.len) * 20 - Math.min(countShared(stem, c.bigrams), 6) * OVERLAP_WEIGHT + Math.random() * 4;
      };
      // ---- 1. lines of the same passage (rules a-e)
      const sameAll = e.lines.filter(
        (c) =>
          c.index !== l.index &&
          c.len >= MIN_WRONG_HAN &&
          !c.echoed &&
          !intersects(c.grams, l.grams) &&
          vernOverlap(stem, c.vbigrams) < MAX_VERN_OVERLAP &&
          uniqueInLibrary(ix, c, it.id)
      );
      const sameBy = TOLERANCES.map((tol) =>
        greedy(
          sameAll
            .filter((c) => Math.abs(c.len - l.len) <= tol * l.len)
            .map((c) => ({ c, score: score(c), same: true }))
            .sort((x, y) => x.score - y.score),
          [l],
          3
        )
      );
      let si = sameBy.findIndex((x) => x.length >= 3);
      if (si < 0) si = TOLERANCES.length - 1;
      const same = sameBy[si];
      const sameTol = TOLERANCES[si];
      // ---- 2. what is missing comes from other passages
      let picked = same.slice();
      let usedTol = sameTol;
      let pool2 = [];
      const need = 3 - same.length;
      if (need > 0) {
        let filled = false;
        for (let step = 0; step < TOLERANCES.length && !filled; step++) {
          const tol = TOLERANCES[step];
          const seen = new Set([l.text]);
          const cand = [];
          others.forEach((p) => {
            entryOf(ix, p).lines.forEach((c) => {
              if (seen.has(c.text) || intersects(c.grams, e.grams)) return;
              if (c.len < MIN_WRONG_HAN || Math.abs(c.len - l.len) > tol * l.len) return;
              if (stemNames.some((g) => c.bigrams.has(g))) return;
              seen.add(c.text);
              cand.push({ c, p, score: score(c), same: false });
            });
          });
          cand.sort((a, b) => a.score - b.score);
          const chosen = [l].concat(same.map((x) => x.c));
          // prefer different passages, then fill up
          const sup = [];
          const used = new Set();
          cand.forEach((x) => {
            if (sup.length < need && !used.has(x.p.id) && !clashes(x.c, chosen.concat(sup.map((y) => y.c)))) {
              sup.push(x);
              used.add(x.p.id);
            }
          });
          cand.forEach((x) => {
            if (sup.length < need && !sup.includes(x) && !clashes(x.c, chosen.concat(sup.map((y) => y.c)))) sup.push(x);
          });
          if (sup.length >= need) {
            filled = true;
            picked = same.concat(sup);
            pool2 = cand;
            usedTol = Math.max(sameTol, tol);
          }
        }
        if (!filled) return null;
      }
      // ---- 3. quotation marks must not single out the right line
      const wantQuoted = l.quoted;
      const ok = () => (wantQuoted ? picked.some((x) => x.c.quoted) : picked.some((x) => !x.c.quoted));
      if (!ok()) {
        const fixPool = sameAll
          .filter((c) => Math.abs(c.len - l.len) <= usedTol * l.len)
          .map((c) => ({ c, score: score(c), same: true }))
          .sort((x, y) => x.score - y.score)
          .concat(pool2);
        let at0 = 2;
        for (let i = picked.length - 1; i >= 0; i--) {
          if (!picked[i].same) {
            at0 = i;
            break;
          }
        }
        const fix = fixPool.find((x) => !picked.includes(x) && x.c.quoted === wantQuoted && !picked.some((y) => y.c.text === x.c.text) && !clashes(x.c, [l].concat(picked.filter((_, i) => i !== at0).map((y) => y.c))));
        if (!fix) return null;
        // replace a line filled in from another passage first, so that the same-passage priority is kept whenever possible
        picked[at0] = fix;
      }
      // the recorded tolerance is the smallest step that covers every offered line
      let tolerance = TOLERANCES[TOLERANCES.length - 1];
      for (const tol of TOLERANCES) {
        if (picked.every((x) => Math.abs(x.c.len - l.len) <= tol * l.len + 1e-9)) {
          tolerance = tol;
          break;
        }
      }
      const options = shuffle([l.text].concat(picked.map((x) => x.c.text)));
      return {
        kind: "vernacular",
        itemId: it.id,
        title: it.title,
        ask: "以下白話，對應哪一句原文？",
        vernacular: l.vernacular,
        lineIndex: l.index,
        tolerance,
        samePassage: picked.filter((x) => x.same).length,
        wrongSharing: picked.filter((x) => countShared(stem, x.c.bigrams) > 0).length,
        options,
        correctIndex: options.indexOf(l.text),
      };
    };
    // every possible stem line is built; preferred: (1) the wrong lines come most from the same passage, (2) at least one wrong line shares
    // a 2-character group with the 白話 (so the right line is not the only one that "matches the words"); random among equals
    const built = shuffle(e.lines.filter((x) => vernLineOk(ix, e, x)))
      .map((l) => tryLine(l))
      .filter(Boolean);
    if (!built.length) return null;
    const best = Math.max(...built.map((q) => q.samePassage));
    const top = built.filter((q) => q.samePassage === best);
    return top.find((q) => q.wrongSharing > 0) || top[0];
  }

  // word / comprehension / translation: the passage's own question, the options shuffled again
  function buildOwn(kind, it, ix) {
    const e = entryOf(ix, it);
    const idxs = e.byKind[kind];
    if (!idxs.length) return null;
    const qi = idxs[Math.floor(Math.random() * idxs.length)];
    const q = it.questions[qi];
    const order = shuffle(q.options.map((_, i) => i));
    return {
      kind,
      itemId: it.id,
      title: it.title,
      prompt: q.prompt,
      questionIndex: qi,
      options: order.map((i) => q.options[i]),
      correctIndex: order.indexOf(q.correctIndex),
    };
  }

  // ---- a session -----------------------------------------------------------------------------------------------------------
  function planOk(plan, count, strict) {
    const per = {};
    plan.forEach((s) => {
      per[s.kind] = (per[s.kind] || 0) + 1;
    });
    const n = KINDS.map((k) => per[k] || 0);
    if (count % KINDS.length === 0 ? n.some((x) => x !== count / KINDS.length) : Math.max(...n) - Math.min(...n) > 1) return false;
    for (let i = 0; i + 1 < plan.length; i++) if (plan[i].kind === plan[i + 1].kind) return false;
    // one passage asked twice or more: different kinds, not next to each other
    for (let i = 0; i < plan.length; i++) {
      for (let j = i + 1; j < plan.length; j++) {
        if (plan[i].item.id !== plan[j].item.id) continue;
        if (plan[i].kind === plan[j].kind) return false;
        if (strict && j - i < 2) return false;
      }
    }
    return true;
  }

  // buildQuestions(pool, count, allItems): `pool` = the passages of the chosen level, `allItems` = the whole library (default: all 39)
  function buildQuestions(pool, count, allItems) {
    count = count || QUESTION_COUNT;
    const ix = libraryIndex(allItems || ITEMS);
    const seenIds = new Set();
    const uniq = pool.filter((p) => (seenIds.has(p.id) ? false : (seenIds.add(p.id), true)));
    if (!uniq.length) return [];
    const made = new Map();
    const make = (kind, it) => {
      const key = kind + "|" + it.id;
      if (!made.has(key)) {
        let q = null;
        if (kind === "title") q = buildTitle(it, uniq, ix);
        else if (kind === "vernacular") q = buildVernacular(it, uniq, ix);
        else q = buildOwn(kind, it, ix);
        made.set(key, q);
      }
      return made.get(key);
    };
    const eligible = (kind, it) => !!make(kind, it);

    const draw = () => {
      let items = [];
      while (items.length < count) items = items.concat(shuffle(uniq));
      return shuffle(items.slice(0, count));
    };

    let plan = null;
    for (let attempt = 0; attempt < 160 && !plan; attempt++) {
      const p = planKinds(draw(), KINDS, eligible);
      if (p.every((s) => eligible(s.kind, s.item)) && planOk(p, count, attempt < 100)) plan = p;
    }
    if (!plan) plan = fallbackPlan(uniq, count, eligible);
    return plan.map((s) => make(s.kind, s.item));
  }

  // last resort (a pool too small or too odd for the exact rules): still never an empty or broken question; kind balance and the
  // no-adjacent rule are kept where possible
  function fallbackPlan(pool, count, eligible) {
    const plan = [];
    const used = {};
    KINDS.forEach((k) => (used[k] = 0));
    const perItem = {};
    for (let i = 0; i < count; i++) {
      const prev = plan.length ? plan[plan.length - 1].kind : null;
      const options = [];
      shuffle(pool).forEach((it) => {
        shuffle(KINDS).forEach((k) => {
          if (k !== prev && eligible(k, it) && !plan.some((s) => s.item.id === it.id && s.kind === k)) options.push({ kind: k, item: it });
        });
      });
      if (!options.length) break;
      options.sort((a, b) => (perItem[a.item.id] || 0) - (perItem[b.item.id] || 0) || used[a.kind] - used[b.kind]);
      const s = options[0];
      plan.push(s);
      used[s.kind]++;
      perItem[s.item.id] = (perItem[s.item.id] || 0) + 1;
    }
    return plan;
  }

  const canPractice = (pool) => !!pool && pool.length >= MIN_POOL;

  // for the report / the tests: which lines of a passage can be a title / vernacular stem
  function titleLinesOf(it, allItems) {
    const ix = libraryIndex(allItems || ITEMS);
    const e = entryOf(ix, it);
    return e.lines.filter((l) => titleLineOk(ix, e, l)).map((l) => l.index);
  }
  function vernLinesOf(it, allItems) {
    const ix = libraryIndex(allItems || ITEMS);
    const e = entryOf(ix, it);
    return e.lines.filter((l) => vernLineOk(ix, e, l)).map((l) => l.index);
  }

  window.App.ClassicalProseQuiz = {
    QUESTION_COUNT,
    KINDS,
    MIN_POOL,
    buildQuestions,
    canPractice,
    classifyQuestion,
    titleLinesOf,
    vernLinesOf,
  };
})();
