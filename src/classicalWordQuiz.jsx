// 階段 11a — 文言文選讀「文言字詞」練習的出題邏輯，不含任何畫面程式（沒有 JSX / React），
// 所以 tests/classical-word-quiz.test.js 可以在 node:vm 裏執行。ClassicalProseModule.jsx 只負責把這裏回傳的物件畫出來。
//
// 題庫：src/content/classicalWordContent.jsx 的 CLASSICAL_WORD_ITEMS（題目、4 個選項、答案、解釋全部由資料決定，
// 這裏不改動任何文字，也不另外生成錯誤選項）。
// 程度：題目本身沒有 level，一律跟隨所屬篇章（passageId）在 CLASSICAL_PROSE_ITEMS 內的 level（itemsWithLevel）。
//   某程度沒有任何題時，沿用 QuizUtils.itemsForLevel 的做法：改用全部題目，並由畫面顯示一行提示。
// 一節練習 = QUESTION_COUNT（10）題，題庫不夠就有幾多出幾多；同一節不會有重複的題（id 不重複）。
// 選項次序：跟 FixedQuizFlow 一樣，每次出題把選項重新打亂，correctIndex 隨之重算（選項文字不變）。
// 答錯 -> ClassicalProseModule 把 passageId 放進文言文選讀的錯題本（篇章層級，與 階段 9e 一樣）；答對從不移除錯題。
window.App = window.App || {};

(function () {
  const { shuffle, itemsForLevel } = window.App.QuizUtils;
  const WORD_ITEMS = window.App.Content.CLASSICAL_WORD_ITEMS;
  const PROSE_ITEMS = window.App.Content.CLASSICAL_PROSE_ITEMS;

  const QUESTION_COUNT = 10;
  const TYPE_LABEL = { tongjia: "通假字", duoyi: "一字多義", huoyong: "詞類活用" };

  // every question with the `level` of its passage (a question whose passage is missing gets no level and so never matches a level)
  function itemsWithLevel(items, prose) {
    const byId = {};
    (prose || PROSE_ITEMS).forEach((p) => (byId[p.id] = p));
    return (items || WORD_ITEMS).map((w) => ({ ...w, level: byId[w.passageId] ? byId[w.passageId].level : undefined }));
  }

  // { items, empty } for a level filter value ("all" or a level key); same contract as QuizUtils.itemsForLevel
  function poolForLevel(level, items, prose) {
    return itemsForLevel(itemsWithLevel(items, prose), level);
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

  // `pool`: the question items to draw from (see poolForLevel). Returns min(count, pool.length) questions, no question twice.
  function buildQuestions(pool, count) {
    const n = count == null ? QUESTION_COUNT : count;
    const seen = new Set();
    const unique = (pool || []).filter((w) => (seen.has(w.id) ? false : (seen.add(w.id), true)));
    return shuffle(unique).slice(0, n).map(buildQuestion);
  }

  const canPractice = (pool) => !!pool && pool.length >= 1;

  window.App.ClassicalWordQuiz = {
    QUESTION_COUNT,
    TYPE_LABEL,
    itemsWithLevel,
    poolForLevel,
    buildQuestions,
    canPractice,
  };
})();
