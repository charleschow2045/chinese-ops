// Module 10: 文言文選讀 (Classical Chinese Reading) — standalone, distinct
// from Module 1's 詩詞學習 (poems + a handful of prose excerpts inside a
// generated MC-quiz flow) and Module 6's 中國歷史故事 (vernacular-retold
// stories, no original classical text). Structure mirrors HistoryModule.jsx
// (list -> passage detail -> fixed questions -> back to list), since each
// passage's comprehension questions are hand-authored per item, not
// generated at runtime. The detail view additionally renders a 重點文言字詞
// glossary card and a line-by-line vernacular translation card, styled after
// the 文言文 prose entries in PoetryModule.jsx/poetryContent.jsx.
window.App = window.App || {};

(function () {
  const { useState } = React;
  const { PaperCard, InkButton, Seal, MODULE_ACCENTS, A2, A2BackButton, A2ModuleIcon, useScrollToTop, A2SegControl, LEVEL_FILTERS, A2LevelNotice } = window.App.UI;
  const { itemsForLevel } = window.App.QuizUtils;
  const ACCENT = MODULE_ACCENTS.classicalProse;
  const { FixedQuizFlow, QuestionBlock } = window.App.QuizQuestion;
  const ClassicalProseQuiz = window.App.ClassicalProseQuiz;
  const ClassicalWordQuiz = window.App.ClassicalWordQuiz;
  const { CLASSICAL_PROSE_ITEMS, CLASSICAL_PROSE_LEVEL_LABEL } = window.App.Content;
  const { AudioButtons } = window.App;

  // First two characters of `source`'s book title (skipping the leading
  // 《) — used as the seal-stamp abbreviation on the passage detail card,
  // e.g. "《韓非子．五蠹》" → "韓非".
  function sourceAbbrev(source) {
    return (source || "").replace(/[《》]/g, "").slice(0, 2);
  }

  // ---------------------------------------------------------------------
  // A2 screens. UI text uses A2.font; the classical 原文 lines stay in the serif face. Text >= 13 px (mostly 14-18),
  // every pressable >= 44 px, back buttons are A2BackButton.
  // ---------------------------------------------------------------------
  const A2_LABEL = { fontSize: 16, fontWeight: 900, color: A2.ink, fontFamily: A2.font, margin: 0 };

  function PassageDetailA2({ item, onBack, onStartQuestions }) {
    return (
      <div className="flex flex-col gap-4" style={{ fontFamily: A2.font }}>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <A2BackButton label="← 返回" onClick={onBack} />
          <span style={{ fontSize: 14, fontWeight: 700, color: A2.sub }}>
            {item.source} · {CLASSICAL_PROSE_LEVEL_LABEL[item.level]}
          </span>
        </div>

        <PaperCard className="overflow-visible">
          <Seal label={sourceAbbrev(item.source)} className="absolute -top-3 -right-3 z-10" />
          <h2 style={{ fontSize: 22, fontWeight: 900, color: A2.ink, margin: "0 0 2px", lineHeight: 1.3 }}>{item.title}</h2>
          <p style={{ fontSize: 14, fontWeight: 700, color: A2.sub, margin: "0 0 12px" }}>{item.dynasty}</p>
          <div
            className="rounded-2xl px-4 py-4"
            style={{ background: A2.row, borderTop: `3px double ${A2.cloud}`, borderBottom: `3px double ${A2.cloud}` }}
          >
            <div className="text-lg leading-loose font-serif" style={{ color: A2.ink }}>
              {item.lines.map((l, i) => (
                <p key={i}>{l}</p>
              ))}
            </div>
          </div>
          <AudioButtons text={item.lines.join("")} accent={ACCENT} className="mt-3" />
        </PaperCard>

        <PaperCard>
          <h3 style={{ ...A2_LABEL, marginBottom: 8 }}>重點文言字詞</h3>
          <div className="flex flex-col gap-2">
            {item.glossary.map((g, i) => (
              <p key={i} style={{ fontSize: 15, color: A2.ink, margin: 0, lineHeight: 1.6 }}>
                <span className="font-serif font-bold" style={{ color: A2.accD }}>
                  {g.term}
                </span>
                {g.jyutping && (
                  <span style={{ fontWeight: 700, color: A2.accD }}>
                    {" "}
                    （粵音：{g.jyutping}）
                  </span>
                )}
                {" — "}
                {g.meaning}
              </p>
            ))}
          </div>
        </PaperCard>

        <PaperCard>
          <h3 style={{ ...A2_LABEL, marginBottom: 8 }}>白話語譯（逐句對照）</h3>
          <div className="flex flex-col gap-2">
            {item.lineExplanations.map((exp, i) => (
              <div key={i} className="rounded-xl p-3" style={{ background: A2.row, border: `1px solid ${A2.rowBd}` }}>
                <p className="font-serif font-bold" style={{ fontSize: 15, color: A2.ink, margin: "0 0 4px" }}>
                  {item.lines[i]}
                </p>
                <p style={{ fontSize: 15, color: A2.sub, margin: 0, lineHeight: 1.6 }}>{exp}</p>
              </div>
            ))}
          </div>
        </PaperCard>

        <PaperCard>
          <h3 style={{ ...A2_LABEL, marginBottom: 4 }}>出處及背景</h3>
          <p style={{ fontSize: 16, color: A2.ink, margin: 0, lineHeight: 1.7 }}>{item.background}</p>
        </PaperCard>

        <InkButton accent={ACCENT} className="w-full" onClick={onStartQuestions}>
          開始問答 ✏️
        </InkButton>
      </div>
    );
  }

  function PassageListRowA2({ item, onOpen }) {
    return (
      <button
        onClick={onOpen}
        className="w-full flex items-center gap-3 text-left active:translate-y-[2px] transition-all"
        style={{
          minHeight: 72,
          padding: "10px 14px 10px 12px",
          borderRadius: 22,
          background: A2.glass,
          border: `1px solid ${A2.glassBd}`,
          boxShadow: A2.shadow,
          color: A2.ink,
          fontFamily: A2.font,
          cursor: "pointer",
        }}
      >
        <div
          className="w-11 h-11 flex items-center justify-center font-serif font-black shrink-0"
          style={{ background: A2.sealBg, color: A2.sealInk, borderRadius: 8, fontSize: 14, transform: "rotate(-4deg)" }}
        >
          {sourceAbbrev(item.source)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate" style={{ fontSize: 16, fontWeight: 900, margin: 0 }}>
            {item.title}
          </p>
          <p className="truncate" style={{ fontSize: 14, color: A2.sub, margin: 0 }}>
            {item.source} · {CLASSICAL_PROSE_LEVEL_LABEL[item.level]}
          </p>
        </div>
        <span aria-hidden="true" style={{ fontSize: 22, fontWeight: 900, color: A2.accD }}>
          ›
        </span>
      </button>
    );
  }


  // ---------------------------------------------------------------------
  // 綜合練習 (階段 9e). classicalProseQuiz.jsx builds plain question objects; toQuestion turns one into what QuestionBlock draws.
  // ---------------------------------------------------------------------
  const headingStyle = { fontSize: 15, fontWeight: 700, color: A2.sub, margin: "0 0 8px" };
  const askStyle = { fontSize: 16, fontWeight: 700, color: A2.sub, margin: 0 };
  // the stem (原文 line / 白話) is at least as large as the question text of QuestionBlock (text-xl = 20 px)
  const stemStyle = { fontSize: 20, lineHeight: 1.8, fontWeight: 700, margin: "0 0 8px" };
  const KIND_LABEL = {
    title: "文句猜篇名",
    vernacular: "白話配原文",
    word: "字詞解釋",
    comprehension: "理解題",
    translation: "語譯填空",
  };
  function toQuestion(q) {
    const head = <p style={headingStyle}>{KIND_LABEL[q.kind]}</p>;
    let prompt;
    if (q.kind === "title") {
      prompt = (
        <div>
          {head}
          <p className="font-serif" style={stemStyle}>{q.line}</p>
          <p style={askStyle}>{q.ask}</p>
        </div>
      );
    } else if (q.kind === "vernacular") {
      prompt = (
        <div>
          {head}
          <p className="font-serif" style={{ ...stemStyle, marginBottom: 4 }}>《{q.title}》</p>
          <p style={{ ...stemStyle, fontFamily: A2.font }}>{q.vernacular}</p>
          <p style={askStyle}>{q.ask}</p>
        </div>
      );
    } else {
      prompt = (
        <div>
          {head}
          <p className="font-serif" style={{ ...stemStyle, marginBottom: 4 }}>《{q.title}》</p>
          <p style={{ margin: 0 }}>{q.prompt}</p>
        </div>
      );
    }
    return { itemId: q.itemId, kind: q.kind, prompt, options: q.options, correctIndex: q.correctIndex };
  }

  // A wrong answer puts the passage into the 文言文選讀 錯題本 (passage granularity, like the one-passage flow). A RIGHT answer never takes
  // it out: one question does not show that the whole passage is understood — only a perfect run of the passage's own questions
  // (finishQuestions) clears a mistake. So onAnswerItem is called with `false` only (same rule as 階段 9d).
  function MixedPracticeSession({ pool, onBack, onFinish, onAnswerItem }) {
    const [questions] = useState(() => ClassicalProseQuiz.buildQuestions(pool, ClassicalProseQuiz.QUESTION_COUNT).map(toQuestion));
    const [qIndex, setQIndex] = useState(0);
    const [selected, setSelected] = useState(null);
    const [correctCount, setCorrectCount] = useState(0);
    const [done, setDone] = useState(false);

    const q = questions[qIndex];
    const answered = selected !== null;
    const isLast = qIndex === questions.length - 1;

    function selectOption(i) {
      if (answered) return;
      setSelected(i);
      if (i === q.correctIndex) setCorrectCount((c) => c + 1);
      else onAnswerItem(q.itemId, false);
    }

    function handleNext() {
      if (isLast) {
        setDone(true);
      } else {
        setQIndex((x) => x + 1);
        setSelected(null);
      }
    }

    if (done) {
      return (
        <PaperCard accent={ACCENT} className="text-center">
          <p className="text-5xl mb-2">🎉</p>
          <h2 className="text-xl mb-1" style={{ color: A2.ink, fontWeight: 900, fontFamily: A2.font }}>
            練習完成！
          </h2>
          <p className="text-lg font-bold mb-4" style={{ color: A2.accD, fontFamily: A2.font }}>
            答對了 {correctCount} / {questions.length} 題
          </p>
          <InkButton accent={ACCENT} className="w-full" onClick={() => onFinish(correctCount, questions.length)}>
            完成
          </InkButton>
        </PaperCard>
      );
    }

    return (
      <div className="flex flex-col gap-4">
        <style>{".cp-serif-opts button { font-family: 'Noto Serif TC', serif !important; line-height: 1.7; }"}</style>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <A2BackButton label="← 返回" onClick={onBack} />
          <span style={{ color: A2.sub, fontSize: 14, fontWeight: 700, fontFamily: A2.font }}>
            綜合練習 · 第 {qIndex + 1} / {questions.length} 題
          </span>
        </div>

        <PaperCard accent={ACCENT}>
          <div className={q.kind === "vernacular" ? "cp-serif-opts" : ""}>
            <QuestionBlock q={q} selected={selected} onSelect={selectOption} accent={ACCENT} />
          </div>
          {answered && (
            <InkButton accent={ACCENT} className="w-full mt-4" onClick={handleNext}>
              {isLast ? "完成 🎉" : "下一題 →"}
            </InkButton>
          )}
        </PaperCard>
      </div>
    );
  }

  // ---------------------------------------------------------------------
  // 文言字詞 (階段 11a). classicalWordQuiz.jsx builds plain question objects (options already shuffled); the screen shows the 原句 with
  // the word being asked about marked (bold, accent colour, underline), the prompt, the options (QuestionBlock) and, after the answer,
  // the explanation written in the content file.
  // ---------------------------------------------------------------------
  function SentenceWithWord({ sentence, word }) {
    const at = sentence.indexOf(word);
    if (at < 0) return <span>{sentence}</span>;
    return (
      <span>
        {sentence.slice(0, at)}
        <span style={{ fontWeight: 900, color: A2.accD, borderBottom: `3px solid ${A2.accD}`, paddingBottom: 1 }}>{word}</span>
        {sentence.slice(at + word.length)}
      </span>
    );
  }

  function wordToQuestion(q, titleOf) {
    const prompt = (
      <div>
        <p style={headingStyle}>文言字詞 · {ClassicalWordQuiz.TYPE_LABEL[q.kind]}</p>
        <p className="font-serif" style={{ ...stemStyle, marginBottom: 4 }}>《{titleOf(q.passageId)}》</p>
        <p className="font-serif" style={{ ...stemStyle, wordBreak: "break-word" }}>
          <SentenceWithWord sentence={q.sentence} word={q.word} />
        </p>
        <p style={{ margin: 0 }}>{q.prompt}</p>
      </div>
    );
    return { itemId: q.itemId, passageId: q.passageId, explanation: q.explanation, prompt, options: q.options, correctIndex: q.correctIndex };
  }

  // A wrong answer puts the question's passage into the 文言文選讀 錯題本 (passage granularity, same rule as 綜合練習); a right answer
  // never takes it out.
  function WordPracticeSession({ pool, onBack, onFinish, onAnswerItem }) {
    const [questions] = useState(() => {
      return ClassicalWordQuiz.buildQuestions(pool, ClassicalWordQuiz.QUESTION_COUNT).map((q) => wordToQuestion(q, ClassicalWordQuiz.titleOf));
    });
    const [qIndex, setQIndex] = useState(0);
    const [selected, setSelected] = useState(null);
    const [correctCount, setCorrectCount] = useState(0);
    const [done, setDone] = useState(false);

    const q = questions[qIndex];
    const answered = selected !== null;
    const isLast = qIndex === questions.length - 1;

    function selectOption(i) {
      if (answered) return;
      setSelected(i);
      if (i === q.correctIndex) setCorrectCount((c) => c + 1);
      else if (ClassicalWordQuiz.isProsePassage(q.passageId)) onAnswerItem(q.passageId, false); // 階段 11c: 文言字詞專用篇章不在文言文選讀，不入錯題本
    }

    function handleNext() {
      if (isLast) {
        setDone(true);
      } else {
        setQIndex((x) => x + 1);
        setSelected(null);
      }
    }

    if (done) {
      return (
        <PaperCard accent={ACCENT} className="text-center">
          <p className="text-5xl mb-2">🎉</p>
          <h2 className="text-xl mb-1" style={{ color: A2.ink, fontWeight: 900, fontFamily: A2.font }}>
            練習完成！
          </h2>
          <p className="text-lg font-bold mb-4" style={{ color: A2.accD, fontFamily: A2.font }}>
            答對了 {correctCount} / {questions.length} 題
          </p>
          <InkButton accent={ACCENT} className="w-full" onClick={() => onFinish(correctCount, questions.length)}>
            完成
          </InkButton>
        </PaperCard>
      );
    }

    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <A2BackButton label="← 返回" onClick={onBack} />
          <span style={{ color: A2.sub, fontSize: 14, fontWeight: 700, fontFamily: A2.font }}>
            文言字詞 · 第 {qIndex + 1} / {questions.length} 題
          </span>
        </div>

        <PaperCard accent={ACCENT}>
          <QuestionBlock q={q} selected={selected} onSelect={selectOption} accent={ACCENT} />
          {answered && (
            <div className="rounded-2xl mt-3 px-4 py-3" style={{ background: A2.row, border: `1px solid ${A2.rowBd}`, fontFamily: A2.font }}>
              <p style={{ fontSize: 14, fontWeight: 900, color: A2.sub, margin: "0 0 2px" }}>解釋</p>
              <p style={{ fontSize: 16, color: A2.ink, margin: 0, lineHeight: 1.7 }}>{q.explanation}</p>
            </div>
          )}
          {answered && (
            <InkButton accent={ACCENT} className="w-full mt-4" onClick={handleNext}>
              {isLast ? "完成 🎉" : "下一題 →"}
            </InkButton>
          )}
        </PaperCard>
      </div>
    );
  }

  function ListViewA2({ levelEmpty, filtered, filterLevel, setFilterLevel, mistakes, onlyMistakes, setOnlyMistakes, onBack, openItem, poolSize, poolLabel, onStartMixed, wordCount, wordLabel, wordEmpty, onStartWord }) {
    const mistakeCount = (mistakes || []).length;
    const canMix = ClassicalProseQuiz.canPractice({ length: poolSize });
    return (
      <div className="flex flex-col gap-4" style={{ fontFamily: A2.font }}>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <A2BackButton label="← 返回主頁" onClick={onBack} />
          <div className="flex items-center gap-2">
            <A2ModuleIcon moduleKey="classicalProse" size={44} />
            <h1 style={{ fontSize: 22, fontWeight: 900, color: A2.ink, margin: 0 }}>文言文選讀</h1>
          </div>
        </div>

        <PaperCard>
          <h2 style={{ ...A2_LABEL, marginBottom: 4 }}>綜合練習</h2>
          <p style={{ fontSize: 14, color: A2.sub, margin: "0 0 10px", lineHeight: 1.7 }}>
            由「{poolLabel}」{poolSize} 篇隨機出 {ClassicalProseQuiz.QUESTION_COUNT} 題：文句猜篇名、白話配原文、字詞解釋、理解題和語譯填空。
          </p>
          <InkButton accent={ACCENT} className="w-full" disabled={!canMix} onClick={onStartMixed}>
            開始綜合練習 🎯
          </InkButton>
          {!canMix && (
            <p style={{ fontSize: 14, color: A2.hotInk, margin: "8px 0 0", lineHeight: 1.7 }}>
              目前程度的篇章少於 {ClassicalProseQuiz.MIN_POOL} 篇，未能進行綜合練習。請選擇其他程度。
            </p>
          )}
        </PaperCard>

        <PaperCard>
          <h2 style={{ ...A2_LABEL, marginBottom: 4 }}>文言字詞</h2>
          <p style={{ fontSize: 14, color: A2.sub, margin: "0 0 10px", lineHeight: 1.7 }}>
            由「{wordLabel}」{wordCount} 題隨機出 {Math.min(ClassicalWordQuiz.QUESTION_COUNT, wordCount)} 題：通假字、一字多義、詞類活用和古今異義。
          </p>
          <InkButton accent={ACCENT} className="w-full" disabled={wordCount < 1} onClick={onStartWord}>
            開始文言字詞 🔤
          </InkButton>
          {wordEmpty && <A2LevelNotice level={filterLevel} />}
        </PaperCard>

        <PaperCard>
          <h2 style={{ ...A2_LABEL, marginBottom: 8 }}>程度</h2>
          <A2SegControl options={LEVEL_FILTERS} value={filterLevel} onChange={setFilterLevel} label="程度" />
          {levelEmpty && <A2LevelNotice level={filterLevel} />}
          {mistakeCount > 0 && (
            <button
              aria-pressed={onlyMistakes}
              onClick={() => setOnlyMistakes((v) => !v)}
              className="w-full mt-2 transition-all"
              style={{
                minHeight: 48,
                borderRadius: 999,
                border: 0,
                fontFamily: A2.font,
                fontSize: 16,
                fontWeight: 900,
                cursor: "pointer",
                ...(onlyMistakes ? { background: A2.fireInk, color: "#fff" } : { background: A2.fireBg, color: A2.fireInk }),
              }}
            >
              📝 只看錯題 ({mistakeCount})
            </button>
          )}
        </PaperCard>

        <div className="flex flex-col gap-3">
          {filtered.map((item) => (
            <PassageListRowA2 key={item.id} item={item} onOpen={() => openItem(item.id)} />
          ))}
        </div>
      </div>
    );
  }

  function ClassicalProseModule({ level, mistakes, onBack, onRecordPractice, onAnswerItem }) {
    const [view, setView] = useState("list"); // list | passage | questions | mixed | word
    useScrollToTop(view);
    const [filterLevel, setFilterLevel] = useState(level || "all");
    const [onlyMistakes, setOnlyMistakes] = useState(false);
    const [selectedId, setSelectedId] = useState(null);
    const [mixedPool, setMixedPool] = useState([]);
    const [wordPool, setWordPool] = useState([]);

    // 階段 10: a level with no text at all (中二 for now) shows every level instead, with a one-line note
    const levelView = itemsForLevel(CLASSICAL_PROSE_ITEMS, filterLevel);
    const filtered = levelView.items.filter((it) => !onlyMistakes || (mistakes || []).includes(it.id));
    const selectedItem = CLASSICAL_PROSE_ITEMS.find((it) => it.id === selectedId);

    function openItem(id) {
      setSelectedId(id);
      setView("passage");
    }

    // Same mistake-tracking granularity as HistoryModule: per-passage, not
    // per-question — a perfect run clears it, any wrong answer flags the
    // whole passage for 練習錯題 review.
    function finishQuestions(correctCount, total) {
      onRecordPractice(correctCount, total);
      onAnswerItem(selectedItem.id, correctCount === total);
      setView("list");
    }

    // 綜合練習 (階段 9e): the pool is the passages of the chosen level (「只看錯題」 does not narrow it), fixed when the session starts
    const poolLabel = levelView.empty || filterLevel === "all" ? "全部" : CLASSICAL_PROSE_LEVEL_LABEL[filterLevel];
    function startMixed() {
      setMixedPool(levelView.items);
      setView("mixed");
    }
    function finishMixed(correctCount, total) {
      onRecordPractice(correctCount, total);
      setView("list");
    }

    // 文言字詞 (階段 11a): the questions follow the level of their passage; a level without a question shows all (with a note)
    const wordView = ClassicalWordQuiz.poolForLevel(filterLevel);
    const wordLabel = wordView.empty || filterLevel === "all" ? "全部" : CLASSICAL_PROSE_LEVEL_LABEL[filterLevel];
    function startWord() {
      setWordPool(wordView.items);
      setView("word");
    }
    function finishWord(correctCount, total) {
      onRecordPractice(correctCount, total);
      setView("list");
    }

    if (view === "word") {
      return <WordPracticeSession pool={wordPool} onBack={() => setView("list")} onFinish={finishWord} onAnswerItem={onAnswerItem} />;
    }

    if (view === "mixed") {
      return <MixedPracticeSession pool={mixedPool} onBack={() => setView("list")} onFinish={finishMixed} onAnswerItem={onAnswerItem} />;
    }

    if (view === "passage" && selectedItem) {
      return <PassageDetailA2 item={selectedItem} onBack={() => setView("list")} onStartQuestions={() => setView("questions")} />;
    }

    if (view === "questions" && selectedItem) {
      return (
        <FixedQuizFlow
          questions={selectedItem.questions}
          accent={ACCENT}
          headerLabel={selectedItem.title}
          onBack={() => setView("passage")}
          onFinish={finishQuestions}
        />
      );
    }

    return (
      <ListViewA2
        levelEmpty={levelView.empty}
        filtered={filtered}
        filterLevel={filterLevel}
        setFilterLevel={setFilterLevel}
        mistakes={mistakes}
        onlyMistakes={onlyMistakes}
        setOnlyMistakes={setOnlyMistakes}
        onBack={onBack}
        openItem={openItem}
        poolSize={levelView.items.length}
        poolLabel={poolLabel}
        onStartMixed={startMixed}
        wordCount={wordView.items.length}
        wordLabel={wordLabel}
        wordEmpty={wordView.empty}
        onStartWord={startWord}
      />
    );
  }

  window.App.ClassicalProseModule = ClassicalProseModule;
})();
