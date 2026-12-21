// 階段 11a — 文言文選讀「文言字詞」練習的出題邏輯，不含任何畫面程式（沒有 JSX / React），
// 所以 tests/classical-word-quiz.test.js 可以在 node:vm 裏執行。ClassicalProseModule.jsx 只負責把這裏回傳的物件畫出來。
//
// 題庫：src/content/classicalWordContent.jsx 的 CLASSICAL_WORD_ITEMS（題目、4 個選項、答案、解釋全部由資料決定，
// 這裏不改動任何文字，也不另外生成錯誤選項）。
// 程度：題目本身沒有 level，一律跟隨所屬篇章（passageId）在 CLASSICAL_PROSE_ITEMS 或 CLASSICAL_WORD_EXTRA_PASSAGES（階段 11c）內的 level（itemsWithLevel）。
//   某程度沒有任何題時，沿用 QuizUtils.itemsForLevel 的做法：改用全部題目，並由畫面顯示一行提示。
// 程度題數太少（少於 MIN_LEVEL_QUESTIONS = 5）就當作該程度沒有內容：改用全部題目並標示 empty（階段 11a 審核後修正）。
// 一節練習 = QUESTION_COUNT（10）題，題庫不夠就有幾多出幾多；同一節不會有重複的題（id 不重複），
// 而且同一個 (passageId, word) 最多只出一題（階段 11a 審核後修正：同字的另一題選項會洩露答案）。
// 選項次序：跟 FixedQuizFlow 一樣，每次出題把選項重新打亂，correctIndex 隨之重算（選項文字不變）。
// 答錯 -> ClassicalProseModule 把 passageId 放進文言文選讀的錯題本（篇章層級，與 階段 9e 一樣）；答對從不移除錯題。
window.App = window.App || {};

(function () {
  const { shuffle, itemsForLevel } = window.App.QuizUtils;
  const WORD_ITEMS = window.App.Content.CLASSICAL_WORD_ITEMS;
  const PROSE_ITEMS = window.App.Content.CLASSICAL_PROSE_ITEMS;
  const EXTRA_PASSAGES = window.App.Content.CLASSICAL_WORD_EXTRA_PASSAGES || []; // 階段 11c: 只供文言字詞用的全文（不在文言文選讀列表）

  const QUESTION_COUNT = 10;
  const MIN_LEVEL_QUESTIONS = 5; // a level with fewer questions than this counts as "no content" (a session of 1–4 questions is too thin)
  const TYPE_LABEL = { tongjia: "通假字", duoyi: "一字多義", huoyong: "詞類活用", gujin: "古今異義" };

  // every question with the `level` of its passage (a question whose passage is missing gets no level and so never matches a level)
  function itemsWithLevel(items, prose) {
    const byId = {};
    (prose || PROSE_ITEMS.concat(EXTRA_PASSAGES)).forEach((p) => (byId[p.id] = p));
    return (items || WORD_ITEMS).map((w) => ({ ...w, level: byId[w.passageId] ? byId[w.passageId].level : undefined }));
  }

  // 階段 11c: title of a passage (文言文選讀 first, then the 文言字詞-only passages); "" when unknown
  function titleOf(passageId) {
    const p = PROSE_ITEMS.find((x) => x.id === passageId) || EXTRA_PASSAGES.find((x) => x.id === passageId);
    return p ? p.title : "";
  }

  // 階段 11c: true only for passages that exist in the 文言文選讀 library (CLASSICAL_PROSE_ITEMS) — only those may enter its 錯題本
  function isProsePassage(passageId) {
    return PROSE_ITEMS.some((p) => p.id === passageId);
  }

  // { items, empty } for a level filter value ("all" or a level key); same contract as QuizUtils.itemsForLevel, except that a level with
  // fewer than MIN_LEVEL_QUESTIONS questions is also treated as empty (all questions, empty: true). "all" is never affected.
  function poolForLevel(level, items, prose) {
    const all = itemsWithLevel(items, prose);
    const view = itemsForLevel(all, level);
    if (!view.empty && level && level !== "all" && view.items.length < MIN_LEVEL_QUESTIONS) return { items: all, empty: true };
    return view;
  }

  // one question object, options shuffled; the option texts, prompt, sentence and explanation are the data's own
  function buildQuestion(w) {
    const order = shuffle(w.options.map((_, i) => i));
    return {
      itemId: w.id,
      passageId: w.passageId,
      kind: w.type,
      word: w.word,
      sentence: w.sentence,
      prompt: w.prompt,
      options: order.map((i) => w.options[i]),
      correctIndex: order.indexOf(w.answerIndex),
      explanation: w.explanation,
    };
  }

  // `pool`: the question items to draw from (see poolForLevel). Returns up to `count` questions: no question (id) twice and no
  // (passageId, word) twice — the first of each kept after the shuffle, so it stays random. Fewer remain → fewer are asked, never an error.
  function buildQuestions(pool, count) {
    const n = count == null ? QUESTION_COUNT : count;
    const ids = new Set();
    const words = new Set();
    const picked = shuffle(pool || []).filter((w) => {
      const key = w.passageId + "|" + w.word;
      if (ids.has(w.id) || words.has(key)) return false;
      ids.add(w.id);
      words.add(key);
      return true;
    });
    return picked.slice(0, n).map(buildQuestion);
  }

  const canPractice = (pool) => !!pool && pool.length >= 1;

  window.App.ClassicalWordQuiz = {
    QUESTION_COUNT,
    MIN_LEVEL_QUESTIONS,
    TYPE_LABEL,
    itemsWithLevel,
    titleOf,
    isProsePassage,
    poolForLevel,
    buildQuestions,
    canPractice,
  };
})();
