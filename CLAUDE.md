# Project: 中文學習 App (Chinese Learning App)

A web app to help a Hong Kong student (Primary 5 to Secondary 1 level, so
content difficulty spans a few levels) practice Chinese language and culture
across multiple areas.

## Tech stack
- Single-page web app: React + Tailwind CSS
- No backend — all data stored in browser localStorage (single-device, single-user app)
- Deployed as static site, added to iPad/tablet home screen
- Mobile-first layout
- All UI text and content in Traditional Chinese (繁體中文), **書面語 (formal
  written Chinese) register throughout — not colloquial Cantonese**. Modules
  1–9 originally shipped with Cantonese-register quiz prompts/feedback
  (呢個/咩/嘅/咗/唔/喺 etc.); all of that was converted to 書面語 after user
  feedback. When adding new UI copy or content, write it in 書面語 from the
  start — don't reintroduce colloquial phrasing.
  - **The sneakiest recurring slip is 同 used as "and" between two nouns**
    (e.g. "文具同水壺", "蘋果、麵包同牛奶") — it reads as an easy, natural
    word choice while drafting quickly, but it's colloquial Cantonese; the
    formal equivalent is 和 or 與. This one isn't caught by an obvious
    character blacklist the way 呢/咩/嘅 are, since 同 is *also* correct
    formal Chinese in other roles (同學, 同時, 相同, 共同, 同情, 不同).
    Several instances slipped through the original conversion pass and were
    only caught during later content-expansion work — when writing new
    content, read back any "X同Y" construction and ask whether 同 is being
    used as a coordinating "and"; if so, swap it for 和/與.

### Implementation detail: no build step
- No Node.js required: React, ReactDOM, Babel Standalone, and Tailwind are
  loaded via `<script>` CDN tags (same pattern as the sibling `beetle-care-app`,
  `english-ops`, and `sketch-echo` projects)
- JSX files are plain classic `<script type="text/babel" src="...">` tags,
  loaded in dependency order, sharing a single global namespace object `App`
  (each file attaches what it defines to `window.App.*`) — no ES modules,
  no bundler
- Requires being served over http(s) (not opened via `file://`) because
  Babel Standalone fetches `src` scripts via XHR. Local testing uses
  `.claude/static-server.ps1` (same tiny PowerShell HTTP server used by the
  sibling projects) — run it with
  `powershell -File .claude/static-server.ps1 -Root chinese-ops -Port 5700`
  - **Known quirk: the server is single-threaded** (one blocking
    `AcceptTcpClient()` loop, no concurrency) — `index.html` now loads ~34
    separate `<script>`/content files, and a browser's parallel-connection
    burst on first load can overwhelm it, producing a page full of
    `net::ERR_CONNECTION_RESET`/`ERR_CONNECTION_REFUSED` errors on that
    first attempt. If this happens: kill whatever's holding the port
    (`Get-NetTCPConnection -LocalPort 5700 | Stop-Process -Force` on the
    owning process id) and restart the server fresh — a second load after a
    clean restart succeeds because the browser's connections are no longer
    all racing at once against an already-busy accept loop. This is a
    dev-server-only issue; it doesn't affect the shipped static site.

## Difficulty levels
Four levels (階段 10a added the fourth): `p5` (小五), `p6` (小六), `s1` (中一), `s2` (中二 — covers 中二至中三, never split by year; see "階段 10").
Each module has its own simple level selector/filter so difficulty can scale
within the module; content items are individually tagged with a level.

## Core modules (build in this order — each is largely independent)
1. **詩詞學習 (Classical Poetry)** — ✅ built
2. **作文金句 (Essay Golden Sentences)** — ✅ built
3. **倉頡輸入法教學 (Cangjie Input Method Tutorial)** — ✅ built, standalone
4. **普通話練習 (Mandarin Practice)** — ✅ built, standalone
5. **成語學習 (Idiom Learning)** — ✅ built, game-style, standalone
6. **中國歷史故事 (Chinese History Stories)** — ✅ built, standalone
7. **閱讀理解 (Reading Comprehension)** — ✅ built
8. **修辭手法 (Rhetorical Devices)** — ✅ built
9. **標點符號練習 (Punctuation Practice)** — ✅ built
10. **文言文選讀 (Classical Chinese Reading)** — ✅ built, standalone, 35
    texts across 4 batches (27 + 8 中二 in 階段 10b; see Module 10 details below) — added after the
    original 9 modules, per explicit user feedback that none of them
    actually present original classical-Chinese text with translation +
    glossary + comprehension questions together

Full spec for each module (practice mechanics, content requirements) is in
the original project brief — see "Module details" below for what's already
decided for Module 1; ask before assuming details for unbuilt modules.

## UI system — "A2" (深靛型格 + 磨砂玻璃), FULLY ROLLED OUT (Phase 6 complete, Oct 2026)
The app went through two looks: the first "文房" (scholar's-study: paper / ink / seal colours,
`PaperCard` with a warm border, layered `InkButton`) and then, after the user compared three
mock-ups, **A2** (a pale-lilac gradient page, frosted-glass near-white cards, a deep-indigo header
band, deep-indigo buttons). **A2 is the only look in the code now** — every 文房 branch, the legacy
Tailwind-colour `COLORS`/`Button`/`Card`, `FEEDBACK`/`REVIEW_ACCENT`/`TYPE`, the `A2Context`/`useA2()`
switch and `design-preview/` were deleted in Phase 6d-2. Don't reintroduce a second look or a context switch.
- **Where it lives:** `src/theme.jsx` → `window.App.UI`. Exports:
  - `A2` — colour / gradient / shadow / font tokens (`bg`, `ink`, `sub`, `acc`, `accD`, `glass`, `glassSolid`,
    `row`, `rowBd`, `rowDone`, `ok`, `hot`, `hotInk`, `todayBg`, `fireBg`, `fireInk`, `segTrack`, `barTrack`,
    `sealBg`, `sealInk`, `shieldBg`, `shieldInk`, `shadow`, `font`, …). Font stack: Zen Maru Gothic → Noto Sans TC →
    PingFang HK → PingFang TC → Hiragino Maru Gothic ProN → system-ui; numerals Baloo 2; Noto Serif TC
    (`font-serif`) is kept for quoted classical text, poem lines, example sentences, glossary terms and seals.
  - `A2Card`, `A2Button` (≥ 48 px high, ≥ 16 px text), `A2BackButton` (≥ 48 px high, ≥ 96 px wide, ≥ 16 px bold,
    `label` default 「← 返回」, `onClick`), `A2ModuleIcon` (`moduleKey`, `size`), `A2Background` (fixed gradient +
    3 blurred blobs, mounted once in `Root.jsx`), `MODULE_ICONS` (10 keys = `Storage.MODULES`; `{emoji, tint,
    tintBorder, bar}`), `A2_MIN_FONT_PX = 13`, `A2_MIN_TAP_PX = 44`.
  - `PaperCard`, `InkButton`, `Seal` — the names the module files already used, now **A2-only** (they keep their
    old names on purpose; renaming them would have made the diff huge — a rename is a separate decision).
    `PaperCard` = a near-white `A2.glass` card; `InkButton` = `A2Button` (drops any `!`-prefixed class such as
    `!py-2 !text-sm`, so a caller cannot go below the size floors); `Seal` = the red rotated stamp.
    **`accent` is still passed by every caller but ignored by these A2 components** (kept because
    `AudioButtons.jsx` — which falls back to `MODULE_ACCENTS.essay` — and ~all call sites still pass it).
  - `INK` (the six 文房 colours: `paper`, `ink`, `vermillion`, `bamboo`, `ochre`, `indigo`) and
    `MODULE_ACCENTS` (per-module `solid/dark/tint/tintBorder/on/family`) are kept: Cangjie's 五色 chart,
    History's 出處 tags and every `ACCENT = MODULE_ACCENTS.<moduleKey>` constant still read them.
  - `useScrollToTop(dep)` — a `useLayoutEffect` that calls `window.scrollTo(0, 0)` whenever `dep` changes.
  - `A2SegControl`, `A2Section`, `A2Header`, `A2ListRow`, `A2ReviewButton` — the shared screen pieces listed under "Standard module-file shape".
- **Floors the A2 components enforce (and every new screen must respect):** text ≥ 13 px (body ≥ 14 px),
  pressables ≥ 44 px high, back buttons ≥ 96 × 48, primary buttons ≥ 48 px high. Pinyin with tone marks in
  Mandarin screens uses `A2_PINYIN_FONT` (Noto Sans TC first) because the rounded fonts may lack tone-mark glyphs.
- **Page shell (`Root.jsx`):** one `A2Background` + `A2.bg`/`A2.ink` wrapper for every view; the home screen draws its own
  deep-indigo band (the app-title header is not rendered); other views get a spacer that keeps the safe-area top padding.
  `TestModeBanner` (sticky, above the page) and `NoticeStack` (fixed, bottom) are siblings of the page and use A2 directly.
  `Root` calls `window.scrollTo(0, 0)` on every `view` change.
- **Scroll to top inside a module (Phase 6d-2, commit 3):** each module that has an internal `view` state calls
  `useScrollToTop(view)` right after `const [view, setView] = useState(...)`, so every internal switch — list → detail,
  detail → list (back), teaching → practice, hub → sub-activity — starts at the top. `ReadingModule` uses its own
  `useLayoutEffect` instead: every screen starts at 0 **except** going back from the questions to the passage, which
  restores the saved reading position (`passageScroll`). Steps inside one quiz (next question) are not module views and
  do not reset the scroll, apart from Reading, which also resets per question.
- **Standard module-file shape (copy this for a new module):**
  1. `const { PaperCard, InkButton, Seal, INK, MODULE_ACCENTS, A2, A2BackButton, A2ModuleIcon, useScrollToTop } = window.App.UI;`
     (only what the file uses) and `const ACCENT = MODULE_ACCENTS.<moduleKey>;`.
  2. Shared screen pieces come from `theme.jsx` (destructure them from `window.App.UI`): `A2SegControl` (44 px segmented
     filter), `A2Section` (card with an `<h3>` title), `A2Header` (back button + title + `A2ModuleIcon`), `A2ListRow`
     (72 px list row with a tinted tile) and `A2ReviewButton` (練習錯題 / 只看錯題 as a secondary 48 px chip using
     `A2.fireBg`/`A2.fireInk`). Exception: `CangjieModule.jsx` and `MandarinModule.jsx` keep their own local `A2Section`, which only
     renders the `<h3>` when `title` is truthy (the shared one always renders it) — they were not merged because the code differs.
     Each module file still defines its own `A2_LABEL` / `A2_BODY` style objects (`theme.jsx` has a private copy of `A2_LABEL`).
  3. Text is `fontFamily: A2.font` (inline style); quoted classical text / poems / example sentences use `font-serif`.
     Colours are applied through inline `style` (not Tailwind arbitrary-value classes) so nothing depends on the Play
     CDN's bracket parsing.
  4. Quiz screens go through `QuestionBlock` / `FixedQuizFlow` (`QuizQuestion.jsx`, A2-only, options on `A2.row`,
     ≥ 48 px, correct = `A2.rowDone`/`A2.ok`, wrong = `A2.todayBg`/`A2.hot`). Read-aloud buttons use `AudioButtons`.
  5. Call `onRecordPractice(correct, total)` exactly once when a session finishes (the mission / streak / badge logic
     hooks in there; the module never touches it) and, if the module tracks mistakes, `onAnswerItem`.
  6. To add a module: add its key to `Storage.MODULES` (and, for 每日任務, to the right group in `pickMissions`), an entry in
     `MODULE_ACCENTS` and `MODULE_ICONS` (`theme.jsx`), the content + module `<script>` tags in `index.html` (before
     `Home.jsx`/`Root.jsx`), a `view === "<key>"` branch and a record handler in `Root.jsx`, and — if it has internal views —
     `useScrollToTop(view)`. Home and the backup / badge code pick the module up from `Storage.MODULES`.
- **Cangjie's 五色:** the root chart needs five genuinely distinct tones for the "五色學倉頡" mnemonic, so
  `CangjieModule.jsx` has its own local `CATEGORY_TONES` (keyed by the `rose/orange/amber/emerald/violet` strings in
  `cangjieContent.jsx`) and `TONE_TEXT` (darker text shade of the same hue, because the plain tone text on its tint was ≈ 3 : 1).
- **Per-module notes that still matter:** 文言文選讀 shows a `Seal` with the source book's 2-character abbreviation
  (`sourceAbbrev()`, e.g. "《韓非子．五蠹》" → "韓非"); 成語 shows `MasteryBadgeA2` (a warm panel labelled
  「成語稱號（只計算成語學習的練習）」, deliberately different from the home 科舉稱號 card) and `CharacterPinyinCardA2`;
  歷史 uses category tabs (2-column 48 px pills with counts), `SourceTagA2` (神話與民間傳說 uses the darker ochre `#7A5D20`
  for contrast) and its own local `FormPillA2` (Poetry has the same pill; the old exported `FormPill` / `window.App.PoetryParts` was
  removed); Mandarin's `SpeechDrill` buttons pass `!px-2 !py-2 !text-base`,
  which the A2 `InkButton` drops (each button 295 × 48 at 820 px, 154 × 48 at 390 px).
- **Home (`Home.jsx`), top to bottom:** full-bleed deep-indigo band (`100vw` + `marginLeft: calc(50% - 50vw)`, safe-area top
  padding except in 測試模式) with greeting (早安 5–11 時 / 午安 12–17 時 / 晚安 otherwise, 「，同學」) and the date from
  `today` → 科舉稱號 card (stamp, 「科舉稱號：秀才」, 「累計練習 37 / 45 節」, progress bar, next-step text, seven-step ladder on one
  row; 狀元 shows 「已登狀元」; no 「Lv.」 number) → 今日任務 card → 程度 segmented control + 徽章 entry (up to three earned seals
  labelled 「已獲得」 — the first three in `BADGES` order, not the latest — plus the closest-to-earned badge) → 10 module cards
  (`A2ModuleIcon`, 「第 N 節」 only when `stats.sessions[module] > 0`, 「已精通」 from 100, milestone bar in `MODULE_ICONS[key].bar`,
  「下一里程 N 節」, 「今日任務」 tag, 「答對 N 題 · 錯題 N」 / 未開始) → backup panel. A small `<style>` block (`HOME_CSS`) holds the
  media queries (cloud + 🐲 hidden below 480 px, one-column pair below 620 px), press feedback and the focus ring. Container is
  `max-w-2xl` (640 px on iPad).
- **稱號 and 模組里程 are read-only views of `stats.sessions`** (no stored field, no backup change). **`stats.sessions` only
  counts sessions finished since 每日任務 shipped, so a child with older practice history starts at 童生 / 第 0 節 even if
  `practiceStats` is large (no retroactive credit — the user accepted this).**
  `Storage.jsx` (pure, never writes, never throws; bad values count as 0): `TITLE_TIERS`, `getTitleView(state)` →
  `{ index, key, name, seal, total, currentAt, nextName, nextAt, remaining, ratio, isMax }` (`ratio = total ÷ nextAt`, capped at 1),
  `MODULE_MILESTONES`, `getModuleMilestoneView(state, key)` → `{ sessions, nextAt, ratio, isMastered }`.
  | 稱號 | 童生 | 秀才 | 舉人 | 進士 | 探花 | 榜眼 | 狀元 |
  |---|---|---|---|---|---|---|---|
  | 印章字 | 童 | 秀 | 舉 | 進 | 探 | 榜 | 狀 |
  | 累計節數 ≥ | 0 | 10 | 45 | 100 | 180 | 300 | 600 |
  模組里程 (sessions per module): **5 → 15 → 30 → 60 → 100** (≥ 100 = 已精通). Covered by `tests/titles.test.js` (12 tests).
- **Other A2 screens:** `BadgesScreen.jsx` (exports `BadgesScreenA2` as `window.App.BadgesScreen`; summary card, 6 group sections, earned =
  white tile + red seal + 「✓ 已獲得」, locked = lilac dashed tile with 「？」 and progress; every earned seal is the same red);
  `BackupSettings.jsx` (`A2Card`/`A2Button`, buttons ≥ 48 px); `NoticeStack.jsx` (white card with a coloured edge per kind, 44 px
  「×」 / 「查看徽章 ›」 / 「全部關閉 ×」); `TestModeBanner.jsx` (deep-indigo sticky bar, 44 px buttons).
- **Verification method used for the whole restyle (scripts live in the session scratchpad, NOT in the repo):** Playwright +
  Chromium with React / Babel from npm and a Tailwind-CLI stylesheet in place of the CDN scripts, seeded `Math.random`, frozen
  `Date`, 測試模式 (`?today=2026-10-12`), and a SHA-256 of `#root.innerHTML` per screen compared with the previous commit
  (232 screens across home, backup panel, badges, notices, test banner and every module's list / first question / correct / wrong /
  result). Not verified on a real iPad or with the real CDN / Google Fonts.
- **Phase 6d-2 (final clean-up, 3 commits):** `f5323cd` removed the 文房 branches, `useA2()` switches and helpers only they used from
  the 10 module files; `4bfb402` removed the legacy theme components, the 文房 backdrop, `A2Context` and `design-preview/`;
  the third commit adds `useScrollToTop` and rewrites this file. All three were verified render-neutral against `a8af8f2`
  (232 screens, identical hashes).

## Design notes
- Bright, encouraging, age-appropriate tone (Primary 5 to Secondary 1 student)
- Page colours / cards / buttons follow the A2 system (see "UI system — A2" above); the pre-A2 palettes are gone from the code.
- Font: Zen Maru Gothic first, then "Noto Sans TC" / PingFang HK (Traditional Chinese), "Baloo 2" for numerals, and "Noto Serif TC" for classical
  text and seals — see "UI system — A2" above
- Since the child cannot type Chinese fluently yet, prefer selection-based
  input (multiple choice, drag, tap-to-build) over free typing in modules
  1, 2, 5, 7, 8, 9 — free typing is only appropriate within module 3 (Cangjie
  practice) and module 4 (Mandarin/pinyin)
- Simple navigation: a home dashboard of the 10 modules (2 columns × 5 rows on an
  iPad held upright, 1 column on a phone — see 每日任務 notes), tap a module to open
  it full-screen with a "← 返回主頁" back button (hub-and-spoke, same pattern
  as `english-ops`)
- `src/AudioButtons.jsx` — shared 🔊 普通話 / 🔊 粵語 read-aloud buttons
  (`window.App.AudioButtons`, a `{ text, accent, className }` component —
  `accent` takes a `MODULE_ACCENTS` entry; the A2 `InkButton` ignores it.
  Both buttons are 48 px high A2 buttons). Loads
  `speechUtils.jsx`'s voices once via `getVoicesAsync()` in a `useEffect`,
  picks a voice with `pickMandarinVoice`/`pickCantoneseVoice`, and calls
  `speak(text, voice, fallbackLang)` on click. Originally built inline for
  Module 5's idiom detail view, then extracted here and reused by Module 1
  (reads the whole poem/prose via `item.lines.join("")`) and Module 6 (reads
  `item.story`) after user request. Loads in `index.html` right after
  `speechUtils.jsx` and before `QuizQuestion.jsx` — any new caller must
  appear after that point in load order. If a future module wants this too,
  just import `window.App.AudioButtons` and pass `text` + `accent={ACCENT}`
  (that module's own `MODULE_ACCENTS` entry) — no per-module voice-loading
  needed.
- Shared UI primitives live in `src/theme.jsx` (`A2`, `A2Card`, `A2Button`, `A2BackButton`, `A2ModuleIcon`, `PaperCard`, `InkButton`, `Seal`,
  `INK`, `MODULE_ACCENTS`, `MODULE_ICONS`, `useScrollToTop` — see "UI system — A2") and `src/QuizQuestion.jsx`:
  - `QuestionBlock` — generic multiple-choice renderer with immediate
    feedback; `q.prompt` can be a plain string or a JSX element, so modules
    can render rich prompts (e.g. a whole poem with one line blanked out)
    through the same component. Options are A2 rows (≥ 48 px); correct = `A2.rowDone`/`A2.ok`,
    wrong = `A2.todayBg`/`A2.hot`. Prompt
    text is `text-xl` and option-button text is `text-lg` (bumped up from
    the unstyled ~16px default after user feedback asking for bigger
    exercise text) — since every module renders its practice questions
    through this one component (directly, or via `FixedQuizFlow`), this
    single change affects the question/answer text across all quiz-based
    modules at once. Several modules also build their own custom JSX
    `prompt` with an explicit Tailwind size (e.g. the sentence/clue shown
    above the options) — those don't inherit this wrapper's size and were
    bumped individually alongside this change (`text-lg` → `text-xl` for
    sentence/clue prompts, `text-3xl` → `text-4xl` for Idiom's
    blanked-character display). Cangjie and Mandarin's typing drills don't
    use `QuestionBlock` at all and were left alone — their question text was
    already large (`text-6xl` for the character being asked about) where it
    mattered.
  - `FixedQuizFlow` — steps through a **fixed** `questions` array (list →
    score screen), for modules whose questions are hand-authored per content
    item rather than generated at runtime (History, Reading, ClassicalProse
    — see their module details below). Takes `{questions, accent,
    headerLabel, onBack, onFinish}` — `accent` is passed through but the A2 look
    ignores it. Options are shuffled once per attempt.
- `src/quizUtils.jsx` holds `shuffle`/`sampleOthers`/`sampleWithRepeats`,
  shared by every module that auto-generates MC questions at runtime (see
  Module 1/2/5 details below) — reuse these rather than re-implementing
  per-module random-pick logic.
  - **`sampleWithRepeats(pool, count)` is the only correct way to pick N
    random practice questions from a pool.** A real bug shipped in six
    call sites (Poetry, Essay, Idiom, Rhetoric, Punctuation, and Mandarin's
    Listening drill): each built its question set with
    `for (i=0;i<count;i++) chosen.push(pool[i % pool.length])` — which
    always takes the same deterministic prefix of `pool` in file order
    (only the PRESENTATION order was shuffled afterwards). With `count`
    smaller than the pool, early items (e.g. 江雪, 7th in
    `poetryContent.jsx`) appeared in every single practice session while
    later items never appeared at all — this is what a user reported as
    "every time I open it, it's always 江雪." Fixed by using
    `sampleWithRepeats`, which reshuffles a fresh copy of the pool each time
    it needs to wrap around. If you add a new module with this "pick N from
    a pool" pattern, use `sampleWithRepeats` — never hand-roll the
    `pool[i % pool.length]` loop again.
  - **Two different question-generation shapes exist in this codebase
  — know which one a module needs before copying a pattern:**
  - *Generated at runtime* (Modules 1, 2, 5): questions are built from
    generic content fields via `quizUtils` helpers; adding more content
    items needs no new questions, just the right fields.
  - *Fixed per-item* (Modules 6, 7): each content item carries its own
    hand-authored `questions` array, rendered via `FixedQuizFlow`; adding a
    new item means writing that item's own questions by hand, because its
    facts aren't derivable from a generic field.

## Explicitly out of scope for v1
- No backend, accounts, or login
- No multi-user / classroom features
- Full 150-poem library can come later — started with a smaller curated set

## Module 1 details — 詩詞學習 (built, deepened after user feedback)
- Content: `src/content/poetryContent.jsx` — **54 classical poems** (唐/宋/晉/清)
  + 7 短篇文言文 (Analects excerpt, 陋室銘, 賣油翁, 愛蓮說, 揠苗助長, 記承天寺
  夜遊, 桃花源記節錄), each tagged `level: "p5"|"p6"|"s1"` and
  `type: "poem"|"prose"`. Original spec target is ~150 poems — 54 is a
  meaningful expansion from the initial 20 (via 38, then this 16-poem/
  2-prose "author coverage" batch), not the final count; keep expanding
  using the same template below.
  - **The 16-poem/2-prose expansion batch** was driven by author coverage,
    not just volume: added more representative works by authors already in
    the file (李白 ×2, 杜甫 ×2, 蘇軾 ×2 incl. the prose piece, 王維 ×2), and
    introduced 3 major poets that had zero entries before despite being
    core secondary-school-Chinese figures — 白居易 (3), 陶淵明 (3 incl. the
    prose piece), 李商隱 (4). Every 原文 was verified via `WebSearch` against
    multiple independent sources — several matched Hong Kong Education
    Bureau (`edb.gov.hk`) recommended-passage PDFs directly (月下獨酌其一,
    水調歌頭, 賦得古原草送別, 夜雨寄北), a useful independent check on both
    textual accuracy and HK-curriculum level-appropriateness.
  - **水調歌頭．明月幾時有（節錄）is deliberately excerpted**, unlike every
    other `type: "poem"` entry (all previously full-length): the user's own
    request labelled it "節錄". Uses a literal `"……"` as its own `lines`/
    `pinyin` array entry to mark the omitted middle section, with the
    omitted range spelled out in `background` — do not treat the `"……"`
    entry as a rendering bug; it's intentional and the pinyin-toggle/
    practice-quiz code handles it fine (never gets selected as a fill-blank
    answer since `buildFillBlankQuestion` picks by random index same as
    any other line, but distractor-sampling never targets it specially —
    if this ever surfaces "……" as a distractor option in practice, that's
    a real gap to fix, not expected today since no other poem has that
    exact line).
  - **Classical-prose placement decision**: 記承天寺夜遊 and 桃花源記（節錄）
    went into *this* file's existing 文言文 sub-section (same
    `lineExplanations`/`meaningQuiz` schema as the other 5 prose pieces
    here), **not** `classicalProseContent.jsx` (Module 10) — this file
    already collects short 文言文 excerpts and feeds them into the same
    runtime-generated practice quiz as the poems, whereas Module 10 uses a
    different, heavier schema (`glossary`, hand-authored `questions` array,
    `source`/`dynasty` instead of `author`) for its own standalone fixed-
    question flow. Keep new short classical-prose pieces here going forward
    unless they're specifically meant for Module 10's fixed-question format.
- Every item carries:
  - `explanation` — a short one-sentence paraphrase (still used as the
    fallback if `translation` is absent, and unrelated to `meaningQuiz`)
  - `annotations` — array of `{ term, jyutping?, meaning }`, glossing the
    genuinely hard/uncommon words in the piece (not every word — only what
    a real annotated-poetry reference would footnote). **`jyutping` must be
    a verified Cantonese reading, not a guess** — this project treats wrong
    pronunciation claims as seriously as the Cangjie key-mapping accuracy
    concern (Module 3): verify via a source like jyut.net before adding a
    reading, and omit `jyutping` entirely (keep just `meaning`) for terms
    you can't verify, as was done for 蔞 (couldn't find a reliable jyutping
    source for it).
  - `translation` (poems only) — a fuller modern-Chinese vernacular
    rendering of the whole piece (譯文), in the style of the reference sites
    the user linked (dugushici.com, classicalchineseliterature.org).
    `PoetryModule.jsx`'s detail view shows `translation` under a "譯文"
    heading, falling back to `explanation` if a poem doesn't have one yet.
  - `background`, and (poems only) `meaningQuiz` — a one-sentence paraphrase
    used as the correct option in meaning-based quiz questions (distinct
    from `explanation`/`translation`, which are display-only)
  - prose pieces additionally carry `lineExplanations` (parallel to `lines`)
    for the extra line-by-line depth 文言文 needs, per spec
- `src/PoetryModule.jsx` has three views:
  - **list** — level filter chips (全部/小五/小六/中一) + scrollable list of
    items, tap to open
  - **detail** — full text with a "顯示拼音" toggle, 詞語註釋 (if present),
    譯文/explanation, background, `AudioButtons` (reads the whole poem/prose
    aloud via `item.lines.join("")` — added after user request, reusing the
    shared component built for Module 5, see the shared-primitives note
    above), "開始練習" button
  - **practice** — a **15-question** mixed quiz (階段 9b-2: seven kinds, built by `src/poetryQuiz.jsx` — see "階段 9b" at the end of this
    file; it was 8 questions of three kinds) auto-generated from whichever
    pool is in scope (the current level filter, or all items if the filter
    has fewer than 4 items): fill-in-the-blank (one line of a poem is hidden,
    4 whole-line options — the correct line plus 3 sampled from other poems —
    all tap-to-select, no typing), author MC ("《題目》的作者是誰？"), and
    meaning MC (shows the first line, asks which paraphrase matches), plus 接下句, 詩句配詩題, 字詞註釋 and 朝代. Ends
    on a score screen; results are folded into
    `moduleProgress.poetry.practiceStats` in localStorage.
- Practice questions are **generated at runtime** from the content list
  (author/meaning distractors sampled from sibling items in the same pool)
  rather than hand-authored per poem — this is why every item needs an
  accurate `author`/`meaningQuiz` field even though there's no dedicated
  "questions" array in the content file. Keep this in mind when adding more
  poems: no extra authoring is needed beyond the content fields above (plus
  the new `annotations`/`translation` fields for depth).

## Module 2 details — 作文金句 (built, expanded after user feedback)
- Content: `src/content/essayContent.jsx` — **198 curated golden sentences since 階段 10e (150 + 48 中二; the text below describes the 150)**
  (18 → 60 → 75 → 150 across four rounds; user feedback called the original set "too
  easy, too little"), 50 per theme (描寫/抒情/論說), each tagged
  `level: "p5"|"p6"|"s1"` with a `keyPhrase` (exact substring of `sentence`,
  used for the fill-in-the-blank question — **must be verified as an exact
  substring**, e.g. programmatically via `sentence.includes(keyPhrase)`,
  before shipping a new entry, or the blank-rendering split silently fails),
  a `usage` note (when/why to use it in an essay), and a `scenario` (a short
  writing situation used for the scenario-match question).
- `src/EssayModule.jsx` has three views:
  - **list** — theme filter chips (全部/描寫/抒情/論說) + level filter chips,
    scrollable list, tap to open
  - **detail** — the sentence as a large quote, usage note, applicable
    scenario, "開始練習" button
  - **practice** — a **15-question** mixed quiz (階段 9c: five kinds, 3 of each, built by `src/essayQuiz.jsx` — see "階段 9c" at the end of this
    file; it was 16 questions of three kinds): fill-in-the-blank (the
    `keyPhrase` is blanked out of the sentence, 4 tap-to-select phrase
    options — correct + 3 sampled from other items' `keyPhrase`),
    scenario-match ("情境：...，以下哪一句金句最適合？", 4 whole-sentence options),
    theme classification (shows the sentence, asks 描寫/抒情/論說 — all
    3 themes always shown, shuffled), plus 用法配對 and 情境是非. Same score-screen/persistence pattern
    as Module 1; results go to `moduleProgress.essay.practiceStats`.
- **Practice question count doubled from 8 to 16** per user feedback ("double up the question"); **階段 9c changed it to 15**
  (`EssayQuiz.QUESTION_COUNT`; five kinds × 3). Nothing stored depends on the session length (no stage-based 稱號 here — 科舉稱號 and 徽章
  count finished sessions), so no compatibility measure was needed.
- Like Module 1, questions are generated at runtime from the content fields
  (no hand-authored "questions" array) — adding more golden sentences only
  requires the fields above (`theme`, `level`, `sentence`, `keyPhrase`,
  `usage`, `scenario`), each `keyPhrase` must be an exact substring of its
  `sentence` or the blank-rendering split will silently fail to blank it out.

## Module 3 details — 倉頡輸入法教學 (built)
- **This is the one module (besides Mandarin/pinyin, not yet built) where
  free typing is appropriate** — the child types plain keyboard letters
  (A–Y), never Chinese characters directly, so it doesn't hit the "typing
  Chinese is hard" constraint.
- Content: `src/content/cangjieContent.jsx` — the 24 basic root letters plus
  the special 難 (X) "doesn't fit elsewhere" key, grouped into the 4
  traditional colour-coded categories (哲理科/筆劃科/人身科/字形科) plus the
  難 special group, echoing the "五色學倉頡" visual teaching style. Also holds
  **12 verified compound-character examples** (明=AB, 林=DD, 森=DDD, 炎=FF,
  品=RRR, 早=AJ, 旦=AM, 圭=GG, 昌=AA, 淼=EEE, 二=MM, 三=MMM — expanded from an
  initial 5 after user feedback asked for more), **8 verified 輔助字形
  (auxiliary shapes)** (水/氵, 火/灬, 人/亻, 心/忄, 手/扌, 竹/⺮, 金/丷, 土/士,
  each with common-character examples), and one 速成 (Quick Cangjie) example
  (體: full BBTW → quick BW).
  **Every letter/code in this file was cross-checked against multiple
  independent Cangjie references via web search before being written** —
  unlike a poem's interpretation, a wrong keystroke mapping here would
  actively mis-teach the child, so don't hand-edit these without re-verifying.
- **The 輔助字形 list is deliberately a small verified subset, not a complete
  table** — every Cangjie reference site stores most of its full auxiliary
  shape table as images (hkcards, wikibooks, ifreesite all confirmed
  unextractable as text for most entries), and a WebFetch summarization
  pass over them produces vague, unverifiable paraphrases, not exact
  glyphs. Rather than fabricate uncertain entries, only shapes
  independently confirmed via multiple text-based sources — **and** with a
  concrete example-character list found in text (not guessed from general
  knowledge of the shape) — are included.
  - A second expansion pass (6→8 entries) found `cangjieking.com` — a
    dedicated Cangjie learning site with a genuinely comprehensive
    text-based table (`/learn/radicals-intro`, "119 輔助字形") — which
    cross-confirmed all 6 existing entries verbatim (same examples: 你/他/
    位/作 for 亻, 海/湖/游/泡 for 氵, etc.) and surfaced two new shapes with
    usable text examples: **丷 (金/C)**, examples 公/分/半, and **士
    (土/G)**, examples self-derived from character decomposition (吉=士+口,
    志=士+心, 壯=士+爿) rather than a source's own example list, same
    method already used for the original 6 entries' examples.
  - That same pass also *confirmed the existence* of several more
    auxiliary shapes across 2+ sources — 又 and 氺 (both 水/E), 冂/冖/爫 (all
    月/B), 辶 (卜/Y) — but every source's example-character list for these
    is image-only, so they were deliberately left out rather than paired
    with guessed examples. One source (hkcards.com) separately claimed 亠
    as an auxiliary of 卜/Y, but `cangjieking.com`'s comprehensive table
    lists Y's full auxiliary set *without* 亠 — a direct contradiction
    between sources — so that one was dropped entirely rather than trusted
    either way.
  - If asked to expand this table further, don't guess at any of the
    ~111 remaining auxiliary shapes from general knowledge — the same two
    conditions apply: the shape-to-root mapping needs 2+ independent
    sources, and the example characters need to come from a text source
    (or be individually decomposition-verified, as done for 士 above), not
    assumed from familiarity with the shape.
- Composing arbitrary multi-root characters beyond the 12 verified examples
  is still **out of scope for v1** (would need a verified full Cangjie code
  dictionary); the typing drill's phase 2 samples 8 of the 12 compound
  examples per session (`shuffle().slice(0, 8)`) rather than using all 12
  every time, keeping session length reasonable as this list grows.
- **組字例子（拆解圖）** — each compound example renders a visual
  root-by-root breakdown (`DecompositionDiagram` in `CangjieModule.jsx`):
  one tile per letter in `ex.code`, showing that letter's root character
  above its own letter, joined by "+", ending in "=" and a highlighted tile
  with the resulting character. The letter→root-character lookup
  (`ROOT_CHAR_BY_LETTER`) is **derived from `CANGJIE_ROOTS` at module load
  time, not duplicated as separate data** — this keeps the diagram
  automatically correct if `CANGJIE_ROOTS` is ever edited. Follow this same
  "derive, don't duplicate" pattern for any future visual built from
  already-verified content.
- `src/CangjieModule.jsx` has two views (no level filter — this module isn't
  P5/P6/S1-tiered):
  - **reference** — the colour-coded root chart, the 輔助字形 section, compound
    examples (with the 拆解圖 above), and the 速成 explainer, all on one
    scrollable page; "開始打字練習" button
  - **practice** — a real-typing drill (16 questions): phase 1 (8 questions)
    shows a root character and asks the child to type its letter; phase 2
    (8 questions, sampled from the compound examples) asks the child to type
    the full code for a compound character. Uses a plain `<input>` (uppercase,
    case-insensitive check), not the MC `QuestionBlock` — this is the first
    module using free-text input. Same score-screen/persistence pattern as
    Modules 1–2; results go to `moduleProgress.cangjie.practiceStats`.
- No other module currently requires the child to type Chinese, so there's
  no cross-module "link back to Cangjie if stuck" wiring yet — revisit this
  when a future module (e.g. Writing, if added) needs free Chinese text entry.

## Module 4 details — 普通話練習 (built)
- **This is the other module (besides Cangjie) where free typing is
  appropriate** — the 拼音默寫 drill has the child type plain pinyin letters
  (no tone marks required), never Chinese characters.
- Content: `src/content/mandarinContent.jsx` — 22 words + 6 short sentences,
  each with `hanzi`, `pinyin` (tone marks, for display), `meaning`, and
  `level`. Sentences are tagged `kind: "sentence"` and used only for the
  reading-aloud drill; words are `kind: "word"` and used for listening,
  pinyin-writing, and speaking.
- `src/speechUtils.jsx` — shared TTS/recognition helpers: `getVoicesAsync`
  (voice lists load async in most browsers) + `pickMandarinVoice` (prefers
  `zh-CN`, falls back to any `zh*` voice), `speak(text, voice)`,
  `normalizePinyin` (strips tone-mark diacritics via NFD decomposition, then
  a combining-marks regex built from `String.fromCharCode(0x0300)` through
  `String.fromCharCode(0x036f)` — **deliberately not written as a literal
  backslash-u escape sequence in source**, because hand-editing tools kept
  silently corrupting that escape (into raw invisible Unicode characters, or
  a doubled backslash) when this file was edited; the numeric-char-code form
  sidesteps the whole bug class — see the comment above `DIACRITICS_RE`),
  `normalizeHanzi` (strips punctuation/whitespace for recognition-transcript
  comparison), `isRecognitionSupported`, `createRecognizer`.
- `src/MandarinModule.jsx` has a home hub (level filter + 5 activity cards)
  plus five practice views, all reading from the same level-filtered pool
  (falls back to the full unfiltered list if a level+kind combo has too few
  items for a drill):
  - **聆聽練習 (Listening)** — MC via the shared `QuestionBlock`: TTS speaks
    a word (auto-plays on question change, plus a 🔊 重播 replay button),
    child taps the matching hanzi from 4 options.
  - **拼音默寫 (Pinyin writing)** — free-text input, checked via
    `normalizePinyin` so tone marks aren't required (types "nihao" or
    "ni3hao3", both match "nǐ hǎo").
  - **朗讀練習 (Reading aloud)** / **說話練習 (Speaking)** — share one
    `SpeechDrill` component (sentences vs. words is the only difference):
    🔊 播放示範 (TTS model playback), 🎙️ 開始錄音 (attempts
    `SpeechRecognition`, `lang: "zh-CN"`, comparing the transcript to the
    target via `normalizeHanzi`), and an always-visible manual "我已經讀了"
    fallback. Mirrors `english-ops`'s Speaking-module reliability pattern:
    explicit `getUserMedia` permission request before starting recognition,
    try/catch around `rec.start()`, a 7-second hard timeout, graceful
    messages (書面語, not colloquial — see the register note near the top of
    this file) for every failure path — denied mic, unsupported browser,
    recognition error, or timeout. Manual
    fallback answers count toward `attempts` but not `correct` (self-report,
    ungraded — there's no way to verify pronunciation without a real
    recognition match).
  - **拼音輸入法 (Pinyin IME)** — added after user feedback asking for a
    section teaching how to type Chinese via pinyin (distinct from 拼音默寫,
    which only tests knowing a word's pinyin spelling). Content lives in
    `src/content/pinyinImeContent.jsx`: a foundational **`PINYIN_IME_BASICS`**
    card (added after a follow-up review found the intro "開門見山" jumped
    straight to the typing mechanic without ever explaining what pinyin
    *is* — a real gap for a complete beginner), then the operational intro
    (`PINYIN_IME_INTRO`, `PINYIN_IME_EXAMPLE`, `PINYIN_IME_WHY_CANDIDATES`),
    both shown via `PinyinIMEIntro` before the drill, then
    `PINYIN_IME_HOMOPHONE_ITEMS` (13
    items) — each a `clue` sentence with a blanked character, that
    character's toneless `pinyin`, and 4 `candidates` (real 同音字 —
    homophones sharing that *exact* toneless spelling) including the
    `correct` one. `PinyinIMEDrill` runs each item as **two stages**: type
    the toneless pinyin (free text, checked via `normalizePinyin`, same as
    拼音默寫), then — simulating what a real pinyin IME does next — pick the
    right character from the candidate list via `QuestionBlock` (built
    inline as `{prompt, options, correctIndex}`). Both stages count toward
    `moduleProgress.mandarin.practiceStats` (`totalSteps = questions.length * 2`).
    **Every candidate set must share the exact same toneless pinyin as the
    target** — this is what makes the drill realistic (in real pinyin IMEs,
    homophone confusion is the whole reason candidate lists exist), so
    verify any new item's candidates the same way before adding them.
  - **`PINYIN_IME_BASICS`** covers three things, deliberately non-overlapping
    with `EXAMPLE` (demonstrates picking a candidate for a whole word) and
    `WHY_CANDIDATES` (explains 同音字): (1) `whatIsPinyin` — pinyin is a
    romanization system for Mandarin pronunciation, not English spelling;
    (2) `syllableStructure` + `examples` (an array, currently 好=h+ao and
    媽=m+a) — a syllable is 聲母 (initial, consonant-like) + 韻母 (final,
    vowel-like); (3) `toneNote` — clarifies that "不需要輸入聲調" in this
    drill means typing bare romanized letters only, no tone-mark diacritics
    (ā/á/ǎ/à), not that pinyin itself lacks tones. If adding more example
    syllables, keep the `{ syllable, initial, final, char }` shape so
    `PinyinIMEIntro`'s render (splits into 聲母/韻母 tiles) doesn't need
    changes.
  - Verified end-to-end in-browser including the mic-denied path (this
    sandbox has no real microphone) — confirms the catch block engages
    cleanly with no console errors, not just that the code looks right.
- No level-tiering scaling logic beyond filtering which pool items are
  eligible — difficulty comes entirely from which items are in the content
  file at each level, same as Modules 1–2.

## Module 5 details — 成語學習 (built, expanded four times after user feedback)
- Content: `src/content/idiomContent.jsx` — **823 idioms total since 階段 10j** (756 + 67: 小五 +30, 中二 +37 — see "階段 10j" at the end of this file; 756 since 階段 10f = 696 + 60 中二; the text below describes the 696: 653 + 58 added by 階段 8b = 711, then −15 +0 by 階段 8d — see "階段 8d" at the end of this file; **270 carry `origin`**: 158 + 54
  補上 + 58 new — see "階段 8b" at the end of this file; the tier descriptions below describe the 653 before 8b). Three tiers
  of depth, all sharing the same base fields (`idiom`, `pinyin`, `level`,
  `meaning`, `clue`):
  - **The original 39** (curated, first expansion) additionally carry
    `origin` (the story/背景, deliberately never names the idiom itself —
    see below) and, for 15 of them, `annotations` (rare/multi-reading
    character Cantonese pronunciation notes, individually verified via
    jyut.net — see the notes further down, unchanged from before).
  - **495 more** (second, much larger expansion — user feedback explicitly
    asked for "at least 500-800 成語" and, when asked whether to keep full
    per-item depth or push for volume, **chose volume over depth**) use a
    **lighter schema**: only `idiom`/`pinyin`/`level`/`meaning`/`clue`, no
    `origin` or `annotations`. This was a deliberate, user-approved
    trade-off — see the two `AskUserQuestion` answers in this session:
    "Push for 500-800, minimal depth" and "Enhance current MC game
    (recommended)" (not a full crossword-puzzle engine). Because pinyin for
    ~500 idioms couldn't each be individually externally verified the way
    the smaller curated set was, treat this batch's pinyin as best-effort
    rather than dictionary-checked — spot-check before relying on any
    single entry for teaching a hard reading.
  - **119 more** (third expansion, "修改要求4" — user compared `IDIOM_ITEMS`
    against a real P6 chengyu textbook's table of contents, organised by
    stroke count, and named 122 specific idioms present in the textbook but
    missing here). Unlike the 495-item lighter-schema batch, this tier
    **does carry `origin`**, and every `meaning`/`origin` pair was
    individually web-verified (not written from memory) against Taiwan's
    Ministry of Education 《成語典》 (dict.idioms.moe.edu.tw) and/or 漢典
    (zdic.net), per the user's explicit no-fabrication instruction for this
    batch ("每個成語嘅 meaning、origin 一定要上網核實，唔好靠記憶老作"). All
    119 are tagged `level: "p6"` per user instruction (no per-item level
    judgment). 3 of the user's original 122 named idioms were skipped as
    variant-character duplicates of existing entries, confirmed via
    `AskUserQuestion` (user chose to skip rather than add near-duplicates):
    卧薪嘗膽/**臥薪嘗膽** (already present), 螳臂擋車/**螳臂當車** (already
    present), 鷸蚌相持/**鷸蚌相爭** (already present) — bold form is the one
    already in the file.
  - **`origin` and `annotations` are both optional now** — `IdiomDetail` in
    `IdiomModule.jsx` renders the 出處及故事 card and the 難字讀音 card only
    `{item.origin && (...)}` / `{item.annotations && (...)}`. Don't assume
    every idiom has a background story; most of the 495-item lighter-schema
    batch don't (the 119-item batch above does).
  - **No idiom in this file may contain a comma or non-4/5/6-character
    punctuation** — the practice game's fill-the-missing-character question
    blanks out one character by array index (`item.idiom.split("")`), so a
    comma-containing phrase (e.g. a two-clause proverb like
    "頭痛醫頭，腳痛醫腳") would sometimes blank the comma itself. One such
    entry was caught and removed during content review; check for this
    before adding idioms outside the standard 4-character form.
  - Level split heuristics: the 495-item batch spans 94×p5, 194×p6, 246×s1
    (heuristic difficulty judgment, not individually reasoned per item like
    the original 39); the 119-item batch is entirely `p6` per explicit user
    instruction, not a difficulty judgment call.
- **`pinyin` (Hanyu Pinyin, with tone marks, one space-separated syllable
  per character)** — the one-syllable-per-character spacing convention is
  load-bearing: `CharacterPinyinCard` in `IdiomModule.jsx` does
  `item.pinyin.split(" ")` and zips it against `item.idiom.split("")` to
  render the per-character pinyin/hanzi tiles (see below) — breaking that
  1:1 spacing on a new entry will misalign the display.
- **`annotations` (optional array of `{term, jyutping, meaning}`)** — added
  for idioms containing a genuinely rare character or a character whose
  Cantonese reading changes with meaning, per user feedback asking for
  pronunciation teaching (their example: 櫝 in 買櫝還珠, verified `duk6`).
  15 of the 39 idioms carry this field, e.g.:
  - Rare characters: 竽(jyu4, 濫竽充數), 璧(bik1, 完璧歸趙), 荊(ging1,
    負荊請罪), 釜(fu2, 破釜沉舟), 顰(pan4, 東施效顰), 螳(tong4, 螳臂當車),
    邯鄲(hon4 daan1, 邯鄲學步), 鷸/蚌(wat6/pong5, 鷸蚌相爭), 狽(bui3,
    狼狽為奸), 諱(wai5, 諱疾忌醫), 罄(hing3, 罄竹難書)
  - **Multi-reading characters** (same character, different Cantonese
    reading depending on meaning — arguably the most valuable "how to
    speak" teaching of the batch): 好 reads `hou3` when it means "to like"
    (葉公好龍) vs `hou2` for "good"; 塞 reads `coi3` for "frontier/fortress"
    (塞翁失馬) vs `sak1` for "to block"; 彈 reads `taan4` for "to play [an
    instrument]" (對牛彈琴) vs `daan6` for "bullet". Each annotation states
    the contrast explicitly, not just the reading in isolation.
  - **Every reading here was verified via a live Cantonese pronunciation
    dictionary (jyut.net) before being added** — this rigor applies to the
    original 39's `annotations` specifically; it was not repeated for the
    495-item lighter-schema batch (see above), since the user explicitly
    chose volume over per-item depth for that batch.
- **`origin` never names the idiom, and `clue` is written distinctly from
  `meaning`** — both are deliberate: the guessing game prompts from `clue`,
  not `origin`, but chengyu origin stories conventionally end with "...後人
  就用『XX』來比喻" (naming the idiom) — if `origin` text is ever reused as a
  game prompt later, it would leak the answer. Keep origin text
  idiom-name-free when adding more entries with this field.
- `src/IdiomModule.jsx` has three views (list/detail/practice, same shape as
  Modules 1–2):
  - **list** — level filter chips, a `MasteryBadge` (see below), scrollable
    list, tap to open
  - **detail** — `CharacterPinyinCard` (per-character pinyin-over-hanzi
    tiles, plus 🔊 普通話 / 🔊 粵語 pronunciation buttons — see below),
    meaning, 難字讀音 (annotations, if present), origin story (if present),
    "開始成語猜猜" button
  - **practice** — a **15-question** "成語猜猜"-style mixed game (階段 9b-1: five kinds, 3 of each, built by `src/idiomQuiz.jsx` — see "階段 9b"
    at the end of this file; it was 8 questions of three kinds), all
    tap-to-select (idioms are one of the modules where free typing is
    *not* appropriate, per the design brief): guess-the-idiom-from-clue
    (`clue` shown, 4 idiom options), match-idiom-to-meaning (idiom shown,
    4 meaning options), fill-the-missing-character (one character of
    the idiom blanked, 4 character options sampled from other idioms'
    characters), 故事猜成語 (the `origin` shown) and 是非判斷. Same score-screen/persistence pattern as earlier modules;
    results go to `moduleProgress.idiom.practiceStats`.
- Like Modules 1–2, questions are generated at runtime from the content
  fields (no hand-authored "questions" array) — adding more idioms only
  requires the base fields (`idiom`, `pinyin`, `level`, `meaning`, `clue`);
  `origin`/`annotations` are optional extras, not required.
- **`CharacterPinyinCard`** (in `IdiomModule.jsx`) renders one tile per
  character (pinyin syllable above, hanzi below) plus the shared
  `AudioButtons` component (see the shared-primitives note near the top of
  this file), in the style of the reference idiom-app screenshots the user
  shared. `pickCantoneseVoice` (falls back to any `zh*` voice if no
  `zh-HK` voice is installed) and `speak(text, voice, fallbackLang)`'s
  third parameter were both added to `speechUtils.jsx` for this feature —
  `AudioButtons` was originally written inline here, then extracted once
  Poetry and History needed the same read-aloud capability.
- **科舉 scholarly-title mastery badges, now stage-based (not
  correctness-gated)** — after building this once against raw correct-answer
  count, it was reworked when the idiom bank/game redesign request
  explicitly asked for a "complete level N" style like the reference
  screenshots (完成第X關), where a finished session always advances
  progress regardless of score. `MASTERY_TIERS` in `idiomContent.jsx` is
  now `{ minStages, title, emoji, blurb }` spanning 童生 → 秀才 (3) → 舉人
  (8) → 進士 (15) → 探花 (25) → 榜眼 (40) → 狀元 (60), where a "stage" is
  one completed practice session, not one correct answer.
  `getIdiomMasteryTier(stagesCompleted)` / `getNextIdiomMasteryTier(...)`
  work the same as before, just re-keyed. `IdiomModule.jsx`:
  - `stagesCompleted` is derived, not stored separately:
    `Math.floor(practiceStats.attempts / 8)` — safe because
    `Storage.recordPracticeResult` always adds the full `total` to `attempts` regardless of how many were answered
    correctly. **階段 9b changed the session length from 8 to 15 questions but NOT this unit:** the 8 is now
    `IdiomQuiz.STAGE_SIZE` (idiomQuiz.jsx, "legacy stage"), `IdiomQuiz.stagesFromAttempts(attempts)` is the one place that applies it, and a
    finished session adds 15 to `attempts`. So nobody's existing 成語稱號 drops (e.g. `attempts` 80 is still 10 stages = 舉人); the price is that
    a title now needs fewer *sessions* than before (秀才: 24 questions = 2 sessions instead of 3). `IdiomQuiz.sessionsToReach(attempts, minStages)`
    gives the 「再完成 N 次成語練習」 number. If `STAGE_SIZE` ever changes, stage counts computed from *old* `attempts` shift retroactively.
  - Shows a `MasteryBadge` card (current tier + emoji + blurb + "再完成 N
    次練習，即可晉升為「X」！") on the list view, computed from
    `priorAttempts` (`practiceStats.attempts` before the current session).
  - On the practice completion screen, compares the tier at `priorAttempts`
    vs. `priorAttempts + 15` (always the full session, not the correct count, since finishing a
    session — right or wrong — always advances the same amount); if they differ,
    shows the level-up congratulation ("恭喜！你晉升為「X」了！") with the
    new tier's emoji instead of the generic "練習完成！" message.
  - `practiceStats` is passed into `IdiomModule` from `Root.jsx` (the only
    module with a badge derived from cumulative stats) — follow this same
    prop-threading pattern rather than reading localStorage directly inside
    a module, if another module gets a similar reward system.
  - Verified end-to-end in-browser after the rework: badge renders the
    right tier/progress text, and forcing `practiceStats.attempts` to 16
    (2 stages) then completing one session — **deliberately answering only
    2 of 8 correctly** — still produced "恭喜！你晉升為「秀才」了！",
    confirming progression is stage-gated, not correctness-gated. No
    console errors on list, detail (including the 🔊 buttons), or practice
    views.

## Module 6 details — 中國歷史故事 (built, expanded twice after user feedback)
- **This module works differently from Modules 1/2/5** — per spec ("simple
  comprehension questions after each story"), it does NOT auto-generate a
  randomized cross-story quiz. Each story carries its own fixed
  `questions` array (hand-authored, since facts are unique per story),
  answered in a straight read-then-answer flow: list → read the story →
  answer that story's own questions → completion summary → back to list.
- Content: `src/content/historyContent.jsx` — **36 stories** (10 original +
  10 s1-level additions from the first expansion + **16 more p5/p6-level
  additions** from a second expansion — user feedback said p5/p6 coverage
  was "too little, too simple, at least 20-30 sample", and the original
  8 p5/p6 stories fell well short). Level split: **12×p5, 12×p6, 12×s1**
  (24 combined p5+p6, within the requested 20-30 range). Each item is
  tagged `level: "p5"|"p6"|"s1"` with `title`, `period`, `story`, and a
  fixed `questions` array (2–4 items each; every question is
  `{ prompt, options, correctIndex }`, same shape `QuestionBlock` expects
  elsewhere).
  - The **original 10** are simple children's-story/fable style (大禹治水,
    孟母三遷, 曹沖稱象, 司馬光砸缸, 木蘭代父從軍, 烽火戲諸侯, 三顧茅廬,
    荊軻刺秦王, 貞觀之治, 岳飛精忠報國) — kept for p5/p6 variety.
  - The **10 s1 additions** (first expansion) are deliberately
    secondary-school-level political/military history rather than fables —
    reforms, wars, and dynastic turning points, with comprehension
    questions that probe cause-and-effect/significance, not just plot
    recall: 商鞅變法, 秦始皇統一六國, 鴻門宴, 赤壁之戰, 淝水之戰, 玄武門之變,
    安史之亂, 王安石變法, 鄭和下西洋 (p6 — the one gentler entry in this
    batch), 靖康之難. All 9 of the harder ones are tagged `s1`.
  - The **16 p5/p6 additions** (second expansion) are well-known,
    kid-friendly fables/mythology/simple history episodes distinct in tone
    from the s1 batch: 8×p5 (精衛填海, 女媧補天, 后羿射日, 孔融讓梨, 鐵杵磨成針,
    卧冰求鯉, 望梅止渴, 鑿壁偷光 — mythology + moral fables) and 8×p6 (程門立雪,
    囊螢映雪, 田忌賽馬, 完璧歸趙, 負荊請罪, 樂不思蜀, 卧薪嘗膽, 文成公主入藏 —
    slightly more history-context but still simple). Some of these overlap
    in subject with Module 5's idiom bank (e.g. 完璧歸趙, 負荊請罪, 卧薪嘗膽,
    望梅止渴 also exist as idioms) — that's intentional cross-module reuse
    at different depth, not a conflict to resolve.
- `src/HistoryModule.jsx` has three views: **list** (level filter chips) →
  **story** (read the story, `AudioButtons` reading `item.story` aloud —
  added after user request, same shared component as Module 1, "開始問答"
  button) → **questions** (renders `item.questions` via the shared
  `FixedQuizFlow` — see the QuizQuestion.jsx note above; this used to be a
  hand-rolled copy of that stepping logic before Module 7 needed the
  identical shape and it got extracted). Results go to
  `moduleProgress.history.practiceStats`.
- Adding more stories requires writing that story's own 2–4 questions by
  hand (unlike Modules 1/2/5, there's no generic field this module can
  auto-derive questions from — the whole point is testing comprehension of
  facts specific to that one story).

## Module 7 — 閱讀理解 REBUILD (COMPLETE: 22 passages in phases 1+2, +12 in 階段 7 C 批 = 34)
User asked for a full rebuild modelled on real textbooks (樂思 P.6 26週 and
領先中文 閱讀理解50篇 小五; the user shared screenshots of both): longer
passages, and a two-part question set with tagged skills and marks. Phase 1
= 6 sample passages (approved); Phase 2 = the other 16. **All 22 passages
now use the new format and ids end `-v2`; the old-format `questions` /
`FixedQuizFlow` branch in ReadingModule.jsx is dead code kept as a fallback.**
Not yet committed/pushed until the user says so.
- Passage fields: `passage` (array of paragraphs, shown with ①②③; an entry is a string, or — 階段 8a, see below — `{ text, align: "right", numbered: false }`),
  `genre`, `focus` (學習重點), `vocab` (詞語角), `comprehension` (理解能力)
  and `language` (語文能力). Question `kind`: `mc` (4 options) | `multi`
  ("哪兩項", 5 options, answer = 2 indices, all-or-nothing) | `open`
  (申述題); each has `skill` (重整/解釋/伸展/評鑑; language: 成語解釋/詞語解釋/
  修辭手法/詞語運用/語文運用/說明方法/文言句意) and `marks`.
  `mc`/`multi` have `answer` + `explanation`; `open` has `points`,
  `scheme`, `modelAnswer`, `hint`. Every passage: 6–7 理解 questions
  (mc + 1 multi + 1–2 open) and 3 語文 mc; total 11–15 marks.
- `ReadingModule.jsx`: options of mc/multi are **shuffled once per attempt**
  (`shuffleOptions`, answer remapped) so authored answer positions don't
  leak — never write explanations that refer to option letters (A/B/C).
  Open questions are **self-marked**: the child writes an answer (optional),
  reveals the reference points + model answer, then rates themselves
  全部答到 / 答到一部分 (ceil(marks/2)) / 未答到. Score is in marks;
  `onFinish(fullMarkQuestions, totalQuestions)` feeds per-passage mistake
  tracking (perfect = every question full marks). Mistake ids of retired
  passages are ignored (`liveMistakes`).
- Word counts (漢字, excl. punctuation): p5 399–537, p6 484–702, s1 596–745.
- Facts web-verified before writing: cats sleep 12–16 h and are crepuscular;
  HK water (Dongjiang ~70–80%, seawater flushing); 大館 (see above);
  rainbow (refraction–reflection–refraction, sun behind observer, 副虹
  reversed); stars invisible by day due to atmospheric scattering; HK tram
  opened 30 Jul 1904, ~13 km Kennedy Town–Shau Kei Wan, 165 double-deckers,
  only all-double-deck tram system, first double-deckers 1912; hiccups
  (diaphragm spasm, glottis closes; >48 h → see doctor); 曾子殺彘
  (《韓非子·外儲說左上》「嬰兒非與戲也」) and 《論語·為政》「人而無信，不知其可也」;
  防騙易 18222 (ADCC, consultation only; report at police station);
  MIT/Science 2018 fake-news study (126,000 cascades, six fact-checkers, false
  news ~70% more likely retweeted, ~6× faster to 1,500 people, humans not bots).
  Story passages (記敘文) are fictional; 荀子「鍥而不舍，金石可鏤」 and the
  李白「鐵杵磨成針」 legend are quoted as 相傳.

### 階段 7 C 批 — 閱讀理解 22 → 34 passages (小五 12 / 小六 10 / 中一 12) — reviewed and approved by the user, MERGED into master (with one follow-up: moca-li-de-liang-mian-v2 C4 option 「工程師」→「人類」)
Content-only change (`readingContent.jsx`, `tests/content.test.js`, this file; `ReadingModule.jsx` untouched — nothing there depends on
the `genre` string, it is only displayed). Ids end `-v2`. Format identical to the other 22 (`passage` paragraphs, `focus`, `vocab` 2 (小五) / 3
(小六, 中一), `comprehension` 6 (小五) / 7, `language` 3; every passage has mc + multi + open; skills only from the existing names).
- **New `genre` values** (displayed as 「小五 · 實用文（通告）」): 實用文（通告）, （書信）, （電郵）, （建議信）. 實用文 passages are 300–500 字; the rest
  follow 小五 450–620 / 小六 540–810 / 中一 690–850.
  - **How 實用文 renders (updated by 階段 8a):** every notice / letter part (稱呼, 結語, 祝頌語, 主旨 …) is its own `passage` entry with its own ①②③ number and
    counts in "第 N 段"; the last two entries (署名, 日期) are `{ text, align: "right", numbered: false }` — right-aligned, no number, not counted.
- **The 12:** 小五 — 閱讀嘉年華通告, 給小欣的慰問信, 小廚師的第一碗麵 (記敘文), 樹木的年輪 (說明文). 小六 — 查詢參觀回收中心的電郵, 外公的算盤 (記敘文), 海水為甚麼是鹹的,
  紙的故事 (說明文). 中一 — 建議舉辦舊物交換日 (建議信), 摩擦力的兩面, 指南針與磁偏角 (說明文), 寬容不是軟弱 (議論文). The 記敘文 and 實用文 are fictional (the
  names 新苗小學, 綠田回收中心 and all people are invented; dates are fictional and every 星期 matches the real 2026 calendar).
- **Facts the 說明文 / 議論文 rely on** (kept to what does not change; checked against general references and, where noted, a web search in this session):
  - 年輪: 形成層 adds a ring of new wood each year; 春季至初夏 wood is larger-celled and lighter, 夏末和秋季 smaller-celled and darker, growth mostly pauses in 冬季; one light + one dark = one year in
    places with distinct seasons; ring width reflects drought / cold; the 生長錐 takes a core without felling (web search confirmed increment boring and that
    many tropical trees have no clear annual rings).
  - 海水: average salinity ≈ 35 g per kg (3.5 %); 氯化鈉 is the largest part; salts come from rock weathering carried by rivers and from the sea floor
    (volcanoes, hot springs); evaporation removes water, not salt; a part of the salt is removed again by settling into sea-floor sediment (no claim about organisms taking up salt — an independent review found that overstated); salinity differs by region (higher where evaporation is strong, lower where rivers / meltwater
    enter); 死海 has no outlet and is far saltier, so a person floats; ocean salinity is roughly steady over long times (web search confirmed 35 ‰, NaCl ≈ 85 %
    and the steady-state view).
  - 紙: 《後漢書．蔡倫傳》 — 蔡倫 used 樹膚, 麻頭, 敝布, 魚網; 元興元年 (105) he presented it, and it was called 「蔡侯紙」 (web search confirmed the quotation and the
    date); paper fragments older than 蔡倫 have been found in Han-dynasty sites and tombs (web search: Lop Nur 1933, Xi'an 1957, Juyan 1973–74 — which is why the text
    says 「遺址和墓葬」); 學富五車 comes from 《莊子．天下》 on 惠施 「其書五車」; paper reached 朝鮮, 日本 and, via 中亞 / 阿拉伯, 歐洲, where it replaced parchment.
  - 摩擦力: roughness at microscopic level, friction opposes relative motion; tyre treads clear water; brake pads wear; rubbing hands makes heat; sand on ice and
    pressure raise friction; lubricant, rolling and ball bearings lower it; hovercraft and maglev reduce contact friction.
  - 指南針: Earth acts like a giant magnet; the needle points to magnetic north, which differs from true north by the 磁偏角, which varies with place and slowly with time;
    司南 is in ancient books and is generally thought to be a lodestone device; 沈括 《夢溪筆談》 describes magnetising a needle by rubbing it on a lodestone and the
    declination (「常微偏東，不全南也」); 朱彧 《萍洲可談》 records compass use at sea on overcast days (web search confirmed both books and that 《萍洲可談》 is
    regarded as the earliest such record). **The exact wording of the two quotations and of 《萍洲可談》 was not found verbatim in the search results — the user
    should compare them with a 點校本.**
  - 寬容: 《史記．廉頗藺相如列傳》 — 完璧歸趙, 澠池之會, 藺相如 made 上卿 above 廉頗, 廉頗's threat, 藺相如 avoiding him, the speech 「先國家之急而後私仇」 (web search
    confirmed the speech; the 「引車避匿」 and 「位在廉頗之右」 details were not re-found in the search), 負荊請罪, 刎頸之交 (written 「生死與共的好朋友」).
- **Checks (tests/content.test.js, 33 tests now):** 34 passages / unique ids / 12-10-12; passage array; vocab terms occur in the passage; known skill, positive marks;
  mc 4 / multi 5 distinct options and valid answers; explanations; open has hint / points / scheme / modelAnswer and marks ≤ number of points; every 「第 N 段」 ≤ the passage's
  paragraph count; for the 12 new ones also the genre per level, question counts, kinds, explanation cites a paragraph, `scheme` says 「共 N 分」 and the length in 字.
  Three things in the OLD 22 do not meet the strictest rule and were left alone on purpose (listed in the test file): vocab 「防騙易18222」 (wangluo-xianjing-v2) and
  「心裏打鼓」 (chengshi-de-xuanze-v2) are written differently in the passage, and baoyu-wenhua-yichan-v2 has a 3-mark open question with 2 reference points.
- Answer positions of the new mc questions were balanced (about 20 per slot over the four slots) although the module shuffles options anyway.
- A read-only independent review of the 12 passages (answer keys, 「第 N 段」, facts, 書面語) found no wrong key; its minor points were applied (e.g. 「請用自己的話」, 「試想一想」, 「逐漸被廣泛使用」, 通告 signed 「新苗小學校長」, no repeated 學富五車 question).

### 階段 8a — 實用文 署名 / 日期 right-aligned and un-numbered (reviewed and approved by the user, MERGED into master)
- `ReadingModule.jsx` (`PassageDetailA2` only): a `passage` entry may now be a string (as before) **or** `{ text, align: "right", numbered: false }`. Un-numbered entries
  get `textAlign: "right"` and no circled number; the number counter only advances on numbered entries, so the other paragraphs keep ①②③… exactly as before.
  String-only passages render the same DOM as before (the old-format hashes are identical to `bb37b25`). The old string-passage fallback is untouched.
- Content: only the four 實用文 use it (their last two entries): 閱讀嘉年華通告 (8 numbered + 署名 + 日期), 給小欣的慰問信 (7 + 2), 查詢參觀回收中心的電郵 (8 + 2),
  建議舉辦舊物交換日 (7 + 2). The 結語 「特此通知」 / 「此致　敬禮！」 stays numbered. None of the other 30 passages (incl. the original 22, which contain no
  notice / letter / email) has an object entry. No question, hint or explanation pointed at 署名 / 日期 by 「第 N 段」, so no text had to change.
- Tests (`content.test.js`, 35): an un-numbered entry has exactly the keys `text / align / numbered` with `align: "right"`, sits in the last two positions with no numbered paragraph after it;
  every 實用文 has exactly two, no other genre has any; 「第 N 段」 must be ≤ the number of **numbered** paragraphs; vocab / length checks read `text` of object entries.
- **If a new 實用文 is added:** write the 署名 and 日期 as the last two entries in this object form; "第 N 段" then counts only the numbered ones.

## Module 7 details — 閱讀理解 (built, expanded after user feedback; describes the OLD format)
- **Same flow shape as Module 6** (list → read → `FixedQuizFlow` → summary),
  reusing the same shared component — see the QuizQuestion.jsx note above.
- **"Short answer" is implemented as inference-flavoured multiple-choice,
  not free-text typing** — this is a deliberate reconciliation of a tension
  in the spec: the module's own bullet list says "multiple choice, short
  answer", but the app-wide design brief says modules 1/2/5/7/8/9 should
  avoid free typing (the child can't type Chinese fluently). Since typing
  is fine in `english-ops` (an English app — the child *can* type English),
  but not here, each passage's questions are tagged `type: "recall"` (literal
  understanding) or `type: "inference"` (the "why"/reasoning kind of
  question a short-answer field would normally probe), both rendered as
  4-option MC. If this reconciliation ever turns out to be wrong (i.e. the
  user actually wants typed short answers here), that's a deliberate
  decision to revisit, not a bug.
- Content: `src/content/readingContent.jsx` — **22 passages** across three
  expansion rounds, each tagged `level: "p5"|"p6"|"s1"` with `title`,
  `passage`, and a fixed **5-question** `questions` array (3 `recall` + 2
  `inference` per passage).
  - Round 1 (8→16 passages): user feedback called the original 8 "too
    easy", asked to level up and lengthen. The 8 new passages are longer
    (~200–350 characters vs. the original ~100–250) and cover more mature,
    secondary-level themes — cyberbullying, community service, academic
    honesty, water conservation, resilience after failure, heritage
    conservation, misinformation online, and teamwork — skewing p6/s1
    rather than p5.
  - Round 2 (3→5 questions per passage): a later round of feedback said
    this module had "too little question"; every one of the 16 passages at
    the time got the same +1 recall/+1 inference treatment, so the passage
    count didn't need to grow, only the question depth per passage.
  - Round 3 (16→22 passages, all p5): a code-review pass found (a) 7
    passages where two of the five questions substantively overlapped
    (tested the exact same fact/moral just reworded — not merely similar
    wording, but no distinct information point), and (b) the level split
    was unbalanced (2×p5 vs 6×p6 vs 8×s1). Fixed by: rewriting the
    duplicate half of each overlapping pair to test a genuinely different
    angle (a different fact, a "what if" counterfactual, or a character's
    emotional arc instead of restating the same "moral of the story"), and
    adding 6 new p5 passages (彩虹的秘密, 貓咪為什麼經常在睡覺, 星星為什麼只
    在晚上出現, 香港的叮叮車, 蜜蜂的重要工作, 為什麼會打嗝) — deliberately
    informational/science/local-culture topics rather than more
    moral-story fiction, since the existing passages (across all levels)
    already clustered heavily around 助人/誠實/堅持/換位思考-style themes.
    **The 香港的叮叮車 passage's facts (1904 opening, Hong Kong Island-only
    route, originally single-deck, "叮叮" nickname from the bell) were
    verified via web search before writing** — same rigor this project
    applies to any fact/reading that isn't common knowledge (see Module
    1/3/5's verification notes) — don't assume a fact like this is safe to
    write from memory without the same check.
  - **When rewriting an "overlapping question," change what fact/angle is
    being tested, not just the wording** — two questions with different
    phrasing but the same underlying answer content are still duplicates
    from the child's perspective. Recall questions were shifted at the
    same distinct level of angle (a different named detail, not just a
    reworded time), and duplicate inference questions were shifted toward
    counterfactuals ("如果...就會...") or character-growth framing rather
    than re-asking "what's the moral of the story" a second time.
  - Round 4 (same 22 passages, prompt-only rewrite): a further review found
    that Round 3's fix hadn't gone far enough — across the passages
    untouched by Round 3, one inference question per passage was still a
    generic "一句萬能問題" reused near-verbatim: "這個故事想帶出什麼道理？"
    (5×), "這個故事想帶出什麼訊息？" (3×), plus near-duplicate variants
    "這個故事最想帶出什麼道理/訊息？" and "...想提醒讀者什麼？" (5× more,
    including one **within-passage** duplicate this review caught in
    `wangluo-shijie-de-xianjing` that Round 3 had missed — its Q3 and Q5
    were both "network safety" advice questions with the same underlying
    answer). All 13 were rewritten to test something specific to that
    passage: a character's motivation, what a specific action/quote reveals
    about someone's personality, or a counterfactual grounded in a named
    detail — never a template question that could be dropped into any
    other passage unchanged. **This is the real test for "is an inference
    question generic": could this exact prompt be copy-pasted into a
    different passage in this file and still make sense?** If yes, it needs
    a detail specific to this passage folded into the question itself (a
    character's name, a quoted line, a specific action), not just reworded
    to sound different.
  - All content is original, not adapted from any existing copyrighted
    text.
- `src/ReadingModule.jsx` mirrors `HistoryModule.jsx`'s structure closely
  (list/passage/questions) — if the two ever drift in behavior, that's
  worth reconciling rather than treating as two independent designs.

## Module 8 details — 修辭手法 (built, expanded twice after user feedback)
- **Back to the "generated at runtime" pattern** (Modules 1/2/5), not the
  fixed-per-item pattern (Modules 6/7) — "identify the device used in a
  sentence" is naturally multiple-choice, so there's no typing-vs-spec
  tension like Module 7 had, and no need for hand-authored questions.
- Content: `src/content/rhetoricContent.jsx` — two separate arrays:
  `RHETORIC_DEVICES` (10 devices — 比喻, 擬人, 誇張, 對偶, 排比, 反問, 設問, 反覆, 引用, 對比 —
  each with `id`, `name`, `definition`, `tip`, `examples`, and (added in the
  second expansion) `effect` — a one-sentence explanation of *why* a writer
  would use this device, used by the new effect-question type below; this
  is the reference material, studied via list → detail) and
  `RHETORIC_PRACTICE_SENTENCES` (**280 sentences, 28 per device since 階段 10d (200 / 20 before; 8 中二 per device added)** — expanded
  from 21 → 42 → 63 → 105 → 200 across rounds of "too easy" feedback, tagged
  `device` + `level`, **deliberately distinct from `DEVICES`' own example
  sentences** so practice isn't just rote memorization of what was just
  read). The newest 3-per-device batch deliberately avoids the obvious
  keyword giveaways the earlier batches sometimes had (e.g. 反問 sentences
  no longer all start with "難道", 比喻 sentences aren't always flagged by
  "像"/"如") so the quiz can't be solved by pattern-matching one signal word.
- **Two question types now, alternating** *(superseded by 階段 9a — five kinds, 15 questions, built in `src/rhetoricQuiz.jsx`; see the end of this file)* (`RhetoricModule.jsx`'s
  `buildQuestions`): the original `buildDeviceQuestion` ("這句運用了什麼修辭
  手法？", 4 device-name options) and a new `buildEffectQuestion` ("這樣寫有
  什麼作用？", 4 `effect` strings sampled from `RHETORIC_DEVICES` as
  distractors) — added because "identify the device" alone was judged too
  easy; the effect question tests understanding of *why* the device works,
  not just keyword pattern-matching.
- `src/RhetoricModule.jsx` has three views: **list** (the 10 devices) →
  **detail** (definition, tip, examples, "開始練習" button) → **practice**
  (15-question quiz of five kinds generated from `RHETORIC_PRACTICE_SENTENCES` by `rhetoricQuiz.jsx` (階段 9a), filtered
  by the level chips on the list screen). Results go to `moduleProgress.rhetoric.practiceStats`.
- 反問 vs 設問 are commonly confused in Chinese-language teaching generally —
  keep their examples/practice sentences unambiguous (設問 must show a clear
  question immediately followed by its own answer; 反問 gets no answer at
  all) if adding more.

## Module 9 details — 標點符號練習 (built, expanded after user feedback)
- **Generated at runtime** (Modules 1/2/5/8's pattern), same reasoning as
  Module 8: "insert/correct punctuation" is naturally multiple-choice.
- Content: `src/content/punctuationContent.jsx` — `PUNCTUATION_MARKS` (10
  reference marks: 。，、？！：；「」——……, each with `usage` + `examples`,
  studied via list → detail) and `PUNCTUATION_PRACTICE_ITEMS` (**30 items**
  — expanded from an initial 20 after user feedback called it "too easy" —
  **two distinct shapes tagged by `kind`** — this is the part to understand
  before adding more):
  - `kind: "fill"` (21 items, single-character marks only: 。，、？！：；) —
    `before`/`after` around a blank, `markChar` is the answer. Distractors
    are sampled from *other fill items'* `markChar` only, so options are
    always same "shape" (single characters) — never mixed with a pair mark.
  - `kind: "identify"` (9 items, pair/multi-character marks: 「」——……) — a
    fully-punctuated `sentence` with `highlightedMark` (an exact substring,
    possibly a whole quoted clause) shown inline in a highlighted color;
    asks for the mark's **name**, not the mark itself. This sidesteps a
    real design problem: pair-mark segments differ wildly in length/content,
    so offering them as direct-replacement options (like `fill` does) would
    make the correct answer visually obvious by shape alone.
  - **Do not cross-pollinate the two `kind`s' distractor pools** — a
    single-char mark option next to a whole quoted clause is exactly the
    "obviously different length" giveaway this split was designed to avoid.
- `src/PunctuationModule.jsx` has three views (list/detail/practice, same
  shape as Modules 1/2/5/8): **list** (the 10 marks) → **detail** (usage,
  examples, "開始練習") → **practice** (8-question quiz mixing both `kind`s,
  dispatched via `item.kind` to the matching question builder). Results go
  to `moduleProgress.punctuation.practiceStats`.
- All 30 items were validated programmatically (not just eyeballed) for:
  exactly-one-occurrence of `highlightedMark` within its `sentence` (so the
  `.split()` blank-rendering never silently fails), and non-empty,
  self-excluding distractor sets for both `kind`s.

## Data model (localStorage key `chineseOps:v1`)
```
{
  level: "p5" | "p6" | "s1" | "s2",   // Storage.LEVELS; an unknown value falls back to "p5"
  moduleProgress: {
    <moduleKey>: {
      practiceStats: { correct: number, attempts: number },
      mistakes: string[]   // content-item ids — see 錯題重溫 below
    },
    // one entry per key in Storage.jsx's MODULES array (all 10 modules)
  },
  // added by 每日任務 (backup version 2) — details in that section:
  daily: { date: "YYYY-MM-DD", missions: [key, key, key], done: [key…] },
  streak: { count: number, lastDate: "YYYY-MM-DD" | null },
  streakFreezes: 0..2,
  stats: { daysCompleted, missionsCompleted, bestStreak, freezesUsed,
           perfectSessions, mistakesCleared, sessions: { <moduleKey>: number } }
}
```
All 10 modules use the same `{ practiceStats, mistakes }` shape (generated
generically from `MODULES` in `Storage.jsx`'s `defaultModuleProgress()`, not
hand-listed per key) — extend this data model with a new top-level field
(not a new per-module shape) if a future feature needs more than these two.
**Any new top-level field MUST be added to `normalizeGamification` (or a sibling
whitelist call in `sanitizeState`), otherwise it is silently dropped when a backup
is restored.** (The key is `chineseOps:test` instead of `chineseOps:v1` in 測試模式.)

## 錯題重溫 (Mistake Review) — cross-module feature
Built after user request ("any feature suggest?" → picked mistake review).
Tracks which content items a child has answered wrong and not yet answered
correctly since, and lets them specifically re-practice just those.
- **Data + Storage.jsx**: `moduleProgress[key].mistakes` is an array of
  content-item ids. `Storage.addMistake(state, moduleKey, itemId)` /
  `Storage.removeMistake(state, moduleKey, itemId)` return a new state with
  the id added/removed (no-op if already in the target state, so callers
  don't need to check first). `loadState()` migrates old saves missing
  `mistakes` by adding `[]` — don't assume it's always present on data saved
  before this feature shipped.
- **Root.jsx** exposes one generic `answerItem(moduleKey, itemId, isCorrect)`
  that calls `addMistake`/`removeMistake` accordingly, and passes
  `mistakes={state.moduleProgress[key].mistakes}` +
  `onAnswerItem={(itemId, isCorrect) => answerItem(key, itemId, isCorrect)}`
  into each of the 7 modules that implement this (see below). A **correct**
  answer always clears the mistake — including inside a review session
  itself — since either way the child has now demonstrated they know it.
- **Two implementation patterns**, matching the two question-generation
  shapes already documented per-module above:
  - **Runtime-generated modules (Poetry, Essay, Idiom, Rhetoric,
    Punctuation)** track mistakes at the *individual question's source
    item* level. Each `buildXQuestion` function now returns `itemId: item.id`
    alongside `prompt`/`options`/`correctIndex`. `buildQuestions(pool, count,
    chooseFrom)` gained a third parameter: `chooseFrom` (defaults to `pool`)
    is the set of items actually sampled via `sampleWithRepeats` and asked
    about, while `pool` is still passed to each builder for *distractor*
    generation. This split matters because a mistake set can be as small as
    1-3 items — sampling distractors from that same tiny set would run dry,
    so distractors always draw from the full unfiltered content array
    regardless of what's being reviewed. Each module's `PracticeSession`
    gained `chooseFrom`/`onAnswerItem` props; `selectOption` now also calls
    `onAnswerItem(q.itemId, correct)`. The list view computes
    `mistakeItems = useMemo(() => FULL_ITEMS.filter(it =>
    (mistakes||[]).includes(it.id)), [mistakes])` and shows a
    "練習錯題 (N) 📝" button (only when `mistakeItems.length > 0`) that calls
    `startPractice(FULL_ITEMS, mistakeItems)` — passing the *full* unfiltered
    array as `pool` (for distractors) and `mistakeItems` as `chooseFrom`,
    ignoring the current level filter so review always has enough
    distractor variety. The button's color is `amber` for every module
    except Essay (whose own theme *is* amber — that module's button uses
    `orange` instead, to stay visually distinct from "開始隨機練習").
  - **Fixed-per-item modules (History, Reading)** track mistakes at the
    *whole story/passage* level, not per-question — simpler because each
    `FixedQuizFlow` run already only ever tests one item's questions.
    `finishQuestions` calls `onAnswerItem(selectedItem.id, correctCount ===
    total)`: a perfect run clears the mistake, any wrong answer flags the
    whole item. No changes to `QuizQuestion.jsx`/`FixedQuizFlow` were
    needed. Instead of a separate practice mode, the list view gets a
    "📝 只看錯題 (N)" toggle chip (only shown when `mistakes.length > 0`)
    that filters the existing list in place, alongside the level filter —
    simpler than adding a new flow since these modules already navigate
    list → item → questions per story.
  - **Deliberately not implemented for Cangjie or Mandarin** — both use
    free-text typing and/or multiple sub-activities (listening/pinyin
    writing/speaking) rather than the tap-to-select MC pattern the above two
    approaches assume; retrofitting mistake tracking there needs a separate
    design, not a mechanical copy of this pattern.
  - Verified end-to-end in-browser for all 7 modules: forced a wrong answer,
    confirmed the id landed in `localStorage`, confirmed the review
    button/chip appeared, and (for Rhetoric) confirmed a correct answer
    inside the review session cleared the mistake — with no console errors
    on any of the three points per module.

## Module 10 details — 文言文選讀 (new module, 39 texts across 4 batches + 階段 10b / 10b-2; see the later sections)
- Added after the original 9 modules, following explicit user feedback
  ("修改要求5") that neither `poetryContent.jsx` (poems + a handful of prose
  excerpts folded into Module 1's generated MC-quiz flow) nor
  `historyContent.jsx` (vernacular-retold stories, no original classical
  text at all) actually deliver "read real classical-Chinese text with
  translation + glossary + comprehension questions" as its own standalone
  experience — hence a dedicated new module rather than extending either.
- Content: `src/content/classicalProseContent.jsx` — `CLASSICAL_PROSE_ITEMS`,
  35 entries (9×p5, 9×p6, 9×s1, 8×s2 — 階段 10b) with fixed fields: `id`, `title`, `source`
  (出處，e.g. "《韓非子．五蠹》"), `dynasty`, `level`, `lines` (原文, split
  into sentence-level chunks — same "one array entry per rendered
  paragraph" convention as the `prose`-type entries in `poetryContent.jsx`),
  `lineExplanations` (白話語譯, parallel array to `lines`), `glossary`
  (重點文言字詞, array of `{term, jyutping?, meaning}` — same shape as
  `annotations` elsewhere in the app, just named `glossary` in this file),
  `background` (出處及故事背景), and `questions` (2-3 fixed comprehension
  MC questions, `{prompt, options, correctIndex}` — same shape as
  `HISTORY_ITEMS`' questions).
- **The user's reference material was a real textbook's 26-week classical-
  reading curriculum outline, given explicitly as a starting-point
  reference, not a list to copy verbatim in the same arrangement.** That
  outline named: 世說新語．假譎, 列子．湯問, 左傳．襄公十五年, 戰國策．魏策一,
  韓非子．外儲說左上, 後漢書．列女傳.
  - Batch 1 (8 texts) reuses 韓非子．外儲說左上 and 列子．湯問 exactly (same
    book and chapter — 鄭人買履 and 兩小兒辯日 respectively), uses a
    different 世說新語 chapter (言語, alongside 假譎 itself for 望梅止渴),
    substitutes a different 左傳 chapter (莊公十年 — 曹劌論戰 — instead of
    襄公十五年, since it's far more level-appropriate for P5–S1 and is one
    of Hong Kong's most commonly taught classical passages), and adds
    韓非子．五蠹 (守株待兔), 呂氏春秋．察今 (刻舟求劍), and 戰國策．楚策一
    (狐假虎威, a different 策 than the referenced 魏策一) as comparable
    classical sources.
  - Batch 2 (9 more texts, total now 17) was added after the user reviewed
    batch 1 and asked to keep expanding toward the referenced ~26-text
    scope. The user no longer had the original textbook's full 26-week
    title list, so this batch was self-selected (with the user's explicit
    go-ahead) from the same six referenced books (different chapters again
    — 韓非子．難一 for 自相矛盾, 韓非子．內儲說上 for 濫竽充數, 韓非子．
    外儲說左上 reused a second time for 買櫝還珠) plus other comparable
    classical sources not in the original list (淮南子．人間訓 for 塞翁
    失馬, 說苑．正諫 for 螳螂捕蟬黃雀在後, 晏子春秋 for 晏子使楚, 左傳．
    僖公三十年 for 燭之武退秦師, and 清代彭端淑〈為學一首示子姪〉). This
    batch finally uses 後漢書．列女傳 (樂羊子妻), which batch 1 didn't reach.
  - 左傳．襄公十五年 (the specific chapter originally referenced) still
    hasn't been used in either batch — if expanding further, that plus any
    other untouched chapters of the six referenced books are the first
    places to check.
- **Every 原文 excerpt was verified via `WebSearch` against multiple
  independent sources before being written** (ctext.org-adjacent classical-
  text sites, cross-referenced against Hong Kong Education Bureau or
  HKedCity curriculum material where available) — not recalled from memory,
  per the user's explicit no-fabrication instruction for this module.
  Several entries happened to surface HK-education-authority sources
  directly, a useful independent confirmation that level tagging is
  age-appropriate rather than a guess: 鄭人買履 and 自相矛盾 both match
  passages listed on `edb.gov.hk`'s official curriculum-resource PDFs
  (KS2/primary), and 望梅止渴 and 塞翁失馬 both appear in HKedCity-hosted
  primary-school classical-reading compilations.
- Component: `src/ClassicalProseModule.jsx` — structurally a copy of
  `HistoryModule.jsx`'s list → detail → `FixedQuizFlow` → list flow (fixed
  per-item questions, not runtime-generated, since each passage's
  comprehension questions are hand-authored and passage-specific). The
  detail view additionally renders two cards not present in
  `HistoryModule.jsx`: a 重點文言字詞 glossary card and a 白話語譯（逐句對照）
  card that pairs each `lines[i]` with `lineExplanations[i]` side by side —
  styled after the `type === "prose"` branch of `PoetryModule.jsx`'s detail
  view (`rounded-xl bg-{color}-50` blocks), not copied from it. No changes
  were needed to this component for batch 2 — it was already fully
  data-driven off `CLASSICAL_PROSE_ITEMS`.
- Module colour: `MODULE_ACCENTS.classicalProse` / `MODULE_ICONS.classicalProse` (🏺) distinguish it from the other nine.
- Wiring: `src/content/classicalProseContent.jsx` and
  `src/ClassicalProseModule.jsx` script tags added to `index.html` (content
  file alongside the other `src/content/*.jsx` tags, module file alongside
  the other `src/*Module.jsx` tags — both before `Home.jsx`/`Root.jsx` per
  the existing dependency order); `classicalProse` module entry added to
  `Storage.MODULES` (`Home.jsx` needs no changes — it already renders
  whatever `Storage.MODULES` lists) and to `Storage.defaultModuleProgress`'s
  auto-initialization loop; `Root.jsx` gained the
  `recordClassicalProsePractice` handler and a `view === "classicalProse"`
  branch, following the exact same per-module pattern as every other module.
- Mistake tracking (📝 只看錯題) works identically to History/Reading — a
  per-passage toggle chip on the list view, not a separate review mode.
- Verified end-to-end in-browser after both batches: all items render in the
  "全部" filter view under the correct level, with correct counts (17 total,
  6×p5/6×p6/5×s1, no duplicate `id`s) and balanced braces in the content
  file. Opened 曹劌論戰（節錄）(batch 1) and 燭之武退秦師（節錄）(batch 2, the
  longest/most complex new entry) in detail view — confirmed original text,
  glossary, line-by-line translation, and background all render correctly
  with no console errors. Ran 曹劌論戰's 3-question quiz forcing one
  deliberate wrong answer, confirmed the ✅/💛 feedback states, the "答對了
  2 / 3 題" finish screen, and — after returning to the list — the "📝 只看
  錯題 (1)" chip appeared, confirming the mistake was written to
  `localStorage` correctly.
- **Per the user's original scope-limiting instruction, expansion beyond
  this state should still wait for the user to ask again** — each
  batch was an explicit request; don't add a batch 5 to `CLASSICAL_PROSE_ITEMS` unprompted.
- **Batch 3 (階段 7 B 批, 27 texts total, 9×p5 / 9×p6 / 9×s1)** — +3 p5 (掩耳盜鈴《呂氏春秋．自知》, 畫蛇添足《戰國策．齊策二》,
  鷸蚌相爭（節錄）《戰國策．燕策二》), +3 p6 (王戎不取道旁李《世說新語．雅量》, 曾子殺彘《韓非子．外儲說左上》, 鑿壁偷光《西京雜記》),
  +4 s1 (論語選章（論學）, 愛蓮說 周敦頤, 陋室銘 劉禹錫, 岳陽樓記（節錄）范仲淹). Same schema; 5 questions each (3 comprehension,
  1 字詞解釋, 1 語譯填空), `correctIndex` spread over 0–3 (13/13/12/12) although `FixedQuizFlow` shuffles options anyway.
  Source-line convention: a book title in 《》 gives a 2-character seal from the title (《呂氏春秋．自知》 → 「呂氏」); for a single
  author-named essay `source` is the author (周敦頤 → 「周敦」, like 彭端淑).
  - **愚公移山 was NOT used** although it was on the user's candidate list (long, and its printed editions differ in many characters —
    厝/措, 亡/無, 隴/陵 — that could not be checked); 王戎不取道旁李 replaces it. 愛蓮說 and 陋室銘 also exist as prose entries in
    `poetryContent.jsx` (Module 1), 曾子殺彘 / 鑿壁偷光 appear in Module 6 / 7 as vernacular stories — the same text in different modules.
  - **VERIFICATION LEVEL (be honest about it):** the sandbox that wrote batch 3 could not open zh.wikisource.org, ctext.org or edb.gov.hk
    (egress policy, HTTP 403), so the author compared no 原文 with a page character by character — only cross-checked through WebSearch
    result summaries, with the common textbook wording used. **The user then reviewed batch 3 themselves and confirmed 原文 / 白話 / 答案 /
    粵音 ("B 批已核對…通過").** Chosen variants: 掩 (not 揜), 悖矣 (not 悖也), 鐘 (not 鍾), 卮, 并禽, 淨植, 引 (not 借) 其光.
  - **Four follow-up fixes after that review (own commit):** 岳陽樓記 last 白話 → 「我與誰同道呢？」 (a scan of the new passages found no other
    colloquial 同); 陋室銘 background no longer calls it a 駢體文 (now 「全文句式整齊，多用對偶，節奏明快」); 鷸蚌相爭 quotation marks —
    蘇代's whole speech is in 「」 (opens on line 2, closes at the end of the excerpt, line 5) and the 鷸曰 / 蚌曰 speeches inside it are in 『』,
    in both `lines` and `lineExplanations`; 狐假虎威's glossary has 「假」(借助) back.
  - **Glossary rule (tests/content.test.js):** every glossary term must occur in the passage's `lines` **or its `title`** (狐假虎威's 「假」
    is only in the title); nothing else was relaxed.

### 階段 10b — 文言文選讀 +8 中二 (s2) passages (Oct 2026) — 35 texts, 9 / 9 / 9 / 8 (小五 / 小六 / 中一 / 中二) — 已審核並已合併 (reviewed by the user against the 教育局 PDF and MERGED into master; the 「不肯定」 lists below are superseded by 「對照教育局 PDF 核對」)
Content-only change (`classicalProseContent.jsx`, `tests/content.test.js`, this file; `ClassicalProseModule.jsx` untouched — list, detail, seal, quiz and 錯題 chip are all driven by the data). Every item is `level: "s2"`
(shown as 「中二」; nothing says 中三 and no field claims a passage belongs to 中二 or 中三). Same schema as the other 27 (`lines` / `lineExplanations` equal length, `glossary` terms occur in `lines` or `title`, 5 questions each:
3 理解 + 1 字詞解釋 + 1 語譯填空, 4 different options, `correctIndex` 10 / 10 / 10 / 10 over the 40 questions, ≥ 3 positions per passage).
- **The 8 (all on the 教育局 junior-secondary recommended list, 第三學習階段; ids in `tests/content.test.js` `PROSE_10B`):** 傷仲永 (王安石, 北宋, whole text, 11 lines) · 鄒忌諷齊王納諫（節錄）(《戰國策．齊策一》, 戰國, 4 lines) · 賣柑者言（節錄）(劉基, 元末明初, 8 lines) ·
  楊修之死（節錄）(《三國演義》第七十二回, 元末明初, 8 lines) · 習慣說 (劉蓉, 清, 6 lines) · 貓捕雀 (薛福成, 清, 10 lines, whole text) · 管寧、華歆共園中鋤菜 (《世說新語．德行》, 南朝宋, 3 lines) · 荀巨伯遠看友人疾 (《世說新語．德行》, 南朝宋, 5 lines).
  Seals follow the existing rule (《世說新語．德行》 → 世說, 《戰國策．齊策一》 → 戰國, 《三國演義》第七十二回 → 三國, a single-author source → the author's first two characters: 王安 / 劉基 / 劉蓉 / 薛福).
- **愚公移山 was NOT added; 荀巨伯遠看友人疾 stands in (as the user's rule said).** The 教育局 text (KS3_03) writes 「太形、王屋二山」 where most textbooks write 「太行」, and printed editions also differ in 厝/措, 隴/陵 and other characters; the 教育局 PDF could not be opened, so the edition could not be settled.
  荀巨伯 is itself a 教育局 passage (KS3_07, 《世說新語》兩則 together with 管寧、華歆).
- **VERIFICATION LEVEL (be honest about it):** the sandbox cannot open edb.gov.hk, zh.wikisource.org, ctext.org or words.hk (egress policy, HTTP 403 / DNS), so **no 原文 was compared with a page character by character.** What was done: WebSearch only (its answers are summaries, and page titles
  show the first ~60–120 characters of the 教育局 KS3_xx PDFs). Each passage was checked (a) against the opening of the 教育局 PDF as shown in search results and (b) by asking, per paragraph, whether a draft differs from the 教育局 text / 維基文庫 / other sites; where the summaries reported the 教育局 wording it was followed.
  The drafts of 賣柑者言, 楊修之死 and 習慣說 were first written from memory and then corrected after the summaries showed differences (e.g. 楊修之死 opening, 賣柑者言 「予貿得其一」, 習慣說 first lines); **a human must still compare all 8 with the 教育局 PDFs**.
  Per passage: 傷仲永 — opening and first half reported identical to the 教育局 text; second half reported with 予 (not 余) and 邪 (not 耶), which were adopted (punctuation also followed the 教育局 text: 「問焉。曰：「泯然眾人矣。」」). 鄒忌 — only the second half is used (see 不肯定). 賣柑者言 — opening lines as in the 教育局 PDF title (「涉寒暑不潰；出之燁然…剖之如有煙撲口鼻」); the rest agrees with the summaries of 古文觀止 versions; after the review the vendor's sentence 「吾售之，人取之，未聞有言，而獨不足於子乎？」 was written back (see 審核後修正 below).
  楊修之死 — wording of the 教育局 text (沈吟, 食之無肉，棄之有味, 臨時慌亂, 遂亦收拾行裝) adopted over the 毛本 snippets (食之無味，棄之可惜, 遂亦收拾行裝 without 自 …); the second half was compared only partially. 習慣說 — opening line is quoted in the 教育局 PDF title; lines 2–6 rest on search summaries (one source for lines 4–6).
  貓捕雀 — the whole text was reported identical in the 教育局 text and 維基文庫 (two HK worksheets also show the first paragraph). 管寧、華歆 — 《世說新語》 text found on several sites; the 教育局 07b text was not seen. 荀巨伯 — reported identical to the 教育局 KS3_07 text (punctuation too).
- **粵拼 (jyutping): only 8 entries have one — each found on a dictionary page via search; everything else is deliberately left without `jyutping`** (the test `JYUTPING_10B_CHECKED` fails if another one is added):
  泯 man5 (泯滅 man5 mit6, Jyut Dictionary) · 蔽 bai3 (jyut.net table, words.hk) · 謗 bong3 (誹謗 fei2 bong3, Jyut Dictionary) · 柑 gam1 (柑桔 gam1 gat1, Jyut Dictionary) · 庖 paau4 (越俎代庖 … doi6 paau4, Jyut Dictionary) · 雞肋 gai1 laak6 (Jyut Dictionary) · 噬 sai6 (吞噬 tan1 sai6; the same site lists a different sai4 for another sense) · 噪 cou3 (噪音 cou3 jam1).
  Left out (no dictionary page found): 隸 扳 謁 諫 刺 鬻 貿 籩 瞽 衒 斁 糜 躓 窪 俛 輒 蹴 窒 雛 攫 啁啾 眈 歆 荀 軒冕 惇 …
- **楊修之死 is a novel:** the `background` says it is from 《三國演義》 (小說, 虛構和藝術加工), that the historical 楊修 is to be read from 《後漢書》 and other histories, and that the two differ; no historical detail is written (the 《後漢書》 text was not compared). The excerpt is only the 雞肋 incident (the 教育局 text's paragraphs 1–3 plus the end of that scene);
  the rest of the 教育局 text (other episodes) is not included. Test: the `background` must contain 《三國演義》, 小說, 《後漢書》 and 史實.
- **Excerpts (marked in the title and in `background`; 賣柑者言 updated by the review):** 鄒忌 = from 「於是入朝見威王」 to 「無可進者」 (the opening comparison with 徐公 and the closing 「燕、趙、韓、魏聞之，皆朝於齊」 are described in the `background`). 賣柑者言 = from the start to 「而以察吾柑」; only the author's last paragraph is left out (the 「……」 that first stood for one sentence of the vendor's speech is gone, see 審核後修正). 楊修之死 = the 雞肋 scene.
- **Edition choices to check (列入「不肯定」):** 傷仲永 予 / 余, 邪 / 耶, 金溪 / 金谿 (金溪 kept). 鄒忌: 羣臣 (the 教育局 teaching design writes 羣) and 蔽 (維基文庫 shows 敝); one other HK file reads 「臣吏民」 — 「羣臣吏民」 kept. **鄒忌 first half NOT used because the wife's reply is 「徐公何能及公也」 in some sources and 「及君也」 in others and it could not be settled.**
  賣柑者言: 禦 / 御 and 糜 / 縻 (**now 御 — the 教育局 PDF check confirmed 「不知御」; 糜 and 拖長紳 were confirmed unchanged**); 「鬻」 glossed as 買 (textbook habit; original sense 賣); the source book (《誠意伯文集》 / 《郁離子》) is not written; dynasty written 「元末明初」. 楊修之死: 楊修 / 楊脩; 羅貫中's dynasty written 「元末明初」 (his dates are unknown); 《三國演義》's edition is not named; the claim that the earliest 嘉靖本 has no 雞肋 episode (from a social-media post) is not written.
  習慣說: the text is the textbook version (整理自 《養晦堂文集》 〈習說〉; the remark about its length was removed from the 背景 at the review); 父 (not 先君子), 蹴然 (not 蹶然), 天下國家 (not 家國), 貴慎始 (not 貴乎慎始), 足苦躓焉 (not 足若躓焉) follow the 教育局 text as reported. 貓捕雀: the volume of 《庸盦文編》 and whether the title was added later are not written (some sites misprint 噪 as 嗓). 管寧、華歆: 寧讀如故 (some sites 寧讀書如故), 割席分坐 (some 分座).
  荀巨伯: 維基百科 shows 「敗義而求生」 against the 教育局 「敗義以求生」 (教育局 kept); his dates are not written. 傷仲永's date of writing and the 《王臨川集》 volume are not written (the book name is from an RTHK handout).
- **Tests (`content.test.js` 48 → 57 after the review fixes and the 教育局 PDF check; whole suite 13 files, 233 tests):** 35 passages, 9 / 9 / 9 / 8; every one of the four levels has a 文言文選讀 passage (only this module is checked against s2 — `FILLED_LEVELS` for the other modules still excludes it); the 8 ids are present, all s2, correct answers spread 10 / 10 / 10 / 10; 愚公移山 absent;
  a 節錄 title is explained in the `background`; 楊修之死 background words; no jyutping except the 8 checked ones; no 「中二」 / 「中三」 anywhere in the new items; a colloquial-word scan (呢個 咩 嘅 咗 唔 喺 …) and **「同」 only inside ordinary compounds (同學 同時 相同 共同 同情 不同 同一 同樣 同鄉 同窗 同類 同宗族)** over everything a child sees except the 原文 (the 原文 keeps 「又嘗同席讀書」);
  the settled wording of each 原文 (予…邪, 羣臣, 剖之如有煙撲口鼻, 沈吟…臨時慌亂…遂亦收拾行裝, 蹴然以驚 …) so a variant cannot slip in unnoticed.
- **審核後修正 (user review of 10b, six items; nothing else touched):**
  1. 賣柑者言 question 4 is now 「字詞解釋：「涉寒暑不潰」的「涉」，在句中的意思是」 with 涉水 / 牽連 / 經歷 / 干預, correct 「經歷」 kept at the same `correctIndex` (2), so the 40 answers are still 10 / 10 / 10 / 10 over positions 0 / 1 / 2 / 3. The glossary entry 「鬻」 stays, meaning → 「本義是賣，課文這裏解作買」 (the 「涉」 glossary entry already existed).
  2. 賣柑者言's omitted sentence checked by WebSearch (summaries only; edb.gov.hk / wikisource still cannot be opened). The user's wording 「吾售之，人取之，未嘗有言，而獨不足子所乎？」 is found in several 古文觀止-based sites (古詩文網, 讀古詩詞網, 永恆墨詩, 古文之家 and a 高中 classical-text site — 「未嘗有言」 + 「子所乎」), **but the 教育局 KS3_22 text was reported by two search summaries as 「未聞有言，而獨不足於子乎」,
     and one summary gives 「未嘗有言…於子乎」 for 維基文庫.** So the sentence is attested in ≥ 2 sources in both forms; as the rule says (教育局 or common textbook wording) the **教育局 wording 「吾售之，人取之，未聞有言，而獨不足於子乎？」 was written back**, with its 白話 (「我把柑子賣給別人，別人買去，從來沒有誰說過什麼，為什麼偏偏您不滿意呢？」) and the 「……」 / 「（中間有一句省略。）」 removed; the `background` now says only the last paragraph is left out (no 「各版本用字不同」).
     **Please compare this one sentence with the 教育局 PDF** (the alternatives are 未嘗有言 and 子所乎 / 於子所乎). A test checks the sentence is present and no 「……」 remains.
  3. 習慣說 `background`: 「，篇幅比原文簡短」 deleted. 4. 管寧、華歆 `background`: 「早年是同窗」 → 「兩人本是朋友」. 5. 鄒忌 `background`: 「成書約在秦統一天下以後」 → 「由西漢劉向整理編訂為《戰國策》」, then at a second review the whole clause became 「大抵不是一時一人之作，後來由西漢劉向整理編訂成書」 (the repeated 《戰國策》 is gone). 6. 楊修之死 `background`: 「課文其餘部分記述楊修平日的其他言行，這裏沒有收錄」 → 「小說中另有楊修的其他故事，這裏沒有收錄」.
  Test `prose 10b review fixes` covers all six; the settled-wording test now also checks the 賣柑者言 sentence.
- **對照教育局 PDF 核對（8 篇逐字，已審核）:** the user (Charles) compared all 8 passages with the 教育局《初中建議學習篇章》 PDF word by word. **Decision: 用字及標點全部跟教育局版.** 傷仲永 and 貓捕雀 were identical (not touched); everything the earlier 「不肯定」 lists named as a 教育局 reading was confirmed (予…邪, 羣臣, 蔽, 未聞有言…於子乎, 糜, 拖長紳, 沈吟, 臨時慌亂, 遂亦收拾行裝, 蹴然以驚, 天下國家, 寧讀如故, 敗義以求生, 噪).
  Only the following were changed (all `lines`, plus the places that quote them):
  - **用字 (3):** 賣柑者言 「不知禦」 → 「不知御」 (line 6 and the 語譯填空 question 「盜起而不知御，民困而不知救」, which is question 5 — question 4 is the 「涉」 word question; 白話 keeps 「抵禦」, the option 「治國禦敵」 is a different word and stays; new glossary entry 「御」：通「禦」，抵禦) ·
    習慣說 「嗚呼！習之中人甚矣哉！」 → 「噫！習之中人甚矣哉！」 (no question / glossary / 白話 quoted 「嗚呼」; no glossary entry for 「噫」 was added because none was asked) · 楊修之死 「繞寨私行」 → 「遶寨私行」 (new glossary entry 「遶」：同「繞」，繞着; the 白話 keeps 「繞着營寨」). The 貓捕雀 glossary 「烏虖：相當於「嗚呼」」 is correct and was not touched.
  - **標點 (逐句，改成教育局版):** 鄒忌 line 2 (「宮婦左右，莫不私王；朝廷之臣，莫不畏王，四境之內，莫不有求於王。由此觀之，王之蔽甚矣。」) · 賣柑者言 (「實籩豆、奉祭祀、供賓客乎」, 「甚矣哉，為欺也！」, 「吾業是有年矣。吾賴是以食吾軀」, 「世之為欺者，不寡矣」, 「授孫吳之略耶」, 「建伊皋之業耶」, 「而不知恥；」, 「敗絮其中也哉！」) ·
    楊修之死 (10 places: 「進雞湯，操見」, 「口號，操隨口曰：「雞肋，雞肋。」」, 「楊修見傳」, 「夏侯惇，惇大驚」, 「退兵歸也。雞肋者」, 「班師矣，故先」, 「肺腑也。」, 「行裝，於是」, 「楊德祖，先知」, 「造言亂我軍心」) · 習慣說 (「何以天下國家為？」, 「坦然則既平矣！已而復然」) · 管寧、華歆 (「寧割席分坐曰：「子非吾友也。」」) · 荀巨伯 (「子令吾去；敗義以求生」).
  - **Two quotations of the old punctuation were synced too (the grep over `lines` / `lineExplanations` / `glossary` / `questions` / `background` found them):** the 賣柑者言 question 2 prompt 「世之為欺者不寡矣」 → 「世之為欺者，不寡矣」 and the 楊修之死 白話 「曹操隨口說：「雞肋！雞肋！」」 → 「雞肋，雞肋。」 (punctuation inside the quotation only).
  - **Tests:** the 賣柑者言 settled-wording assertions were updated (御, 「世之為欺者，不寡矣」); new test `prose 10b 教育局 PDF 對照` checks the 3 用字 changes (and no 「不知禦」 / 「嗚呼」 / 「繞寨私行」 in any of lines / 白話 / glossary / questions / background of the passage), every new punctuation string is in `lines` and every old one is nowhere. The 字詞 scan for 「同」 now ignores 「同「…」」 (a 通假 gloss, i.e. 「同「繞」」).
  The 「VERIFICATION LEVEL」 paragraph above describes the state before this check (WebSearch summaries only); the 教育局 PDF comparison by the user replaces it for these 8 passages.
- **Verified (Playwright, test mode, 820 and 390):** at 中二 the 文言文選讀 list shows exactly the 8 titles, no 「中二內容陸續加入」 note, no truncated list line; each passage opened (all 原文 lines, 白話, glossary terms / meanings, 粵拼, 背景 present; seal as above; no horizontal overflow, no clipped text, text ≥ 13 px, taps ≥ 44 px); each quiz run with question 2 answered wrong → 「答對了 4 / 5 題」, the chip 「📝 只看錯題 (8)」 appears and 8 ids are stored; a perfect rerun of one passage clears it (8 → 7);
  `chineseOps:v1` never written; the other 7 levelled modules still show the note at 中二; console errors 0. **Hash comparison with master `5ffba8e` (412 screens at 820 / 390: home and the 10 modules' first screens at 小五 / 小六 / 中一, every 小五 / 小六 / 中一 passage's detail and first question, plus the earlier 232-screen suite):** 404 identical; the 8 that differ are all the 文言文選讀 list with the 全部 tab (6 in the new check + the 2 `7-back-to-list` screens of the old suite, which sit on 全部), which now has 8 more rows.

## 階段 10b-2 第一批 — 文言文選讀 +2 篇中二（愚公移山、岳飛之少年時代）(Nov–Dec 2026) — **第一批已審核並已合併**（reviewed by the user and MERGED into master at `4cec321` by fast-forward, Pages run success, 309 tests pass on master；第二批 論四端、大同與小康 見下一節）
Scope: only `classicalProseContent.jsx`, `tests/content.test.js` and this file; `ClassicalProseModule.jsx` and every other program file untouched. 文言文選讀 35 → **37 passages: 小五 9 / 小六 9 / 中一 9 / 中二 10**. The second batch (論四端、大同與小康) came after this batch was reviewed — see 階段 10b-2 第二批 below.
- **原文 rule (same as 10b):** every character and mark follows the user's page-by-page copy of the 教育局 Booklet (KS3_uploadver2); nothing was changed from memory or from the 通行本. A test per passage (`YGYS_ORIGINAL`, `YF_ORIGINAL`) requires `lines.join("")` to equal the pasted paragraphs character for character.
- **愚公移山 (`yu-gong-yi-shan`, commit `0fc54bc`, reviewed by the user: no change needed):** `source` 《列子．湯問》 (seal 「列子」) · `dynasty` 「戰國」 (same as the existing 兩小兒辯日) · whole text, **16 lines**, 「太形」 (not 太行), 「孀妻」, 「懲山北之塞」, 「雜曰」, 「始齔」, 「夸娥氏」, 「一厝朔東」, 「無隴斷焉」. glossary 10 (仞 懲 曾不能 荷 齔 易 惠 匱 厝 隴斷), 粵拼 only 仞 jan6 · 荷 ho6 · 齔 can3 · 易 jik6 · 匱 gwai6 · 厝 cou3; 背景 only the 教育局 facts; 5 questions, `correctIndex` [1, 0, 3, 2, 1].
- **岳飛之少年時代 (`yue-fei-zhi-shao-nian-shi-dai`):** whole text, 3 paragraphs, **15 lines** (≤ 22), lines equal the Booklet text (checked by script against the user's pasted text; no difference).
  - **出處 (Booklet p. 97, found by the user — the first build had wrongly said the 教育局 gives none):** 「本文乃根據元代蒙古人脫脫（公元 1314—1356）主修的《宋史》及南宋人章穎（公元 1141—1218）所著《南渡十將傳》中的《岳飛傳》改寫而成，改寫者姓名不詳。」 → `source` 「《宋史》、《南渡十將傳》（改寫）」, `dynasty` 「改寫自元、宋史籍」 (both values chosen by the user; no test had to be relaxed: the tests only require them to be non-empty). 作者 is 佚名 in the Booklet, no `author` field exists.
  - **Seal = 「宋史」** by the existing rule (`sourceAbbrev(source)` = the first two characters of `source` without 《》) — confirmed in the browser; no `sealLabel`, no program change.
  - **glossary (10, 教育局 wording):** 字 · 鵠 · 甕 · 傳 · 冠 · 筈 · 朔望 · 詣 · 酹 · 義. 粵拼 (7, the ones printed in the Booklet): 鵠 huk6 · 甕 ung3 · 傳 zyun6 · 冠 gun3 · 筈 kut3 · 詣 ngai6 · 酹 laai6. (The `傳` entry is named 「傳」 so the printed reading attaches to the character; its meaning quotes 「強記書傳」 = 能熟記所誦經籍.)
  - **背景:** the 教育局 summary (岳飛是南宋抗金名將，著名民族英雄；出身貧寒，但自幼聰敏過人，少年時就抱有遠大的志向和高尚的節操，立志以身報國) + the Booklet's 出處 sentence (改寫自《宋史》及《南渡十將傳》中的《岳飛傳》，改寫者姓名不詳；《宋史》由元代脫脫主修，《南渡十將傳》為南宋章穎所著). The years in the Booklet sentence are not written. Test: it must contain 「南宋」, no digit, no book title other than 《宋史》《南渡十將傳》《岳飛傳》, and after removing 《宋史》《南渡十將傳》《岳飛傳》, 南宋, 元代 and 抗金名將 (the 教育局 summary itself says 抗金) no other dynasty name.
  - **questions:** 5 (3 理解: 名字的由來 / 家貧讀書 / 祭奠周同表現的品格 · 字詞解釋 「值」 · 語譯填空 「惟大人許兒以身報國家，何事不可為」); `correctIndex` [2, 3, 0, 1, 2].
  - **List line:** the row shows `source · 中二`; at 390 px wide the long `source` is cut off by the existing one-line ellipsis (the title and seal are complete; the detail page shows the whole `source`). Not changed (it would need a program change).
- **岳飛列表行在 390 闊度被截斷 — 用戶決定保持現狀，不改程式:** 列表行 `source · 中二` 的 `source` 較長（《宋史》、《南渡十將傳》（改寫）），被現有一行省略號截短；標題和印章完整，詳情頁完整顯示 `source`，820 闊度不截斷。合併後在 master 再次用 Playwright 確認（390：該行被截；820：沒有被截）。如日後要改（例如列表行換行或縮短顯示），需要改 `ClassicalProseModule.jsx`，須用戶批准。
- **`correctIndex` over the two new passages (10 questions): positions 0 / 1 / 2 / 3 = 2 / 3 / 3 / 2** (a test pins it).
- **JYUTPING_10B_CHECKED (the table of allowed 粵拼) has exactly 22 entries** = the 8 of 階段 10b (泯 蔽 謗 柑 庖 雞肋 噬 噪) + the 14 printed in the Booklet: 仞 jan6 · 荷 ho6 · 畚 bun2 · 齔 can3 · 易 jik6 · 匱 gwai6 · 厝 cou3 and 鵠 huk6 · 甕 ung3 · 傳 zyun6 · 冠 gun3 · 筈 kut3 · 詣 ngai6 · 酹 laai6. The test fails on any other 粵拼 and on a changed value, and checks that all 22 are used except 畚 (愚公移山 names its entry 「箕畚」).
- **「同」 scan:** the new passages' tests (`shown10b2`) check everything a child sees except `lines`; the only relaxation is that the name 「周同」 is removed before the check (白話, glossary meanings). The old 10b scan is unchanged.
- **Tests:** `content.test.js` 102 → 114 (+6 愚公移山, +6 岳飛: fields / lines / seal / glossary & 粵拼 / questions & the 2 / 3 / 3 / 2 spread / 背景 / 書面語; the count tests are 37 passages, 9 / 9 / 9 / 10; the old 「愚公移山 was not used」 test says it was added; the 粵拼 test covers both passages; no 「中二」 / 「中三」 anywhere in the library). Whole suite 13 files, 309 tests.

## 階段 10b-2 第二批 — 文言文選讀 +2 篇中二（論四端、大同與小康）(Dec 2026) — **第二批已審核並已合併，階段 10b-2 全部完成**（reviewed by the user and MERGED into master at `37e226b` by fast-forward, Pages run success, 319 tests pass on master；文言文選讀 39 篇：小五 9 / 小六 9 / 中一 9 / 中二 12）
Scope: only `src/content/classicalProseContent.jsx`, `tests/content.test.js` and this file; `ClassicalProseModule.jsx` and every other program file untouched (list, detail, seal, quiz and 錯題 chip are driven by the data). 文言文選讀 37 → **39 passages: 小五 9 / 小六 9 / 中一 9 / 中二 12**. Developed on `claude/elegant-volta-ihb51l`, merged into master at `37e226b`. **階段 10b-2 is complete (both batches).** **岳飛列表行在 390 闊度被截斷 — 保持現狀 (the user's decision, see the first batch; the only truncated list line, re-confirmed on master).** **文言文綜合練習 (9e) 已審核並已合併（見「階段 9e」）；文言文選讀整條線（10b、10b-2、9e）完成。**
- **原文 rule (same as 10b / first batch):** `lines` follow the user's page-by-page copy of the 教育局 Booklet character for character; two tests (`LSD_ORIGINAL`, `DTXK_ORIGINAL`) require `lines.join("")` to equal the pasted paragraphs. Nothing from memory or the 通行本.
- **論四端 (`lun-si-duan`):** `source` 《孟子．公孫丑上》 (seal 「孟子」), `dynasty` 「戰國」, whole excerpt, **12 lines**. glossary 10 (乍 · 怵 · 惻 · 內交 · 要 · 鄉黨 · 惡 · 賊 · 之 · 然 — 教育局 wording; 「然」 is 「燃」's original character). 粵拼 only on single characters printed in the Booklet: 怵 zeot1 · 惻 cak1 · 要 jiu1 · 惡 wu3 (惕 tik1 is allowed but unused, because 「怵惕」 is glossed under 怵). 5 questions (3 理解: 四端↔仁義禮智 配對 · 見孺子將入井的反應「是出於」哪個原因（審核後重寫，見下） · 「自賊者」所指 — 字詞解釋「賊」 — 語譯填空「苟能充之…」), `correctIndex` [2, 0, 3, 1, 3].
- **大同與小康 (`da-tong-yu-xiao-kang`):** `source` 《禮記．禮運》 (seal 「禮記」), `dynasty` 「東周後期至秦漢」, **18 lines** (the longest 中二 text; no horizontal overflow at 390, 原文 font 18 px like the others). glossary 10 (蜡 · 與 · 觀 · 喟 · 矜 · 分 · 世及 · 著 · 刑仁 · 在埶者去 — see the file). 粵拼 (Booklet): 蜡 zaa3 · 與 jyu6 · 觀 gun3 · 喟 wai2 · 矜 gwaan1 · 分 fan6 · 著 zyu3. 5 questions (3 理解: 「大同」vs「小康」· 對財貨和力氣的態度 · 為甚麼「謀用是作，而兵由此起」 — 字詞解釋「分」 — 語譯填空「在埶者去」), `correctIndex` [0, 0, 1, 2, 3].
- **correctIndex:** this batch positions 0 / 1 / 2 / 3 = 3 / 2 / 2 / 3; together with the first batch (2 / 3 / 3 / 2) the four passages are 5 / 5 / 5 / 5 (a test pins both). The correct option is never the single longest in more than 2 of a passage's 5 questions (tested).
- **JYUTPING_10B_CHECKED now has exactly 34 entries** = the 22 of before + 怵 zeot1 · 惕 tik1 · 惻 cak1 · 要 jiu1 · 惡 wu3 · 與 jyu6 · 蜡 zaa3 · 觀 gun3 · 喟 wai2 · 矜 gwaan1 · 分 fan6 · 著 zyu3. Only single-character terms carry 粵拼; the test fails on any other 粵拼, a changed value, and checks all 34 are used except 惕 and 畚.
- **背景:** only facts from the 教育局 material, no year digits (a test checks). **「同」 scan:** the new passages are checked by `shown10b2`-style scans over everything except `lines`; the only relaxation is that 「大同」 (the concept) is allowed besides the ordinary compounds (同情 …).
- **Tests:** `content.test.js` 114 → 124 (the last one is the 審核後修正 test; count tests: 39 passages, 9 / 9 / 9 / 12, 12 in 中二; per passage fields / lines / seal; glossary terms occur in `lines` or `title`; 粵拼; 教育局 meanings; questions; correctIndex spread; 背景; 書面語 / 「同」). Whole suite 13 files, **319 tests** (318 + 1 after the 審核後修正). Mutation-checked: changing 蜡賓, 在埶者去, 若火之始然, a 粵拼 value and a glossary meaning each made `content.test.js` fail (then reverted).
- **Verified (Playwright, test mode, 820 and 390; only `chineseOps:test` written, `chineseOps:v1` never):** 中二 list shows 12 rows, no 「中二內容陸續加入」 note; both detail pages show every 原文 line, 白話, glossary with 粵拼, 背景, source and dynasty, seals 「孟子」 / 「禮記」; no overflow, text ≥ 13 px, taps ≥ 44 px; each quiz run (one wrong answer → 「答對了 4 / 5 題」), the chip 「📝 只看錯題 (2)」 appears and a perfect rerun of 論四端 leaves 1; 小五 still shows 9; console errors 0. **List lines:** the two new rows are not truncated at 390 or 820; the only truncated list line is still 岳飛's `source` at 390 (existing, kept by the user's decision).
- **不肯定 / not written:** every 粵拼 not printed in the Booklet is left out (e.g. 乍, 賊, 喟's alternatives, 埶); no 《孟子》/《禮記》 edition variants are mentioned; the 禮運 passage's authorship / date is not argued (「東周後期至秦漢」 follows the user's instruction).
- **審核後修正（已按審核修正：論四端 Q2 重寫、大同與小康 Q3／Q5 選項、白話三行；用戶已逐字核對 lines、粵拼、註釋、背景，全部未動；已合併）：**
  1. 論四端 Q2 重寫（原題有歧義，唯一出現在原文的選項又洩題）：prompt 「孟子認為，人乍見孺子將入於井而產生惻隱之心，是出於下列哪一個原因？」，options 「人本來就有的不忍之心」(正確，index 0) / 「想結交孩子的父母」 / 「想在鄉里朋友之間求取名譽」 / 「厭惡孩子的哭聲」。`correctIndex` 仍是 [2, 0, 3, 1, 3]，四篇合共 5 / 5 / 5 / 5 不變。
  2. 大同與小康 Q5：正確答案（index 3）由「如果有人不遵循這些規矩，…」改為「如果有人違反這些規矩，有權位的人也要罷免，民眾視他為禍害」，四個選項統一以「如果有人違反這些規矩」開頭。
  3. 大同與小康 Q3：三個錯誤選項削弱極端字眼 —「因為禮義制度逐漸被人忽略，人們不再重視規矩」/「因為賢能的人不受君主重用，百姓對君主不滿」/「因為城郭溝池修築得過於頻繁，百姓的負擔十分沉重」；正確答案和 `correctIndex` 1 不變。
  4–6. 大同與小康白話：第 5 行 →「大道通行的時候，天下是人人共有的。人們選拔賢人，舉用有才能的人，講求誠信，培養和睦。」；第 6 行 →「所以人們不只是愛護自己的父母，不只是愛護自己的兒女；」；第 18 行 →「如果有人不遵循這些規矩，即使是有權位的人也要被罷免，民眾都把他視為禍害。這樣的社會叫做『小康』。」`lineExplanations` 長度仍是 18，與 `lines` 一致。
  新測試 `階段 10b-2 第二批審核後修正`（論四端 Q2 correctIndex 0 且 prompt 不含「並不是／並非」、Q3／Q5 選項、三行白話含「愛護自己的父母」不含「奉養」、第 5 行不含「屬於」）；變異測試：還原其中 4 處改動各令 `content.test.js` 失敗，之後已恢復。全套 13 個檔案 319 個測試。Playwright（測試模式，820 / 390）兩篇詳情頁與練習各跑一次，12 行、小五 9 行、console 無錯誤，沒有寫真 key。

## Build status
- [x] Project scaffold — theme, storage, Home dashboard (see 每日任務 notes for the current layout), hub-and-spoke nav
- [x] Module 1 — 詩詞學習 (Classical Poetry + 文言文)
- [x] Module 2 — 作文金句
- [x] Module 3 — 倉頡輸入法教學
- [x] Module 4 — 普通話練習
- [x] Module 5 — 成語學習
- [x] Module 6 — 中國歷史故事
- [x] Module 7 — 閱讀理解
- [x] Module 8 — 修辭手法
- [x] Module 9 — 標點符號練習
- [x] Module 10 — 文言文選讀 (39 texts: 9 / 9 / 9 / 12 at 小五 / 小六 / 中一 / 中二; see Module 10 notes, 階段 10b, 階段 10b-2)

**All 10 modules are built.** Remaining known gaps (content depth, not
missing features):
- [ ] Expand poem library further beyond the current 54+7 curated items (spec target: ~150)
- [ ] Expand essay golden sentence library further beyond the current 198 curated items (150 + 48 中二 from 階段 10e)
- [ ] Expand Mandarin vocabulary/sentence bank beyond the initial 22+6 curated items
- [ ] Idiom library now at 823 (756 + 67 from 階段 10j; 756 = 696 + 60 中二 from 階段 10f; 711 before 階段 8d removed 15; 39 fully-verified + 495 lighter-schema + 119
      curriculum-gap batch + 58 from 階段 8b; 54 of the lighter-schema entries
      got an `origin` in 8b — see Module 5 notes and 階段 8b); could still have
      `origin` added back to the other ~440 lighter-schema entries if depth matters
      more than volume later
- [ ] Expand history story library further beyond the current 105 curated items (90 + 15 中二 from 階段 10h, 已審核並已合併 — see 歷史故事改版, 階段 8c and 階段 10h)
- [ ] Expand reading passage library further beyond the current 50 curated items (34 + 8 中二 from 階段 10c-1 + 8 中二 from 階段 10c-2 — new 理解/語文 question format — see Module 7 REBUILD, 階段 7 C 批, 階段 10c-1 and 階段 10c-2)
- [ ] Expand rhetoric practice sentences further beyond the current 280 curated items (200 + 80 中二 from 階段 10d)
- [ ] Expand punctuation practice items further beyond the current 30 curated items
- [ ] Classical prose library at 39 texts (4 batches + 階段 10b-2's two batches: 9 / 9 / 9 / 12 at 小五 / 小六 / 中一 / 中二; 階段 10b-2 complete — the second batch 論四端、大同與小康 已審核並已合併, see 階段 10b-2 第二批; 文言文綜合練習 (9e) 已審核並已合併 — see 階段 9e) — expand
      further only if the user asks again, per Module 10 notes
- [ ] Composing arbitrary multi-root Cangjie characters (currently scoped to
      the 24 basic roots + 5 verified compound examples — see Module 3 notes)
- [ ] Cross-module linking from other modules back to Cangjie if a child
      gets stuck typing (no module currently needs free Chinese text entry
      besides Cangjie/Mandarin themselves, so this hasn't come up yet)

## Content expansion batch (指令 B) — done
- 作文金句: 60 → 75 (+5 per theme, ids like `summer-cicada`; none repeat the originals).
- 倉頡 (`cangjieContent.jsx` + `CangjieModule.jsx`): categories renamed to the
  official 哲理類/筆劃類/人體類/字形類 (source: 朱邦復工作室《第五代倉頡輸入法手冊》),
  roots H–N/S–W/Y carry the official `definition` (斜點交叉縱橫鉤／側並仰紐方卜).
  `輔助字形總覽` lists only text-verifiable shapes (32 shapes, 20/24 letters;
  R 口 is officially "none"; A 日, D 木, V 女 still missing — non-Unicode glyphs in
  the official table image the user supplied). 跟打練習 (TypingPractice): phrases
  built only from verified-code characters, shows 拆解圖, Space/Enter to confirm,
  reports 字/分鐘 + first-try accuracy. Each example
  was checked: its Unihan/hkcards code contains the owning letter. Fixed old
  errors: 想 removed from 忄, 半 removed from 丷. `拆字練習`: 50 chars, each code
  agreed by Unihan kCangjie + en.wiktionary `canj` + hkcards per-char breakdown
  (~110 candidates tested; 黃 rejected — hkcards shows two variants).
- 拼音 (`pinyinImeContent.jsx` + `MandarinModule.jsx` PinyinCharLookup): 50 chars,
  Unihan kMandarin + kXHC1983 + en.wiktionary all agree; only single-reading
  characters (多音字 like 大/上/樂/行 deliberately excluded).
- 歷史故事: 36 → 48 (+12: 商湯, 管鮑, 楚莊王, 張騫, 司馬遷, 蔡倫, 隋運河, 黃道婆,
  李時珍, 虎門銷煙, 詹天佑, 辛亥革命); facts web-verified (see comment above them).
- 修辭手法: 63 → 105 practice sentences (15 per device; 對偶 = famous couplets). *(superseded by 階段 7 A 批 below: 200)*
- 文言文選讀: +2 questions per text (字詞解釋 + 語譯), 3 → 5 each; 原文 untouched.
- `FixedQuizFlow` (QuizQuestion.jsx) now shuffles options per attempt — most
  hand-authored fixed questions had the answer in slot 0. Never write
  explanations/prompts that depend on option order.
- Local dev tip: `.claude/static-server.ps1` (single-threaded) hangs easily;
  `.claude/StaticServer.exe --root chinese-ops --port 5701` is faster.

## 備份與還原 (BackupSettings.jsx)
- Home footer link "💾 備份與還原進度" opens an inline panel. The app uses exactly one
  localStorage key (`chineseOps:v1`); the backup file is
  `{ app: "chinese-ops", version: 2, exportedAt, data: { "chineseOps:v1": state } }`,
  downloaded as `chinese-ops-backup-YYYY-MM-DD.json` (local date).
- **`BACKUP_VERSION` is 2** (v2 = 每日任務 fields). v1 files still import: missing
  `daily`/`streak`/`streakFreezes`/`stats` fall back to defaults, a malformed piece
  falls back per piece, the file is never rejected for it. A file with a *newer*
  version is refused ("請重新載入") — this also protects a stale cached copy on the
  iPad from silently dropping the streak. Bump the version again if a future change
  cannot be read by the previous app.
- `Storage.parseBackup(text)` never throws; rejects with reason invalid / wrongApp /
  newerVersion / tooBig, and `sanitizeState` rebuilds state from known fields only.
  Restore always goes through a confirm screen (file date, level, 答對/練習題數, 錯題數,
  連續日數（最長）, 徽章 n / 23).
- `loadState` and `sanitizeState` share `normalizeGamification(raw, today)`, so a saved
  state of any age and an imported file end up in exactly the same shape (day rolled
  over to today; dates must be real calendar dates; counters capped; only known
  module keys; `done ⊆ missions`; unknown top-level fields dropped).
- 測試模式 backups: see "每日任務 · 連續日數 · 徽章 → 測試模式" (separate key, `TEST` in the
  file name, `testMode: true`, refused by normal mode with reason `testFile`).
- If a second localStorage key is ever added, add it to `buildBackup`/`parseBackup`.

## 每日任務 · 連續日數 · 徽章 (built Oct 2026, 5 phases, all deployed; Phase 6 = A2 restyle, complete)
Modelled on the sibling `english-ops` (`DailyMissions.jsx` / `BadgesScreen.jsx` /
`storage.jsx`, read-only reference — never edit it) but deliberately different:
1. english-ops needs *every* module done each day; here **3 missions/day** (10 modules is too
   much for a P5 child).
2. english-ops lets one streak freeze cover a gap of ANY length; here **one 保護符 per missed day**.
3. english-ops' `markModuleComplete` never rolls the date over (an app left open past midnight
   counts into yesterday); `recordSession` always rolls over first.
4. english-ops shows the stored streak count even after missed days; here `getStreakView` shows
   the *effective* streak (已中斷 → 0).
5. english-ops' import rejects a file lacking `dailyProgress`; here missing pieces default.
6. Everything about 測試模式 (below) is new.
- **Data + logic** live in `Storage.jsx` as pure functions (no localStorage, `today` is a parameter
  defaulting to `todayStr()`), so they can be unit-tested by loading the file in `node:vm`.
- **Hook point:** all 10 modules already call `onRecordPractice(correct, total)` exactly once when a
  session finishes. `Root.recordPractice(moduleKey)` turns that into
  `recordPracticeResult` + `recordSession` — **no module file knows about missions or badges**.
  State is updated with a *functional* `setState` because History/Reading/ClassicalProse call
  `onRecordPractice` and then `onAnswerItem` in the same event; the notices are computed from a
  `stateRef` snapshot instead. Idiom's stage count (`attempts / IdiomQuiz.STAGE_SIZE`, 8) is unaffected.
- **Missions:** `pickMissions(dateStr)` is deterministic per date, one module from each group:
  A 語文基礎 `idiom, rhetoric, punctuation, essay` · B 閱讀文化 `poetry, classicalProse, history,
  reading` · C 字音輸入 `mandarin, cangjie` (group B uses `(day + floor(day/4)) % 4` so the A/B
  pairing does not repeat on a fixed 4-day cycle). The day's three are stored in `daily.missions`
  (so adding a module mid-day cannot change them). **Done = one finished session of that module,
  any score** (same philosophy as 成語's stage-based 稱號); `total >= 1` required. Sessions in other
  modules still count toward `stats`/badges, not toward missions.
- **Streak:** the day counts when all 3 are done. `gap = daysBetween(lastDate, today)`: gap 1 → +1;
  gap ≥ 2 → needs `gap − 1` 保護符 (consumed, streak +1) else reset to 1; `gap ≤ 0` (device clock
  moved back) → not counted twice. Start with 1 保護符, +1 at every 7th streak day, cap 2.
  `getStreakView(state, today)` → `doneToday | pending | saved | broken | none`; Home shows 「保住」
  (ochre box + 🛡️) and 「已中斷」 (grey flame, 0 日, 最長紀錄).
  Known limits: a `lastDate` far in the future (clock set forward, a session done, clock set back)
  parks the streak until the real date catches up; restoring an older backup can make the app see
  missed days (保護符 used or streak reset on the next completed day).
- **Badges (23)** — `BADGES` in `Storage.jsx`, each `{ key, seal (one unique character), name, group,
  condition, meaning, progress(state) → {cur,target} }`; earned = `cur >= target`, **always computed
  (`earnedBadgeKeys`), never stored**. Streak badges use `stats.bestStreak`, so they survive a break.
  `累計答對` comes from the existing `practiceStats` (retroactive for old saves); per-module
  sessions, perfect sessions, mistakes cleared and the rest count from the day 每日任務 shipped.
  | group | badges (condition) |
  |---|---|
  | 連續日數 | 循序漸進 (3 日) · 持之以恆 (7) · 日積月累 (14) · 鍥而不捨 (30) · 水滴石穿 (60) · 有備無患 (首次用保護符) |
  | 起步與累計 | 初試啼聲 (第 1 節) · 大功告成 (首次完成一日 3 任務) · 積少成多 (答對 100) · 學富五車 (答對 1000) |
  | 模組 (各 5 節) | 詩情畫意 詩詞 · 出口成章 作文金句 · 得心應手 倉頡 · 字正腔圓 普通話 · 言簡意賅 成語 · 博古通今 歷史 · 開卷有益 閱讀理解 · 畫龍點睛 修辭 · 一絲不苟 標點 · 溫故知新 文言文 |
  | 特別 | 博學多才 (10 模組各 ≥1 節) · 一字不差 (≥5 題全對) · 知過必改 (清除 10 條錯題) |
  **All 23 names are real 成語 and were checked against 教育部《成語典》** (writing + meaning, Oct 2026;
  有備無患 replaced 亡羊補牢 for the 保護符 badge at the user's request — a charm is prepared in advance).
  Pitfalls recorded on purpose: 持之以**恆** (not 恒),
  鍥而不**捨**, 言簡意**賅** (not 該), and the dictionary has **知過必改** (not 知過能改) and
  **妙語如珠** (not 妙語連珠, which is why it is not used). Earlier invented names
  (三日成章, 七日不輟, 初試筆墨, 日課有成, 倉頡傳人, 小有所成) were rejected for not being 成語 — don't
  reintroduce made-up four-character names; verify any new one first. To add a badge: append to
  `BADGES` (unique `key` and `seal`), no storage/backup change needed.
- **回饋橫幅 (`NoticeStack.jsx`)**: `Storage.buildNotices(before, after, events, moduleKey)` →
  完成任務 / 今日任務全部完成 / 已使用保護符 / 獲得保護符 / 獲得徽章 (only badges not already earned
  *before* the session). Fixed to the bottom of ANY screen, 44px × buttons + 全部關閉, auto-dismiss
  after 25 s, adds bottom padding to the page while visible (it covered the 備份 link before that),
  max 4. **In memory only** — never saved, never in a backup.
- **主頁版面:** see "UI system — A2 → Home". Content / logic: 今日任務 card (3 mission rows, 🔥 N 日, 🛡️ 保護符 ×k, status line), 程度 control, 🏅 徽章 n / 23, 10 module cards, 備份連結.
  `BadgesScreen.jsx`: a seal tile per badge, locked ones dashed 「？」 + progress bar, 成語意思 on every tile, 「下一個目標」.
- **測試模式**: open the site with `?today=YYYY-MM-DD` (any `today` parameter, even empty/invalid,
  selects it; an invalid value uses the real date). Then the app uses localStorage key
  **`chineseOps:test`** and pretends it is that date, and **never reads or writes `chineseOps:v1`**.
  A sticky 「測試模式」banner (`TestModeBanner.jsx`) is always on top: ◀ 前一日 / 後一日 ▶ (reloads with the
  new date, test data kept) / 清除測試資料 (removes only the test key) / 離開測試模式. Backups made in
  test mode are named `…-TEST-…`, carry `testMode: true` and `data["chineseOps:test"]`, and normal mode
  refuses them (`testFile`); test mode may import a normal backup (writes the test key only).
  Purpose: test streaks on the iPad the child really uses without touching the real streak.
  Mode is decided once at load from the URL (`Storage.TEST_MODE`).
- **Safe area:** `index.html` defines `--sat/--sar/--sab/--sal` from `env(safe-area-inset-*)`; the title,
  side/bottom padding, the test banner (its background extends under the status bar) and NoticeStack use
  them, because the home-screen version has `black-translucent` + `viewport-fit=cover`. All 0 in a
  Safari tab. (Verified only by overriding the variables, not on a real home-screen app.)
- **Real-iPad notes:** the home-screen app and the Safari tab have SEPARATE localStorage on iOS — test in
  a Safari tab with `?today=`, and export a backup first.
- **How it was verified (cloud sandbox has no CDN access):** unit tests load `Storage.jsx` in `node:vm`
  with a stub `window`/`localStorage` (backup v1/v2, garbage input, dates, streak/freeze scenarios,
  badges, notices — 48 checks); browser tests used Playwright + Chromium with React/Babel from npm and
  a Tailwind 3 CLI-built stylesheet substituted for the CDN scripts (same engine as the Play CDN, but NOT
  the real CDN build, Google fonts or iPad Safari). A driver finished one real session in each of the 10
  modules and confirmed it was recorded, the 3 missions completed, streak 1 and 初試啼聲 / 大功告成 /
  博學多才 earned. The node unit tests are now in `tests/` (see 單元測試); the Playwright browser
  scripts lived in the session scratchpad and are **not in the repo**.
- **Deploy:** GitHub Pages serves `master`; each phase was merged (fast-forward) into `master` and pushed.
- **Phase 6 — visual restyle to A2: COMPLETE.** Details of the finished system, the standard module-file shape and the steps for
  adding a module are in "UI system — A2" near the top of this file. History in one line each: three mock-ups → the user chose A2 →
  6a added the tokens/components → 6b restyled Home → 6c-1…6c-4 switched the modules batch by batch → 6d-1 did the badges page, backup
  panel, notices and test banner → 6d-2 deleted the old look and made module-internal switches scroll to the top. The old step-by-step
  plans, per-batch verification logs and the `design-preview/` mock-ups were removed from this file and from the repo.

## 單元測試 (tests/)
Pure-node tests for the logic in `src/Storage.jsx` (backup, daily missions, streak / 保護符, badges,
notices, 測試模式) and for the content files `rhetoricContent.jsx` / `essayContent.jsx` (`content.test.js`). **Optional dev tooling — the app itself still needs no Node, no build step.**
- **Run all:** `node tests/run-all.js` (from the repo root; Node 18+; no `npm install`; exit code 0 =
  all passed). Run one file: `node tests/storage.test.js`. Expected today: 16 files, **456 tests** (階段 11c: +7 in `classical-word-quiz.test.js` = 456; before it 449 — 階段 11b: +4 in `classical-word-quiz.test.js` = 449; before it 445 — 階段 11a: +23 in new `classical-word-quiz.test.js`, +4 in its 審核後修正 = 445; before it: 15 files, 418 — 階段 10k: +1 lock test in `content.test.js` = 418; before it: 417 — 階段 10j 審核後修正: +1 lock test in `content.test.js`, +1 sameStory scan test in `idiom-quiz.test.js` = 417; 階段 10j: +7 in `content.test.js`, +1 in `idiom-quiz.test.js` = 415; before it: 階段 10i (+1 in 審核後修正 `content.test.js`): +9 in `content.test.js`, +7 in `poetry-quiz.test.js` = 406; before it: 朗讀控制 365 + 階段 9f: +9 in `history-quiz.test.js`, +1 in `level.test.js` = 375; 階段 10h: +8 in `content.test.js`, +5 in `history-quiz.test.js`, +1 in `level.test.js` = 389; 階段 10h 審核後修正: +1 in `content.test.js` = 390).
- **How it works:** `tests/helpers.js` reads `src/Storage.jsx` (plain JS, no JSX) and runs it in a
  `node:vm` sandbox with a stub `window` / `localStorage` / `URLSearchParams`, exactly as the browser
  loads it, then hands back `window.App.Storage`. `loadStorage({ initial, search })` pre-fills
  `chineseOps:v1` and/or sets the URL query (`"?today=2026-10-12"` = 測試模式); `makeRunner(label)`
  gives the `t(name, fn)` / `t.done()` helpers. A failed `assert` makes the file exit non-zero.
- **Files:** `storage.test.js` (28 — 階段 10a added 5: LEVELS, s2 save / backup round trip, unknown level → p5; v1/v2 backup import, `loadState` migration, garbage input, dates,
  `pickMissions`, `recordSession` streak / 保護符 / rollover / clock-went-back scenarios,
  `getStreakView`, `removeMistake` counting) · `badges.test.js` (12 — exact approved names/order,
  thresholds, retroactive 累計答對, module badges, backup round trip) · `notices.test.js` (13 —
  `buildNotices` wording and "never re-announce an already-earned badge") · `test-mode.test.js` (7 —
  the test key never touches `chineseOps:v1`; test backups refused in normal mode) ·
  `titles.test.js` (12 — 科舉稱號 tiers / 模組里程 boundaries, junk input, read-only; see "UI system — A2") ·
  `idiom-compat.test.js` (8 — 階段 8d: retired idiom ids vs old saves / old v1+v2 backups / `pruneUnknownMistakes`; see "階段 8d") ·
  `level.test.js` (13 — 階段 10a (+1 in 階段 10g first batch: 詩詞學習 中二 = 7 poems, 81 in all, no fallback note — 階段 10g second batch changes it to 10 poems, 84 in all, count of tests unchanged; +1 in 階段 10f: 成語學習 中二 = 60 idioms, no fallback note; +1 in 階段 10d: 修辭手法 中二 = 80 sentences, no fallback note; +1 in 階段 10e: 作文金句 中二 = 48, 16 per theme): `QuizUtils.itemsForLevel` (the empty-level fallback) on the real and on patched content for the 8 levelled modules, every `*_LEVEL_LABEL` knows s2, the modules take their level options from `Storage.LEVELS`; see "階段 10") ·
  `classical-quiz.test.js` (24 — 階段 9e + 審核後修正: runs `src/classicalProseQuiz.jsx` (+ `quizPlan.jsx`) on the real 39 passages — every level pool (小五 / 小六 / 中一 / 中二 / 全部), ≥ 300 sessions each — and checks one defensible answer per question, the 文句猜篇名 / 白話配原文 line rules, c/d/e identical to the reviewed questions, a patched clone with a duplicated real line, small pools; the env var `CLASSICAL_QUIZ_FILE` points the test at a mutated copy of the generator; see "階段 9e") ·
  `history-quiz.test.js` (36 — 階段 9f adds 9 (綜合練習 by 程度: 500 sessions each over 小五 / 小六 / 中一 / 全部, see "階段 9f"); 階段 9d (27): runs `src/historyQuiz.jsx` (+ `quizPlan.jsx`) thousands of times and checks one defensible answer per question, the 朝代歸一 table, `HISTORY_SIMILAR_GROUPS`, the same-event / shared-person rule, 事件先後 and the tricky-people cases; see "階段 9d") ·
  `essay-quiz.test.js` (16 — 階段 9c (+1 in 階段 10e review: the approved 中二 groups are present, 57 groups / 132 covered sentences): runs `src/essayQuiz.jsx` thousands of times and checks one defensible answer per question, `ESSAY_SIMILAR_GROUPS`, same-theme wrong options, 情境是非 balance; see "階段 9c") ·
  `idiom-quiz.test.js` (16 — 階段 9b-1 (+1 in 階段 10f review: the approved 中二 synonym groups are present, 102 groups / 306 covered idioms): runs `src/idiomQuiz.jsx` (+ `quizPlan.jsx`) thousands of times and checks one defensible answer per question, the synonym groups, story fallback, 是非題 balance and 成語稱號 compatibility; see "階段 9b") ·
  `poetry-quiz.test.js` (28 — 階段 10g second batch adds 1 test (木蘭詩 repeated line) and its review 6 more (填空 never blanks a repeated line ×2, quotation marks ×3, 朝代 border 南北朝 — see "階段 10g 第二批"); 階段 10g first batch adds the 中二 pool to the session / level checks and one 練習錯題-on-中二 test, and its review adds 5 tests: 佚名 ×3, 朝代 borders, 體裁標籤; 階段 9b-2: runs `src/poetryQuiz.jsx` thousands of times; real library + small synthetic libraries for cases the library does not contain yet — a line in two poems, no annotations, < 4 dynasties; see "階段 9b") ·
  `rhetoric-quiz.test.js` (15 — 階段 9a: runs `src/rhetoricQuiz.jsx` thousands of times with a seeded `Math.random` and checks every question has one defensible answer; see "階段 9a") ·
  `content.test.js` (124 — 階段 10b-2 第二批 adds 10 文言文選讀 tests (9 + 1 for the 審核後修正 (論四端 and 大同與小康; see "階段 10b-2 第二批"); 階段 10b-2 first batch adds 12 文言文選讀 tests (愚公移山 and 岳飛之少年時代; see "階段 10b-2"); 階段 10g second batch adds 3 詩詞 tests (the 3 new poems: exact 教育局 Booklet lines, pinyin, annotations / background) and its review 2 more (譯文 / 「還」 hái, the 12-poem 戰爭詩詞 list); 階段 10g first batch adds 8 詩詞 tests (7 中二 poems, incl. the 教育局 PDF / Booklet wording); 階段 10f adds 7 成語 tests; rhetoric (incl. the 80 中二 sentences of 階段 10d), essay (incl. the 48 中二 sentences of 階段 10e), 文言文選讀 (incl. the 8 中二 passages of 階段 10b), 閱讀理解 (incl. the 16 中二 passages of 階段 10c-1 / 10c-2), 成語 and 歷史故事 content; it loads the content files in a `node:vm` sandbox, so a
  broken `keyPhrase`, an unknown `device`, a duplicate id / sentence, a glossary term that is not in the lines, a passage that does not
  have exactly 5 questions with 4 different options, a reading passage whose vocab term / 「第 N 段」 does not fit, an idiom whose origin / clue names itself, a duplicate idiom or id, or a wrong count fails the run).
- **When to run:** before pushing any change to `Storage.jsx` (or to anything it depends on). When you
  add a stored field, add it to `normalizeGamification` AND a round-trip assertion to
  `storage.test.js`; when you add a badge, update the approved-names list in `badges.test.js`
  (the test fails on purpose if a name changes unnoticed).
- **Checked to be sensitive:** deliberately breaking `BACKUP_VERSION`, and making test mode use the real
  key, each made the relevant files FAIL (then reverted).
- **Not covered:** screens, layout, touch behaviour, fonts — those need a real browser / the iPad.
  Because `tests/` sits in the repo root it is also served by GitHub Pages (harmless static files).

## 歷史故事改版 第 1 次 (按主題分類) — done
- `HistoryModule.jsx`: level filter replaced by category tabs (戰爭故事 12 / 治國與時代發展 9 /
  計謀 9 / 品德與勵志 18; 戰爭詩詞 is hidden while empty). Stories are ordered by
  `sortYear` (approximate; BCE negative) inside each tab. `level` stays in the data.
- New per-story fields in `historyContent.jsx`: `category`, `characters` (2–4), `lesson`,
  `source` (one of `HISTORY_SOURCES`: 史書記載 / 小說演義 / 筆記軼事 / 神話與民間傳說 — every
  story has one), plus helper fields `sortYear`, `sourceRef` (verified origin text) and the
  optional `sourceNote` (shown on the story page for 7 mixed/disputed stories: 烽火戲諸侯,
  三顧茅廬, 岳飛精忠報國, 卧冰求鯉, 囊螢映雪, 大禹治水, 卧薪嘗膽). Counts: 38 史書記載, 5 筆記軼事, 5 神話與民間傳說,
  0 小說演義. The story page now shows 主要人物 and 故事道理.
- Backup (`sanitizeState`) unaffected: story ids and the progress format did not change.

## 歷史故事改版 第 2 次 — 詩詞 +13 (poetryContent.jsx, now 74 poems)
- Added: 黃鶴樓, 登高, 錦瑟, 念奴嬌·赤壁懷古, 西江月·夜行黃沙道中, 破陣子·為陳同甫賦壯詞以寄之,
  如夢令·常記溪亭日暮, 一剪梅·紅藕香殘玉簟秋, 雨霖鈴·寒蟬淒切（節錄）, 從軍行（青海長雲暗雪山）,
  夏日絕句, 示兒, 過零丁洋. All have `form`; the 6 詞 carry `ciTune`; 黃鶴樓 has a `formNote`
  (七律 per textbook convention, 格律 disputed). Texts were compared across ≥2 online sources;
  variant wording is recorded in each poem's `background`. Pinyin was generated from Unicode Unihan
  with manual polyphone/tone-sandhi fixes. The original 61 poems are untouched.
- Known quirk (pre-existing, more likely now): the 填空 question can pick a "……" omission line
  of a 節錄 poem (水調歌頭, 雨霖鈴) as the line to blank.

## 歷史故事改版 第 3 次 — 戰爭詩詞分頁 + 詩詞/故事配對
- Commit A: poetry quiz generators skip "……" omission lines (`isRealLine`) for the blank answer,
  distractors and the meaning-question line (brute-force checked on 10,000+ generated questions).
- Commit B: the 戰爭詩詞 tab is back in the history module. `historyContent.jsx` exports
  `HISTORY_WAR_POEM_IDS` (10 poem ids when built; **12 since 階段 10g 第二批: + 兵車行, 滿江紅**; chronological) and `HISTORY_POEM_STORY_LINKS`
  (`{ poemId, storyId, relation: 事件背景|同一時代|同一主題, note }`, 7 pairings). Poems are
  referenced by id only (text stays in poetryContent.jsx). Unpaired for now: 出塞, 兩首涼州詞, 過零丁洋.
- Cross-module links go through Root's `navigate(key, opts)` → `nav` prop on Poetry/History:
  `{ poemId | storyId, scopeIds?, from: { module, opts } }`; `from` drives the back button, `scopeIds`
  limits poem practice to the war-poem set. Story page shows 相關詩詞; poem detail shows 相關歷史故事.

## 歷史故事改版 第 4 次 — 戰爭故事 +7 (now 55 stories, 戰爭故事 19)
- New: 長平之戰, 巨鹿之戰（破釜沉舟）, 垓下之戰（四面楚歌）, 衛青、霍去病抗擊匈奴, 官渡之戰,
  薛仁貴三箭定天山, 戚繼光抗倭. Facts checked online (史記·項羽本紀 etc.); casualties kept gentle.
  `sourceNote` on 垓下 (楚歌是否漢軍有意為之屬後世解讀) and 薛仁貴 (正史只記三箭射倒三人，其餘有爭議／被小說加工).
- Quiz options deliberately length-balanced (correct answer strictly longest in only 2/21 questions).
- New pairings (HISTORY_POEM_STORY_LINKS now 12): 夏日絕句↔垓下之戰 (事件背景); 出塞, 從軍行,
  兩首涼州詞 ↔ 衛青、霍去病抗擊匈奴 (同一主題; 出塞 note keeps the 龍城飛將 衛青/李廣 dispute).
  過零丁洋 stays unpaired. Existing stories/poems untouched.

## 歷史故事改版 第 5 次 — 治國與時代發展 +7 (now 62 stories; 治國與時代發展 16)
- New: 管仲治齊, 趙武靈王胡服騎射, 文景之治, 光武中興, 開元盛世, 張居正改革, 康熙平三藩.
  Facts web-verified (see comment above them in historyContent.jsx). `sourceNote` on 管仲治齊 (《管子》
  非管仲親撰), 趙武靈王 (前307/前306 年份有不同說法), 張居正 (評價及數字不一). Disputed numbers
  (e.g. 張居正 田畝面積) are left out of the stories.
- New relation label 「詩中所詠」 — used ONLY for 夏日絕句 ↔ 垓下之戰 (poem plainly describes 項羽).
  出塞 ↔ 衛青、霍去病 stays 「同一主題」 because 龍城飛將 may be 李廣 (a label of 詩中所詠 would assert 衛青).
- Quiz options length-balanced again (correct answer strictly longest in only 2/21, by 1 character).
- Suggestion not yet done (needs user OK): pair 春望 ↔ 開元盛世 (同一時代) to complete the 開元→安史→春望 line.

## 歷史故事改版 第 6 次 — 計謀 +10 (now 72 stories; 計謀 19)
- New (史書記載 7): 圍魏救趙, 增兵減灶（馬陵之戰）, 退避三舍, 假道伐虢（唇亡齒寒）, 田單火牛陣, 暗度陳倉, 七擒孟獲.
  (小說演義 3 — first use of that label): 蔣幹盜書（反間計）, 草船借箭, 空城計; each `sourceNote` says what the
  histories actually record (《江表傳》/《魏略》/裴注引《蜀記》) and the story text opens with 「在小說《三國演義》裏」.
- 暗度陳倉 tagged 史書記載 + note: 史記 only has 「從故道還，襲雍王章邯」; 「明修棧道」 is a later (元雜劇) addition.
- 七擒孟獲 tagged 史書記載 + note: not in 《三國志》 main text; core in 裴注引《漢晉春秋》/《華陽國志》; 演義 details
  (藤甲兵 etc.) deliberately left out. USER TO CONFIRM this label (it could arguably be 小說演義/傳說).
- 開元盛世 ending now reads 「亂事平定後，詩人杜甫回憶說…」 (憶昔二首 ≈764, after 春望 757) and sourceRef records 764;
  the story never mentions 春望. 春望 ↔ 開元盛世 pairing was declined by the user.
- Quiz options length-balanced (correct answer strictly longest in 5/30, never by 2+ characters).

## 歷史故事改版 第 7 次 — 品德與勵志 +6 (now 78 stories; 品德與勵志 24) — 改版完結
- New: 曾子殺彘 (筆記軼事, 《韓非子·外儲說左上》, 諸子書), 黃香溫席 (史書記載 + note: 「扇枕溫席」見《東觀漢記》，
  《後漢書》較簡略，《二十四孝》再普及), 蘇武牧羊 (史書記載, 《漢書》), 范仲淹斷齏畫粥 (史書記載 + note — changed from
  筆記軼事 at the user's request: 《宋史》 records the core event 刻苦讀書、「食不給，至以糜粥繼之」；畫粥斷齏 detail is from
  《湘山野錄》), 宋濂借書 (筆記軼事 + note: 依據本人《送東陽馬生序》自述), 徐霞客 (筆記軼事 + note:
  依據《徐霞客遊記》、陳函輝墓誌銘、錢謙益傳，非正史). Facts web-verified; disputed/unverified details left out.
- Label decisions confirmed by the user: 黃香 stays 史書記載 + note; 范仲淹 = 史書記載 + note; 宋濂 and 徐霞客 stay 筆記軼事
  (self-narration / epitaph & travelogue, not a standard history). See the 核心事件 principle below.
- Quiz options length-balanced (correct answer strictly longest in 1/18 new questions, never by 2+ characters).

### 歷史故事改版 — 最終結構 (7 次總結)
- **78 stories** (階段 8c later added 12 → 90: 戰爭故事 22 / 治國與時代發展 22 / 計謀 22 / 品德與勵志 24): 戰爭故事 19 / 治國與時代發展 16 / 計謀 19 / 品德與勵志 24, plus the 戰爭詩詞 tab (10 poems, no stories of
  its own; ids in `HISTORY_WAR_POEM_IDS`, text stays in poetryContent.jsx, now 74 poems).
- Category tabs replace the old level filter; stories sort by `sortYear` (BCE negative, ties keep array order). `level`
  stays in the data. Story fields: `id, title, period, level, category, sortYear, source, sourceRef, [sourceNote],
  characters (2–4), lesson, story, questions (3 × 4 options)`. Story page shows 出處 tag (+ 出處說明), 主要人物, 故事道理, 相關詩詞.
- Source labels (`HISTORY_SOURCES`): 史書記載 62 / 小說演義 3 / 筆記軼事 8 / 神話與民間傳說 5.
  - **標籤原則 (use this for every story added from now on): 核心事件有正史記載 → 「史書記載」+ `sourceNote` 說明哪些
    細節來自筆記/後世加工 (cf. 三顧茅廬, 范仲淹斷齏畫粥, 黃香溫席); 核心事件不在正史 (only in 諸子書、筆記、本人自述、
    家傳、墓誌銘/傳記) → 「筆記軼事」 (cf. 孟母三遷, 孔融讓梨, 曾子殺彘, 宋濂借書, 徐霞客).** 小說《三國演義》 plot → 「小說演義」;
    神話/民間傳說 → 「神話與民間傳說」. If the core event cannot be placed, tell the user instead of guessing.
  - Applied so far: mixed cases tagged 史書記載 + note: 囊螢映雪, 七擒孟獲, 暗度陳倉, 黃香溫席, 范仲淹斷齏畫粥; 田單火牛陣 is in 《史記·田單列傳》 so no note; 小說演義 only for 蔣幹盜書, 草船借箭, 空城計 (story text opens
  with 「在小說《三國演義》裏」). 七擒孟獲 = 史書記載 + note (user confirmed).
- Poem↔story pairings: `HISTORY_POEM_STORY_LINKS` (12; `relation` 事件背景 / 同一時代 / 同一主題 / 詩中所詠). 「詩中所詠」
  is used ONLY for 夏日絕句 ↔ 垓下之戰. Unpaired: 過零丁洋. 春望 ↔ 開元盛世 was declined (開元盛世 ending never mentions 春望).
  Navigation both ways via Root `navigate(key, opts)` → `nav` prop `{poemId|storyId, scopeIds?, from}`.
- Backup/restore unaffected throughout (story ids unchanged; mistakes stored by id).

## 階段 7 內容擴充 A 批 (Oct 2026) — 修辭手法 + 作文金句
Content-only change (no screen, logic, storage or backup change; `RhetoricModule.jsx` / `EssayModule.jsx` untouched — nothing
on screen hard-codes the number of devices or sentences). Added by the user's spec "階段 7 A 批".
- **修辭手法: 7 → 10 devices, 105 → 200 sentences (20 per device).** New devices (ids `fanfu` / `yinyong` / `duibi`, appended after
  設問, same fields as the others): **反覆**, **引用**, **對比**. New sentences are `fanfu-1…20`, `yinyong-1…20`, `duibi-1…20`; the
  original seven devices got `…-16…20` (+5 each). Every device is now **6 / 7 / 7** (小五 / 小六 / 中一) except 對偶, which is
  4 / 7 / 9 because it started at 1 / 5 / 9 and +5 cannot reach 6 / 7 / 7 (totals: 小五 58, 小六 70, 中一 72).
  - **Rules the new sentences follow (keep them for any later batch):** one clear device per sentence. 引用 = a direct quotation of a
    public-domain classic (論語、孟子、荀子、老子、周易、屈原、陶淵明、李白、蘇軾) or a 成語/俗語, always with an explicit frame
    (「孔子說：「…」」, 「李白在詩中寫道：「…」」) and never a quote that is itself a 對偶 / 反問 / 反覆 line. 對比 = opposition in *meaning*,
    deliberately not written as two equal-length parallel clauses (that would be 對偶). 反覆 = a word or sentence visibly repeated for
    emphasis, not three parallel clauses (that would be 排比). Existing 對偶 sentences are bare famous couplets (no quotation frame),
    which is what separates them from 引用.
  - New devices' `effect` texts are worded to share no key phrase with the others (they are used as each other's quiz distractors).
  - **Known overlap of OLD sentences with the new devices** (deliberately not changed — the user decides): `paibi-1`, `paibi-7`,
    `paibi-12`, `paibi-13` also repeat a phrase (反覆); `duiou-4` and `duiou-12` also contain a contrast (對比); `duiou-9` and `duiou-15` are
    contrast-flavoured couplets; every `duiou-*` couplet is a bare famous line, so a student could call it 引用.
- **作文金句: 75 → 150 (50 per theme).** +25 per theme; by level 小五 +25 / 小六 +20 / 中一 +30 (描寫 +4/+7/+14, 抒情 +9/+7/+9,
  論說 +12/+6/+7). New ids are English kebab-case (e.g. `lotus-pond`, `grandma-cooking`, `punctuality`). Scenarios, `keyPhrase`s and
  sentences are all unique (they are quiz options / prompts), and each topic is new — no scenario repeats one of the old 75.
- **`tests/content.test.js` (18 tests, auto-discovered by `run-all.js`):** unique ids; required fields; `level` ∈ p5/p6/s1; every
  `device` exists; 20 per device (200 total) and 10 devices; unique 效果 texts; no duplicate sentences and no sentence equal to a
  reference example; every device has every level; new devices split 6/7/7; every 引用 sentence has 「」 and a speaker; every 反覆
  sentence repeats a chunk; essay: 150 items, 50 per theme, `theme` ∈ 描寫/抒情/論說, each `keyPhrase` occurs **exactly once** in its
  sentence, no duplicate sentence / `keyPhrase` / `scenario`. Run `node tests/run-all.js` after touching either content file.
- Verified in a browser (820 / 390 wide): rhetoric list shows 10 rows; the three new detail pages; one correct and one wrong answer
  for every new device in both question types (「這句運用了什麼修辭手法？」 and the 作用 question, 4 distinct options each); one full
  session per essay theme with new sentences appearing; backup export → import identical, version 2. Content in this batch was written
  for this project (not copied from textbooks or papers); quoted classics are public domain.

## 階段 8b — 成語學習擴充 (Oct 2026): 653 → 711 idioms, 54 idioms gained an `origin` — 已審核並已合併 (reviewed by the user and MERGED into master; the 「不肯定」 list below stays open for a human check of the dictionary pages)
Content-only change (`idiomContent.jsx`, `tests/content.test.js`, this file; `IdiomModule.jsx` untouched — it already shows 出處及故事 only `{item.origin && …}`).
- **(A) 補 origin: 54 existing lightweight idioms** (level / pinyin / meaning / clue NOT touched — existing doubts are only listed below): p5 溫故知新, 有始有終;
  p6 九牛一毛, 鶴立雞群, 水落石出, 不翼而飛, 出人頭地, 得心應手, 有備無患, 舉一反三, 不恥下問, 後來居上, 廢寢忘食, 如魚得水, 三思而後行, 依樣畫葫蘆, 更上一層樓, 眾志成城, 不自量力, 自暴自棄,
  飲水思源, 取長補短, 精益求精, 大同小異, 知己知彼; s1 打草驚蛇, 畫虎類犬, 羊質虎皮, 狼子野心, 遊刃有餘, 笑裏藏刀, 一諾千金, 忠言逆耳, 焦頭爛額, 如坐針氈, 生吞活剝, 世外桃源, 高山流水, 草木皆兵,
  運籌帷幄, 妄自菲薄, 披荊斬棘, 未雨綢繆, 居安思危, 功虧一簣, 茅塞頓開, 青出於藍, 家徒四壁, 孤掌難鳴, 分道揚鑣, 食言而肥, 從善如流, 以管窺天, 引而不發. (The full list is `IDIOM_8B_ORIGIN_ADDED` in the test file.)
- **Review round 1 (user-requested rewrites, each re-checked by WebSearch):** 驚弓之鳥 (speaker = 趙國使者魏加 to 楚國春申君, against 臨武君 as 主將; 《戰國策．楚策四》 — 趙使者 and 「曾敗給秦國」 rest on an online article + 國語辭典 summary, not the original text), 羊質虎皮 (《法言．吾子》 asks whether someone calling himself 孔子 is 孔子; the reply is paraphrased, not quoted — the verbatim 「其文是也，其質非也」 was not shown in the search results), 南轅北轍 (季梁, 太行山, 馬好 / 盤纏多 / 車夫能幹; 《戰國策．魏策四》), 返璞歸真 (洪仁玕 sentence removed; the quotation 「歸真反璞…」 is from 《戰國策．齊策四》 per 國語辭典, and the idiom itself appears in 《成語典》 only among 題辭), 高山流水 (「春秋時代」 — HK 教材 describes 伯牙 as a 春秋時代 琴師; 「楚國」 dropped, no reliable basis), 虎頭蛇尾 (origin removed, see above).
- **(B) 58 new idioms**, all six fields (`IDIOM_8B_NEW` in the test file), level as suggested: 15 p5 / 23 p6 / 20 s1. Ids = toneless pinyin hyphenated (unique; existing ids end in digits where they clash).
- **How the facts were obtained:** the sandbox cannot open dict.idioms.moe.edu.tw or zdic.net (proxy 403), so every idiom was checked through `WebSearch` summaries of 《成語典》/漢典 by 12 delegated agents; each draft
  was then read and checked by script (no idiom / no 3 consecutive characters in `origin` and `clue`, pinyin = one syllable per character, no duplicate vs the existing list incl. variant characters, 書面語 scan).
  **Rule applied:** where 《成語典》 and 漢典 disagreed on the 典源 (or nothing explicit was found) the idiom was NOT added / NOT given an origin and is listed below. Pinyin summaries were rarely shown, so most new pinyin is the standard reading, not a quoted dictionary line.
- **Not added / no origin (needs a human check of the dictionary page):** 典源 conflict — 一舉兩得 (《戰國策．秦策二》 vs 《晉書．束皙傳》), 如虎添翼 (《將苑》 vs 《心書》), 雪中送炭 (《四字經》 vs 范成大詩), 水滴石穿 (《尸子》 vs 《漢書》), 口蜜腹劍 (《開元天寶遺事》 vs 《資治通鑑》),
  言過其實, 指鹿為馬 (《新語．辨惑》 vs 《史記》), 手不釋卷, 管中窺豹 (《晉書》 vs 《世說新語》), 隔岸觀火, 一勞永逸, 因小失大, 夜郎自大 (《史記》 vs 《漢書》), 胸有成竹, 背水一戰, 高枕無憂, 路不拾遺, 點石成金, 鐵面無私; 查不到 — 醍醐灌頂;
  典源不確定 — 虎頭蛇尾 (origin removed after review: 《成語典》 itself says only 「語或出」 元．康進之《李逵負荊》第二折, and 漢典 reads that line as 「裝着虎頭、拖着蛇尾」, i.e. a different meaning from today's idiom — an `origin` cannot be written as a certain statement; the entry stays as a lightweight one); 寫法 — 鐵杵成針 (《成語典》 only has 鐵杵磨成針 / 磨杵成針), 洗耳恭聽 (only a late 書證, no story), 揚揚自得 (《成語典》 headword is 洋洋自得; only one sentence of story), 前功盡棄 (no story text found).
- **Kept with a note:** 囊螢映雪 (only 漢典 has this order; 《成語典》 has 映雪囊螢 / 聚螢映雪), 一葉障目 and 妙筆生花 (only 漢典 has these 4-character headwords; 《成語典》 has 一葉蔽目，不見泰山 / 生花妙筆), and in (A) 三思而後行 (《成語典》: 三思而行) and 畫虎類犬 (《成語典》: 畫虎類狗) — the existing writing was kept.
- **Sensitive topics** (笑裏藏刀、草木皆兵、投鼠忌器、懸壺濟世、狼子野心) use a neutral origin; 草木皆兵 does not name the river (sources wrote 肥水 / 淝水).
- **Existing entries with doubts (reported, NOT edited):** 27 older `origin`s contain their own idiom and 2 older `clue`s do (listed in the test as `IDIOM_OLD_*`, the test fails if the list grows or shrinks); 九牛一毛 meaning lacks 「極大數量中的極小部分」; 出人頭地 meaning leans to 出類拔萃;
  運籌帷幄 meaning says 「在後方」 (**correction made in 階段 8d: this note and the 8b report were wrong — 漢典 does say 「在後方擬定作戰策略」; only 《成語典》 says 「在軍帳中出謀策劃」; the meaning is kept**); 揚揚自得 meaning 「滿足自誇」 vs 「十分得意」; 引而不發 meaning lacks the 《孟子》 原義 (善於啟發誘導); 依樣畫葫蘆 pinyin ends in a neutral-tone `lu` (dictionaries `lú`).
- **Tests:** `content.test.js` 35 → 42 (711 items, unique ids / idioms incl. 卧-臥 and 裡-裏 variants, base fields, one pinyin syllable per character, 54 + 58 lists, 270 origins, origin / clue never contain the idiom or 3 consecutive characters for the 113 touched items, 書面語 scan); whole suite 6 files, 109 tests.

## 階段 8c — 歷史故事 +12 (78 → 90): 戰爭故事 22 / 治國與時代發展 22 / 計謀 22 / 品德與勵志 24 — 已審核並已合併 (reviewed by the user and MERGED into master; the 「不肯定」 list below stays open for a human check of the original texts)
Content-only change (`historyContent.jsx`, `tests/content.test.js`, this file; `HistoryModule.jsx` untouched — tabs, counts and 相關詩詞 are all derived from the data). The 12 were approved by the user from my candidate list (no backups used). History questions have **no `skill` tag** (that field belongs to the 閱讀理解 module); format is the existing `{ prompt, options, correctIndex }`, 3 questions per new story, `correctIndex` 0 (FixedQuizFlow shuffles).
- **治國與時代發展 +6:** 玄奘西行取經 (p6), 王昭君出塞 (p6), 杯酒釋兵權 (s1), 李冰修都江堰 (p6), 魏孝文帝遷都洛陽 (s1, 北魏), 燕昭王千金買骨 (p6). **戰爭故事 +3:** 周亞夫細柳營 (p6), 文天祥抗元與〈過零丁洋〉 (s1), 郭子儀單騎退回紇 (s1). **計謀 +3:** 韓信背水一戰 (s1), 毛遂自薦 (p6), 觸龍說趙太后 (s1). All are `史書記載`, with a `sourceNote` wherever a detail is disputed or only in a later source.
- **Pairing:** only 文天祥 ↔ 〈過零丁洋〉 (`relation: 事件背景`, the one war poem that was still unpaired); `HISTORY_POEM_STORY_LINKS` is now 13. The other 11 stories are deliberately unpaired (a test enforces "exactly one link for the new stories").
- **How facts were checked:** `WebSearch` only (the sandbox cannot open ctext / wikisource / zdic pages), ≥ 2 independent results per story; the original 《史記》《漢書》《宋史》《舊唐書》《資治通鑑》《魏書》 texts were mostly NOT retrieved, so several stories rest on dictionary pages, school / museum teaching material and encyclopaedia summaries. Details that only one popular source gave, or that sources disagreed on, were left out of the story and are listed here.
- **Written with a caveat in `sourceNote`:** 玄奘 出發年份 627 (道宣《廣弘明集》, 日韓文獻) vs 629 (中文資料) — the story gives no year; 王昭君 毛延壽 (《西京雜記》, 作者有爭議) and 落雁 are 相傳, only in `sourceNote`; 昭君 「主動請行」 is from the 《後漢書》 only; 杯酒釋兵權 — 罷兵權 is in the 《宋史．太祖本紀》, the banquet dialogue only in 筆記 and its truth is questioned (the story says 「據筆記記載」, and gives the gist, not a quotation); 李冰 公元前256 (also 256–251) and the dispute over whether he did it alone; 孝文帝 = 北魏拓跋宏 (not 漢文帝), 493 以南伐為名 / 494 正式遷都; 燕昭王 黃金台 = 後世傳說; 文天祥 就義 = 農曆至元十九年十二月初九 = 1283-01-09 (so sources say 1282 or 1283); 郭子儀 聯軍人數 (10 萬 / 30 萬) not written; 韓信 兵力 numbers not written (only 「先派一萬人」); 毛遂 前257 vs 《資治通鑑》前258, and some of the dialogue is 史家渲染; 觸龍 / 觸讋 (the HK 教育局 material uses 觸讋).
- **不肯定 (searched, not found or sources disagree — NOT written in the stories):** 玄奘 高昌 / 麴文泰 and the number of years at 那爛陀寺; 《匈奴傳贊》 「邊城晏閉…」 (how many years of peace after 昭君); 杯酒 original wording in 《涑水記聞》 and the scholar who questioned it (only a popular article); 都江堰 飛沙堰 function, 二郎神 / 石人, 「天府之國」; 孝文帝 任城王元澄's role and 馮太后's role in the story, exact year of 禁胡服; 燕昭王 破齊 year, 「三年」 in the horse story; 文天祥 location of the execution (柴市: one source 城北, one 城南), the date the poem was written, 張弘範 being moved by the poem; 郭子儀 兵數 and who stopped him from going; 韓信 陳餘 / 李左車's roles; 毛遂 「三年」 and the sword-and-steps details; 觸龍 the year and 《史記．趙世家》's spelling of the name.
- **Tests:** `content.test.js` 42 → 48 (90 stories, unique ids / titles, 22 / 22 / 22 / 24, required fields, 4 distinct options, the 12 ids in order with 3 questions each, 書面語 scan incl. 同, the agreed caveats for 玄奘 / 昭君 / 孝文帝 / 觸龍 / 文天祥, link well-formedness and "only 文天祥 is paired"); whole suite 6 files, 115 tests.

## 階段 8d — 成語核對修正 (Oct 2026): 711 → 696 idioms — 已審核並已合併 (reviewed by the user and MERGED into master together with `docs/idiom-audit.md`; the 「不肯定」 lists below stay open) (本節由 `docs/idiom-audit.md` 的核對報告而來，只做用戶批准的部分)
Content change (`idiomContent.jsx`, `tests/content.test.js` 711 → 696, new `tests/idiom-compat.test.js`) plus one small logic addition (`Storage.pruneUnknownMistakes`, hooked in `Root.jsx`). `IdiomModule.jsx` untouched.
- **Deleted (15, all ids removed):** 煥然不同, 度量寬宏, 應付了事, 運籌決策, 正正當當, 重重困難, 由此可見, 意見分歧, 分出高下, 機會難得, 果敢決斷, 靈活變通, 碧水藍天, 大題小作, 自不量力 (自不量力 is a non-standard form of 不自量力, which stays).
- **克服萬難 → 排除萬難** (id `pai-chu-wan-nan`, a new id; the old id `ke-fu-wan-nan` is retired): 排除萬難 was NOT in the file; 《成語典》 does list 排除萬難 (ID 12487, 修訂本參考資料), so the entry was rewritten (pinyin, meaning, clue).
- **固步自封 → 故步自封:** 《成語典》 says explicitly that 「故」 must not be written 「固」, so the headword was changed; **id `gu-bu-zi-feng` kept** so learner records stay attached.
- **發憤圖強:** pinyin → `fā fèn tú qiáng` (id `fen-fa-tu-qiang` kept).
- **九牛一毛 / 引而不發 meanings extended with the dictionary's original sense** (quotes from search summaries of 《成語典》, not the page): 九牛一毛 「九頭牛身上的一根毫毛，比喻極大數量中的一小部分」 (國語辭典: 「許多牛身上的一根毛。比喻多數中的極少部分」); 引而不發 「拉開弓弦而不射箭。語出《孟子．盡心上》…後用以比喻善於啟發誘導，使其跟從學習，或準備妥當，伺機而行動」. Both were rewritten in 書面語 for P5–S1.
- **NOT changed — 歸根結蒂:** 《成語典》 lists 「歸根結蒂」 as an 也作 form (not as non-standard) and 漢典 treats it as the main form, so the user's condition (原寫法被明確列為不標準) is not met. 不肯定.
- **Registered as 不肯定 and left untouched (user decision):** 知恩圖報, 風景如畫, 輝煌燦爛, 苦思冥想, 團結一致, 山明水秀 / 山清水秀, 隨機應變 / 臨機應變, 無畏無懼, 難於上青天, 馬馬虎虎 (pinyin), 依樣畫葫蘆 (neutral-tone `lu`), 出人頭地 (meaning leans to 出類拔萃), 揚揚自得 (meaning), 冰釋前嫌, 標本兼治 and the other word-level items of `docs/idiom-audit.md`; the older doubts listed in 階段 8b (27 origins / 2 clues containing their own idiom, 九牛一毛 and 引而不發 now fixed) stay as they were. **運籌帷幄's meaning is kept; the earlier claim that 詞典 has no 「在後方」 was wrong (see 8b note).**
- **How learner data is keyed (checked before deleting):** the only per-idiom record is `moduleProgress.idiom.mistakes`, an array of idiom **ids** (strings). `practiceStats` and `stats.sessions` are plain counters; 稱號 / 里程 / 徽章 are computed from counters; the 成語稱號 stage count is `attempts / QUESTION_COUNT`. Nothing is keyed by idiom text. `sanitizeState` keeps any string id ≤ 100 chars (a backup of any age imports without error), `IdiomModule` filters `IDIOM_ITEMS` by `mistakes.includes(id)` (an unknown id simply never matches — no error).
- **Finding fixed on the way:** a retired id left in `mistakes` was harmless in the module but was still **counted** by Home / BackupSettings (`mistakes.length`), so deleting idioms would have inflated 「錯題 N」 forever. `Storage.pruneUnknownMistakes(state, moduleKey, validIds)` (pure; never throws; touches only that module's `mistakes`; returns the same object when nothing was dropped; does NOT count as 清除錯題) is called by `Root.jsx` (`dropRetiredIdiomMistakes`) when the state is first loaded and after a backup restore. Saving happens through the normal state effect; the stored backup file is never modified.
- **Tests:** `idiom-compat.test.js` (8): retired ids gone / fixes present; an old save with retired ids loads without error and keeps the strings; the review-list filter ignores them; prune drops only retired ids, mutates nothing, leaves every other module (incl. the same string in `history`) and all counters untouched, is idempotent, accepts junk; v1 and v2 old backups containing retired ids import fine (also round-trip through `buildBackup`). `content.test.js` count 711 → 696. Whole suite: 7 files, 123 tests.

## 階段 9a — 修辭手法：5 種題型、15 題、加強辨析 (Oct 2026) — 已審核並已合併 (reviewed by the user and MERGED into master; the 「待確認」 list below stays open)
Changes: `src/rhetoricQuiz.jsx` (new, question generation only — plain JavaScript, no JSX / React, so node tests can run it), `RhetoricModule.jsx` (renders the objects it returns; header comment now says 10 devices), `rhetoricContent.jsx` (new optional fields), `index.html` (one script tag, after `rhetoricContent.jsx`), `tests/rhetoric-quiz.test.js` (new, 15 tests). No storage / backup change, no new stored field.
- **A session is 15 questions** (`RhetoricQuiz.QUESTION_COUNT`), five kinds in a random order (blocks of five, each a shuffle of all five kinds; never the same kind twice in a row), 3 of each: `device` 「這句運用了什麼修辭手法？」 · `effect` 「這句運用了「X」，這樣寫有什麼作用？」 · `find-sentence` 「以下哪一句運用了「X」？」(4 sentences) · `true-false` 「這句運用了「X」。這個說法正確嗎？」(正確 / 不正確 — `QuestionBlock` already draws any number of options, so 2 options work and no 4-option fallback was needed) · `effect-device` 「哪一種修辭手法的作用是「…」？」(effect shown without its final 。). Every question still returns `itemId` (the sentence it came from) so a wrong answer goes into 錯題本 as before; 練習錯題 (`chooseFrom`) still restricts which sentences are asked about while `pool` supplies wrong options.
- **`alsoDevices` (optional, on a practice sentence): other devices it genuinely also uses.** Such a sentence is never a wrong option for those devices (`find-sentence`), never a wrong option in 「這句運用了什麼修辭手法？」 / the 作用 question, and never the stem of a 是非題 (it is swapped into another kind, or asked as `device`). **14 sentences carry it (all approved by the user in two reviews):** `paibi-4` 排比 + 比喻 (青春是歌／畫／旅程) · `duiou-4` 對偶 + 對比 · `duiou-12` 對偶 + 對比 · `niren-6` 擬人 + 比喻 (彷彿) · `niren-9` 擬人 + 比喻 (好像…似的) · `kuazhang-9` 誇張 + 比喻 · `kuazhang-13` 誇張 + 比喻 · `kuazhang-6` 誇張 + 比喻 (流成一條小河) · `paibi-15` 排比 + 比喻 (澆灌希望) · `biyu-14` 比喻 + 對比 (不是…而是) · `duiou-9` 對偶 + 對比 · `duiou-3` 對偶 + 對比 + 比喻 · `duiou-2` 對偶 + 比喻 (書山／學海) · `duiou-14` 對偶 + 比喻 (若比鄰). `tests/rhetoric-quiz.test.js` fails if any other sentence gets `alsoDevices` — a new one needs an explicit approval.
- **`confusableWith` (optional, on a device): devices students mix it up with — always two-way, 1–3 entries.** 比喻: 擬人 誇張 · 擬人: 比喻 · 誇張: 比喻 · 對偶: 排比 對比 引用 · 排比: 對偶 反覆 · 反問: 設問 · 設問: 反問 · 反覆: 排比 · 引用: 對偶 · 對比: 對偶. Wrong options prefer these (`pickDeviceNames`: up to two confusable devices, the rest random; a device with only one confusable device gets just that one). Wrong 是非題 claims are always a confusable device of the sentence's own device.
- **`RHETORIC_EFFECT_CLASHES`** (rhetoricContent.jsx, 10 pairs): devices whose `effect` texts are too close for a student to tell apart. Two devices of a pair are never offered together in a question that shows effects (the 作用 question and `effect-device`). Strong: 比喻–擬人, 排比–反問, 排比–誇張, 誇張–反問, 誇張–反覆, 排比–反覆, 反問–設問; moderate: 反問–反覆, 擬人–誇張, 誇張–對比. **The effect texts themselves were NOT changed** (the user decides whether to reword them). Because of this rule a confusable device that also clashes (e.g. 反覆 next to 排比) is skipped in effect questions.
- **待確認 — still open, NOT given `alsoDevices` (the user decided not to add them for now):** 排比 + 反覆 (the app's own 反覆 tip says 開頭相同的三項屬排比): `paibi-1`, `paibi-7`, `paibi-12`, `paibi-13` · 設問 + 排比: `shewen-13` · 比喻 + 對比: `biyu-19` · 對偶 + 誇張: `duiou-16`. They can still appear as wrong options next to those devices.
- **Register fixes (user-approved, done):** `kuazhang-3` 「隔壁條街」 → 「隔壁那條街」; the 設問 `tip` 「問完之後自己即刻回答」 → 「問完之後自己立刻回答」. A scan of `rhetoricContent.jsx`, `RhetoricModule.jsx` and `rhetoricQuiz.jsx` for 呢個 咩 嘅 咗 唔 喺 哋 嘢 啲 佢 冇 乜 嚟 點解 邊個 而家 即刻 嗰 咁 好似 and 條 as a Cantonese classifier found nothing else (the other 條 are ordinary written Chinese: 有條理, 一條小河, 這條河, 一條長長的鐵鏈; the sentence-final 呢 in 反問 sentences is ordinary written Chinese too). The test now scans every sentence, definition, tip, effect and example for these words.
- **Tests:** `tests/rhetoric-quiz.test.js` (15): the approved `alsoDevices` list is exact; `confusableWith` valid and two-way; clash list valid and every device keeps a clash-free option set; 15 questions with 3 of each kind for the full pool and each level; 4 distinct options (2 for 是非題) and a valid `correctIndex`; 「device」「effect」 wrong options never an `alsoDevices` and ≥ 2 confusable (as far as the clash rule allows); `find-sentence` has exactly one option using the asked device (device or alsoDevices) and four different devices; 是非題 stems never have `alsoDevices`, false claims are confusable devices, 2 + 1 true/false per session; `effect-device` effect belongs to the right option and no two options clash; 練習錯題 sessions and a 4-sentence pool still work; no colloquial wording. Checked to be sensitive: ignoring `alsoDevices`, switching off the clash rule, dropping the 是非題 guard and using non-confusable false claims each made the file fail (then reverted).

## 階段 9b — 成語、詩詞：新題型、每次 15 題 (Oct 2026) — 已審核並已合併 (reviewed by the user and MERGED into master; two commits: 9b-1 成語 `e14f1d0`, 9b-2 詩詞 `f49aae4`; the 待確認 lists below stay open)
Shared helper `src/quizPlan.jsx` (`window.App.QuizPlan = { planKinds, trueFalseFlags }`, loaded after `quizUtils.jsx`): `planKinds(items, kinds, eligible)` deals the question kinds out in
blocks, each block a shuffle of all kinds, a block never starts with the kind the previous block ended on (so no kind twice in a row); an item that a kind cannot be built from
(`eligible(kind, item)` false) is swapped with another slot that suits both, or its slot is changed to the eligible kind used least so far — never an empty / broken question.
`trueFalseFlags(n)` = the 9a 是非題 rule (about half true over many sessions: alternating flags, shuffled, the majority side chosen at random per session).
Like 9a, the generators are plain JavaScript with no screen code (`src/idiomQuiz.jsx`, `src/poetryQuiz.jsx` → `window.App.IdiomQuiz` / `PoetryQuiz`, `buildQuestions(pool, count, chooseFrom)`
returns plain objects with `itemId`); the module files only draw them. `chooseFrom` (練習錯題) restricts the asked items while `pool` / the whole library supplies wrong options.

### 9b-1 成語 (`idiomQuiz.jsx`, `IdiomModule.jsx`, `idiomContent.jsx`)
- **A session is 15 questions: 3 of each of 5 kinds** in a random order — `clue` 成語猜猜 · `meaning` 「X」是什麼意思？ · `fill-char` 填字砌成語 · **`story` 故事猜成語**
  (stem = the `origin`, 「這個故事和哪個成語有關？」, 4 idiom options) · **`true-false` 是非判斷** (「X」的意思是「Y」。這個說法正確嗎？ — 正確／不正確, true ≈ half; a false
  claim uses the meaning of an unrelated idiom, preferring the same level).
- **故事猜成語 only for idioms whose `origin` does not give them away** (`IdiomQuiz.storyUsable`): 235 of the 270 idioms with an `origin` (p5 23 / p6 148 / s1 64). The other 35 — whose origin
  contains the whole idiom or 3 consecutive characters of it (these are the older entries; the 8b entries never do) — are never asked as a story: 半途而廢 一鳴驚人 罄竹難書 尾大不掉 大煞風景 毛遂自薦
  司空見慣 作繭自縛 每況愈下 刮目相待 東窗事發 孤注一擲 炙手可熱 恃強凌弱 流連忘返 袖手旁觀 唇槍舌劍 鹿死誰手 無濟於事 義不容辭 綽綽有餘 維妙維肖 實事求是 裹足不前 樂不思蜀
  隨波逐流 獨當一面 獨佔鰲頭 鞠躬盡瘁 鍥而不捨 豁然開朗 覆水難收 歸根結蒂 穩操勝券 躊躇滿志. Wrong story options never come from the same story (the two `origin` texts share no run of 3 characters,
  and the wrong idiom is not named in the origin). `buildQuestions` first makes sure the 15 asked idioms contain enough usable origins for the 3 story slots whenever the source has them; an idiom
  without one in a slot is swapped or its slot changes kind (練習錯題 of idioms without origin therefore has fewer or no story questions, never an error).
- **`IDIOM_SYNONYM_GROUPS`** (idiomContent.jsx, written by idiom text, **83 groups covering 249 idioms when written; 階段 10f review: now 102 groups covering 306 idioms**, an idiom may sit in several groups; the list is in the 9b report and below only in the file): idioms whose
  meanings are close enough that a student could fairly pick either. **A wrong option is never in a common group with the right answer** (clue, meaning, story options; the 是非題's false meaning).
  Second, automatic guard `IdiomQuiz.meaningsSimilar`: cleaned `meaning` texts that share ≥ 2 bigrams and have bigram-Jaccard ≥ 0.2 are also "related" (catches pairs the list does not name, mostly
  antonyms / topic neighbours such as 表裏如一 vs 表裏不一, 名副其實 vs 名不副實, 因地制宜 vs 因時制宜 — 27 such pairs exist beyond the groups; the scan found 76 pairs in all, 49 of them inside groups).
  No two idioms have the identical `meaning`. **Borderline cases are NOT forced into the list — see 待確認.**
- **成語稱號 compatibility (decision, approved by the user — keep ÷ 8):** progress is still `floor(practiceStats.attempts / 8)` (`IdiomQuiz.STAGE_SIZE = 8`, `stagesFromAttempts`); a session adds 15. Nobody's title goes
  down (attempts 80 = 10 stages = 舉人 before and after). A new title needs fewer sessions than before (秀才 = 24 questions = 2 sessions, was 3). Alternative: divide by 15 — would demote existing records.
- **待確認 (idiom groups, loose edges):** group 7 (勤學：手不釋卷 … 廢寢忘食, 7 members), group 25 (堅持：持之以恆 … 堅苦卓絕, 9), group 29 (交情：管鮑之交 … 心心相印, 5), group 39 (景色：山清水秀 … 春花秋月, 6),
  group 51 (守舊：食古不化 … 按圖索驥, 6), group 83 (刎頸之交／生死與共 bridge) — kept broad on purpose because a too-wide group only removes some wrong options, but they could be trimmed. The 27
  auto-guard-only pairs (list in the 9b report) are left to the similarity guard rather than added to the list.
- **Tests:** `tests/idiom-quiz.test.js` (15): group members exist; 15 questions, 3 of each kind, no kind twice in a row (full pool + each level); random kind order; unique `itemId`s; **5000 sessions over the full
  pool + 800 per level + 練習錯題 sets: every question has exactly one defensible answer (0 violations)**; story fallback when the mistaken idioms have no usable origin; origin leak rule; 是非題 true share within ±0.05
  over 5000 sessions; `STAGE_SIZE` compatibility; 書面語 scan. Mutation-checked (each made the file fail, then reverted): drop the whole synonym rule / only the groups / only the similarity guard /
  the same-story rule, all-true 是非題, fixed kind order, fill-char without the "does not complete another idiom" rule, story without the leak rule, story kind without the eligibility repair.

### 9b-2 詩詞 (`poetryQuiz.jsx`, `PoetryModule.jsx`)
- **A session is 15 questions over 7 kinds** (was 8 questions of 3 kinds): the existing `fill` 填空 · `author` 作者 · `meaning` 句意, plus **`next-line` 接下句** (a line is shown with 《title》·author; pick the line that directly
  follows) · **`line-title` 詩句配詩題** (a line → 《title》) · **`annotation` 字詞註釋** (「在《X》中，「term」是什麼意思？」, the line containing the term is shown) · **`dynasty` 朝代** (「《X》的作者是「Y」。這位作者生活在哪一個朝代？」 — 「這位作者」, not 他/她).
  **Kind rule (approved by the user):** `planKinds` deals the 7 kinds in blocks of seven (each block a shuffle of all seven, never starting with the kind the previous block ended on) → 15 = two full blocks + the first
  slot of a third, so **every kind appears at least twice, exactly one kind (random) three times, never the same kind twice in a row**. An item a kind cannot be built from is swapped to another slot or its slot changes kind.
- **Rules per kind** (all in the file header comment): "……" (the 節錄 omission marker) is never a stem / answer / option (only lines with a Chinese character count). *next-line:* stem and answer are neighbouring real lines of
  the same work; a stem line occurring twice in its work is skipped; a wrong line is never a line of the same work; wrong lines come from other works (the asked pool first, then the whole library), preferring the same kind of work
  (poem / prose), a similar length and **the same closing punctuation** (otherwise the 「，」/「。」 pattern gives the answer away). *line-title:* only a line that occurs **exactly once in the whole library** (`lineCount`) and does not
  contain a part of its own title; wrong titles never share the answer's base title (憫農（其一）／（其二）) and are not named in the line. The real library currently has **no** line occurring in two poems — the rule is tested with a
  synthetic library (a copy of 靜夜思). *annotation:* wrong meanings come from other terms, share no two-character word with the right meaning (very short meanings: no shared character), mention neither term, prefer the same kind of
  explanation (`meaningKind`: place / state / thing / figure / refer / variant / word) and a similar length; **meanings are shown without a closing 「。」** (only some entries have one — it would give the answer away). *dynasty:* wrong
  dynasties are other dynasties of the library (**6: 唐 45 / 宋 22 / 晉 3 / 清 2 / 春秋 1 / 戰國 1 poems**); 春秋 and 戰國 are never offered against each other; `DYNASTY_BORDERS` = 陶淵明 → 宋 (his life ran into 劉宋) is never a
  wrong option (階段 10g review added 李煜 → 宋、唐 and 文天祥 → 元, the 第二批 review added 陶淵明 → 南北朝, and 佚名 poems get neither an 作者題 nor a 朝代題 — see "階段 10g" / "階段 10g 第二批"); with fewer than four dynasties the options are padded from `COMMON_DYNASTIES` (漢 三國 隋 唐 宋 元 明 清) — not used with the real library, tested with a 唐/宋-only library.
- **Scope unchanged:** `PoetryModule` still passes the level-filtered list or, from the 戰爭詩詞 tab, the `scopeItems` (= `HISTORY_WAR_POEM_IDS`: 10 poems, 12 since 階段 10g 第二批) as `pool`; 練習錯題 passes `chooseFrom`. `buildQuestions(pool, count, chooseFrom, allItems)` takes the whole library as an
  optional fourth argument (default `POETRY_ITEMS`) so tests can inject synthetic libraries.
- **待確認 (poetry):** (1) 朝代 tags are the file's `dynasty` field as is (陶淵明 晉, 孔子及其弟子 春秋, 孟子 戰國, 文天祥 宋); only 陶淵明 / 春秋–戰國 were judged ambiguous. (2) 字詞註釋 asks the entry's meaning *in that poem*; a few
  single-character terms (斯, 爾, 渠, 元) are context-specific, the shown line gives the context. (3) The existing `meaning` question (`meaningQuiz` sentences) was not changed — its wrong options can still be near-synonyms of
  the right sentence in principle (not checked here).
- **Tests:** `tests/poetry-quiz.test.js` (15): 15 questions, kinds ≥2 each / one 3 times, never repeated in a row (full, level, scope pools); random order; **5000 full-library sessions + 1000 per level + 1500 ten-poem scope sessions + 800 練習錯題
  sets, 0 violations of "exactly one defensible answer"**; omission-line poems; synthetic libraries (duplicate line, no annotations, unusable stems, < 4 dynasties); 書面語 scan (no 同). Mutation-checked (each made the file fail,
  then reverted): drop the duplicate-line rule, drop the same-work-lines rule, allow "……" options, fixed kind order, drop the annotation word-overlap rule, drop the 春秋/戰國 rule, drop the 陶淵明 border, drop the same-base-title rule,
  annotation kind without its eligibility repair, keep the closing 「。」 in annotation options.

## 階段 9c — 作文金句：2 種新題型、每次 15 題 (Oct 2026) — 已審核並已合併 (reviewed by the user and MERGED into master; the 待確認 list below stays open)
Changes: `src/essayQuiz.jsx` (new, question generation only — plain JavaScript, same pattern as `idiomQuiz.jsx` / `poetryQuiz.jsx`; kinds dealt by `quizPlan.jsx`), `EssayModule.jsx` (renders the objects it returns),
`essayContent.jsx` (new constant `ESSAY_SIMILAR_GROUPS`), `index.html` (one script tag after `essayContent.jsx`), `tests/essay-quiz.test.js` (new, 15 tests). No storage / backup change, no new stored field.
- **A session is 15 questions: 3 of each of 5 kinds** in a random order (blocks of five, never the same kind twice in a row), was 16 questions of three kinds: `fill` 填空 · `scenario` 情境配金句 · `theme` 主題分類 ·
  **`usage` 用法配對** (the sentence is shown, 「這句金句的用法是哪一項？」, options = 4 `usage` texts) · **`scenario-tf` 情境是非** (「情境『…』適合用這句金句：『…』。這個說法正確嗎？」 — 正確／不正確,
  true ≈ half by the 9a rule; a false claim uses the scenario of an unrelated sentence). 練習錯題 (`chooseFrom`) uses all five kinds; wrong options always come from the whole library when the mistake set is small.
  No compatibility measure was needed: nothing stored depends on the number of questions per session (no stage-based 稱號 in this module; 科舉稱號 / 徽章 count finished sessions).
- **Wrong options** (`pickWrong`): never a sentence of a common `ESSAY_SIMILAR_GROUPS` group with the asked one; **same theme preferred**, then the asked pool, then a similar length (so the length of the right
  phrase / sentence / usage does not give it away); never the same text twice; a wrong 填空 phrase never occurs inside the sentence itself (真實例子：「咬緊牙關」 is inside the 長跑 sentence). The existing 情境配金句 question
  now uses the same rule (it used to take random other sentences of the pool).
- **`ESSAY_SIMILAR_GROUPS`** (essayContent.jsx, written by id, **36 groups covering 81 of the 150 sentences when written; 階段 10e review: now 57 groups covering 132 of the 198 sentences** (24 from the first version + 12 added after the user's review, see below), a sentence may sit in several groups): sentences whose `scenario` / `usage` are close enough
  that a student could fairly say either sentence fits the other's situation. Hand-made: a text-similarity guard was tried (bigram overlap of scenario / usage) and **rejected** — it flags pairs that are only
  worded alike (愛護公物 / 愛護動物, 閱讀 / 自律「對個人成長的重要性」) and misses close ones, so it would have been noise. Keyword scans (堅持, 感激, 思念, 不捨, 友誼, …) were used to find pairs the first reading missed.
  Scenarios, usages, keyPhrases and sentences are all unique (a test enforces it).
1. parents-love、parents-sacrifice、mother-cold-towel
2. gritting-teeth、unyielding-spirit、facing-setback、drop-wears-stone、chasing-dreams、late-study、tired-runner
3. missing-family、distant-friendship
4. missing-family、hometown-longing
5. grateful-teacher、teacher-white-hair
6. school-farewell、transfer-school、farewell-sorrow
7. farewell-sorrow、first-trip-alone
8. time-flies、childhood-album、corridor-memory
9. old-wine-friendship、distant-friendship
10. rain-pearls、storm-wind
11. bustling-market、playground-joy、beach-play
12. busy-city、mtr-crowd
13. nervous-heartbeat、exam-nerves、starting-line
14. autumn-leaves、autumn-valley
15. mountain-dawn、fishing-village-fog
16. winter-snow、winter-breath
17. no-gain-without-effort、drop-wears-stone
18. knowledge-ladder、value-of-reading、never-stop-learning
19. time-management、plan-ahead
20. tolerance-wisdom、respect-views、empathy-bridge
21. importance-of-exercise、early-to-bed、balanced-diet
22. frugality-virtue、waste-food
23. power-of-words、online-responsibility
24. finish-line-tears、first-bike
25. grandma-cooking、quiet-support、kind-stranger、silent-father
26. mother-hands、mother-growing-old
27. empty-rocking-chair、hometown-longing、distant-friendship
28. old-wine-friendship、true-friendship、being-accepted
29. facing-setback、failure-letting-go
30. details-decide、stay-focused、plan-ahead
31. knowledge-ladder、apply-knowledge、practice-makes-perfect
32. lonely-lane、city-night-train、late-study
33. chasing-dreams、dream-and-action
34. environmental-duty、public-property、sense-of-duty
35. quiet-night、library-mood、fishing-village-fog
36. teamwork-building、teammates-thanks
- **User review (階段 9c, after 12e1e21):** added groups 25–36 (感激身邊人 grandma-cooking / quiet-support / kind-stranger / silent-father · 母親 · 思念 empty-rocking-chair / hometown-longing / distant-friendship · 友誼 old-wine-friendship /
  true-friendship / being-accepted · 挫折 facing-setback / failure-letting-go · 專注 details-decide / stay-focused / plan-ahead · 學習 knowledge-ladder / apply-knowledge / practice-makes-perfect · 孤單 · 夢想 · 責任 · 寧靜 · 合作) and put
  `tired-runner` into group 2. The largest set of related sentences for one sentence is 8 (`late-study`), so at least 141 unrelated sentences remain for wrong options. **Safety net:** `essayQuiz.buildQuestions` only plans a
  kind (fill / scenario / usage need 3 unrelated wrong options, scenario-tf needs 1) for an item that has enough unrelated sentences; otherwise the item moves to another slot or the slot becomes another kind
  (在極端情況下只剩 主題分類), so a question never has fewer than 4 options or a defensible second answer (tested with patched content where all sentences, or all but two, are in one group).
- **待確認 — still NOT in a group (the user decided to leave them out):** 美德 humility-value / politeness-value / frugality-virtue · 成長 growing-cost / life-journey / peace-with-solitude · friends-drift-apart (友誼).
  They can still appear as wrong options next to each other (same-theme preference makes a same-theme neighbour likelier).
- **Tests:** `tests/essay-quiz.test.js` (15): group ids exist / 2+ members / no duplicate group; unique scenario / usage / keyPhrase / sentence; 15 questions, 3 of each kind, no kind twice in a row (full pool, each level, each theme);
  random kind order; unique `itemId`s; **5000 sessions over the full pool (also checking wrong options are from the same theme) + 1000 per level and per theme + 1500 練習錯題 sets + every window of 4 sentences (147 pools × 10 sessions): every question has exactly one
  defensible answer, 0 violations**; 情境是非 true share within ±0.05 over 5000 sessions (2 + 1 per session); the 填空 rule (checked on a patched copy of the content because the real library's same-theme pairs never trigger it);
  the review-approved groups are present and the still-ungrouped ones are not; the "too few unrelated sentences" fallback; 書面語 scan. Mutation-checked (each made the file fail, then reverted): drop the group rule, the fallback, all-true 情境是非, fixed kind order, usage options taking the asked sentence's own usage, scenario options taking the asked
  sentence, 填空 without the "not inside the sentence" rule, no same-theme preference, a false 情境是非 using the sentence's own scenario.

## 階段 9d — 歷史故事「綜合練習」 (Oct 2026) — 已審核並已合併 (reviewed by the user and MERGED into master; includes the 審核後修正 below and the two extra `HISTORY_PERSON_NOT_OPTION` entries)
Changes: `src/historyQuiz.jsx` (new, question generation only — plain JavaScript, same pattern as `essayQuiz.jsx`; kinds dealt by `quizPlan.jsx`), `HistoryModule.jsx` (new `mixed` view, `MixedPracticeSession`, `toQuestion`; list gets a 「綜合練習」 card with a
「開始綜合練習 🎯」 button above the 類別 tabs), `historyContent.jsx` (new constants only; no story changed), `index.html` (one script tag after `historyContent.jsx`), `tests/history-quiz.test.js` (new, 27 tests). No storage / backup change, no new stored field,
`Root.jsx` untouched.
- **Entry / flow:** list → 綜合練習 → 15 questions (`QuestionBlock`, same look as the other generated sessions) → 「答對了 N / 15 題」 → 完成. `onRecordPractice(correct, total)` is called once at 完成 (mission / streak / badge logic as everywhere); `practiceStats.attempts` +15 per session.
  Scope: all 90 stories (the 戰爭詩詞 tab holds poems, not stories, and is not part of it). The existing one-story flow (list → story → 開始問答) is unchanged.
- **Five kinds, 3 each, random order, never the same kind twice in a row** (`planKinds`; the draw is repeated, up to 40 times, until every kind gets its 3 — `人物配故事` is the scarce one, only 51 of 90 stories qualify): `person` 人物配故事 · `period` 朝代配故事 · `order` 事件先後 · `lesson` 啟示配故事 · `title` 故事猜標題.
  A story that cannot give a kind (see below) is swapped to another slot or its slot changes kind; as a last safety net the generator tries the story's other kinds, then another story — never an empty question or an error.
  - `person`: stem = 《title》 + the first complete sentence of `story` (quote-aware); options = 4 names. The right person is a named person of `characters` who is **not named in that stem** (otherwise the title gives the answer away — this is my reading of 「不得出現答案人物以外的洩題」, **please confirm**; 51 of 90 stories qualify, the other 39 are asked other kinds).
    A wrong person is a named person of another story who is not (an alias of) any person of this story, is never named in this story's title or text, and no two options are one person.
    **審核後新增 (年代差):** a wrong person's *nearest* story (`years` of every story he is a named character of) must be **≥ 100 years** from the asked story's `sortYear`, so a contemporary (秦昭襄王 for 長平之戰 / 觸龍說趙太后, 魏徵 for 玄武門之變) cannot be offered. Only when fewer than three different people qualify is the gap relaxed to **50 years**; when even that is not enough the story is not asked 人物配故事
    (`HistoryQuiz.personGap(story)` → 100 / 50 / null). With the real library all 51 qualifying stories use 100 (none needs the relaxed gap); the number of stories that can be asked this kind is still 51 of 90.
    **`HISTORY_PERSON_NOT_OPTION`** (historyContent.jsx, story id → names that are never a wrong option, whatever the year rule says; matched with the alias table, so 秦始皇（嬴政） also covers 嬴政): 觸龍說趙太后 → 秦昭襄王 · 長平之戰 → 秦昭襄王 · 玄武門之變 → 魏徵 · 商鞅變法 → 秦始皇（嬴政） (秦國日後的統一者，課文沒提名字；與商鞅變法相差 129 年，年代差規則擋不住) ·
    光武中興 → 漢景帝、漢文帝、漢武帝、劉邦 (劉秀是漢室後裔，課文提「西漢」「漢朝」但沒提這些人). The last two entries were added by the user at the final approval of 9d. A new entry needs the user's approval. The scan also looked at every other pair 100–260 years apart inside the same era: the rest are only same-era strangers, not defensible answers. Generic entries (百姓, 秦王, 父親, 黃香的父親 …, `HISTORY_GENERIC_CHARACTERS`) are never options.
    `HISTORY_CHARACTER_ALIASES` (李世民＝唐太宗, 秦始皇（嬴政）＝嬴政, 孝文帝＝拓跋宏 …) and `HISTORY_RULER_ALIASES` (a story listing 秦王 never offers 秦昭襄王 / 秦始皇 …) cover one person under several names. One-character names (鯀) match exactly.
  - `period`: stem = the title; the answer = the label of `HISTORY_PERIOD_NORM[story.period]`; the four options have **pairwise disjoint `families`** (see the table below). Wrong labels prefer nearer eras.
  - `order`: 「以下兩個故事，哪一個發生得比較早？」 options = the two titles. Only stories with `sortYear` ≥ 100 years apart and **never** `source` 神話與民間傳說 / 小說演義 (8 stories are never asked: 女媧補天, 精衛填海, 后羿射日, 木蘭代父從軍, 鐵杵磨成針, 蔣幹盜書, 草船借箭, 空城計). `itemId` = the story the question was drawn from.
  - `lesson`: stem = `lesson` (not for a story whose lesson contains its own title — only 楚莊王一鳴驚人 today); options = 4 titles; a wrong story is never in a common `HISTORY_SIMILAR_GROUPS` group with the right one and its title is not named in the lesson. Same category preferred, then nearer era.
  - `title`: stem = one or two consecutive sentences (20–120 characters) of the story that **do not contain the title** — the whole title, the （…） part (破釜沉舟), the last 3 characters (不思蜀, 磨成針) and, for titles of 6+ characters, the last 4 (胡服騎射). Wrong titles are from the **same 類別**,
    never share a named person with the right story, never belong to a common `HISTORY_SAME_EVENT_GROUPS` **or `HISTORY_SIMILAR_GROUPS`** group (審核後新增: a story with the same lesson can fit the passage's theme too), and are not named in the passage.
- **錯題做法 (decision):** `Root.answerItem(itemId, isCorrect)` calls `removeMistake` when `isCorrect` is true, so the mixed session calls `onAnswerItem(itemId, false)` **only for a wrong answer** (`MixedPracticeSession.selectOption`); a right answer calls nothing. A story is flagged (one entry per story id, same list and
  「📝 只看錯題」 chip as the one-story flow); only a perfect run of the story's own questions (`finishQuestions`) clears it, because one mixed question per story does not show that the whole story is understood. No parameter was added to `Root` / `answerItem`.
  Verified in the browser: with all 90 ids already in the 錯題本, three sessions (4, 8 and 1 right answers) left it at 90.
- **朝代歸一 (`HISTORY_PERIOD_NORM`, used only for the quiz; every `period` string of the 90 stories has an entry, a test enforces it).** One label has one family set; two options never share a family.
  | raw `period` | label | families |
  |---|---|---|
  | 神話傳說 | 神話傳說 | myth |
  | 夏朝 | 夏朝 | xia, myth |
  | 商朝 | 商朝 | shang |
  | 西周 | 西周 | zhou |
  | 春秋、春秋末年 | 春秋時期 | zhou |
  | 戰國、戰國（秦國）、戰國／秦 | 戰國時期 | zhou, qinhan |
  | 秦 | 秦朝 | qinhan |
  | 秦末 | 秦朝末年 | qinhan |
  | 秦末／楚漢相爭、楚漢相爭 | 秦末漢初 | qinhan |
  | 西漢 · 漢朝 · 東漢 | 西漢 · 漢朝 · 東漢 | qinhan |
  | 東漢末年、東漢末年／三國 | 東漢末年 | qinhan, sanguo |
  | 三國 | 三國時期 | sanguo |
  | 晉朝 | 晉朝 | jinnbc, sanguo |
  | 東晉／十六國 | 東晉 | jinnbc |
  | 北魏、南北朝 | 北魏、南北朝 | jinnbc |
  | 隋 | 隋朝 | sui |
  | 唐、唐朝 | 唐朝 | tang |
  | 北宋、北宋末年 | 北宋 | song |
  | 宋、宋朝 | 宋朝 | song |
  | 南宋 | 南宋 | song, yuan |
  | 元朝 | 元朝 | yuan |
  | 元末明初 | 元末明初 | yuan, ming |
  | 明、明朝 | 明朝 | ming |
  | 清朝 | 清朝 | qing |
  | 清末 | 清朝末年 | qing |
  | 清末民初 | 清末民初 | qing, minguo |
  Consequences: 春秋 and 戰國 (and 西周), 北宋 / 南宋 / 宋朝, 西漢 / 東漢 / 漢朝 / 秦朝 / 戰國, 南宋 and 元朝, 東漢末年 and 三國 and 晉朝, 晉朝 and 南北朝, 夏朝 and 神話傳說 are never offered together; 唐朝, 清朝, 明朝, 隋朝, 商朝, 元朝 can sit with most others.
- **`HISTORY_SIMILAR_GROUPS` (30 groups = the 24 below + the 6 pairs added after the first review; written by id; lessons close enough that either story could fairly be chosen — complete list in the report and in `historyContent.jsx`):** 堅持不懈 · 刻苦勤學 · 孝順 · 順應自然疏導 · 求賢用人納諫 · 變法改革 · 以弱勝強／善用計謀 · 驕傲輕敵 · 不留退路 · 臨危冷靜 · 動腦筋解難題 ·
  誠信守諾 · 為政愛民 · 君主荒廢而衰亡 · 濫用民力 · 忠誠氣節 · 民族友好往來 · 親身考察 · 技術改良 · 教養孩子 · 軍紀嚴明 · 勇於承擔為民除害 · 法制制度 · 以德服人.
  **審核後新增的 6 組（兩個故事一組）:** 完璧歸趙 ↔ 毛遂自薦 · 觸龍說趙太后 ↔ 完璧歸趙 · 負荊請罪 ↔ 孔融讓梨 · 辛亥革命 ↔ 衛青、霍去病抗擊匈奴 · 空城計 ↔ 草船借箭 · 精衛填海 ↔ 女媧補天 (管仲治齊 and 張騫出使西域 keep their old places). **No text-similarity guard** (the 9c experience: it flags pairs that are only worded alike).
- **`HISTORY_SAME_EVENT_GROUPS` (11 groups):** 楚漢相爭 (巨鹿·鴻門宴·暗度陳倉·背水一戰·垓下) · 赤壁 (赤壁·蔣幹盜書·草船借箭) · 孫臏 (田忌賽馬·圍魏救趙·增兵減灶) · 藺相如 (完璧歸趙·負荊請罪) · 管仲 · 唐太宗 (玄武門·貞觀之治·文成公主·玄奘) · 玄宗 (開元盛世·安史之亂·郭子儀) ·
  諸葛亮 (三顧茅廬·七擒孟獲·空城計·草船借箭) · 秦 (荊軻·統一) · 兩宋之際 (靖康之難·岳飛) · 漢武帝 (張騫·衛青霍去病·蘇武·司馬遷). Stories that share a named person are also excluded automatically (`titleWrong`).
- **待確認:** 管仲治齊 inside the 改革 group, 張騫 inside both 堅持 and 友好往來 (both kept as they are by the user's decision); the 6 pairs above were the former 待確認 pairs and are now grouped. The period labels 「春秋時期／戰國時期」 follow the textbook habit; 戰國 touches 秦漢 on purpose (the last years of 戰國 are the 秦 conquest). 事件先後 relies on the approximate `sortYear`; the 100-year rule keeps the error out of it.
- **Tests (`tests/history-quiz.test.js`, 27; +6 after the review: the 6 new groups, the 100-year gap over 5000 full sessions, HISTORY_PERSON_NOT_OPTION, a patched library where the table alone decides, the relaxed 50-year gap / not asked at all, 故事猜標題 vs SIMILAR groups):** period table complete / one family set per label / required overlaps and non-overlaps; groups valid (24 similar groups); character tables; every kind can be built from enough stories; 15 questions, 3 of each kind, no kind twice in a row, 15 different stories; random order;
  **5000 full-library sessions with 0 violations of "exactly one defensible answer"** (checked by an independent implementation of alias / overlap / title-leak rules) + every story × many draws per kind; small asked sets (1–3 stories); patched libraries (missing lesson / unusable story / unknown period; a category with < 3 other stories; a wrong title named in the passage);
  HISTORY_PERSON_NOT_OPTION (5 stories, 5000 draws each, 0 offers); known tricky people (貞觀之治 never offers 李世民, 完璧歸趙 never offers 秦昭襄王); 書面語 scan incl. 同. Mutation-checked (each made the file fail, then reverted): no 朝代歸一, no 傳說／演義 exclusion in 事件先後, no 100-year rule, no similar-group exclusion, no same-event exclusion, no shared-person exclusion,
  wrong people taken from the story itself, fixed kind order, right person named in the stem, passage containing the title, wrong titles of other categories, no alias handling, no generic-name exclusion, no kind balancing, no ruler aliases, one-character names ignored, wrong titles named in the passage, wrong answer of 事件先後 reversed; after the review also: no 100-year gap, no HISTORY_PERSON_NOT_OPTION, no SIMILAR exclusion in 故事猜標題, relaxed gap of 0 instead of 50, no relaxation at all.
- **Not verified:** a real iPad / the real CDN; whether 人物配故事 at 51/90 eligible is too few for a child to meet it often.

## 階段 9f — 歷史故事綜合練習程度揀選 (Dec 2026) — 已審核並已合併 (Charles 核對 `2014495`；rebase 到朗讀控制之後成 `5898779`，以 fast-forward 合併入 master，Pages 部署成功，375 個測試在 master 通過)
Changes: `src/HistoryModule.jsx` (程度 selector in the 綜合練習 card, pool state, `MixedPracticeSession` takes a `pool`), `src/historyQuiz.jsx` (only two additive exports: `MIN_POOL`, `canPractice`; `buildQuestions` is unchanged — its 3rd argument `chooseFrom` already asked stories from a pool while wrong options come from the whole library), `tests/history-quiz.test.js` (+9), `tests/level.test.js` (+1, and one assertion changed, see below), this file. `Root.jsx` already passed `level={state.level}` to `HistoryModule`; no storage / backup / data change, no story's `level` value changed.
- **What the user sees:** the 綜合練習 card of the history list has a 「程度」 segmented control (`A2SegControl` + `LEVEL_FILTERS`: 全部 / 小五 / 小六 / 中一 / 中二, buttons 44 px) and the text 「由「{程度}」{N} 個故事隨機出 15 題：人物、朝代、先後、啟示和標題。」. The control starts at the home 程度 (`level` prop) and is otherwise 全部.
- **Pool rule:** `itemsForLevel(HISTORY_ITEMS, filterLevel)` — p5 16 / p6 40 / s1 34 / all 90 (階段 10h later added 15 `s2` stories → 中二 15 / all 105, so 中二 no longer falls back; the sentence below describes the mechanism as shipped in 9f, which stays for any level that has no story). A level with no story (中二 had none then) falls back to all stories, the card shows `A2LevelNotice` (「中二內容陸續加入，暫時顯示全部程度的內容」) and the text says 「全部」. The pool is frozen in `mixedPool` when 「開始綜合練習」 is pressed (`startMixed`), passed as `pool` to `MixedPracticeSession`, which calls `HistoryQuiz.buildQuestions(HISTORY_ITEMS, 15, pool)`: asked stories come from the pool, wrong options (people, periods, titles, lessons) still come from the whole library. 「只看錯題」 and the category tabs do not narrow the pool (comment in the module).
- **`MIN_POOL` = 15 (= `QUESTION_COUNT`):** a pool needs at least as many stories as questions so one session never asks a story twice. `canPractice(pool)` is `pool.length >= MIN_POOL`; below it the start button is disabled with 「目前程度的故事少於 15 個，未能進行綜合練習。請選擇其他程度。」 (no real level is that small today, the state is covered by unit tests only).
- **Small-pool check (500 sessions per pool, the real generator):** 15 questions every time; every asked story is in the pool; no story twice in a session (so never adjacent); no kind twice in a row; no empty / duplicate option; the correct answer is spread over the slots (4-option questions 18–32 % per slot, 2-option questions 40–60 %). 小六 / 中一 / 全部: exactly 3 of each of the 5 kinds. **小五 (16 stories) limitation:** only 2 of the 16 stories can be asked 人物配故事 (the person must not be named in the title / first sentence, and enough far-away wrong people must exist), so a 小五 session has 1–2 人物配故事 and the missing slots become another kind (`planKinds`' repair): typically 2/3/3/4/3 or 2/4/3/3/3 (人物/朝代/先後/啟示/標題). The generator was not changed for this (asking the same story twice or weakening the 人物 rules would be worse).
- **Rules unchanged:** a wrong answer calls only `onAnswerItem(id, false)`, a right answer clears nothing, `onRecordPractice(correct, total)` once at 完成 (`attempts` +15, `sessions.history` +1). 歷史 `level` 欄位非教育局分級，只用作綜合練習篩選: no screen says a story "belongs to" a level, the list-page level filter stays hidden, the word 「中三」 appears nowhere.
- **Tests:** `history-quiz.test.js` 27 → 36 (story counts 16 / 40 / 34 / 90 and no s2; `MIN_POOL` / `canPractice`; 4 × 500 sessions as above; kind counts 3×5 for 小六 / 中一 / 全部 and 人物 1–2 for 小五; wrong options still from the whole library; a source check that `HistoryModule.jsx` passes `pool` to `buildQuestions`, fixes `mixedPool` at start and never writes 中三); the loader accepts `HISTORY_QUIZ_FILE` (a mutated copy of the generator, for mutation checks). `level.test.js` 13 → 14: `itemsForLevel(HISTORY_ITEMS, "s2")` falls back to all 90 and is flagged empty. **One existing assertion had to change:** the "History and Cangjie have no level filter and must not get one" check now allows exactly one `<A2SegControl options={LEVEL_FILTERS}` in `HistoryModule.jsx` (the 綜合練習 card), still requires that the story list is filtered by category / 只看錯題 only and that no story is filtered by `it.level`; Cangjie unchanged. Whole suite 14 files, 353 tests. Mutation-checked: generator ignoring `chooseFrom` → fails; module not passing `pool` → fails; `itemsForLevel` without the empty fallback → `level.test.js` fails (in an earlier test, before the new one is reached).
- **Verified (Playwright, test mode, 820 and 390, `chineseOps:v1` never written, console errors 0):** the card shows the selector (buttons 44 px, no horizontal overflow, text ≥ 13 px); 小五 → 「由「小五」16 個故事…」, 中二 → notice + 「全部」90, 全部 → 90; one 小五 session of 15 questions finished: result screen, `attempts` +15, `sessions` +1, every wrong-answered story (10 of 15) is a p5 story and distinct; afterwards the pool is still 90 at 全部 (mistakes do not narrow it); a 中二 session starts. Not verified on a real iPad / the real CDN.
- **Known limits:** 小五 gets at most 2 人物配故事 per session; a 小五 session asks 15 of its 16 stories, so two sessions in a row overlap heavily; the selector is not remembered after leaving the module (it restarts from the home 程度).
- **已知限制（用戶核對後接受，唔處理，只記錄）:**
  1. 小五 16 個故事之中只有 2 個可出「人物配故事」，所以小五每輪人物題只有 1–2 題，缺嘅位置改出其他題型，仍然係 15 題。
  2. 歷史故事嘅 `level` 欄位唔係教育局官方分級，只用嚟收窄綜合練習題庫。
  3. 全部 90 個故事冇中二，揀中二會 fallback 去全部並顯示提示。
  4. 所揀程度唔會記住，離開模組再入就重新跟首頁程度。


## 階段 10 — 中二級別 (s2) — 階段 10a done (Oct 2026) — 已審核並已合併 (reviewed by the user and MERGED into master)
**階段 10a only builds the level foundation; it adds NO content.** Content batches follow later, one module at a time (see the order and the rules below).
- **What `s2` means:** the fourth level, label **「中二」**. In content terms it covers 中二 to 中三, but it is **not split by year**: on screen and in the data it is only ever called 「中二」 (never 「中三」), and no item may claim to be 中二 or 中三 specifically (the 教育局 junior-secondary
  recommended passages are not graded by year). An item is simply tagged `level: "s2"`. **The level tags of all existing content stay as they are** (p5 / p6 / s1; nothing was re-tagged).
- **Storage (`Storage.jsx`):** `LEVELS` gained `{ key: "s2", label: "中二", note: "中二內容涵蓋中二至中三" }` (after 中一); `LEVEL_KEYS` is derived from it, so `loadState` / `sanitizeState` accept s2 automatically; an unknown value still falls back to `p5`. **No backup change:** `BACKUP_VERSION` stays 2, no new field.
  **An old app (before 10a) that reads a save or a backup with `level: "s2"`** does not error: its whitelist is p5 / p6 / s1, so the level falls back to `p5`, every other piece of progress is kept, and if that old app saves again the stored level becomes p5 (checked by loading the 8d94dfa `Storage.jsx`).
- **Home (`Home.jsx` `LevelCard`):** four buttons (71 × 44 at 820, 74 × 44 at 390, one line, 16 px); while a level that has a `note` is selected the note is shown under the buttons in 14 px (中二: 「中二內容涵蓋中二至中三」). BackupSettings' restore screen and everything else that shows a level name read `Storage.LEVELS`, so nothing was hard-coded there.
- **Every module's 程度 filter (8 modules: Poetry, Essay, Idiom, Rhetoric, Punctuation, Reading, ClassicalProse, Mandarin; History and Cangjie have no level filter and got none):** the options come from `theme.jsx` `LEVEL_FILTERS` (全部 + `Storage.LEVELS`), no module hard-codes the levels any more. How each filter worked before (unchanged except for the empty-level fallback):
  | module | what the level filter does | pool too small |
  |---|---|---|
  | 詩詞 | filters the poem list; 開始隨機練習 and the detail's 開始練習 practise the filtered list | `startPractice`: pool < 4 → the whole library; 練習錯題 passes the whole library + the mistaken poems |
  | 作文金句 | level AND theme filter the list; practice = the filtered list | pool < 4 → whole library; 練習錯題 as Poetry |
  | 成語 | filters the list; practice = filtered list | pool < 4 → whole library; 練習錯題 as Poetry |
  | 修辭手法 | the list always shows the 10 devices; the level only chooses the PRACTICE sentences | pool < 4 → all sentences; 練習錯題 as Poetry |
  | 標點符號 | the list always shows the 10 marks; the level only chooses the PRACTICE items | pool < 4 → all items; 練習錯題 as Poetry |
  | 閱讀理解 | filters the passage list (+ 只看錯題); one passage at a time, no pool | — |
  | 文言文選讀 | filters the text list (+ 只看錯題); one text at a time, no pool | — |
  | 普通話 | the hub's level picks the pool of the 5 drills (and the homophone drill) | `withFallback(pool, kind, min)`: too few of that kind → all items of the kind; the homophone drill: < 4 → all |
- **Empty-level fallback (`QuizUtils.itemsForLevel(items, level)` → `{ items, empty }`, shared by the 8 modules; the note is `theme.jsx` `A2LevelNotice`):** when the chosen level has **no item at all** in that module (today: 中二 everywhere) the module shows / practises **all levels** instead of a blank list, and a one-line note sits under the level control:
  「中二內容陸續加入，暫時顯示全部程度的內容」 (the level's own label is used, so it would read 「小五…」 if p5 were ever empty). The note appears **only** when the level really has no content in that module (Essay: the level is tested before the theme filter) and switches itself off as soon as the first item is tagged `s2` — no code change needed.
  Practice and 練習錯題 always get a usable pool (the filtered list is all levels then). The 10 `*_LEVEL_LABEL` maps in `src/content/*.jsx` gained `s2: "中二"` so future s2 items render with a label (a display map only; no item was touched).
- **Files changed:** `Storage.jsx`, `Home.jsx`, `theme.jsx` (`LEVEL_FILTERS`, `A2LevelNotice`), `quizUtils.jsx` (`itemsForLevel`), the 8 `*Module.jsx`, the 10 `content/*Content.jsx` label maps, `tests/storage.test.js` (+5), `tests/content.test.js` (level whitelist includes s2, "every level has items" checks use p5 / p6 / s1), new `tests/level.test.js` (9), this file.
  Hard-coded level names found by a full-text search of the repo: only `Storage.LEVELS` (edited), `defaultState` / the `loadState` fallback (`"p5"`, kept), the 8 modules' local `LEVEL_FILTERS` (replaced) and the 10 label maps (s2 added); `BackupSettings.jsx` / `Home.jsx` read `Storage.LEVELS`; item tags in content, story text such as 「中一同學」 and `docs/idiom-audit.md`'s level column are data, not display code, and were not touched.
- **Order and rules for adding 中二 content (later phases, one module at a time, each only when the user asks):** 文言文選讀 → 閱讀理解 → 修辭手法 → 作文金句 → 成語 → 詩詞 (歷史, 普通話 and 倉頡 are not levelled by content and need nothing).
  Rules for every batch: 文言文 passages come **only from the 教育局 junior-secondary recommended list (第三學習階段)**; every 原文, 粵音 and answer is verified, and anything not certain is **not written but listed**; any uncertain edition difference (e.g. 《愚公移山》 — see Module 10 batch 3)
  means **stop and tell the user first**. Tag every new item `level: "s2"` — never 「中三」, and never claim a passage belongs to 中二 or to 中三. When the first s2 item of a module lands, that module's 中二 list shows only s2 items and the fallback note disappears by itself; the tests that say
  "every level has items" (`content.test.js` `FILLED_LEVELS`) and the per-level counts of that module need to be updated in the same batch.
- **Verified (Playwright, test mode, 820 and 390):** home 中二 selected (note shown, buttons one line, ≥ 44 px, no horizontal overflow); each of the 8 modules opened at 中二: note shown, list / hub non-empty, 開始練習 (or the first passage's 開始問答, or 聆聽練習) works, 練習錯題 works, switching to 小五 inside the module removes the note and shows that level's items; essay patched so every item is s2: no note at 中二 (150 items), the note (「小五內容陸續加入…」) at 小五; console errors 0; the real key `chineseOps:v1` never written.

- **階段 10b (done, 已審核並已合併):** 文言文選讀 now has 8 中二 passages (see "Module 10 details → 階段 10b"); its 中二 list shows them and the fallback note is gone for that module only. The other 7 levelled modules still show the note at 中二 (verified in the browser). `tests/content.test.js` `FILLED_LEVELS` is unchanged on purpose; a separate test checks that 文言文選讀 has all four levels.
- **階段 10h (已審核並已合併):** 歷史故事 has 15 new `s2` stories (105 in all); the 綜合練習 card at 中二 now shows 「由「中二」15 個故事…」 with no fallback note (see "階段 10h" at the end of this file). 標點符號 and 普通話 still show the note at 中二.
- **階段 10i (已審核並已合併):** 詩詞學習 +13 poems (9 `p5` + 4 `p6`, 84 → 97; 小五 20 / 小六 34 / 中一 33 / 中二 10); 中二 and the other levels' mechanisms are unchanged (see "階段 10i" at the end of this file).
- **階段 10g (已完成: 第一批、第二批均已審核並已合併; 原先兩項待核對均已確認 — 天淨沙末句標點：已確認句號；兵車行「還戍邊」的「還」拼音：已確認維持 hái):** 詩詞學習 has all 10 planned 中二 poems (7 + 3, see "階段 10g" and "階段 10g 第二批" at the end of this file); its 中二 list shows 10 poems and no fallback note; the 戰爭詩詞 tab of 歷史故事 lists 12 poems (兵車行 and 滿江紅 added). 標點符號 and 普通話 still show the note at 中二.
- **階段 10f (done, 已審核並已合併):** 成語學習 now has 60 中二 idioms (see "階段 10f" at the end of this file); its 中二 list / practice no longer shows the fallback note. 作文金句 (10e), 修辭手法 (10d), 閱讀理解 (10c) and 文言文選讀 (10b) already have 中二 content; 詩詞, 標點符號 and 普通話 still show the note at 中二.
- **階段 10e (done, 已審核並已合併):** 作文金句 now has 48 中二 sentences (see "階段 10e" at the end of this file); its 中二 list / practice no longer shows the fallback note. 修辭手法 (10d), 閱讀理解 (10c) and 文言文選讀 (10b) already have 中二 content; 詩詞, 成語, 標點符號 and 普通話 still show the note at 中二.
- **階段 10d (done, 已審核並已合併):** 修辭手法 now has 80 中二 sentences (see "階段 10d" at the end of this file); its 中二 list / practice no longer shows the fallback note. 閱讀理解 (階段 10c-1 / 10c-2) and 文言文選讀 already have 中二 content; the remaining levelled modules (詩詞, 作文金句, 成語, 標點符號, 普通話) still show the note at 中二.

## 階段 10c-1 — 閱讀理解新增中二（s2）第一批 8 篇 (Oct 2026) — 已審核並已合併 (reviewed by the user and MERGED into master at `92e47df`, Pages run #57 success; the 3 審核後修正 below are applied; the second batch is 階段 10c-2 below)
Content-only change (`readingContent.jsx`, `tests/content.test.js`, this file; `ReadingModule.jsx` and every other file untouched). 閱讀理解 34 → **42 passages: 小五 12 / 小六 10 / 中一 12 / 中二 8**. The target is 16 中二 passages in total; the second batch (10c-2) comes later and only when the user asks.
Format is exactly the one of "Module 7 — REBUILD" / "階段 7 C 批" (ids end `-v2`, `level: "s2"`, 3 `vocab`, 7 `comprehension` [4 mc + 1 multi 「哪兩項」(5 options, 2 answers) + 2 open] and 3 `language` [all mc], skills only from the existing names, no 「文言句意」 anywhere because no 原文 is used, explanations never refer to option letters and cite 「第 N 段」, every open question has `hint` / `points` / `scheme` (「共 N 分」) / `modelAnswer`). Total marks 14 for seven passages, 15 for 颱風.
- **The 8 (genre shown as 「中二 · …」):**
  | id | title | genre | 字數 | 題數 | 總分 |
  |---|---|---|---|---|---|
  | `tibu-qiuyuan-v2` | 替補球員 | 記敘文 | 887 | 7 + 3 | 14 |
  | `waipo-de-jiu-xiangbu-v2` | 外婆的舊相簿 | 記敘文 | 889 | 7 + 3 | 14 |
  | `yi-ba-jiechu-de-yusan-v2` | 一把借出的雨傘 | 記敘文（兼議論） | 937 | 7 + 3 | 14 |
  | `taifeng-shi-zenyang-xingcheng-de-v2` | 颱風是怎樣形成的 | 說明文 | 929 | 7 + 3 | 15 |
  | `chaoxi-weishenme-meitian-dou-you-zhangluo-v2` | 潮汐為甚麼每天都有漲落 | 說明文 | 796 | 7 + 3 | 14 |
  | `duli-sikao-yu-renyun-yiyun-v2` | 獨立思考與人云亦云 | 議論文 | 865 | 7 + 3 | 14 |
  | `zhiben-shu-yu-dianzishu-v2` | 紙本書與電子書，各有所長 | 議論文 | 881 | 7 + 3 | 14 |
  | `shenqing-tushuguan-dashi-xin-v2` | 申請擔任圖書館大使 | 實用文（申請信） | 441 | 7 + 3 | 14 |
  Ranges used: 記敘文 / 說明文 / 議論文 750–950 漢字, 實用文 400–600 (word count = 漢字 only). The three 記敘文 and the 實用文 are fictional (all people — 梁志軒, 文俊, 嘉琪, 黎思朗, 吳主任 … — and the class / 學會 are invented; 實用文 has 稱呼, 4 body paragraphs, 結語 「此致　敬禮！」 numbered, then 署名 and 日期 as `{ text, align: "right", numbered: false }`;
  its date 二〇二六年十一月九日 is a Monday but no weekday is written, and the only weekdays in any passage — 星期三 / 星期一 in 一把借出的雨傘, 星期六 in 外婆的舊相簿, 逢星期二和星期四 in the letter — are relative or generic, so no calendar check is needed). 「中二丙班」 appears only as the applicant's fictional class; the word 「中三」 appears in no s2 text. No theme repeats the existing 34 (the 失敗 / 堅持 / 團隊 passages are about experiments and practice, not a dropped team player; 外公的算盤 is about a skill taught, not an album; the 網絡 passages are about online risks, 獨立思考 uses a fairy tale and daily choices, not 網上資訊).
- **Fact-check (WebSearch only — the search tool returns summaries; the 香港天文台 pages themselves were not opened by me):**
  - **熱帶氣旋警告信號 (HKO, English table of warning criteria `tc2017`–`tc2024`, `warnlegend`, plus Chinese pages):** 一號戒備 = a tropical cyclone centred within about 800 km of Hong Kong that may affect it (HKO's own blog says it does not issue it for every cyclone entering the range → the passage says 「考慮發出」 and 「並非所有進入這個範圍的熱帶氣旋都會令天文台發出信號」); 三號強風 = sustained 41–62 km/h, 八號烈風或暴風 = sustained 63–117 km/h, 九號烈風或暴風風力增強 = gale or storm wind increasing (or expected to increase) significantly, 十號颶風 = sustained 118 km/h or above.
    **The results matched the expectation in the request (戒備 / 強風 / 烈風或暴風 / 烈風或暴風風力增強 / 颶風) and no revision of the system in 2025–2026 was found, so nothing was stopped.** Written: only the official names, the 800 km criterion, and the three sustained-wind ranges. Deliberately NOT written: gust figures (110 / 180 / 220 km/h), the four directions of the 八號信號, the history or numbers of other (unused) signals, any 2026 typhoon (search snippets disagree on its name).
  - **形成條件:** sea surface about 26.5 °C or above (but ~5 % of formations occur over cooler water, hence 「一般來說…約需」), enough Coriolis force (HKO education article: negligible near the equator, hardly any formation within about 5° of it), low-level disturbance / convergence (輻合), plenty of moisture / instability (latent heat released when vapour condenses). The passage names four conditions (海溫, 科氏力, 輻合, 水汽). Not written: low vertical wind shear (listed by other sources but not asked), the size of the eye, the naming thresholds of 熱帶低氣壓 / 熱帶風暴 / 強烈熱帶風暴 / 颱風 (not re-checked), 颶風 naming only by region (大西洋 / 東太平洋) was dropped for length.
  - **潮汐 (HKO 「潮汐」 education page, 日本國立天文台 暦Wiki, JMA, Tokyo University notes):** the Moon is the main cause and the Sun the smaller one (written 「約為月球的一半」 — the 暦Wiki figure, not an exact ratio); 大潮 at 新月 / 滿月 (朔望, 農曆初一和十五前後), 小潮 at 上弦 / 下弦; the Earth must turn about 50 minutes more to face the Moon again, so two successive high tides are about 12 h 25 min apart and the tide is about 50 minutes later each day; many places have two highs and two lows a day.
    Not written because not certain / not needed: the delay between 朔望 and the biggest spring tide (潮齡, 1–2 days in Japan — place-dependent), exact dates of 上弦 / 下弦 in the lunar month, Hong Kong's mixed-tide inequality (the two highs differ in height), any figure for the tidal range of a named place, tidal power.
    **Two statements rest on general knowledge, not on a quoted source — please check them:** 「有些地方一天大約只有一次」(diurnal tides, e.g. in some gulfs) and 「大潮期間若遇上颱風，海水更容易漫上岸邊，造成水浸」 (spring tide + storm surge; written softly, no place or figure).
  - 獨立思考 quotes only 《論語．為政》 「學而不思則罔，思而不學則殆」 (the wording used in textbooks) and 《皇帝的新衣》 (安徒生, public tale). The explanation of 罔 / 殆 is a paraphrase (「迷惘而無所得」/「思考也沒有穩固的基礎」), not a gloss of 殆 — editions differ on that word.
- **Tests (`content.test.js` 57 → 64 at the first build, → 66 after the 審核後修正; whole suite 13 files, 242 tests):** the level test now expects 42 with 12 / 10 / 12 / 8; new `READING_FILLED_LEVELS = [...FILLED_LEVELS, "s2"]` (reading only — essay / rhetoric still use `FILLED_LEVELS`) and a test that all four levels have a passage, the s2 ids are exactly the 8 above, unique and end `-v2`; genres; 7 + 3 questions, 3 vocab, kinds, explanations cite a paragraph and name no option letter, 「共 N 分」, 11–15 marks; length ranges; the 實用文's last two entries, 稱呼 first and 結語 before them; never 「中三」, no 「文言句意」, colloquial scan (incl. 什麼 / 裡) and **「同」 only in ordinary compounds (同學 同時 相同 共同 同情 不同 同一 同樣 同桌 陪同 同意)**; the agreed 警告信號 wording / numbers and tide numbers are in the text (and no 二號 / 四號 … in the 颱風 passage).
  One false positive was fixed on the way: the prompt 「請寫出其中三項」 contains the characters 中三 by accident, so it now reads 「請寫出三項」; an older, non-s2 passage (about an online friend) legitimately says 中三學生 and is not checked.
- **Answer positions of the 56 new mc questions:** 15 / 13 / 15 / 13 over the four slots (the module shuffles options anyway).
- **Verified (Playwright, test mode, 820 and 390):** at 中二 the 閱讀理解 list shows exactly the 8 titles and no 「中二內容陸續加入」 note; 全部 = 42, 小五 12, 小六 10, 中一 12, 中二 8; all 8 passages opened (every paragraph, vocab, focus, genre label 「中二 · …」, circled numbers ①–⑧ only on numbered paragraphs, 署名 / 日期 right-aligned), and a full session of each run with wrong answers on some mc / multi questions and open questions rated 全部答到 / 答到一部分: the score on the result page matched the expected marks every time; sessions.reading +8, 8 mistakes flagged, backup export → import identical (version 2); no horizontal overflow, text ≥ 13 px, taps ≥ 44 px, 0 console errors. Not verified on a real iPad / the real CDN.
- **審核後修正 (user review of 10c-1, 80 questions read; content judged reliable, only these 3 items changed, nothing else touched):**
  1. **潮汐 小潮 「互相抵消」 → 「部分互相抵消」** (at quarter moons the Sun's pull is at right angles to the Moon's, so it only partly cancels the Moon's tide). Four places in `chaoxi-weishenme-meitian-dou-you-zhangluo-v2`: passage ④ 「兩者的引力部分互相抵消，漲落的幅度最小」 · 語文題 3 prompt 「第四段「兩者的引力部分互相抵消」中，「抵消」的意思是」 (options unchanged) and its explanation 「作用互相消去」 → 「作用有一部分互相消去」 ·
     理解題 4's wrong option (the one that describes 小潮) → 「太陽、月球和地球成直角，引力部分互相抵消」 (the right answer is still only 「…大致排成一直線，兩者的引力互相配合」) · 理解題 5 explanation 「這時兩者的引力部分互相抵消，漲落的幅度最小」. No other passage contains 「抵消」; `CLAUDE.md` and the tests had none.
  2. **詞語運用 explanations must not name an option's position** (options are shuffled on every attempt): `duli-sikao-yu-renyun-yiyun-v2` 語文題 3 「只有第二句的情況」 → 「只有「大家都說這部電影好看，他沒有看過，也隨聲附和地稱讚了一番」的情況」; `shenqing-tushuguan-dashi-xin-v2` 語文題 2 「只有第三句的用法正確」 → 「只有「得悉學校將舉辦書展，我立即向老師查詢詳情」的用法正確」.
     A scan of every hint / explanation / scheme / model answer / option of all 42 passages for 「第 N 句 / 項 / 個選項」, 「選項一」, 「最後一項」, 「首項」, 「前者 / 後者」 found only things that are NOT option positions (listed in the report, left alone): s2 — 潮汐 hint 「留意第五段的第一句和第二句」 (sentences of the passage), 獨立思考 option 「等第一個發言的人…」, 紙本書 explanation 「選取後者」 (the second part of 「與其……，不如……」); older passages — 星星 explanation 「否定前者、肯定後者」, 樹木的年輪 hint 「第五段的第一句和第二句」, 紙的故事 option 「第一個用紙寫字的人」.
  3. **「柺杖」 → 「拐杖」** (`tibu-qiuyuan-v2` ⑦). A variant-character scan of the 8 passages found only things that are reported, not changed: 「揹着沉重的書包」 (紙本書 ②) against 「背着球袋」 (替補球員 ③) — the same 背/揹 + 着 written two ways in different passages; 「週末」 (雨傘 ③) against 「周」 in 周圍 / 四周 / 自轉一周 (週 = week, 周 = round, so consistent by meaning); 「顯著」 is the only 「著」, every other 「着」 (61×) is consistent. No 「后／後」, 「裏／裡」, 「爲／為」 or 「牀／床」 mixing.
- **New tests (`content.test.js` 64 → 66):** (a) for ALL 42 passages, no `explanation` points to an option by position (「第一／二／三／四…句／項／個選項」, 「選項一」, 「最後一項」, 「首項」, 「上一項」, 「下一項」; 「第 N 段」 is a paragraph and allowed); the scan found no old passage in violation, so nothing had to be exempted. (b) the three fixes above: every 「互相抵消」 in the tide passage is 「部分互相抵消」 (4×), the 小潮 sentence / prompt / explanations / the still-single right answer of 理解題 4, the two quoted-sentence explanations (and that the quoted sentence is the answer option), 「拐杖」 present and 「柺」 absent from all 8 passages.

## 階段 10c-2 — 閱讀理解新增中二（s2）第二批 8 篇 (Oct 2026) — 已審核並已合併 (reviewed by the user and MERGED into master at `e5ebcf9`, Pages run #59 success; the 2 審核後修正 below are applied)
Content-only change (`readingContent.jsx`, `tests/content.test.js`, this file; `ReadingModule.jsx` and the 42 existing passages untouched). 閱讀理解 42 → **50 passages: 小五 12 / 小六 10 / 中一 12 / 中二 16** (the planned 16 中二 are now complete).
Format, fields and rules are exactly those of 10c-1 (ids end `-v2`, `level: "s2"`, 3 `vocab`, 7 `comprehension` [4 mc + 1 multi 「哪兩項」 + 2 open] + 3 `language` [all mc], existing skill names only — no 「文言句意」 because no 原文 is used —, explanations cite 「第 N 段」, never name an option letter or an option position, every open question has `hint` / `points` / `scheme` (「共 N 分」) / `modelAnswer`, total 14 marks each).
- **The 8 (genre shown as 「中二 · …」):**
  | id | title | genre | 字數 | 題數 | 總分 |
  |---|---|---|---|---|---|
  | `diyici-duzi-dache-v2` | 第一次獨自搭車 | 記敘文 | 827 | 7 + 3 | 14 |
  | `chufang-li-de-fuqin-v2` | 廚房裏的父親 | 記敘文 | 769 | 7 + 3 | 14 |
  | `banjia-nayitian-v2` | 搬家那一天 | 記敘文 | 787 | 7 + 3 | 14 |
  | `shengyin-shi-zenyang-chuanbo-de-v2` | 聲音是怎樣傳播的 | 說明文 | 856 | 7 + 3 | 14 |
  | `maipu-de-houniao-v2` | 香港米埔的候鳥 | 說明文 | 777 | 7 + 3 | 14 |
  | `gongping-yu-pingdeng-de-fenbie-v2` | 公平與平等的分別 | 議論文 | 770 | 7 + 3 | 14 |
  | `jieyue-yu-langfei-v2` | 節儉與浪費 | 議論文 | 763 | 7 + 3 | 14 |
  | `yaoqing-xiaoyou-fenxiang-shengxue-dianyou-v2` | 邀請校友分享升學經驗 | 實用文（電郵） | 440 | 7 + 3 | 14 |
  Ranges: 記敘文 / 說明文 / 議論文 750–950 漢字, 實用文 400–600. The 記敘文 and the 電郵 are fictional (柳溪坊, 學苑街, 朗悅中學, 嘉樂, 阿霖, 黃老師, 天朗, 陳俊廷, 林芷晴 … are all invented; no real estate, school, bus company or route is named; the bus lines 「十七」 / 「十七A」 are invented and no fare, concession, age rule or timetable is written).
  The 電郵 has 收件人, 主旨, 稱呼, 4 body paragraphs, 謝語, 結語 「此致　敬禮！」 (9 numbered entries) and then 署名 and 日期 as `{ text, align: "right", numbered: false }`. Its dates are fictional but the weekdays are real 2026 ones: 二〇二六年十二月十一日（星期五）, 十一月三十日（星期一）, sent 二〇二六年十一月十六日 (a Monday); a test computes them. The words 「中三」 / 「中二」 do not appear in any new passage (the 電郵 says 「初中同學」).
  Themes deliberately avoid those of 10c-1 (挫折與堅持, 祖孫情, 誠信與信任, 颱風, 潮汐, 獨立思考, 紙本書與電子書, 申請信): 成長與獨立 (第一次獨自搭車), 父愛 shown by action (廚房裏的父親 — not the 10c-1 line about love not spoken), 告別與適應 (搬家 — the 門框 height marks, not photos), 公平 vs 平等 (daily school examples, no politics), 節儉 vs 浪費 (not 舊物交換).
- **New rule from the 10c-1 review — answer options must be similar in length (this batch only; 10c-1 and older passages are untouched):** every mc has four options of near-equal length and the correct one is not systematically the longest. Result: the correct option is the **single longest in 17 of the 56 mc (30 %)** (10c-1: 73 %, older passages: 70 %); within one question the longest option is at most 1.25 × the shortest (the test allows 1.35). Wrong options were written to be as concrete and complete as the right one. The correct answers sit at positions 0 / 1 / 2 / 3 = **14 / 14 / 14 / 14** (the module shuffles anyway). Rule for any later batch: keep it.
- **Fact-check (WebSearch only — summaries; no Observatory or textbook page was opened by me):**
  - **聲音傳播:** 振動產生聲音; needs a medium (氣體、液體、固體), 真空不能傳聲 (a 波以耳-type bell-jar experiment appears in the teaching material found); speed 固體 > 液體 > 氣體; in air v ≈ 331 + 0.6 T m/s, which gives ≈ 340 m/s at 15 °C (343–344 at 20 °C) → written 「氣溫約攝氏十五度時，每秒約三百四十米」 and 「氣溫愈高，聲音傳播得愈快」, with the remark that 340 is only an approximate figure; 水中 ≈ 1 480–1 500 m/s (fresh), 1 535 (sea) → written 「約每秒一千五百米」; 回音: reflected sound must lag the original by about 0.1 s, 0.1 s × 340 m/s ÷ 2 = 17 m (textbook answer; 17.2 m at 344 m/s) → written 「約零點一秒」 and 「至少要約十七米」.
    **Written only as vague:** 鋼鐵等固體 「每秒數千米」 — the only figure found (≈ 5 120 m/s) came from a Q&A site, no textbook value, so no number is given. **Textbook simplifications, please check:** the 0.1 s hearing threshold is the usual school figure, not a precise physiological constant; the 聲納 example (0.4 s, 1 500 m/s → 300 m) is an invented illustration computed from those numbers; 太空艙外太空人聽不到對方 / 要靠無線電, 聲納 and 蝙蝠 的高頻回音定位 are general knowledge (only the echo rule itself was searched). Not written: speeds for other materials, the effect of humidity, any exact speed in steel.
  - **米埔:** 由世界自然基金會香港分會管理; a 《拉姆薩爾公約》 國際重要濕地 (Ramsar site no. 750 「Mai Po Marshes and Inner Deep Bay」), 毗鄰后海灣, 位於新界西北; the Ramsar sheet lists it as an East Asia-Australasian Flyway Network Site; 候鳥 breed in the north, and move south in autumn / winter (colder, less food) and back in spring; the 東亞—澳大拉西亞遷飛路線 runs from the northern breeding grounds through East and South-East Asia to Australia and New Zealand, Hong Kong is both a stop-over and a wintering place; 基圍 = tidal shrimp ponds (water level follows the tide), now used for conservation management where staff adjust the water level in season so that waterbirds come to feed; 黑臉琵鷺 is endangered (WWF) and Mai Po is an important wintering site; the bill is long, flat and spoon-shaped and swept sideways in shallow water.
    **Deliberately NOT written because the sources disagree or the figure changes:** the year Mai Po became a Ramsar site (one tourism page says 1995, the Ramsar sheet says it was first designated by the UK and transferred in 1997 — unverified); the year WWF started managing it (1983 vs 1984); any bird count (≈ 60 000 wintering waterbirds, 389 species / 77 % of Hong Kong's species, the spoonbill's global population — 288 → 2 726 in one WWF text, 「六千多」 in another —, 13 % vs > 20 % of the world's spoonbills); when the 基圍 were first dug (1930s vs 1940s); the number of 基圍 (17); the water buffalo (2006); the 13 000 km length of the route and the 50 million birds; the reserve's area (not searched); mangroves (not searched). A test checks that the passage contains no digit, no year and no bird count.
- **Tests (`content.test.js` 66 → 71; whole suite 13 files, 247 tests):** the level test now expects **50 with 12 / 10 / 12 / 16**; the s2 ids are exactly the 16 (8 + 8), unique, ending `-v2`; the counts / kinds / citation / 共 N 分 / 11–15 marks, the length ranges and the never-「中三」 / 書面語 / 「同」 scans now run over **all 16** s2 passages; new: the genres of the 8 (3 記敘文, 2 說明文, 2 議論文, 1 電郵); the 電郵 layout and its weekdays against the 2026 calendar; **option lengths (≤ 1.35 ×) and the 「正確選項是唯一最長」 share ≤ 50 %** over the 56 mc; answer positions between 15 % and 35 %; the agreed wording / numbers of the two 說明文 and the absence of years / digits / counts in 米埔.
  False positives met on the way (the passage text was reworded, the scan was not weakened): 「觀點解釋」 contains 「點解」, 「連同」 is not on the 「同」 list, 「十七A」 is not an option letter (the option-letter regex now looks for 「選項A」, 「(A)」, 「A、」…); added to the 「同」 list: 一視同仁 (成語).
- **Verified (Playwright, test mode, 820 and 390):** at 中二 the 閱讀理解 list shows **16** titles and no 「中二內容陸續加入」 note; 全部 = 50, 小五 12, 小六 10, 中一 12, 中二 16; all 8 new passages opened (every paragraph, vocab, focus, 「中二 · …」 label, circled numbers on numbered paragraphs only, 署名 / 日期 right-aligned) and a full session of each run (wrong answers on some mc / multi, open questions rated 全部答到 / 答到一部分): every result page matched the expected marks, sessions.reading +8, 8 mistakes flagged, backup export → import identical (version 2); no horizontal overflow, text ≥ 13 px, taps ≥ 44 px, 0 console errors. Not verified on a real iPad / the real CDN.
- **審核後修正 (user review of 10c-2, two items; nothing else touched):**
  1. **第一次獨自搭車** (`diyici-duzi-dache-v2`) — paragraph ③ said the bus's 號碼牌 showed only 「十七」, yet paragraph ④ says the child then looked at the 顯示屏 and saw 「十七A」. Paragraph ③ is now 「…車頭上方的顯示屏上，一個大大的「十七」十分顯眼，旁邊另有一個小小的字母，我匆忙間沒有留意。我連忙跟着人羣擠上車，…」 (old: 「車頭的號碼牌上寫着一個大大的「十七」。我連忙…」); the Q1 explanation is now 「第三段：作者只留意到車頭大大的「十七」，沒有留意旁邊的字母，便連忙跟着人羣上車；第四段揭示那輛車其實是「十七A」，…」 (old: 「作者見車頭寫着「十七」，便…」).
     Q1 (options, answer) unchanged and still has exactly one correct option (「匆忙登車時只看了車頭的「十七」，沒有留意字母「A」」). No other 「號碼牌」 / 「寫着「十七」」 remains in the passage.
  2. **香港米埔的候鳥** paragraph ⑧ — 「橫跨數千公里、從不間斷的旅程」 → 「橫跨數千公里的漫長旅程」 (migrating birds do stop over, so 「從不間斷」 was wrong). No other passage contains 「從不間斷」.
  - **New test (`content.test.js` 71 → 72; whole suite 13 files, 248 tests):** `reading 10c-2 review fixes` checks the new paragraph ③ and Q1 explanation wording, that no 「號碼牌」 is left in the 搭車 passage, that Q1's correct option is unchanged and unique, and that 米埔 ⑧ has 「漫長旅程」 and no 「從不間斷」.
  - 10c-1 和 10c-2 合共 16 篇中二閱讀理解，閱讀理解總數 50 篇 (小五 12 / 小六 10 / 中一 12 / 中二 16).

## 階段 10d — 修辭手法新增中二（s2）練習句 (Oct 2026) — 已審核並已合併 (reviewed by the user and MERGED into master at `11db812`, Pages run #61 success; the 審核後修正 at the end of this section is applied)
Content-only change (`rhetoricContent.jsx`, `tests/content.test.js`, `tests/level.test.js`, this file; plus a one-line fix in `tests/rhetoric-quiz.test.js`, see Tests). `RhetoricModule.jsx` and `rhetoricQuiz.jsx` are untouched — the 10 devices, the five question kinds, the 15-question session, `confusableWith` and `RHETORIC_EFFECT_CLASHES` all work on the new sentences as they are.
修辭手法 practice sentences 200 → **280: 小五 58 / 小六 70 / 中一 72 / 中二 80** (the 192 older ones keep ids `-1…-20`, the 80 new ones are `<device id>-21 … -28`, 8 per device).
- **Rules the 80 follow (keep them for any later s2 batch):** `level: "s2"` (shown 「中二」; the word 「中三」 appears nowhere, no sentence claims to be 中二 or 中三); a little deeper than 中一 and longer (non-對偶 sentences 20–50 字, more abstract content); **one clear main device per sentence and NO `alsoDevices`** (`rhetoric-quiz.test.js` would fail on an unapproved one) — a sentence that also truly used a second device was not written; no sentence repeats an existing one or a DEVICES example.
  Self-written text is 書面語 on campus / reading / society / nature / character themes, no politics or religion, no real person or institution described negatively.
  - **比喻** — 明喻 and 暗喻 (好比 / 像 / 如同 / 「是」), none personified or exaggerated. **擬人** — no 像 / 彷彿 marker (so no 比喻 reading). **誇張** — no 像 / 好像 comparison. **對偶** — famous couplets only in the 通行 wording (verified by search, not quoted with an author): 海上生明月，天涯共此時（張九齡《望月懷遠》）and 國破山河在，城春草木深（杜甫《春望》）; the other six are self-written pairs of equal length and the same structure with related (never opposite) meaning, no metaphor — so they cannot be read as 對比 / 比喻.
  **排比** — three or four items whose openings all differ (so it can never be read as 反覆; the 反覆 tip says same-opening items are 排比, but that overlap was the 待確認 of 階段 9a and is avoided here). **反問** — no answer follows; not all start with 難道. **設問** — a question and its own answer straight after. **反覆** — a word or phrase truly repeated (連續 or 間隔), never two equal-length parallel clauses (that would be 對偶).
  **引用** — every sentence names the speaker (孔子 / 孟子 / 荀子 / 老子 / 曾子 / 韓愈) in 「」 form; the quoted line is not itself a 對偶 / 反問 / 反覆 / 比喻 line: 人而無信，不知其可也 · 巧言令色，鮮矣仁 · 見義不為，無勇也 · 不以規矩，不能成方圓 · 學不可以已（《勸學》）· 知足者富 · 師者，所以傳道受業解惑也（《師說》）· 吾日三省吾身. **對比** — opposition in meaning, written so that the two halves are NOT equal in length (otherwise 對偶).
- **Verification level:** the sandbox cannot open ctext / wikisource, so every quotation was checked through `WebSearch` summaries only (論語 雍也 / 為政 / 學而, 孟子 離婁上, 老子 三十三章, 荀子 勸學, 韓愈 師說, 張九齡 望月懷遠, 杜甫 春望). Points to look at: 「不以規矩，不能成方圓」 — printed editions differ (方圓 / 方員); 「師者，所以傳道受業解惑也」 — written without 頓號 as in the 古文觀止 text (some textbooks write 傳道、受業、解惑); 「見義不為，無勇也」 — its chapter (《為政》) was not confirmed by the search, so no chapter is named in the sentence; 「吾日三省吾身」 is quoted as a clause (the original continues with a colon).
- **Tests:** `content.test.js` 72 → 78: the 200-sentence test became **28 per device / 280** and the every-level test now covers **p5 / p6 / s1 / s2** (`RHETORIC_FILLED_LEVELS`); new: the level counts 58 / 70 / 72 / 80; exactly 8 s2 per device with ids -21…-28 and no `alsoDevices` (the older 192 stay at ids ≤ 20); no 「中三」 / 「中二」 inside any sentence and no 「中三」 in the device texts; every s2 引用 has 「」 and a named speaker while no other s2 sentence has 「」; s2 對偶 halves of equal length, s2 排比 last-three items open differently, question marks only in 反問 / 設問 (反問 ends with its question, 設問 has an answer after it), no simile marker outside 比喻; s2 sentence length and 「同」 only in 同學 / 如同.
  `level.test.js` 9 → 10: 修辭手法 at 中二 = 80 items, not flagged (no fallback note), the other levels 58 / 70 / 72 and not flagged. Whole suite 13 files, **255 tests**.
  **One line in `tests/rhetoric-quiz.test.js` had to change (outside the agreed files):** its last test says no question text may contain 「同」, but the 效果-to-device question prints 引用's own effect text, which contains the ordinary compound 「同時」; adding sentences shifted the seeded random draw so that this question came up and the (older, fragile) check failed. It now ignores 「同時」.
  (The 中二 pools are now part of the committed `rhetoric-quiz.test.js` — see 審核後修正 below.)
- **Verified (Playwright, test mode `?today=2026-10-12`, 820 and 390; only `chineseOps:test` written):** 修辭手法 at 中二 — no 「中二內容陸續加入…」 note, the control shows 中二, the 10 devices listed; three full 15-question sessions (5 kinds × 3 each, no kind twice in a row, 2 options for 是非題, 4 otherwise, only s2 sentences met), 練習錯題 (21 stored ids, all s2) runs a 15-question session with all five kinds; switching to 小五 → only p5 sentences; no horizontal overflow, text ≥ 13 px, taps ≥ 44 px, back buttons ≥ 96 × 48, console errors 0. Not verified on a real iPad / the real CDN.
- **審核後修正 (user review of the 80 sentences, one change + two test approvals):** 審核後修正：`biyu-28` 改為「擦身而過」 — 「他們的爭論如同兩列相向而行的火車，…」 → 「他們的爭論如同兩列擦身而過的火車，各自沿着自己的軌道前進，誰也沒有停下來聽聽對方。」 (「相向而行」 會迎面相遇，與「各自沿着自己的軌道前進」 意思矛盾; id, level and the absence of `alsoDevices` unchanged; the other 79 sentences untouched; no test quoted the old sentence).
  `rhetoric-quiz.test.js` 批准放過「同時」 (the ignore-「同時」 line in the register test is kept) and 永久涵蓋中二題庫: `LEVELS` is now `[null, p5, p6, s1, s2]` and the five `LEVELS[r % 4]` became `LEVELS[r % LEVELS.length]`, so the full-pool, per-level (now incl. 中二, 80 sentences) and mixed-pool sessions — 15 questions with 3 of each kind, one defensible answer, 是非題 balance, `effect-device` effects, no colloquial wording — also run on 中二 pools; no existing assertion was changed. Whole suite 13 files, 255 tests (the count is unchanged because no test was added).

## 階段 10e — 作文金句新增中二（s2）句子 (Oct 2026) — 已審核並已合併 (reviewed by the user and MERGED into master at `8aacdff`, Pages run #63 success; the 審核後修正 at the end of this section is applied)
Content-only change (`essayContent.jsx`, `tests/content.test.js`, `tests/level.test.js`, `tests/essay-quiz.test.js`, this file). `EssayModule.jsx` and `essayQuiz.jsx` are untouched — the five question kinds, the 15-question session, `ESSAY_SIMILAR_GROUPS` and 練習錯題 all work on the new sentences as they are.
作文金句 150 → **198: 小五 41 / 小六 52 / 中一 57 / 中二 48; 每個主題 66 句 (描寫 / 抒情 / 論說 各 +16 中二)**. Same seven fields (`id, theme, level: "s2", sentence, keyPhrase, usage, scenario`); ids are new lower-case hyphen words (e.g. `morning-reading`, `airport-farewell`, `verify-info`), unique in the whole library.
- **Rules the 48 follow (keep them for any later s2 batch):** all self-written (no 名人名言 / 詩句 was used, so nothing needed a source check); 25–50 字 (actual 34–50, average 42; the old 150 average 33); more 書面語 and more abstract than 中一, natural, no pile of 成語; `keyPhrase` is the most learnable clause / phrase, occurs **exactly once** in its sentence, is not inside any other sentence, and no other item's `keyPhrase` is inside the new sentence; `sentence` / `keyPhrase` / `usage` / `scenario` are unique across all 198; `usage` starts with 「用來」 and names the use and the technique; `scenario` is one concrete writing situation (「想描寫…」「想表達…」「想論證「…」…」); no 「中三」 / 「中二」 in any field; no colloquial Cantonese; 「同」 only in ordinary compounds; no politics / religion, no real person or institution.
  - **描寫 (16)** — many senses and 動靜結合: 校園 (晨讀朗讀, 放學走廊, 運動會起跑), 街市與食肆 (清晨街市, 年宵花市, 茶餐廳), 車站與場所 (雨天巴士站, 候診室), 自然 (暴雨前, 雨後山林, 夏夜郊野, 山澗溪流, 池塘錦鯉), 人物神態與心理 (全神貫注, 聽到壞消息怔住, 孩子貼着櫥窗).
  - **抒情 (16)** — understated 感恩 / 成長 / 離別 / 遺憾 / 理想 / 親情友情 / 思鄉: 多年後明白師恩, 祖母的頂針, 成長後握緊傘柄, 機場欲言又止, 未寄出的道歉信, 點亮小燈的理想, 紀念冊, 異鄉月色, 獲獎的一刻, 歸家前的期待, 對拾紙箱老人的敬重, 珍惜平凡的下午, 原諒後如釋重負, 無人喝彩的練習, 搬離舊居, 送弟弟上學的祝福.
  - **論說 (16)** — 論點句 / 過渡句 / 結論句 on 閱讀, 網絡資訊與私隱, 誠信, 責任, 環保, 批判與獨立思考, 堅持, 時間管理, 合作, 理性消費, 勞動的尊嚴, 學習態度; transitions `action-transition` (然而…) and `concession-pressure` (誠然…但…), conclusion `learning-conclusion` (綜觀以上論述…).
- **ESSAY_SIMILAR_GROUPS:** not touched in the first 10e build (candidates were proposed in the report); written after the user's review approval — see 審核後修正 below.
- **Tests:** `content.test.js` 78 → 82 (the 150 / 50 tests became **198 / 66**, the every-level test uses `ESSAY_FILLED_LEVELS` = p5 / p6 / s1 / s2 and does not touch the shared `FILLED_LEVELS`; new: level counts 41 / 52 / 57 / 48 and exactly 16 中二 per theme (48 in all); every 中二 sentence is 25–50 字 and no field of any essay item says 「中三」 / 「中二」; field rules (usage starts with 「用來」, id shape, no colloquial wording, 「同」 only in 同學 / 同窗 / 同等 / 同時 / 如同 / 共同 / 相同 / 不同); for the 48 new items no other keyPhrase is inside their sentence and their keyPhrase is in no other sentence; the existing "keyPhrase occurs exactly once" and "no duplicate sentence / keyPhrase / scenario" tests cover all 198, and `essay-quiz.test.js` additionally checks unique `usage`).
  `level.test.js` 10 → 11: 作文金句 at 中二 = 48 items, not flagged, 16 per theme, other levels 41 / 52 / 57 and not flagged. **One existing level test had to change:** "a single s2 item makes 中二 show just that item" patched the first essay item to s2 and expected exactly 1, but essay now has real s2 items; it patches 詩詞 (still no 中二) instead, with the same assertions.
  `essay-quiz.test.js` (15, count unchanged; no existing assertion changed — only coverage widened, as in 階段 10d): the session-shape check and the level-pool check now include the **中二 pool (48 sentences)** next to p5 / p6 / s1, and the "every window of 4 consecutive sentences" check uses `ITEMS.length - 3` windows (195 × 10 sessions, was 147 × 10) so the new sentences are covered; the 5000-session full-library, theme-pool, 練習錯題, 情境是非 and fallback tests already run over all 198. Whole suite 13 files, **260 tests** (261 after the 審核後修正).
- **Verified (Playwright, test mode `?today=2026-10-12`, 820 and 390; only `chineseOps:test` written):** 作文金句 at 中二 — no 「中二內容陸續加入…」 note, 全部 theme = 48 rows, 描寫 / 抒情 / 論說 = 16 rows each (all 「<theme> · 中二」); a new sentence's detail page shows its sentence / usage / scenario; three full 15-question sessions (five kinds × 3, no kind twice in a row, 2 options for 情境是非, 3 for 主題, 4 otherwise, only s2 sentences met); 練習錯題 (20 stored ids, all s2) runs a 15-question session (its wrong options come from the whole library by design, so other levels appear there); switching to 小五 → 41 rows and a session with only p5 sentences; no horizontal overflow, text ≥ 13 px, taps ≥ 44 px, back buttons ≥ 96 × 48, console errors 0. Not verified on a real iPad / the real CDN.
- **審核後修正 (user review of the 48 sentences: 2 sentences changed + similar groups approved; nothing else touched):**
  1. `wet-market-dawn` — 「…魚檔水花四濺，菜販的吆喝聲中夾雜着濕潤的泥土味和鮮魚的腥氣撲面而來」 was illogical (a 吆喝聲 cannot 夾雜 smells). Sentence → 「清晨的街市人來人往，魚檔水花四濺，菜販的吆喝聲此起彼落，濕潤的泥土味和鮮魚的腥氣撲面而來。」; `keyPhrase` → 「濕潤的泥土味和鮮魚的腥氣撲面而來」 (id / usage / scenario unchanged; 45 字).
  2. `sports-day-start` — 「選手們急促而整齊的腳步聲」 was wrong (running steps are not 整齊). Sentence → 「起跑槍聲一響，跑道上塵土微揚，觀眾席的吶喊聲如潮水般湧來，選手們急促的腳步聲緊緊相隨。」 (`keyPhrase` 「觀眾席的吶喊聲如潮水般湧來」, id / usage / scenario unchanged; 43 字).
  After both edits: each `keyPhrase` occurs exactly once in its sentence, sentence / keyPhrase / usage / scenario are still unique across the 198, the new keyPhrase is inside no other sentence and no other keyPhrase is inside these two, lengths 25–50. No test or doc quoted the old sentences.
  3. **`ESSAY_SIMILAR_GROUPS` 36 → 57 groups, covering 132 of the 198 sentences (was 81 of 150).** Every id was checked by program before writing (all exist, 2+ members, no repeated id in a group, no repeated group). Existing groups were found **by content, not by number**:
     新句加入舊組 — teacher-hindsight → [grateful-teacher, teacher-white-hair] · airport-farewell → [school-farewell, transfer-school, farewell-sorrow] · award-moment → [finish-line-tears, first-bike] · perseverance-after-falling → [no-gain-without-effort, drop-wears-stone] · learning-conclusion, reading-lens → [knowledge-ladder, value-of-reading, never-stop-learning] ·
     time-deposit → [time-management, plan-ahead] · need-vs-want → [frugality-virtue, waste-food] · online-privacy → [power-of-words, online-responsibility] · responsibility-proof, eco-small-steps → [environmental-duty, public-property, sense-of-duty] · ordinary-afternoon → [time-flies, childhood-album, corridor-memory] · unseen-practice → the 堅持 group (gritting-teeth …, now 8 members) ·
     grown-stronger → [facing-setback, failure-letting-go] · grandma-thimble → [empty-rocking-chair, hometown-longing, distant-friendship] · old-yearbook → [old-wine-friendship, true-friendship, being-accepted] · before-thunderstorm, bus-stop-rain → [rain-pearls, storm-wind].
     **moonlight-homesick** → 「思念組 containing hometown-longing」 matched two groups (the 思念遠方的親人／家鄉 pair [missing-family, hometown-longing] and the 思念 group [empty-rocking-chair, hometown-longing, distant-friendship]); it was added to **both** (reported to the user).
     21 個新組 — [bustling-market, wet-market-dawn, flower-market-cny, cha-chaan-teng] · [playground-joy, dismissal-corridor] · [starting-line, sports-day-start] · [absorbed-painter, chess-elders] · [unsent-letter, apology-guilt] · [unsent-letter, unsaid-thanks] · [old-yearbook, class-reunion] · [cherish-present, ordinary-afternoon] · [forgiving-relief, friends-make-up] · [homecoming-anticipation, homebound-platform] ·
     [verify-info, ask-why] · [verify-info, independent-judgement] · [waiting-room, library-mood] · [dream-and-action, action-transition] · [trust-wall, integrity-foundation] · [phone-master, double-edged-tech] · [teamwork-building, cooperation-disagreement] · [perseverance-after-falling, courage-to-retry] · [last-lock, old-house-return] · [recycler-respect, dignity-of-labour] · [small-lamp-ideal, chasing-dreams].
     No other group was added. The existing group-validity test in `essay-quiz.test.js` (ids exist, 2+ members, no repeated group) covers the new groups automatically.
  4. **Tests:** `essay-quiz.test.js` 15 → 16: new test `the 48 中二 sentences' groups approved in the 階段 10e review are present` (every addition above, every new group, exactly 57 groups, 132 covered sentences). The 5000-session "one defensible answer" tests, the 195-window test and the safety-net fallback test pass unchanged on the enlarged groups. Whole suite 13 files, **261 tests**.

## 階段 10f — 成語學習新增中二（s2）成語 (Oct 2026) — 已審核並已合併 (reviewed by the user and MERGED into master at `91a2816`, Pages run #65 success; the 審核後修正 at the end of this section is applied)
Content-only change (`idiomContent.jsx`, `tests/content.test.js`, `tests/level.test.js`, `tests/idiom-quiz.test.js`, this file). `IdiomModule.jsx`, `idiomQuiz.jsx` and every other program file are untouched — list, detail (拼音方塊, 🔊 buttons, 難字讀音, 出處及故事), the five question kinds, 練習錯題 and 成語稱號 all work on the new items as they are.
成語學習 696 → **756: 小五 100 / 小六 333 / 中一 263 / 中二 60** (the request listed 小六 as 334, but 100 + 333 + 263 = 696 is the real count of the old library). Same fields as before (`id, idiom, pinyin, level: "s2", meaning, clue`, optional `origin`, optional `annotations`); ids are the toneless pinyin joined by hyphens (e.g. `tu-qiong-bi-xian`), all unique.
- **Rules the 60 follow (keep them for any later s2 batch):** not in the library of 696 (checked by program, including variant characters 卧/臥, 裡/裏, 羣/群, 洩/泄, 捲/卷, 佈/布); written exactly as the **教育部《成語典》 headword** — 捲土重來 (成語典 ID 636: 「卷」 is the 典源 form, the headword is 「捲」); four characters, no punctuation (填字題 splits `idiom` by character); `pinyin` = one tone-marked syllable per character (base tones, e.g. 一 = yī); `meaning` one 書面語 sentence, unique in the whole library (checked against all 756); `clue` unique, never contains the idiom or 3 consecutive characters of it nor every character of it;
  `origin` only where the story was found in the dictionary page summary, never contains the idiom or 3 consecutive characters, and where it retells a quotation it says 「大意是說」 (意譯) instead of quoting; no 「中三」 / 「中二」 in any field, no colloquial Cantonese, 「同」 only in ordinary compounds, no politics / religion.
- **Spread (60):** 歷史典故 11 (圖窮匕見 百步穿楊 捲土重來 項莊舞劍 狡兔三窟 馬革裹屍 前車之鑑 大義滅親 一敗塗地 老當益壯 脫穎而出) · 做人處事 15 (既往不咎 出爾反爾 患得患失 舉棋不定 剛愎自用 明哲保身 推心置腹 開誠布公 見異思遷 朝秦暮楚 左右逢源 知難而退 恃才傲物 自欺欺人 好為人師) · 學習修養 6 (融會貫通 觸類旁通 一知半解 不求甚解 獨具匠心 別出心裁) · 品德 2 (剛正不阿 忠心耿耿) ·
  形容人物 6 (風度翩翩 老態龍鍾 神采奕奕 氣宇軒昂 亭亭玉立 沉魚落雁) · 景物自然 9 (層巒疊嶂 崇山峻嶺 萬紫千紅 柳暗花明 驚濤駭浪 月明星稀 斗轉星移 白雲蒼狗 一望無際) · 社會現象 11 (熙熙攘攘 鱗次櫛比 欣欣向榮 蒸蒸日上 日薄西山 世態炎涼 層出不窮 趨之若鶩 人云亦云 後生可畏 水深火熱).
- **How the facts were checked — be honest about it:** `WebFetch` is not available in this sandbox and the dictionary sites cannot be opened directly. `WebSearch` with `allowed_domains` limited to `dict.idioms.moe.edu.tw` / `zdic.net` returns summaries of the real 《成語典》 / 漢典 pages (each summary names the entry's ID and quotes 釋義 / 典源), so **every row below is 「只有搜尋摘要」** — no page was read in full. Each idiom got its own search (71 idioms were searched, 60 kept, 11 held back — see below).
  Where 《成語典》 and 漢典 give a different 典源 book, the idiom was kept only if the meaning agrees, and then **no `origin` was written** or the story is told without naming the book (「典源說法不一」 in the table). A 把握 of 「中」 means a detail beyond the headword / meaning (a story detail, a Cantonese reading) rests on one summary and should be looked at first.
| id | 成語 | 核實依據 | origin | annotations | 把握 |
|---|---|---|---|---|---|
| `tu-qiong-bi-xian` | 圖窮匕見 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | 有（見 jin6；審核後刪去「匕」） | 中 |
| `bai-bu-chuan-yang` | 百步穿楊 | 只有搜尋摘要：成語典（正文）＋漢典（典源說法不一） | 有 | — | 高 |
| `juan-tu-chong-lai` | 捲土重來 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | — | 高 |
| `xiang-zhuang-wu-jian` | 項莊舞劍 | 只有搜尋摘要：成語典（修訂本參考資料）＋漢典 | 有 | — | 中 |
| `jiao-tu-san-ku` | 狡兔三窟 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | — | 高 |
| `ma-ge-guo-shi` | 馬革裹屍 | 只有搜尋摘要：成語典（正文）＋漢典（典源說法不一） | 有 | — | 高 |
| `qian-che-zhi-jian` | 前車之鑑 | 只有搜尋摘要：成語典（修訂本參考資料）＋漢典 | — | — | 高 |
| `da-yi-mie-qin` | 大義滅親 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | — | 高 |
| `yi-bai-tu-di` | 一敗塗地 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | — | 高 |
| `lao-dang-yi-zhuang` | 老當益壯 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | — | 高 |
| `tuo-ying-er-chu` | 脫穎而出 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | 有（穎 wing6） | 高 |
| `ji-wang-bu-jiu` | 既往不咎 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | — | 高 |
| `chu-er-fan-er` | 出爾反爾 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | — | 高 |
| `huan-de-huan-shi` | 患得患失 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | — | 高 |
| `ju-qi-bu-ding` | 舉棋不定 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | — | 高 |
| `gang-bi-zi-yong` | 剛愎自用 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | 有（愎 bik1） | 中 |
| `ming-zhe-bao-shen` | 明哲保身 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | — | 中 |
| `tui-xin-zhi-fu` | 推心置腹 | 只有搜尋摘要：成語典（正文）＋漢典（典源說法不一） | 有 | — | 高 |
| `kai-cheng-bu-gong` | 開誠布公 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | — | 高 |
| `jian-yi-si-qian` | 見異思遷 | 只有搜尋摘要：成語典（正文）＋漢典 | —（審核後刪去 origin） | — | 中 |
| `zhao-qin-mu-chu` | 朝秦暮楚 | 只有搜尋摘要：成語典（正文）＋漢典（典源說法不一） | — | — | 高 |
| `zuo-you-feng-yuan` | 左右逢源 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | — | 中 |
| `zhi-nan-er-tui` | 知難而退 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | — | 中 |
| `shi-cai-ao-wu` | 恃才傲物 | 只有搜尋摘要：成語典（正文）＋漢典（典源說法不一） | 有 | 有（恃 ci5） | 中 |
| `zi-qi-qi-ren` | 自欺欺人 | 只有搜尋摘要：成語典（正文）＋漢典（典源說法不一） | — | — | 高 |
| `hao-wei-ren-shi` | 好為人師 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | 有（好 hou3、為 wai4） | 中 |
| `rong-hui-guan-tong` | 融會貫通 | 只有搜尋摘要：成語典（正文）＋漢典（典源說法不一） | — | — | 高 |
| `chu-lei-pang-tong` | 觸類旁通 | 只有搜尋摘要：成語典（正文）＋漢典 | — | — | 高 |
| `yi-zhi-ban-jie` | 一知半解 | 只有搜尋摘要：成語典（正文）＋漢典（典源說法不一） | — | — | 高 |
| `bu-qiu-shen-jie` | 不求甚解 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | — | 高 |
| `du-ju-jiang-xin` | 獨具匠心 | 只有搜尋摘要：成語典（修訂本參考資料）＋漢典（典源說法不一） | — | — | 高 |
| `bie-chu-xin-cai` | 別出心裁 | 只有搜尋摘要：成語典（正文）＋漢典（典源說法不一） | — | — | 高 |
| `gang-zheng-bu-e` | 剛正不阿 | 只有搜尋摘要：成語典（修訂本參考資料）＋漢典（典源說法不一） | — | — | 高 |
| `zhong-xin-geng-geng` | 忠心耿耿 | 只有搜尋摘要：成語典（正文）＋漢典（典源說法不一） | — | — | 高 |
| `feng-du-pian-pian` | 風度翩翩 | 只有搜尋摘要：成語典（修訂本參考資料）＋漢典 | — | — | 高 |
| `lao-tai-long-zhong` | 老態龍鍾 | 只有搜尋摘要：成語典（修訂本參考資料）＋漢典 | — | — | 高 |
| `shen-cai-yi-yi` | 神采奕奕 | 只有搜尋摘要：成語典（修訂本參考資料）＋漢典 | — | — | 高 |
| `qi-yu-xuan-ang` | 氣宇軒昂 | 只有搜尋摘要：成語典（正文）＋漢典 | — | — | 高 |
| `ting-ting-yu-li` | 亭亭玉立 | 只有搜尋摘要：成語典（正文）＋漢典 | — | — | 高 |
| `chen-yu-luo-yan` | 沉魚落雁 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | — | 中 |
| `ceng-luan-die-zhang` | 層巒疊嶂 | 只有搜尋摘要：成語典（修訂本參考資料）＋漢典 | — | — | 高 |
| `chong-shan-jun-ling` | 崇山峻嶺 | 只有搜尋摘要：成語典（修訂本參考資料）＋漢典 | — | — | 高 |
| `wan-zi-qian-hong` | 萬紫千紅 | 只有搜尋摘要：成語典（正文）＋漢典（典源說法不一） | — | — | 高 |
| `liu-an-hua-ming` | 柳暗花明 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | — | 高 |
| `jing-tao-hai-lang` | 驚濤駭浪 | 只有搜尋摘要：成語典（正文）＋漢典 | — | — | 高 |
| `yue-ming-xing-xi` | 月明星稀 | 只有搜尋摘要：成語典（修訂本參考資料）＋漢典 | 有 | — | 中 |
| `dou-zhuan-xing-yi` | 斗轉星移 | 只有搜尋摘要：成語典（修訂本參考資料）＋漢典 | — | — | 高 |
| `bai-yun-cang-gou` | 白雲蒼狗 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | — | 中 |
| `yi-wang-wu-ji` | 一望無際 | 只有搜尋摘要：成語典（修訂本參考資料）＋漢典 | — | — | 高 |
| `xi-xi-rang-rang` | 熙熙攘攘 | 只有搜尋摘要：成語典（修訂本參考資料）＋漢典（典源說法不一） | — | — | 高 |
| `lin-ci-zhi-bi` | 鱗次櫛比 | 只有搜尋摘要：成語典（修訂本參考資料）＋漢典 | — | 有（櫛 zit3） | 高 |
| `xin-xin-xiang-rong` | 欣欣向榮 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | — | 中 |
| `zheng-zheng-ri-shang` | 蒸蒸日上 | 只有搜尋摘要：成語典（正文）＋漢典 | — | — | 高 |
| `ri-bo-xi-shan` | 日薄西山 | 只有搜尋摘要：成語典（正文）＋漢典（典源說法不一） | 有 | — | 中 |
| `shi-tai-yan-liang` | 世態炎涼 | 只有搜尋摘要：成語典（正文）＋漢典 | — | — | 高 |
| `ceng-chu-bu-qiong` | 層出不窮 | 只有搜尋摘要：成語典（正文）＋漢典（典源說法不一） | — | — | 高 |
| `qu-zhi-ruo-wu` | 趨之若鶩 | 只有搜尋摘要：成語典（修訂本參考資料）＋漢典 | — | 有（鶩 mou6） | 高 |
| `ren-yun-yi-yun` | 人云亦云 | 只有搜尋摘要：成語典（正文）＋漢典（典源說法不一） | — | — | 高 |
| `hou-sheng-ke-wei` | 後生可畏 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | — | 高 |
| `shui-shen-huo-re` | 水深火熱 | 只有搜尋摘要：成語典（正文）＋漢典 | 有 | — | 中 |
- **Cantonese readings (`annotations`, 9 terms in 7 idioms when first built; 8 after the review — 匕 was removed — only these were looked up on jyut.net / words.hk / 漢典 via summaries; the test `IDIOM_10F_JYUTPING_CHECKED` fails if another is added):** 見 jin6 (圖窮匕見; 見 = 「同現」, 《常用字廣州話讀音表》; ~~匕 bei3~~ removed at the review: sources disagree bei2 / bei3 / bei6) · 穎 wing6 (脫穎而出) · 愎 bik1 (剛愎自用; 《常用字廣州話讀音表》 suggests bik1, bik6 is marked 誤讀 / 俗讀 in 《粵語同音字典》 — the summary was not fully explicit, 把握 中) · 恃 ci5 (恃才傲物) · 好 hou3 and 為 wai4 (好為人師; 《常用字廣州話讀音表》) · 櫛 zit3 (鱗次櫛比) · 鶩 mou6 (趨之若鶩).
  **Looked up but NOT written because no source confirmed it:** 薄 (日薄西山), 阿 (剛正不阿), 熙 / 攘 (熙熙攘攘), 駭 (驚濤駭浪 — words.hk says haai5 but the jyut.net main reading could not be read from the summary, so left out). Other possibly tricky characters (龍鍾, 裹, 咎, 奕, 窟, 嶂 …) were not looked up and carry no annotation.
- **Considered but NOT added (listed for the user):** 作壁上觀 (成語典 headword is 從壁上觀; 作壁上觀 is only a 修訂本 entry) · 淡泊明志 (成語典 headword is 澹泊明志) · 義正詞嚴 (成語典 headword is 義正辭嚴; 詞 is a 「猶」 entry) · 姹紫嫣紅 (成語典 headword is 奼紫嫣紅) · 韜光養晦 (典源 differs between 成語典 and 漢典, and modern political usage) · 落英繽紛 (no 成語典 page was found, only 漢典) ·
  烏合之眾 (典源 differs completely: 《管子》逸文 vs 《後漢書》; kept in reserve) · 沐猴而冠 (two senses and the speaker differs between 《史記》 and 《漢書》) · 眾口難調 (only a 修訂本 entry, meaning two-fold) · 民不聊生, 顛沛流離 (verified, held back for category balance). 
- **IDIOM_SYNONYM_GROUPS:** not touched in the first 10f build (proposals only); written after the user's review approval — see 審核後修正 below. Before that the automatic guard `IdiomQuiz.meaningsSimilar` is the only protection for the new idioms; the full quiz test (5000 sessions + 800 per level incl. the 60 中二 + 練習錯題 sets) found 0 violations with it. The 8 pairs the guard flags between a new and an old idiom: 一敗塗地–不可收拾 · 恃才傲物–目空一切 · 自欺欺人–掩耳盜鈴 · 氣宇軒昂–儀表堂堂 · 沉魚落雁–國色天香 / 傾城傾國 / 花容月貌 · 萬紫千紅–春暖花開; no pair among the 60 new ones.
- **故事猜成語 usable count:** 267 of the 302 idioms with an `origin` when first built (after the review: 266 of 301, s2 31); was 235 of 270. All new origins are usable (none names its idiom or 3 consecutive characters). The 35 older unusable ones are unchanged.
- **成語稱號:** unchanged and not affected — progress is still `floor(practiceStats.attempts / 8)` (`IdiomQuiz.STAGE_SIZE`); no stored field, no backup change (`BACKUP_VERSION` stays 2; ids of the new idioms only ever appear in `moduleProgress.idiom.mistakes`, which already accepts any string id).
- **Tests (first build: whole suite 13 files, 268 tests = 261 + 7; after the review 270):** `content.test.js` 82 → 88 — the count test is now 756 (unique ids / idioms incl. variants), the origin count test expects 302, and 6 new tests: levels 100 / 333 / 263 / 60 and the s2 list is exactly the agreed 60; all s2 four characters without punctuation, one pinyin syllable per character, the 成語典 headword rule (捲土重來 present, 卷土重來 absent, the 8 rejected idioms absent); every `meaning` unique in the whole library and one sentence, every `clue` unique; clue / origin never contain the idiom or 3 consecutive characters; 32 origins / 7 annotations and every Cantonese reading is in the checked list; no 「中三」 / 「中二」 in any idiom field of the library, no colloquial wording, 「同」 only in ordinary compounds.
  `level.test.js` 11 → 12: 成語學習 at 中二 = 60 items, not flagged, other levels 100 / 333 / 263 and not flagged. `idiom-quiz.test.js` (15, count unchanged; no assertion changed — only coverage widened): `LEVELS` gains `"s2"` (the session-shape test now also runs on the 60-idiom 中二 pool) and the level-pool test runs `p5 / p6 / s1 / s2` (800 sessions each, 0 violations).
- **Verified (Playwright, test mode `?today=2026-10-12`, 820 and 390; only `chineseOps:test` written, `chineseOps:v1` never):** 成語學習 at 中二 — no 「中二內容陸續加入…」 note, 60 rows each labelled 「中二」; all 60 detail pages opened (pinyin tiles show every syllable above its character — 4 tiles aligned on 8 pages checked geometrically at both widths —, 普通話 / 粵語 buttons, 意思, 出處及故事 and 難字讀音 only where the data has them, 「中二」 label, no horizontal overflow); the audit (text ≥ 13 px, taps ≥ 44 px, back buttons ≥ 96 × 48) on the list, 8 representative detail pages, a question and a result page: ok at both widths;
  three full 15-question sessions (five kinds × 3, no kind twice in a row, 2 options for 是非判斷, 4 otherwise, only 中二 idioms met), 練習錯題 (26 stored ids, all s2) runs a 15-question session (its wrong options come from the whole library by design); switching to 小五 → 100 rows and a session with only 小五 idioms; console errors 0. Not verified on a real iPad / the real CDN / the real Cantonese TTS voices.
- **審核後修正 (user review of the 60 idioms: 3 data changes + synonym groups approved; nothing else touched — the other 57 idioms are unchanged):**
  1. `tu-qiong-bi-xian` 圖窮匕見 — the 「匕」 annotation was deleted, only 「見」 (`jin6`, 同「現」, 不讀「看見」的 gin3) remains. Reason: the Cantonese reading of 匕 differs between sources (bei2 / bei3 / bei6), and an uncertain reading is not written; 「見」 jin6 agrees in every source. pinyin / meaning / clue / origin unchanged. `IDIOM_10F_JYUTPING_CHECKED` no longer lists 匕, so it cannot come back unnoticed.
  2. `jian-yi-si-qian` 見異思遷 — the whole `origin` was deleted (it is now a light entry without a story). Reason: 《成語典》 gives the 典源 of this word as the late-Qing novel 《文明小史》 (第一四回), not 《管子．小匡》; the two sources disagree, so no origin is written. meaning / clue / pinyin unchanged. A test checks that no origin in the library cites 《管子．小匡》.
  3. `liu-an-hua-ming` 柳暗花明 — in the `origin`, 「遊覽山西村時寫下詩句」 → 「遊覽山西村（村名，不是山西省）時寫下詩句」, so a pupil does not think of 山西省. Rest of the origin, meaning, clue, pinyin unchanged; the origin still contains no 3 consecutive characters of the idiom (tested).
  **Counts after the review (all computed by program, not by hand):** library 756 idioms (ids and idiom texts still unique), s2 60; idioms with an `origin`: 301 in all (270 + 31) — s2 31 (was 32); s2 idioms with `annotations` still 7, annotation items 8 (was 9); 故事猜成語 usable 266 of 301 (p5 23 / p6 148 / s1 64 / s2 31; was 267 of 302).
  4. **`IDIOM_SYNONYM_GROUPS` 83 → 102 groups, covering 306 idioms (was 249).** Every idiom was checked against the library by program before writing. The 8 additions were found **by content, not by number** (each reference set matched exactly one old group): 沉魚落雁 → [國色天香, 傾城傾國, 花容月貌] · 斗轉星移 → [光陰似箭, 日月如梭, 光陰荏苒] · 恃才傲物 → [目空一切, 孤高自許, 孤芳自賞, 自高自大] · 剛愎自用 → [至死不悟, 冥頑不靈, 頑固不化, 執迷不悟, 固執己見] · 出爾反爾 → [食言而肥, 背信棄義, 口惠而實不至] ·
     見異思遷 and 朝秦暮楚 → [朝三暮四, 三心二意] · 熙熙攘攘 → [摩肩接踵, 門庭若市, 車水馬龍, 絡繹不絕] · 左右逢源 → [遊刃有餘, 駕輕就熟, 得心應手].
     **19 new groups:** [圖窮匕見, 水落石出, 東窗事發] · [脫穎而出, 出人頭地, 鶴立雞群] · [一敗塗地, 不可收拾] · [舉棋不定, 優柔寡斷, 當斷不斷] · [推心置腹, 開誠布公] · [知難而退, 裹足不前] · [自欺欺人, 掩耳盜鈴] · [融會貫通, 觸類旁通, 舉一反三] · [不求甚解, 一知半解, 囫圇吞棗] · [獨具匠心, 別出心裁, 標新立異, 獨樹一幟] · [風度翩翩, 氣宇軒昂, 儀表堂堂, 一表人才] · [層巒疊嶂, 崇山峻嶺] ·
     [萬紫千紅, 花團錦簇, 春暖花開] · [白雲蒼狗, 滄海桑田] · [層出不窮, 源源不絕] · [欣欣向榮, 蒸蒸日上] · [人云亦云, 鸚鵡學舌, 隨波逐流] · [後生可畏, 後來居上, 青出於藍] · [水深火熱, 生靈塗炭].
     **Deliberately NOT grouped (the user's decision): [大義滅親, 大公無私]** (the meanings differ; when unsure, no group) — a test checks that the two are in no common group. No other group was added; the borderline pairs listed in the report (馬革裹屍 / 視死如歸 …) stay ungrouped.
  5. **Tests (whole suite 13 files, 270 tests = 268 + 2):** `content.test.js` 88 → 89 — the origin count test expects 301; `32 origins` → 31 and annotation items = 8 in the 10f test; new test `idiom 10f review fixes` (圖窮匕見 has only the 「見」 annotation and none mentions 匕; 見異思遷 has no `origin` key and no origin in the library cites 《管子．小匡》; 柳暗花明's origin says 「村名，不是山西省」 and leaks no 3 consecutive characters). `idiom-quiz.test.js` 15 → 16 — new test: all 8 additions and 19 new groups are present (exact), every idiom in them exists, exactly 102 groups / 306 covered idioms, and 大義滅親 / 大公無私 share no group; the 5000-session "one defensible answer" test, the per-level (incl. 中二) and 練習錯題 tests pass unchanged on the enlarged groups.

## 階段 10g — 詩詞學習新增中二（s2）詩詞：第一批 7 首 (Nov 2026) — **第一批已審核並已合併** (reviewed by the user against the 教育局 Booklet and MERGED into master at `fff945c`, Pages run #67; **天淨沙末句標點已確認：句號**（Booklet 為句號，KS3_19 為歎號；Charles 確認以 Booklet 第 92 頁為準，現為句號，app 不用改) — 第二批 3 首（木蘭詩、兵車行、滿江紅）**已審核並已合併，階段 10g 完成**，見下一節「階段 10g 第二批」
Changes: `poetryContent.jsx`, `tests/content.test.js`, `tests/level.test.js`, `tests/poetry-quiz.test.js`, this file, plus three small program changes approved at the review (`poetryQuiz.jsx`, `PoetryModule.jsx`, see below). Nothing else was touched.
詩詞 74 → **81: 小五 11 / 小六 30 / 中一 33 / 中二 7** (after the second batch: 84, 中二 10). All are from the 教育局「第三學習階段推薦篇章」 list; the full plan is 10 poems in two batches. **Batch 1 (7):** 行行重行行（古詩十九首）· 迢迢牽牛星（古詩十九首）· 送杜少府之任蜀州 · 燕詩 · 慈烏夜啼 · 虞美人（春花秋月何時了）· 天淨沙．秋思. **Batch 2 (built — see "階段 10g 第二批"):** 木蘭詩 · 兵車行 · 滿江紅（怒髮衝冠）. 水調歌頭 already exists as an excerpt and is not added again.
- **Fields / format:** same as the other poems (`id` toneless pinyin with hyphens, `type: "poem"`, `title`, `author`, `dynasty`, `level: "s2"`, `form`, `lines`, `pinyin` parallel to `lines`, `explanation`, `annotations`, `translation`, `background`, `meaningQuiz`; `ciTune` for 詞; `formNote` for 天淨沙, which no screen shows). One line = one 句讀 clause for 古詩 / 律詩 / 曲, each ending with 「，」「。」「？」「！」「：」; the 詞 uses one line per 兩句 like the older 詞 entries. Pinyin: Hanyu Pinyin with tone marks, built with pypinyin and every polyphone fixed by hand; **each pinyin line ends with the same punctuation mark as its line (a test enforces it)**.
- **Per poem (id · author · dynasty · form · lines):** `xing-xing-chong-xing-xing` 佚名 漢 五言古詩 16 · `tiao-tiao-qian-niu-xing` 佚名 漢 五言古詩 10 · `song-du-shaofu-zhi-ren-shuzhou` 王勃 唐 五言律詩 8 · `yan-shi` 白居易 唐 五言古詩 30 · `ci-wu-ye-ti` 白居易 唐 五言古詩 18 · `yu-mei-ren-chun-hua-qiu-yue` 李煜 **五代** 詞 (4 lines) · `tian-jing-sha-qiu-si` 馬致遠 元 **曲** 5.
  Annotations 4–6 per poem, only hard words, meaning as in that poem; **no two meanings of one poem share a two-character word** (the 字詞註釋 question; a test enforces it, with one approved exception, see below); **no `jyutping` at all** (nothing was verified on jyut.net; a test fails if one is added without review).
- **VERIFICATION LEVEL (state it plainly):** the sandbox cannot open `www.edb.gov.hk`, wikisource, ctext or gushiwen, and `WebSearch` declines to reproduce poem text, so the first build (commit `30662af`) was written from the common printed (通行) wording. **The user then compared all 7 poems with the 教育局 Booklet (KS3_uploadver2) and with three PDFs (KS3_13, ks3_11b_text, KS3_19) and told me what to change; every 原文 / punctuation / pinyin / annotation change below is the user's instruction, not something I could check.** Rule for this module: **用字及標點全部跟教育局印刷版**; anything not certain is not changed and is listed.
- **審核後修正 round 1 (commit `64992b5`, from the three PDFs):** 虞美人 「雕欄玉砌」 → 「雕闌玉砌」 (annotation term too) and punctuation 「往事知多少！」「月明中！」「向東流！」 · 慈烏夜啼 「沾襟」 → 「霑襟」 and punctuation 「百鳥豈無母？」「爾獨哀怨深。」「其心不如禽！」 · 天淨沙 last line 「！」 (see round 2).
- **審核後修正 round 2 (user review against the Booklet, all applied):**
  1. **原文 / 標點:** 行行重行行 last line 「努力加餐飯。」 → 「努力加餐飯！」 · 迢迢牽牛星 line 8 「相去復幾許？」 → 「相去復幾許。」 · 燕詩 「觜爪雖欲弊」 → 「嘴爪雖欲敝」 (pinyin zuǐ zhǎo suī yù bì unchanged), 「一朝羽翼成」 → 「一旦羽翼成」 (yī dàn yǔ yì chéng), 「爾當返自思：」 → 「爾當反自思：」 (fǎn unchanged), 「今日爾應知。」 → 「今日爾應知！」; annotation 「觜」 → 「敝」 = 「毀壞，指殘損。」 · 送杜少府之任蜀州, 慈烏夜啼, 虞美人: the Booklet text equals ours (送杜 unchanged; 慈烏 / 虞美人 punctuation already matched).
  2. **天淨沙．秋思 last line — 已確認：句號（Charles 確認與教育局 Booklet 第 92 頁一致）:** KS3_19 prints 「斷腸人在天涯！」 but Booklet p. 91 prints 「斷腸人在天涯。」; neither could be settled, so the line is back to **「斷腸人在天涯。」 (pinyin ends 。)**. **天淨沙末句標點已確認：句號** — confirmed by Charles after the merge (agrees with the Booklet; KS3_19 prints 「！」 but is not followed); no change to the app; the test pins 「。」.
  3. **慈烏夜啼 拼音:** 「使爾悲不任」 的 「任」 is read as the level tone for rhyme (教育局) → pinyin `rén` (was `rèn`); annotation 「不任」 → 「承受不了。因叶韻讀平聲。」 (no jyutping).
  4. **註釋對齊教育局 (only these five):** 迢迢牽牛星 「章」 → 「布的經緯紋理。『終日不成章』指整天織布，卻織不出整幅的布來。」 (and 譯文 「整天也織不成花紋」 → 「整天也織不出整幅的布」) · 送杜少府 「城闕」 → 「宮門前的望樓，這裏借指長安。」 · 「五津」 → 「長江流經蜀中，其中一段有五個渡口，這裏借代蜀中。」 · 燕詩 「孜孜」 → 「雛鳥鳴叫之聲。」 · 「椽」 → 「架在屋梁橫木上，用來承接木條及屋頂的木材。」
     **Side changes needed to keep the "no shared two-character word" rule (my own wording, not the user's):** 迢迢 「札札」 → 「機杼運作時發出的聲音。」 (was 「織布機發出的聲音。」, shared 「織布」 with the new 「章」) · 送杜 「三秦」 → 「指關中地區。」 (was 「長安所在的關中地區。」, shared 「長安」 with the new 「城闕」) · 燕詩 「啁啾」 → 「形容鳥雀細碎的啼叫聲。」 (was 「…鳴叫聲」, shared 「鳴叫」 with the new 「孜孜」). **One approved exception:** the dictated 「城闕」 and 「五津」 both contain 「這裏借…」, so the test allows exactly the words 「這裏」 / 「裏借」 shared by those two terms and nothing else; the quiz generator already never offers a meaning that shares a word with the right one, so the question stays unambiguous.
     translation / explanation / 註釋 were read together: nothing else contradicted (燕詩 譯文 「嘴和爪快要磨損了」 matches 「敝」; 送杜 譯文 「長安城」 matches 「城闕」; 迢迢 explanation / meaningQuiz never mentioned 花紋).
  5. **background:** all 「某字又作某字，此處採用／依……寫法」 sentences were deleted from all 7 (a test forbids 又作 / 又有版本 / 一作 / 此處採用 / 此處依 / 寫法 in the 7 backgrounds); only confirmed facts stay. 燕詩 background is now exactly: 「此詩原題《燕詩示劉叟》，白居易作。教育局篇章附有序文，大意是：有位老人的愛子背着他離家出走，他十分悲傷思念；而他年少時也曾這樣，所以詩人作《燕詩》來勸喻。」 (the 序 does not say 劉; 「劉叟」 appears only in the original title — a test counts it once in the whole poem record). The older (non-10g) poems' 「又作…」 sentences were not touched.
- **Approved program changes (each with tests in `poetry-quiz.test.js`):**
  - **佚名:** a poem whose `author` is 「佚名」 is never asked an 作者題 or a 朝代題 (`eligibleFor` in `poetryQuiz.jsx`; the generic repair of `planKinds` swaps / changes the kind), and 「佚名」 is never a wrong option of any 作者題 (`buildAuthorQuestion`). So 行行重行行 / 迢迢牽牛星 (and 木蘭詩 later) still get the other five kinds. Before the change, 3000 seeded sessions had 165 of 6405 作者題 with 佚名 as the answer and 458 with 佚名 as a wrong option.
  - **`DYNASTY_BORDERS`:** now `{ 陶淵明: ["宋"], 李煜: ["宋", "唐"], 文天祥: ["元"] }` (same structure, author → dynasties never offered as a wrong option). 李煜 is 五代 (南唐後主, died in 宋 after the surrender; 「南唐」 also carries the word 唐); before the change 28 of 80 sampled 李煜 朝代題 offered 宋, and 20 of 68 文天祥 朝代題 offered 元.
  - **體裁標籤:** `FORM_PILL_TONES` in `PoetryModule.jsx` gained 「曲」 (`#DDEBEA` / `#1F4A47`, contrast 8.1 : 1) and 「樂府」 (matches 「樂府民歌」, `#E9E1F0` / `#4A2F63`, 8.8 : 1). Display only — `poetryQuiz.jsx` never reads `form` (a test checks it). 天淨沙 now shows the pill 「曲」; 木蘭詩 will show 「樂府民歌」.
- **Tests (whole suite 13 files, 285 tests):** `content.test.js` 89 → 97 (81 poems, level counts computed, unique ids / titles, the 7 approved s2 ids with title / author / dynasty / form; lines / pinyin equal length and one syllable per character; annotations 3–6, terms in the lines, no shared two-character word, no jyutping; no 「中三」 anywhere, 書面語 scan; the exact `lines` of the 教育局-compared poems; the round-2 test pins every change above, incl. pinyin punctuation parity for all 7 and the 「劉叟」 count); `level.test.js` 12 → 13 (詩詞 中二 = 7, others 11 / 30 / 33 and not flagged; the "single s2 item" test patches 標點符號, which still has no 中二); `poetry-quiz.test.js` 15 → 21 (`LEVELS` and the level-pool test include `s2`, a 練習錯題-on-中二 test, 佚名 in 5000 full-library sessions, 佚名-only pools and a 佚名-only synthetic library, the 朝代 borders (1500 sessions per author + 5000 full sessions), the form labels; no existing assertion was changed). **Mutation-checked** (each made the file fail, then reverted): the old `poetryQuiz.jsx` (佚名), the old `PoetryModule.jsx` (曲 has no tone), `李煜: []`.
- **戰爭詩詞分頁:** `scopeItems` (10 poems) was not touched. Suggestion only, to decide with batch 2: 兵車行, 木蘭詩, 滿江紅 fit the theme.
- **待核對 / 不肯定 (listed, nothing changed):** 天淨沙 last-line punctuation (已確認：句號, above) · the 教育局 note on 涯 in KS3_19 (粵語按古音讀作 ngaa4, 叶韻) was NOT added as jyutping · 送杜少府 / 慈烏夜啼 / 虞美人 were compared by the user and are unchanged by round 2 · every other reading and 譯文 is my wording, not the 教育局's.
- **Verified (Playwright, test mode `?today=2026-10-12`, 820 and 390, only `chineseOps:test` written):** 詩詞學習 at 中二 — no fallback note, 7 rows; every detail page: form pill shown (五言古詩 / 五言律詩 / 詞．虞美人 / **曲**), 拼音開關 shows every pinyin line, 詞語註釋, 譯文, 背景, 🔊 普通話 / 粵語 buttons, 「中二」 label, no overflow, text ≥ 13 px, taps ≥ 44 px; four 15-question sessions (each of the seven kinds at least twice, never twice in a row, only 中二 poems asked, no 佚名 in any 作者題 / 朝代題, no 李煜 朝代題 with 宋 / 唐) and a 練習錯題 session; switching to 小五 shows 11 小五 poems and no 中二 title; console errors 0. Not verified on a real iPad / the real CDN / the real TTS voices.

## 階段 10g 第二批 — 詩詞學習新增中二（s2）詩詞：木蘭詩、兵車行、滿江紅 (Nov 2026) — **第二批已審核並已合併，階段 10g 完成**（reviewed by the user against the 教育局 Booklet and MERGED into master at `414f185` by fast-forward, Pages run #69 success; the 審核後修正 below is applied）；**原待核對兩項均已確認：天淨沙末句標點 — 已確認：句號；兵車行「歸來頭白還戍邊」的「還」拼音 — 已確認：維持 hái（教育局冇注音，Charles 同意）**
Changes of the first build (`ad29c91`): `poetryContent.jsx`, `tests/content.test.js`, `tests/level.test.js`, `tests/poetry-quiz.test.js`, this file — no program file. **The 審核後修正 (below) additionally touched `src/poetryQuiz.jsx` (three approved changes only) and `src/content/historyContent.jsx` (`HISTORY_WAR_POEM_IDS`, the 戰爭詩詞 tab list).** Developed on `claude/elegant-volta-ihb51l`, merged into master (fast-forward).
詩詞 81 → **84: 小五 11 / 小六 30 / 中一 33 / 中二 10** (the planned 10 中二 poems are now complete). The three poems:
| id | title | author | dynasty | form | lines |
|---|---|---|---|---|---|
| `mu-lan-shi` | 木蘭詩 | 佚名 | 南北朝 | 樂府民歌 | 62 |
| `bing-che-xing` | 兵車行 | 杜甫 | 唐 | 七言古詩 (`formNote` 新題樂府, shown by no screen) | 35 |
| `man-jiang-hong-nu-fa-chong-guan` | 滿江紅（怒髮衝冠） | 岳飛 | 宋 | 詞 (`ciTune` 滿江紅) | 8 |
- **原文 rule:** the `lines` were copied by the user, page by page, from the 教育局 Booklet (KS3_uploadver2); they are reproduced character for character and a test (`階段 10g 第二批: … lines equal the 教育局 Booklet text exactly`) re-derives the split from the pasted paragraphs. Nothing was changed from memory or from the 通行本; 教育局's variants (流水鳴濺濺／聲濺濺, 胡騎聲啾啾／鳴啾啾) are not written and no background mentions a variant.
  - **木蘭詩 = 62 lines, not 64:** one line per 句讀 clause (16 + 12 + 6 + 8 + 16 + 4 = 62); the request said 「共 64 行」, a count by punctuation gives 62 and no line was invented. 「 sits on the line it opens (lines 7, 40, 57) and 」 on the line it closes (lines 16, 42, 58); the line 「不聞爺娘喚女聲，」 occurs twice (lines 23 and 27) on purpose.
  - **兵車行 = 35 lines:** the 17 printed lines split by punctuation (the first into 「車轔轔，」「馬蕭蕭，」「行人弓箭各在腰。」 = 3, the other 16 into 2 each); 「君不聞漢家山東二百州，」 is one line. **滿江紅 = 8 lines**, one 韻句 per line, all 、 kept.
- **Pinyin:** built with pypinyin, every polyphone fixed by hand and pinned by a test. Quotes are written in the pinyin too (「 before the first syllable, 」 after the closing mark), so **each pinyin line ends with the same character as its line, 」 included**. The three tests that used to allow only 「，。？！：；」 now also allow 「、」「」」 (character set of `lines` and `pinyin`, the "ends with punctuation" test accepts a closing 」 after the mark, `PO_PUNC`) — the only relaxation.
  **拼音不肯定 / 待核對:** **兵車行「點行」的「行」 written `háng`** (教育局 lists two readings, háng 「行陣」 and xíng 「行軍」; the first was used as instructed — **待核對**) · 木蘭詩 `胡騎` → `jì` (the noun 「騎兵」; pypinyin gives qí; not on the user's list) · `軍帖` → `tiě` (「文書」; pypinyin gives tiē; the user's list has 「帖 tiē」 only for 「對鏡帖花黃」) · `裳` → `cháng` (「舊時裳」, rhyme) · `天子` / `妻子` / `臣子` written `zǐ` (not neutral) · `送兒還故鄉` → `huán` · **`歸來頭白還戍邊` → `hái` after the review (見審核後修正; 已確認：維持 hái)** · `仰天長嘯` / `駕長車` → `cháng` · `少年` → `shào` · `埋沒` → `mái mò` · `白了` → `bái le`. Everything else is on the user's list or has one reading.
- **Annotations (教育局 wording, 6 per poem, no jyutping, no two meanings of a poem share a two-character word; the approved 城闕 / 五津 exception is NOT extended):** 木蘭詩 唧唧 · 可汗 · 軍書 · 戎機 · 策勳 · 撲朔 — 兵車行 點行 · 營田 · 武皇 · 無東西 · 縣官 · 青海頭 — 滿江紅 瀟瀟 · 長嘯 · 三十功名塵與土 · 靖康 · 賀蘭山 · 餐. Not chosen (at most 6 per poem; 里正 and 防河 would also have named themselves in their own meaning, and 天闕 / 賀蘭山 clash on 「這裏借…」): 木蘭詩 韉 關山度若飛 朔 金柝 十二轉 彊 郭 扶將 霍霍 帖 迷離 傍地走 當戶織；兵車行 行人 干 防河 里正 山東 秦兵 關西卒 啾啾；滿江紅 雨歇 恥 山缺 胡虜 朝 天闕 (天闕 and 賀蘭山 both say 「這裏借…」).
- **背景:** only the 教育局 facts supplied by the user. 木蘭詩 (作者不詳, 北朝民歌, 《樂府詩集》 / 《梁鼓角橫吹曲》); 兵車行 (新題樂府, 「感於哀樂，緣事而發」, 「即事名篇」, 杜甫 712–770); 滿江紅 (岳飛 1103–1142, 岳家軍, 朱仙鎮, 金字牌, 莫須有, 《岳武穆集》) — **nothing about the authenticity or the year of writing of 滿江紅**. 譯文 / explanation / meaningQuiz are my own wording (書面語, no 「同」 outside compounds — 「戰友」 instead of 「同伴」, 「一起出征」 instead of 「同行」) and are for the user to review poem by poem.
- **Quiz check (no program change; measured on 6000 sessions of the full and the 中二 pool with the real generator):**
  1. **Answers stay unique** on the repeated lines: next-line and line-title never take the repeated 「不聞爺娘喚女聲，」 as a stem (the generator already skips lines that occur twice in a work / in the library), and the wrong options of fill / next-line are never lines of the same poem. New test `階段 10g 第二批 木蘭詩 …` (3600 sessions over 木蘭詩 alone / the 3 new poems / the 中二 pool) found no violation and no 作者題 / 朝代題 for 木蘭詩.
  2. **Findings (the three were approved for fixing in the review — see 審核後修正 below for what was changed and the before / after numbers):**
     a. **填空 can blank the repeated line** (25 of 1015 木蘭詩 填空 questions): the answer is still unique, but the identical line stays visible in the poem, so it hints the answer. Recommendation: `buildFillBlankQuestion` should skip lines that occur more than once in the poem, as `nextLineStems` already does.
     b. **Quote-mark giveaway:** in 89 of 89 填空 and 125 of 125 下一句 questions where the right line carries 「 or 」, the right line is the only option with that mark (the `endMark` penalty in `wrongLines` does not know 「」, and no other poem has them). Also 219 of 12718 填空 / 下一句 questions of other poems offer a 木蘭詩 line with 「 or 」 as a wrong option, which is obviously wrong. Recommendation: treat 「 at the start and 」 at the end as part of the "looks the same" score of `wrongLines` (and prefer candidates without quote marks when the right line has none).
     c. **New dynasty 「南北朝」:** it is now a dynasty of the library, so 「南北朝」 can be a wrong option of a 朝代題 (4449 of 12824 questions) — for 陶淵明 (晉; his life ran into 劉宋, a 南朝) 88 questions offered it, which is arguably a second defensible answer. Recommendation: `DYNASTY_BORDERS` 陶淵明 → `["宋", "南北朝"]`. (木蘭詩 itself is never asked a 朝代題 because its author is 佚名.)
- **戰爭詩詞分頁:** not changed in the first build; the user then decided 兵車行 and 滿江紅 join and 木蘭詩 does not — see 審核後修正.
- **Tests (whole suite 13 files, 289 tests):** `content.test.js` 97 → 100 (84 poems, level counts 11 / 30 / 33 / 10, the approved 10 s2 ids; exact lines of the three poems; pinyin per line, closing / opening marks, the polyphone lines; annotation terms and wording, background facts, formNote / ciTune; the old 7-poem tests run over all 10), `level.test.js` 13 (中二 = 10, 84 in all), `poetry-quiz.test.js` 21 → 22 (see above). The 5000-session full-library, per-level (incl. 中二, now 10 poems) and 練習錯題 "one defensible answer" tests pass unchanged; 木蘭詩 (佚名) gets no 作者題 / 朝代題.
- **Verified (Playwright, test mode `?today=2026-10-12`, 820 and 390, only `chineseOps:test` written):** 詩詞學習 at 中二 — no fallback note, 10 rows; every detail page (incl. the three new ones): pinyin toggle shows every pinyin line, 詞語註釋 with all six terms and meanings, 譯文, 背景, 🔊 普通話 / 粵語, 「中二」 label; pills 「樂府民歌」 / 「七言古詩」 / 「詞．滿江紅」 shown; no horizontal overflow, text ≥ 13 px, taps ≥ 44 px; four 15-question sessions with all seven kinds at least twice, never twice in a row; a 練習錯題 session; switching to 小五 → 11 rows, only 小五 poems; console errors 0. Not verified on a real iPad / the real CDN / the real TTS voices.

### 階段 10g 第二批 — 審核後修正 (Nov 2026, user review against the 教育局 annotations; 已審核並已合併 at `414f185`)
Files: `poetryContent.jsx`, `poetryQuiz.jsx` (only the three approved changes), `historyContent.jsx` (only the 戰爭詩詞 list), `tests/content.test.js`, `tests/poetry-quiz.test.js`, this file. `PoetryModule.jsx`, `HistoryModule.jsx` and everything else untouched. **原待核對兩項均已確認：① 天淨沙末句標點 — 已確認：句號 (Booklet 句號 / KS3_19 歎號, now 句號, app unchanged) ② 兵車行「歸來頭白還戍邊」的「還」拼音 — 已確認：維持 hái（教育局冇注音，Charles 同意）.**
1. **譯文 (my own wording, corrected against the 教育局 annotations; nothing else in the translations changed):**
   - 兵車行: 「有人十五歲就被派去黃河以北戍守」 → 「有人十五歲就被派去北邊防守黃河一帶」 (教育局: 防河 = defending the land west of the Yellow River, north of 長安, hence 「北防河」). The later 「頭髮已經白了，卻還要去戍守邊疆」 stays.
   - 木蘭詩: 「唧唧的聲音接連不斷，木蘭正對着門織布。可是聽不到織布機的聲音，只聽到她在歎息。」 → 「歎息聲一聲接着一聲，木蘭正對着門織布。聽不到織布機的聲音，只聽到她在歎息。」 (教育局's first reading: 唧唧 = 歎息聲; the annotation 「唧唧」 is unchanged). 「打開我東面閣樓的門，坐在我西面閣樓的床上」 → 「打開我東邊房間的門，坐在我西邊房間的床上」 (閣 = 閨房, not an attic).
   - 滿江紅: 「我怒髮衝冠，獨自靠着欄杆站立」 → 「我怒髮衝冠，靠着欄杆站立」 (the original has no 獨自).
   - Read together with explanation / meaningQuiz / annotations: one smoothing, **滿江紅 meaningQuiz 「在雨後登高長嘯」 → 「在雨後憑欄長嘯」** (憑闌 = leaning on the balustrade, not climbing a height). Nothing else contradicted.
2. **拼音:** 兵車行 「歸來頭白還戍邊」 `huán` → `hái` (還要; **已確認：維持 hái（教育局冇注音，Charles 同意）**). 「送兒還故鄉」 stays `huán`.
3. **`poetryQuiz.jsx` — three approved changes, each with tests that fail when the change is reverted (checked by running the new tests against five mutated copies of the file):**
   a. **填空** never blanks a line that occurs more than once in its poem (木蘭詩 「不聞爺娘喚女聲，」), like 下一句 (`nextLineStems`). Tiers: lines that occur once and pass `quoteSafe` → lines that occur once → any real line (a poem whose lines all repeat still gets a valid question).
   b. **Quotation marks.** `quoteMarks(line)` = 「/『 at the start (`o`) + 」/』 at the end (`c`). `wrongLines` adds a penalty of **30** (larger than the sum of all other score terms, 8 + 4 + 6 + 6) when a candidate's marks differ from the right line's — so a quoted right line gets quoted wrong lines and an unquoted right line never gets a quoted one.
      **Deviation to know about:** the penalty alone cannot reach the target, because in the real library no other work has 「 / 」 lines except 論語 and 揠苗助長 (one line each); a 木蘭詩 quoted line therefore has no quoted wrong options at all. So a second rule was added, `quoteSafe`: **a line with quotation marks is only asked as the right answer of a 填空 / 下一句 question when ≥ 3 different lines of OTHER works carry the same marks.** Today this means 木蘭詩's six quoted lines (lines 7, 16, 40, 42, 57, 58) are never the blanked line / never the answer of 下一句 (they still appear as stems, inside the shown poem, and as wrong options for 論語 / 揠苗助長 questions); if more works with quotes are added later the rule opens up by itself. `nextLineStems(item, all)` gained an optional second argument for it.
   c. **`DYNASTY_BORDERS`** 陶淵明: `["宋", "南北朝"]` (the existing 「宋」 kept). **Overlap check of the whole library with 南北朝 (420–589): no other author** — the 晉 poems are all 陶淵明 (365–427), the earliest 唐 poets are 賀知章 (659–744) and 王勃 (650–676), and 漢 / 南北朝 are 佚名 poems (never asked an 作者題 / 朝代題). Nothing else was added.
   - **Before → after (identical seeds and content, 3000 sessions × {full library, 中二 pool}; the counts are questions of the real generator):** 木蘭詩 填空 1015 → 969 questions, of which the repeated line blanked **25 → 0**, a quoted right line that was the only quoted option **89 → 0**; 木蘭詩 下一句 1055 → 1045, quoted right line the only quoted option **125 → 0**; 填空 / 下一句 of the other poems 23659 → 23695 questions, a wrong option whose marks differ from the right line's **845 → 0** (in the first report's smaller run — full pool only — the figure was 219); the remaining 106 "wrong option carries marks" cases are quoted right lines (論語 / 揠苗助長) whose wrong options are quoted too, as intended; 朝代題 12824 → 12865, 南北朝 offered as a wrong option 4449 → 4339, **for 陶淵明 88 → 0**.
   - **Test changes:** `poetry-quiz.test.js` 22 → 28 (six new tests: 填空 never blanks a repeated line; a poem whose lines all repeat still works; quotation marks over 5000 + 1500 + 1500 sessions — every wrong option has the same marks as the right line and 木蘭詩 never has a quoted right line; a synthetic library of quoted works; the 「≥ 3 other works」 rule with 2 / 3 / 4 quoted works; the 陶淵明 border and 南北朝 still offered to others). **No existing assertion was changed** (the 5000-session full-library, per-level and 練習錯題 "one defensible answer" tests pass untouched) — **except one of my own first-batch assertions** that recorded the old behaviour (`seen.fillDup > 0`, "the repeated line should sometimes be blanked"), which is now `=== 0`.
   - **Mutation check (new tests only, each mutated copy fails, the real code passes 6 / 6):** 填空 without the repeated-line rule → fails (`blanked line occurs twice`); no quote penalty → fails; no `quoteSafe` → fails (`木蘭詩 next-line: right 「同行十二年， / wrong …`); neither → fails; 陶淵明 without 南北朝 → fails.
4. **戰爭詩詞 tab:** `HISTORY_WAR_POEM_IDS` (the list `HistoryModule` shows and passes as `scopeIds` to `PoetryModule`) is **12 poems**: `bing-che-xing` inserted before 春望 and `man-jiang-hong-nu-fa-chong-guan` between 夏日絕句 and 破陣子 (the list's own chronological order; 岳飛's poem is undated here). 木蘭詩 is not added. **Level interaction checked, no rule changed:** the 戰爭詩詞 tab belongs to the 歷史故事 module, which has no level filter and ignores the home 程度 — it already listed poems of every level — so at 小五, 中一 and 中二 the tab shows the same 12 poems (the two new 中二 poems are therefore visible at 小五 and 中一 too, exactly as 春望 etc. are at every level); practice from a poem of the tab uses the 12-poem scope; the two poems have no story pairing (the card says 「暫時未有相關的歷史故事。」, `HISTORY_POEM_STORY_LINKS` untouched). The 詩詞學習 level filter and the 中二 list (10 poems) are not affected.
5. **Tests (whole suite 13 files, 297 tests):** `content.test.js` 100 → 102 (the translations / 「還」 hái / explanation points; the 12-poem list, order, 木蘭詩 absent, the two new poems unpaired; the 「huán」 line of the polyphone table is now `hái`), `poetry-quiz.test.js` 22 → 28, `level.test.js` 13.
6. **Verified (Playwright, test mode, 820 and 390, `chineseOps:v1` never written, console errors 0):** 詩詞學習 → 中二 lists 10 poems, no fallback note, every detail page ok, 15-question sessions with all seven kinds ≥ 2 and never twice in a row, 練習錯題, switching to 小五 shows only 小五 poems; 歷史故事 → 戰爭詩詞 shows 12 poems (兵車行 and 滿江紅 included, 木蘭詩 not) at 小五, 中一 and 中二, no overflow, text ≥ 13 px, taps ≥ 44 px; opening 兵車行 from the tab, 開始練習 (all seven kinds ≥ 2) and 返回 returns to the tab; six 木蘭詩-only 練習錯題 sessions per width (36 fill / next-line questions): all four options carry the same quotation marks, no question shows a blanked repeated line, no 作者 / 朝代 question.

## 階段 9e — 文言文選讀「綜合練習」 (Dec 2026) — 已審核並已合併 (reviewed by the user and MERGED into master at `2b280b8` by fast-forward, Pages run success, 343 tests pass on master; **文言文選讀整條線（階段 10b、10b-2、9e）完成**)
Changes: `src/classicalProseQuiz.jsx` (new, question generation only — plain JavaScript, same pattern as `historyQuiz.jsx`; kinds dealt by `quizPlan.jsx`; `window.App.ClassicalProseQuiz = { QUESTION_COUNT (10), KINDS, MIN_POOL (4), buildQuestions(pool, count, allItems), canPractice(pool), classifyQuestion(q), titleLinesOf(it, all), vernLinesOf(it, all) }`), `ClassicalProseModule.jsx` (new `mixed` view, `MixedPracticeSession`, `toQuestion`; a 綜合練習 card above the 程度 control), `index.html` (one script tag after `classicalProseContent.jsx`), `tests/classical-quiz.test.js` (new, 20 tests), this file. **`classicalProseContent.jsx` (39 passages) is not changed by one character**; `Root.jsx`, `Storage.jsx`, the other modules, the backup format and localStorage fields are untouched (no new stored field).
- **Entry / flow:** list → 綜合練習 card (「由「中二」12 篇隨機出 10 題：…」, 「開始綜合練習 🎯」, disabled with a reason when the pool has < 4 passages) → 10 questions (`QuestionBlock`, 「← 返回」, 「綜合練習 · 第 n / 10 題」, 「下一題 →」) → 「答對了 N / 10 題」 → 「完成」 → list. `onRecordPractice(correct, 10)` is called once at 完成 (`practiceStats.attempts` +10, `stats.sessions.classicalProse` +1). The one-passage flow (list → detail → 開始問答) is unchanged.
- **Pool:** `QuizUtils.itemsForLevel(CLASSICAL_PROSE_ITEMS, filterLevel).items` — 全部 39, 小五 9, 小六 9, 中一 9, 中二 12 (the label reads 「全部」 when the level has no content). 「📝 只看錯題」 does not narrow the pool.
- **Five kinds, 2 each, random order, never the same kind twice in a row** (`planKinds`; the draw is retried up to 160 times — the first 100 under the strict rule — then `fallbackPlan`): `title` 文句猜篇名 · `vernacular` 白話配原文 · `word` 字詞解釋 · `comprehension` 理解題 · `translation` 語譯填空. With a pool ≥ 10 a passage is asked at most once; with a pool of 9 (小五 / 小六 / 中一) exactly one passage appears twice, with different kinds and not adjacent (every such session repeats one passage by design).
- **title:** the stem is one line of a passage; the line has ≥ 8 Han characters, contains no part of the title (no two consecutive title characters), and shares no run of 6 Han characters with any other passage of the whole library. 4 title options: the right one + 3 other passages of the pool, whose titles share no 2 consecutive characters with the stem line; passages of the same book (`《…》` of `source`) are preferred. Needs ≥ 3 other passages in the pool (a pool < 4 never gets this kind). Eligible lines: 183 of 234 (per passage 1–16; 晏子使楚、樂羊子妻、王戎不取道旁李、荀巨伯遠看友人疾 have only 1); 0 lines were lost to cross-passage duplication.
- **vernacular (規則於「審核後修正」改寫 — wrong options now come from the SAME passage first):** the stem is a 白話 line (`lineExplanations[i]`), the options are 4 original lines: the right one + 3 wrong ones. **Why:** with wrong lines from other passages the title 《篇名》 above the stem rules them out by topic; measured over 2000 sessions per pool, the share of vernacular questions where the right option is the only one sharing any 2-character group with the 白話 was 小五 45.6 % / 小六 88.1 % / 中一 78.3 % / 中二 73.7 % / 全部 67.5 %.
  **Wrong-option rules (a–e):** take up to 3 lines of the same passage first (index ≠ stem); only the shortfall comes from other passages of the pool (the old method: length ±30 % → ±50 %, no 6-run shared with the right line's passage, a title / book name that the stem shows must not appear in the wrong line). A same-passage wrong line must (a) not be the right line and share no run of 6 Han characters with it — implemented strictly: it shares none with ANY other line of its passage (`echoed`) nor with another option, and a line that also exists in another passage is never used; (b) have a length within ±30 % of the right line, relaxed to ±50 % when fewer than 3 qualify (only then other passages are used; the recorded `tolerance` is the smallest step covering every offered line); (c) have ≥ 6 Han characters (`MIN_WRONG_HAN`, so 「曰：」「善。」 are never options; also applied to supplements); (d) its own 白話 must overlap the stem's 白話 by < 0.35 (shared 2-grams ÷ the smaller 2-gram count; a line with no 白話 counts as too close) so it cannot be the right line in disguise; (e) the 4 options differ (also not only by punctuation). The quote-mark rules are unchanged (quoted right line → ≥ 1 quoted wrong line; unquoted → never all 3 quoted). If the quote rule needs a repair, a supplement pick is replaced first; if no repair exists the stem is dropped rather than breaking same-passage priority.
  **Stem choice:** among the stem lines that can be built, the one with the most same-passage wrong options wins, then one where at least one wrong option shares a 2-gram with the stem (`wrongSharing > 0`), then shuffled order. This preference, not the score weight (`OVERLAP_WEIGHT`; 4 and 8 were tried with no effect), is what pulled the metric down; it biases which lines are asked. Question objects gained plain fields `samePassage` and `wrongSharing` (the module ignores them). Eligible stems unchanged: ≥ 8 Han, no 6-run with another passage, 白話 non-empty (228 of 234).
  **Before → after (2000 sessions per pool = 4000 vernacular questions each; metric = right option is the only one sharing a 2-gram with the 白話; target ≤ 30 %, rules a and d NOT relaxed):** 小五 45.6 → **17.5 %** · 小六 88.1 → **17.4 %** · 中一 78.3 → **20.6 %** · 中二 73.7 → **17.1 %** · 全部 67.5 → **16.7 %**.
  **Number of wrong options taken from the same passage (0 / 1 / 2 / 3, of 4000):** 小五 0 / 464 / 854 / 2682 · 小六 473 / 1297 / 907 / 1323 · 中一 0 / 0 / 2241 / 1759 · 中二 0 / 0 / 344 / 3656 · 全部 0 / 502 / 1020 / 2478 (before: always 0). ±50 % relaxations (of 4000): 2209 / 2433 / 3281 / 984 / 2161 (it is high because lines of one passage differ a lot in length; this step is the specified mechanism).
  **Passages that always need other-passage supplements (全部 pool):** only 1 usable same-passage line — 買櫝還珠, 晏子使楚, 螳螂捕蟬, 兩小兒辯日, 塞翁失馬; 2 — 畫蛇添足, 樂羊子妻, 詠絮之才, 管寧、華歆, 望梅止渴, 曹劌論戰, 燭之武退秦師, 愛蓮說, 濫竽充數, 王戎不取道旁李; every other passage gets 3. A pool can differ (stems whose supplements cannot be filled in that pool are dropped): in the 小六 pool 螳螂捕蟬's best stem (a ~100-character line) has no other-passage line within ±50 %, so that passage gets 0 same-passage options there — a data limitation, not fixed.
  Eligible lines 228 of 234 (the old wording that wrong lines are always from other passages is no longer true).
- **word / comprehension / translation:** the passage's existing hand-written questions, unchanged — options shuffled per question and `correctIndex` recomputed, prompt unchanged. Questions of a kind other than `title` get a 《篇名》 first line. Classification: prompt starting with 「字詞解釋」 = word; **prompt starting with 「語譯」 = translation (28 passages use 「語譯填空：」, the 11 older ones — 鄭人買履, 狐假虎威, 兩小兒辯日, 望梅止渴, 濫竽充數, 自相矛盾, 買櫝還珠, 塞翁失馬, 螳螂捕蟬, 揠苗助長, 燭之武退秦師 — use 「語譯：「…」的意思是」; recognised by `/^語譯/`, content untouched)**; everything else = comprehension. Every passage has exactly 1 word question, ≥ 1 translation and ≥ 3 comprehension, so every passage can supply every kind.
- **錯題做法 (same as 9d):** a wrong answer calls `onAnswerItem(itemId, false)`; a right answer calls nothing, so only a perfect run of the one-passage quiz (`finishQuestions`) clears a mistake. Verified: two deliberate wrong answers raised the 📝 chip 0 → 2, a later all-correct 全部 session left it at 2.
- **UI:** title / vernacular stems are serif (`font-serif`, 20 px); the 原文 options of 白話配原文 are serif through a wrapper class (`.cp-serif-opts button`), so `QuizQuestion.jsx` is untouched; options ≥ 48 px.
- **Tests (`classical-quiz.test.js`, 24 after the 審核後修正; whole suite 14 files, 343 tests):** library structure (each passage 1 word / ≥ 1 translation / ≥ 1 comprehension, pools 9 / 9 / 9 / 12 / 39); eligible lines agree with the generator; 300 sessions per level pool (shape, 2 of each kind, no adjacency, valid options and `correctIndex`, passage-repeat rules); 3000 sessions cover every (passage, kind) pair; title / vernacular rules; same-book preference; quote rules both directions; c/d/e identical to the reviewed questions; answer-slot spread 20–30 % each; pools 4–8 and < 4; a patched clone (one real line copied into a second passage is never a stem / right answer and never offered as a wrong option for its source passages); 書面語 of the ask strings. **Mutation-checked** (each made the file fail, then the real code passed again): no stem title-pair rule, no wrong-title pair rule, no length tolerance, no quote repair, no 6-run check against the right passage (needs the patched-clone test), MIN_HAN 8 → 3; removing only the quote score weight does not fail (the repair block still enforces the rule).
- **審核後修正 tests (20 → 24):** the first vernacular test was rewritten (its old assertion 「every wrong line belongs to ANOTHER passage」 directly conflicts with the new rule; now every wrong line is from the same passage or another pool passage, ≥ 6 Han, within tolerance, four different Han texts); new: rules a–e on same-passage wrong lines (≥ 300 sessions per level), same-passage priority (`samePassage = min(3, eligible lines at ±50 %)` on the real 39 passages; ≥ 3 eligible at ±30 % ⇒ tolerance 0.3), overlap share ≤ 30 % per level (600 sessions each), and a patched clone (an echo line and a short 「王曰：善哉矣。」 line appended to a passage are never used). Mutation-checked (each made the file fail, then the real code passed): no same-passage candidates, rule d removed, all three 6-run guards removed (one guard alone is redundant), `MIN_WRONG_HAN` removed.
- **Verified (Playwright, test mode, 820 and 390, only `chineseOps:test` written):** 小五 / 中二 / 全部 one session each — 10 questions, 2 of each kind, no adjacent kind, every correct answer among the options, results 「答對了 10 / 10」 / 「8 / 10」, back to the list; attempts +10 per session; no overflow, text ≥ 13 px, taps ≥ 44 px; the list, detail and one-passage quiz unchanged; console errors 0. Not verified on a real iPad / the real CDN / the real fonts.
- **已知限制（用戶核對後接受，唔處理，只記錄）:**
  1. 白話配原文的題幹變化較少：小五約 20 句、小六約 16 句、中一約 20 句、中二約 59 句、全部約 111 句不同題幹；守株待兔、畫蛇添足、買櫝還珠、鄭人買履各只有固定 1 句。
  2. 小六 pool 的螳螂捕蟬沒有同篇錯誤選項（最合適的題幹句太長，其他篇補不到）。
  3. 鷸蚌相爭的正確句是該篇唯一以「」」結尾的選項（其他用『』），約佔小五白話題 4%。
  4. 畫蛇添足只有 2 句可用的同篇錯誤句，第 3 個錯誤選項取自塞翁失馬。
- **Known limits:** pools of 9 always repeat one passage; the < 4-passage state (disabled button) is covered by the unit test only, because every real pool has ≥ 9; 6 of 234 lines are shorter than 8 Han characters and are never title stems.

## 朗讀控制（暫停／停止）及揀語音修正 (Dec 2026) — 已審核並已合併（Charles 核對 `03ea925` 後以 fast-forward 合併入 master，Pages 部署成功，365 個測試在 master 通過）
**問題（Charles 在 iPad 實測發現）：** 在歷史故事等畫面撳「🔊 普通話」／「🔊 粵語」後，朗讀由頭讀到尾，無法暫停或停止；長故事尤其煩。`AudioButtons` 是共用元件，所以詩詞、文言文選讀、成語、歷史故事都有同一問題。
**改動範圍：** `src/speechUtils.jsx`（新增 `splitIntoChunks`、`createSpeechPlayer`，純 JavaScript、不含 React）、`src/AudioButtons.jsx`（只負責畫面）、`tests/speech-player.test.js`（新，22 個測試，`run-all.js` 自動執行）、本檔。`AudioButtons` 的 props 仍是 `text / accent / className`，4 個呼叫方（Poetry / ClassicalProse / Idiom / History）一字未改；`pickMandarinVoice` / `pickCantoneseVoice` / `getVoicesAsync` / `speak()` 未改。
- **三個狀態：** 閒置 → 兩個 🔊 按鈕（外觀不變）；播放中 → 「⏸ 暫停」「⏹ 停止」＋細字「正在朗讀（普通話）」／「（粵語）」；暫停中 → 「▶ 繼續」「⏹ 停止」＋「已暫停」。細字行永遠佔位（固定高度 20 px，閒置時為空），所以三種狀態下按鈕的位置和大小一致，版面不跳動。按鈕沿用 `InkButton`（≥ 48 px 高）。
- **做法（不用 `speechSynthesis.pause()` / `resume()`，因為 iOS 上不穩定）：** 全文按 `。！？；` 和換行切成句子（緊接的 」』”’）) 留在原句），沒有可讀字的碎片（「……」、單獨的 」、空白）併入相鄰一句；超過 60 字的句子再按 `，、` 切，並把小片段湊到 ≤ 60 字；切完的 chunks 接回去必須等於原文，不得有空 chunk（測試用全部歷史故事 / 詩詞 / 文言文 / 成語的真實文字驗證）。一段一段排隊朗讀（每段 `rate 0.85`，語音選擇與以前相同），也順便避免 iOS / Chrome 長文本中途斷掉。
  **暫停 = `cancel()` 當前段並記住段落 index；繼續 = 由該段開頭重新讀起；停止 = `cancel()`、index 歸零、回到閒置；讀完最後一段自動回到閒置。** 引擎真正報錯（非 cancel 引起）時也回到閒置，不會重試或跳段。
- **舊段落遲到的 `onend` / `onerror`（iOS / Chrome 的常見 race）：** 每次 cancel 都令代數 `gen++`，每段 utterance 記住自己建立時的代數；代數不符的 `onend` / `onerror` 一律忽略，不會被誤當成「讀完」而跳去下一段（`cancel()` 本身會令引擎對舊段報 error）。player 亦保留對當前 utterance 的引用，避免被垃圾回收而收不到 `onend`。
- **自動停止：** 元件 unmount（返回、換頁、切換篇章／故事）→ `destroy()`：cancel 朗讀、移除監聽、清除 `onState`，之後任何遲到的 callback 都不會更新畫面；`text` 改變 → `stop()`；`pagehide` 及 `visibilitychange` 變 `hidden` → `stop()`（只在非閒置時才掛監聽，停止時移除）。閒置的 player 被 destroy 不會 cancel 別人的朗讀。
- **同一時間只有一個朗讀：** 模組內 `activePlayer`；任何 player `play()` / `resume()` 時先 `stop()` 舊的，舊的 AudioButtons 回到閒置（含暫停中的舊 player，之後也不能「繼續」蓋過新的）。
- **全庫仍直接呼叫 `speak()` 的地方（本次不改）：** `MandarinModule.jsx:123`（聆聽練習，題目切換時自動播放 `q.item.hanzi`，單詞）和 `:504`（朗讀／說話練習 `SpeechDrill` 的「播放示範」，單詞或短句）。兩處都是一個詞或一句，無暫停需求；`speak()` 內會 `cancel()`，所以它們不會與 `AudioButtons` 同屏同時朗讀。Cangjie 模組冇用 `speak()`。
- **測試（`tests/speech-player.test.js`，15 個）：** 用假 `speechSynthesis` / `SpeechSynthesisUtterance`（可模擬 cancel 後遲到的 `onend` / `onerror`）測切句（多種標點、長句、真實內容）、play → 逐段 → idle、pause → resume 由同一段重讀（不跳、不重頭）、stop、同時只有一個、destroy、pagehide / 隱藏分頁、舊段 callback 遲到。環境變數 `SPEECH_UTILS_FILE` 可指向突變副本。變異檢查（每個都令測試失敗，之後還原）：拿走 `onend` 的舊代數保護、拿走 `onerror` 的舊代數保護、拿走 destroy 的 cancel、「繼續」改成跳到下一段。
- **揀語音（追加修正：撳「🔊 普通話」卻讀出粵語）：** 成因：舊 `pickMandarinVoice` 揀不到 zh-CN 就退而求其次揀「任何 zh* 語音」（可能是 zh-HK 粵語）；`pickCantoneseVoice` 同樣會退到普通話語音而畫面沒提示；`AudioButtons` 在 mount 時把語音清單存入 state，撳掣時清單仍是空的（iOS 常見）就變成 `voice = null`，由系統預設語音決定。現在：
  - 語言字串先正規化（小寫、`_` → `-`）。**普通話：** `zh-cn` / `zh-hans-cn` / `cmn-cn` 優先 → `zh-tw` / `cmn-tw`（台灣國語）→ 其他中文語音（`zh`、`cmn-*` 等）；**絕不揀粵語語音**（lang 含 `hk` / `yue` / `canton`，或 name 含 Sin-Ji / Sinji / Aasing / 粵 / 廣東 / Cantonese），揀不到回傳 `null`。**粵語：** `zh-hk` → `yue-*` / `zh-yue` → 其他 lang 或名稱屬粵語的語音；**不再退而求其次用普通話**，揀不到回傳 `null`。非 zh / yue / cmn 語音一律忽略；語音物件原樣返回，`name` / `lang` 不改寫。（`MandarinModule` 的聆聽／朗讀練習也用 `pickMandarinVoice`，所以它也不會再揀到粵語語音；揀不到時照舊以 `zh-CN` 朗讀。）
  - **撳掣當刻才取清單：** `SpeechUtils.withVoices(cb)`——清單已載入就同步呼叫 `cb`（iOS 要求 `speak()` 在點擊事件內），否則等 `voiceschanged` 或 `getVoicesAsync()` 的 1 秒 timeout；不再用 mount 時的舊清單。
  - **缺語音提示（只在撳掣後出現，停止／讀完後保留到下次撳掣，下次揀到語音就清除）：** 揀不到時仍用 `utter.lang = "zh-CN"`（粵語為 `"zh-HK"`）嘗試朗讀，並在按鈕下方顯示「此裝置未找到普通話語音，朗讀可能不是普通話。可到 設定 → 輔助使用 → 朗讀內容 → 聲音 → 中文 下載。」／「此裝置未找到粵語語音，朗讀可能不是粵語。可到 設定 → 輔助使用 → 朗讀內容 → 聲音 → 中文 下載粵語語音。」
  - **語音名稱行（播放中、暫停中顯示，14 px，方便在 iPad 排錯）：** 「語音：Tingting（zh-CN）」（原樣顯示 `name`、`lang`）；沒有揀到語音時顯示「語音：系統預設（zh-CN）」。與「正在朗讀（普通話）」分成兩行（避免 390 闊度折行令版面跳動）。
  - **測試：** `tests/speech-player.test.js` 另有 7 個（共 22 個）：清單 zh-CN+zh-HK+zh-TW（任何次序）、只有 zh-HK、只有 zh-CN、只有 zh-TW、`zh_CN` / `zh_HK` / `yue-HK` / `zh-yue` / `zh-Hans-CN` / `cmn-*` / 名稱含 Sin-Ji 等、空清單與非中文語音、語音物件原樣；`withVoices` 在清單最初為空、之後載入時用新清單。變異檢查（各令測試失敗後還原）：普通話可揀粵語語音、粵語退而求其次用普通話語音。
- **已知限制：** 暫停後按「繼續」是由該句開頭重讀，不是由停低的字繼續；每段之間有引擎本身的短暫停頓；**未在真 iPad / 真語音上驗證**（Playwright 用假 `speechSynthesis` 驗證畫面與流程，headless 沒有真語音）；**真實 iPad 上 lang 字串（`zh-CN` / `zh_CN` / `zh-Hans-CN` / `yue-HK` …）和語音是否可用仍未驗證，請 Charles 實測並回報畫面上「語音：…」顯示的名稱與 lang**；播放中要換語言須先停止再選。
- **已知限制（用戶核對後接受，唔處理，只記錄）：** ① 暫停後「繼續」係由該句開頭重讀，不是由停低的字繼續。② 兩部分（暫停／繼續／停止、揀語音）都未喺真 iPad 驗證，要 Charles 實測；請佢回報畫面上「語音：…」顯示嘅語音名稱同 lang。③ `MandarinModule` 嘅 `speak()` 直接調用（聆聽練習自動播放、朗讀／說話練習嘅「播放示範」）冇暫停掣，只係單詞／短句。

## 階段 10h — 歷史故事新增 15 則（用於中二程度）(Dec 2026) — **已審核並已合併**（Charles 核對 `f157836`，審核後修正 `b05e6a9`，以 fast-forward 合併入 master，390 個測試通過；見本節末「審核後修正」）
Changes: `src/content/historyContent.jsx` (15 new stories + data tables), `tests/content.test.js`, `tests/history-quiz.test.js`, `tests/level.test.js`, this file. `HistoryModule.jsx`, `historyQuiz.jsx` and every other program file are untouched (the 程度 selector, the pool text 「由「中二」15 個故事…」, the category tabs and counts are all derived from the data). No storage / backup change, no new stored field.
歷史故事 90 → **105: 戰爭故事 26 / 治國與時代發展 25 / 計謀 26 / 品德與勵志 28; 小五 16 / 小六 40 / 中一 34 / 中二 15**. The 15 new stories are all `level: "s2"`, `source: "史書記載"`, appended after the old 90 (a test pins the SHA-256 of the old 90 stories' JSON, so none of them — nor their `level` — has changed).
- **`level` 只是程式內部的篩選標記，不是教育局官方分級：** no screen, description or `sourceNote` says a story 「屬於中二」, 「教育局」 or 「中三」 (tested). 中二 pool = 15 = `HistoryQuiz.MIN_POOL`, so a 中二 session asks every one of the 15 stories exactly once. The list page still has no level filter.
- **The 15 (id · 類別 · period · sortYear · 出處):**
  | id | 故事 | 類別 | period | sortYear | sourceRef | 狀態 |
  |---|---|---|---|---|---|---|
  | `xi-men-bao-zhi-ye` | 西門豹治鄴 | 治國與時代發展 | 戰國 | -400 | 《史記．滑稽列傳》（褚少孫補述） | **原文待核** |
  | `zi-chan-bu-hui-xiang-xiao` | 子產不毀鄉校 | 治國與時代發展 | 春秋 | -542 | 《左傳．襄公三十一年》 | 已核 |
  | `wei-zheng-jian-tang-tai-zong` | 魏徵諫唐太宗 | 治國與時代發展 | 唐朝 | 643 | 《新唐書．魏徵傳》 | 已核 |
  | `xin-ling-jun-qie-fu-jiu-zhao` | 信陵君竊符救趙 | 計謀 | 戰國 | -257 | 《史記．魏公子列傳》 | 已核 |
  | `mian-chi-zhi-hui` | 澠池之會 | 計謀 | 戰國 | -279 | 《史記．廉頗藺相如列傳》 | 已核 |
  | `xiao-he-zhui-han-xin` | 蕭何追韓信 | 計謀 | 楚漢相爭 | -206 | 《史記．淮陰侯列傳》 | 已核 |
  | `zhang-liang-yi-qiao-jin-lu` | 張良圯橋進履 | 計謀 | 秦末 | -216 | 《史記．留侯世家》 | **原文待核** |
  | `ban-chao-tou-bi-cong-rong` | 班超投筆從戎 | 品德與勵志 | 東漢 | 73 | 《後漢書．班超傳》 | 已核 |
  | `zu-ti-wen-ji-qi-wu` | 祖逖聞雞起舞 | 品德與勵志 | 東晉／十六國 | 313 | 《晉書．祖逖傳》 | **原文待核** |
  | `yang-zhen-si-zhi` | 楊震四知 | 品德與勵志 | 東漢 | 110 | 《後漢書．楊震傳》 | 已核 |
  | `ji-zha-gua-jian` | 季札掛劍 | 品德與勵志 | 春秋 | -544 | 《史記．吳太伯世家》（sourceNote：《新序．節士》細節稍異） | 已核 |
  | `kun-yang-zhi-zhan` | 昆陽之戰 | 戰爭故事 | 新朝末年（新） | 23 | 《後漢書．光武帝紀》 | **原文待核** |
  | `yi-ling-zhi-zhan` | 夷陵之戰 | 戰爭故事 | 三國 | 222 | 《三國志．陸遜傳》（sourceNote 說明「七百里」） | 已核 |
  | `zheng-cheng-gong-shou-fu-tai-wan` | 鄭成功收復台灣 | 戰爭故事 | 明末清初（新） | 1661 | 出處待核（情節據近代史學著作） | **出處待核** |
  | `deng-shi-chang-yu-huang-hai-hai-zhan` | 鄧世昌與黃海海戰 | 戰爭故事 | 清末 | 1894 | 《清史稿》（原文待核） | **原文待核** |
  **待核 6 則 = 西門豹、張良、祖逖、昆陽、鄭成功、鄧世昌**: each says 「待核」 in `sourceNote` or `sourceRef` (a test enforces it). Each story is only the facts the user listed; **只寫已列事實**, so several stories are short (120–230 字; the 8c test's ≥ 200 字 rule applies to the 8c stories only — a new test requires ≥ 120).
- **Deliberately NOT written (listed for review; each is also guarded by a test):** 鄧世昌的「愛犬同沉」和「欲撞擊敵艦吉野」 (the sources disagree; 鄧世昌 sourceNote says only that other accounts of his last action are not used) · 季札「始吾心已許之，豈以死倍吾心哉」 · 「火燒連營七百里」 as fact (only in 夷陵's `sourceNote`, as a later literary exaggeration) · 昆陽之戰 troop numbers other than 「號稱一百萬」 and 「眾寡懸殊」 · 張良 黃石公, 十三年後穀城山下 (the book is written only as 《太公兵法》（據《史記》）) · 祖逖 details beyond 聞雞起舞 and 擊楫中流 · 西門豹 details beyond 河伯娶婦 and 十二渠 · 鄭成功 troop numbers, route details beyond 金門 → 澎湖 → 台灣, any Dutch fort other than 普羅文西亞城 and 熱蘭遮城.
- **Wording choices of my own (please look):** (1) quotations are the original wording given by the user followed by a plain-language gloss 「意思是：…」 (魏徵 「鑒」 not 「鏡」; 班超 「閒」; 楊震 「暮夜無知者」 and 「天知，神知，我知，子知。何謂無知！」; 子產, 澠池, 蕭何, 祖逖 likewise) — glosses are mine. (2) 鄧世昌's 官兵 number is written 「二百多名」 (a web search of 致遠艦 gave 「200餘人」; the user's figure was about 245) — **please confirm which to use.** (3) 昆陽之戰's period is a new string 「新朝末年」 (label 「新朝末年」, family `qinhan`); (4) **鄭成功's period is a new string 「明末清初」 (families `ming`, `qing`) instead of the 「明末」 in the request**, because 1661 is after 1644 and a plain 「明朝」 label would otherwise stay a defensible second answer in 朝代配故事 — **please confirm.** (5) Each story ends with one short sentence that restates its `lesson` (no new facts); 季札's says he 「仍然記着自己在心裏許下的承諾」.
- **Question design:** 3 questions each, 4 different options, only the listed facts; `correctIndex` over the 45 questions = 13 / 11 / 10 / 11 (a test requires each slot 18–32 %); the right option is the strictly longest in 9 of 45 (tested ≤ 12). Wrong options are plausible distractors, not claims about the story.
- **出題器資料表新增 (all in `historyContent.jsx`; HistoryQuiz code itself unchanged) — each addition needs the user's review:**
  - `HISTORY_PERIOD_NORM`: `新朝末年` → `{ label: "新朝末年", families: ["qinhan"] }`; `明末清初` → `{ label: "明末清初", families: ["ming", "qing"] }` (so it is never offered next to 明朝 / 清朝 / 元末明初). No other period string was added; 戰國, 春秋, 唐朝, 楚漢相爭, 秦末, 東漢, 東晉／十六國, 三國, 清末 already existed.
  - `HISTORY_GENERIC_CHARACTERS` (+6, never options): 三老, 巫婆, 老人, 鄯善王, 匈奴使者, 致遠艦官兵.
  - `HISTORY_CHARACTER_ALIASES`: **no change** — 劉秀＝光武帝 and 唐太宗＝李世民 already exist.
  - `HISTORY_PERSON_NOT_OPTION` (+2): `kun-yang-zhi-zhan` → 漢景帝, 漢文帝, 漢武帝, 劉邦 (same as 光武中興: 劉秀 is a 漢室 descendant) · `zhang-qian-chu-shi-xi-yu` → 班超 (班超 also went to 西域, and 班超's story names 張騫).
  - `HISTORY_SAME_EVENT_GROUPS` (+6, 11 → 17): 蕭何追韓信 ~ 韓信背水一戰 ~ 暗度陳倉 ~ 垓下之戰 · 張良圯橋進履 ~ 鴻門宴 ~ 暗度陳倉 · 昆陽之戰 ~ 光武中興 · 澠池之會 ~ 完璧歸趙 ~ 負荊請罪 · 信陵君竊符救趙 ~ 毛遂自薦 (邯鄲之圍, 公元前 257) · 魏徵諫唐太宗 ~ 貞觀之治 ~ 玄武門之變. Stories sharing a named person are also excluded automatically.
  - `HISTORY_SIMILAR_GROUPS` (+10, 30 → 40; existing groups untouched, a new group may repeat members): 納諫求賢 (子產, 魏徵, 蕭何, 貞觀之治, 燕昭王千金買骨, 三顧茅廬) · 為民除害／為政愛民 (西門豹, 李冰, 大禹, 商湯) · 以少勝多、轉危為安 (信陵君, 昆陽, 夷陵, 田單, 赤壁, 淝水, 官渡) · 臨危冷靜 (班超, 夷陵, 司馬光, 田單) · 胸懷大志 (班超, 祖逖, 辛亥革命, 衛青霍去病) · 堅定決心 (祖逖, 鄭成功, 精衛, 卧薪嘗膽) · 忍耐、誠心求學 (張良, 程門立雪, 鑿壁偷光, 囊螢映雪) · 守信、正直 (楊震, 季札, 退避三舍, 曾子殺彘) · 忠誠氣節 (楊震, 鄧世昌, 蘇武, 文天祥, 荊軻, 岳飛) · 面對強國 (澠池, 完璧歸趙, 毛遂自薦, 觸龍, 郭子儀). 張騫 was deliberately not added to the 堅定決心 group (an old 9d test pins its two existing groups).
- **模擬 (`HistoryQuiz.buildQuestions(ITEMS, 15, pool)`, 500 sessions per pool, plus the independent `problems()` checks of `history-quiz.test.js` — now permanent tests):** 中二池 (15) and 全部池 (105): every session 15 questions, 3 of each of the 5 kinds, no kind twice in a row, no story twice in a session (中二: all 15 stories used every time), options distinct and non-empty, `correctIndex` valid; 人物題 never lists one person under two names (alias check), 朝代題 options never overlap in family, 先後題 two stories always ≥ 100 年 apart (no same-year pair; 昆陽 23 and 光武中興 25 are never paired). **人物配故事 in the 中二池: 10 of the 15 stories can be asked it (子產, 信陵君, 澠池, 蕭何, 祖逖, 楊震, 季札, 昆陽, 夷陵, 鄭成功; all with the full 100-year gap) — every one of 500 中二 sessions has exactly 3 人物題 (unlike 小五's 1–2), so no generator change was needed.** 西門豹, 魏徵, 張良, 班超 and 鄧世昌 are not asked 人物題 because their `characters` are all generic or named in the stem. People-eligible stories in the whole library: 51 → 61 of 105. Other kinds are eligible for all 15 (先後 15 of 15 in the pool; 97 of 105 overall — the 8 myth / novel stories are still excluded).
- **Tests (whole suite 15 files):** `content.test.js` 124 → 132 (the 90 → 105 / 22-22-22-24 → 26-25-26-28 assertions changed; `HISTORY.slice(78)` → `slice(78, 90)` in the 8c test; new: the 15 ids / s2 / 3 questions / 類別 3 + 4 + 4 + 4 / level counts 16-40-34-15; the old 90 untouched (SHA-256); 書面語 + 「同」 + no 中三 / 教育局 / 屬於中二; 待核 markers; the deliberately-not-written details; quotation wording; answer-slot spread and longest-option share; period labels and generic names). `history-quiz.test.js` 36 → 41 (105 stories; 40 SIMILAR groups; `HISTORY_PERSON_NOT_OPTION` now 7 keys; the 9f level test now `16 / 40 / 34 / 15 / 105`; `LEVEL_POOLS` gained 中二 so the 500-session 9f tests also run on it; new 10h tests: 500 sessions on the 中二 and the 全部 pool with the independent checks, order gap, the 15-story table, the new period families). `level.test.js` 14 → 15: the 9f history test now expects 中二 = 15 stories, `itemsForLevel(H, "s2").empty === false`; **new: the fallback mechanism itself stays tested with a synthetic list (the real list minus its 15 s2 stories → 中二 falls back to all 90, flagged empty).**
  **Old assertions that had to change (the only ones):** content.test.js — `HISTORY_CATEGORY_COUNTS`, "90 stories … 22 / 22 / 22 / 24", `HISTORY.slice(78)`; history-quiz.test.js — "90 stories; every period string …" (105), the title "every one of the 90 stories", `SIMILAR.length` 30 → 40, the `HISTORY_PERSON_NOT_OPTION` key list (+ kun-yang, zhang-qian), the 9f count test (中二 15, 全部 105) and `LEVEL_POOLS` (+ 中二); level.test.js — the 9f history test (90 / empty → 105 / 15 / not empty).
  **Mutation-checked (each made the named tests fail, then reverted):** (a) one new story set to `level: "s1"` → `content.test.js`, `history-quiz.test.js` and `level.test.js` all fail (中二 池 15); (b) `correctIndex: 4` → `content.test.js` fails (note: the generator itself then loops, so `history-quiz.test.js` was not run for this one); (c) 「待核」 removed from 昆陽 → `content.test.js` fails.
- **Verified (Playwright, test mode, home 程度 = 中二, 820 and 390, only `chineseOps:test` written, `chineseOps:v1` never, console errors 0):** 歷史故事 → 綜合練習: 中二 → 「由「中二」15 個故事隨機出 15 題：人物、朝代、先後、啟示和標題。」 with **no 「陸續加入」 fallback note**; 全部 = 105, 小五 16, 小六 40, 中一 34 (texts correct); category tabs 戰爭故事（26）/ 治國與時代發展（25）/ 計謀（26）/ 品德與勵志（28）/ 戰爭詩詞（12）; one 15-question 中二 session finished (result 「答對了 5 / 15 題」, `attempts` +15, `sessions` +1, the 10 wrong-answered stories are in 錯題本 and all `s2`); all 15 new stories opened from their category tab (出處 / 出處說明, 主要人物, 故事道理, 🔊 普通話 / 粵語, 開始問答), each quiz of 3 questions with 4 options completed with a result page; no horizontal overflow, text ≥ 13 px, taps ≥ 44 px. Not verified on a real iPad / the real CDN / the real TTS voices.
- **未做 / 待你決定:** the 6 待核 originals (西門豹, 張良, 祖逖, 昆陽, 鄧世昌's 《清史稿》 and 鄭成功's source) still need a human check; 鄧世昌's casualty figure (「二百多名」 vs 約 245); the 鄭成功 period label; all new generator-table entries above. The 15 stories are short by design (only listed facts).

### 階段 10h — 審核後修正 (Dec 2026, user review; commit `b05e6a9`, 已合併)
只改四則故事（`historyContent.jsx`）加一個測試；其餘 11 則新故事和舊 90 則（SHA-256 鎖）一字未動。四處都是「故事寫得比原文多」，一律退回原文有根據的寫法：
1. **蕭何追韓信** — 「劉邦知道以後，又憤怒又懷疑。」→「劉邦知道以後，責問蕭何為甚麼逃走。」《史記》原文為「且怒且喜」，所以不寫情緒；題目、lesson、sourceNote 本來就沒有憤怒／懷疑字眼。
2. **季札掛劍** — 「出使晉國」→「出使北方的國家」。「晉國」只見於《新序》；sourceNote 保留「《新序．節士》也記載這件事，但細節稍有不同，故事沒有採用。」並補「《新序》說季札出使晉國，故事沒有採用。」（「晉國」只准出現在這一句）。
3. **祖逖聞雞起舞** — 「起床舞劍」→「起床起舞」、「從半夜起床練劍」→「從半夜起床起舞」、Q1 「就起床起舞？」；「用船槳敲擊船身」→「敲擊着船槳」（擊楫＝敲擊船槳）。《晉書》原文只寫「起舞」；sourceNote 補「《晉書》原文只寫「起舞」，故事不寫成舞劍」（「舞劍」只准出現在這一句）。
4. **張良圯橋進履** — 刪去「故意」（story 「老人把鞋子掉到橋下」；Q1 正確選項「把鞋子掉下橋，叫他撿起來」），《史記》沒有寫。
- **殘留字眼檢查：** 四則的 title／story／lesson／questions／characters／sourceRef 沒有「故意」（張良）、「晉國」（季札）、「舞劍」「練劍」「船身」（祖逖）、「憤怒」「懷疑」（蕭何）；「晉國」和「舞劍」只在 sourceNote 那一句。既有測試沒有寫死舊字眼，不用改任何舊斷言。
- **新測試**（`content.test.js` 132 → 133，全套 390）：`history 10h 審核後修正`，斷言新句子存在、禁用字眼不存在、兩句 sourceNote 存在、「晉國」在季札 sourceNote 只出現一次。變異檢查：把「故意」放回去，該測試失敗，已還原。
- **已知限制（照舊，只記錄）：** ① 待核 6 則：西門豹、張良、祖逖、昆陽、鄭成功、鄧世昌（原文／出處仍待人手核對）。② 鄭成功「揆一離開台灣」的細節未核。③ 故事偏短（只寫列明事實，137–229 字）。④ `level` 只是程式內部的篩選標記，不是教育局分級，畫面上不寫「屬於中二」。⑤ 中二池剛好 15 則 ＝ `HistoryQuiz.MIN_POOL`，每節綜合練習會把 15 則全部問一次；日後若刪走任何一則，中二池會少於 15，綜合練習按鈕會停用。

## 階段 10i — 詩詞學習新增 13 首（教育局小學建議篇章中尚未收錄的詩）(Dec 2026) — **已審核並已合併**（Charles 核對 `43e667e`；審核後修正 `4ce2f0c`；以 fast-forward 合併入 master，Pages 部署成功，407 個測試在 master 通過）
Changes: `src/content/poetryContent.jsx` (13 new poems appended after the old 84), `src/poetryQuiz.jsx` (only `DYNASTY_BORDERS`: + 曹植 → 漢, + 羅隱 → 五代), `tests/content.test.js`, `tests/level.test.js`, `tests/poetry-quiz.test.js`, this file. `PoetryModule.jsx`, `Root.jsx`, `Storage.jsx`, `historyContent.jsx` (`HISTORY_WAR_POEM_IDS` stays 12) and every other file are untouched; no storage / backup change, no new stored field.
詩詞 84 → **97: 小五 11 → 20 / 小六 30 → 34 / 中一 33 / 中二 10**. **`level` 只是程式內部的篩選標記，不是教育局官方分級**: no screen, 背景 or annotation says a poem is 「小五」, 「教育局指定」 or 「屬於某程度」 (a test scans the 13 texts for 中二 / 中三 / 小五 / 小六 / 中一 / 教育局 / 指定 / 屬於).
- **The 13 (id · level · form):** `jiang-nan` 江南 (佚名, 漢) p5 樂府民歌 · `qi-bu-shi` 七步詩 (曹植, 三國) p5 五言古詩 · `yong-e` 詠鵝 (駱賓王, 唐) p5 五言古詩 · `hui-xiang-ou-shu` 回鄉偶書（其一）(賀知章, 唐) p5 七言絕句 · `jin-lu-yi` 金縷衣 (杜秋娘, 唐) p5 七言絕句 · `feng` 蜂 (羅隱, 唐) p5 七言絕句 · `xiao-chi` 小池 (楊萬里, 宋) p5 七言絕句 · `hua-ji` 畫雞 (唐寅, 明) p5 七言絕句 · `yong-xue` 詠雪 (鄭燮, 清) p5 七言絕句 ·
  `song-yuan-er-shi-an-xi` 送元二使安西 (王維, 唐) p6 七言絕句 · `ke-zhi` 客至 (杜甫, 唐) p6 七言律詩 · `shi-hui-yin` 石灰吟 (于謙, 明) p6 七言絕句 · `ming-ri-ge` 明日歌 (錢福, 明) p6 **雜言古詩**.
  Same schema as every poem (`pinyin` one syllable per character with tone marks and the line's closing punctuation repeated; 3–6 annotations whose term occurs in the lines and no two meanings of one poem share a two-character word; `translation`; `background`; `meaningQuiz` different from `explanation`). **No `jyutping` anywhere** (nothing was verified on a dictionary page; a test fails if one is added). Pinyin follows the older poems' tone-sandhi convention (一片 yí piàn, 一杯 yì bēi, 不見 bú jiàn).
- **New values to know about (need the user's approval):** (1) form **「雜言古詩」** for 明日歌 (lines of 5 and 7 characters mixed) — `PoetryModule.jsx`'s `FORM_PILL_TONES` matches `includes("古詩")`, so it is drawn with the 古詩 pill (checked in the browser); the quiz never reads `form`. (2) **new dynasties in the library: 三國 (曹植), 明 (唐寅, 于謙, 錢福)**; 漢 (江南) already existed. (3) `DYNASTY_BORDERS` gained 曹植 → 漢 (born in 東漢, so 漢 would be a second defensible answer) and 羅隱 → 五代 (died 910, the 五代 period). 詠鵝 (first line 「鵝鵝鵝」, three characters) is labelled 五言古詩 and 詠雪 (four lines of seven characters, not following 格律) 七言絕句 by shape only — the labels are my judgement.
- **Versions used and the differences (the 教育局 wording was read through the search-result titles of the edb.gov.hk PDFs, see 核對方法):**
  - 七步詩: **six-line version** (「煮豆持作羹，漉豉以為汁。萁在釜下燃，豆在釜中泣。本是同根生，相煎何太急？」) — the 教育局 材料 prints the 《世說新語》 six lines; the better-known four-line version (「煮豆燃豆萁，豆在釜中泣…」) is mentioned in the 背景 only. 漉豉 (not 漉菽) follows the 教育局 wording. 作者 attribution is doubtful (not in 曹植's collection) — said in the 背景.
  - 詠雪: **梅花** (教育局; many sites have 蘆花) — the variant is named in the 背景. 金縷衣: 「勸君惜取少年時！」, 「花開堪折直須折」 (教育局); variants 「勸君須惜少年時」 / 「有花堪折直須折」 are named in the 背景; author attribution 杜秋娘 (《唐詩三百首》) vs 無名氏 (《才調集》) vs 李錡 (《樂府詩集》) is said in the 背景.
  - 明日歌: 「世人**苦**被明日累」 (教育局; other sites 若被) — named in the 背景; a distinct poem from 文嘉《今日歌》. 石灰吟: 「千錘萬**擊**」, 「若等**閑**」, 「**全**不怕」 (教育局; other editions 千錘萬鑿 / 若等閒 / 渾不怕) — 千錘萬鑿 named in the 背景. 送元二使安西: 「朝雨**裛**輕塵」 (教育局; 浥 elsewhere). 蜂: 「無限風光盡被**占**」 (教育局: 占 通 佔); last mark 「！」 as printed in the 教育局 title (RTHK handout: 「。」). 回鄉偶書（其一）: 「鬢毛**衰**」 (not 摧). 小池: 「樹**陰**」. 江南: 「魚戲蓮葉間。魚戲蓮葉東，西，南，北。」 five 「魚戲蓮葉」 lines (the 教育局 note says 重複五次).
- **核對方法與程度（如實）:** direct fetching of edb.gov.hk, zh.wikisource.org and ctext is impossible in this sandbox (DNS / egress), and WebSearch summaries decline to reproduce poem text. What was done: `WebSearch` restricted to `edb.gov.hk`, whose result **titles show the first ~100 characters of the 教育局 PDFs** (KS1_xx / KS2_xx / 積累與感興 jilei_shi_xxx), plus the summaries' statements about the 教育局 annotations; a second, independent source (RTHK handout, 詩詞 sites quoted in summaries, 《樂府詩集》 / 仇注 readings) was used for the rest. **Seen in the 教育局 title text:** 回鄉偶書, 詠鵝, 詠雪, 金縷衣, 小池, 畫雞 (all four lines), 七步詩 (first four lines), 送元二使安西 (four lines), 客至 (first four lines), 石灰吟 (four lines), 明日歌 (title only). **Not seen in full on any 教育局 page:** 江南 (title only; text from 《樂府詩集》 common wording + the 教育局 annotations), 蜂 (title only; RTHK handout + 教育局 summary agree), 明日歌 (the 教育局 title only; the ten lines are the common text, 苦 from the 教育局 note), 客至 lines 5–8 (the 教育局 annotations 市遠 / 無兼味 / 舊醅 / 餘杯 agree; 「盤飧」 and 「樽酒」 follow 仇兆鰲 / common editions, 「盤餐」 / 「尊酒」 exist in other editions), 七步詩 lines 5–6 (common text). **A human must compare these with the 教育局 PDFs.** Punctuation of lines not seen (江南, 明日歌, 客至 5–8, 七步詩 5–6) is the common one.
- **Not added (none).** All 13 named poems were added; the 不肯定 points above are text details, not reasons to leave a poem out. **官方清單覆蓋（依用戶提供數字，未逐篇再核）:** 第一學習階段 18 首詩 → all 18 now in the library (the 13 + 5 already there); 第二學習階段 14 首詩 → all 14 now in the library. **Recorded but untouched (user decision):** 涼州詞（葡萄美酒夜光杯）, 出塞, 題西林壁 are tagged `s1` in the library but are on the 第二學習階段 list; their level was not changed.
- **出題器（只改了 `DYNASTY_BORDERS`）:** read and tested, no other change was needed. 江南's 魚戲蓮葉 lines are all different (東 / 西 / 南 / 北, 間), so the existing rules already keep every answer unique: the lines occur once in the library, a wrong 下一句 / 填空 option is never a line of the same poem, 詩句配詩題 never takes a line containing 「江南」; 作者題 / 朝代題 are never asked for 江南 (佚名). 七步詩 (豆 / 釜) and 明日歌 (「明日」 in most lines) have no repeated line; 明日歌's last line contains the title word 「明日歌」 and is therefore never a 詩句配詩題 stem.
- **模擬 (500 sessions per pool with the real generator, all permanent tests):** 小五池 20 / 小六池 34 / 全部池 97 — every session 15 questions, every one of the 7 kinds at least twice, never the same kind twice in a row, 4 distinct non-empty options, 0 violations of "exactly one defensible answer", the correct option spread over the four slots (every slot 20–30 %); all 13 new poems are met in the pools that contain them (9 / 4 / 13); each new poem alone (600 sessions, 練習錯題 style): only valid questions, every kind it can have (江南: 5 kinds — no 作者題 / 朝代題; the other 12: all 7); 七步詩 and 明日歌 1500 sessions each; 曹植 never gets 漢 and 羅隱 never gets 五代 as a wrong option (1500 sessions each), while 三國 and 五代 stay normal wrong options for other authors.
- **Tests (whole suite 15 files, 406 tests; was 390):** `content.test.js` 133 → 142 (+9: the old 84 untouched by SHA-256 `9ad284ef…1868` of `JSON.stringify(POETRY.slice(0, 84))`; the 13 ids / title / author / dynasty / level / form; lines / pinyin parity; fields, annotations, no jyutping; 書面語 and no level wording; the settled wording of all 13; the polyphone pinyin; level counts 20 / 34 / 33 / 10; the 戰爭詩詞 list unchanged); `poetry-quiz.test.js` 28 → 35 (+7: pools, 3 × 500 sessions, each new poem alone, 江南 repeated-pattern lines, 七步詩 / 明日歌, the two new borders, the form pill). `level.test.js` unchanged in count (15).
  **Old assertions that had to change (the only ones):** `content.test.js` — the 10g count test (`POETRY.length` 84 → 97, the sum 84 → 97, the level counts `{ p5: 11, p6: 30, s1: 33, s2: 10 }` → `{ p5: 20, p6: 34, s1: 33, s2: 10 }`, test title); `level.test.js` — the 詩詞 test (`list.length` 84 → 97, `["p5", 11], ["p6", 30]` → `["p5", 20], ["p6", 34]`, title). Nothing in `poetry-quiz.test.js` had a hard-coded 84 / 11 / 30.
  **Mutation-checked (each made tests fail, then reverted):** (a) 蜂 `level: "s1"` → `content.test.js` (the 20 / 34 / 33 / 10 counts) and `level.test.js` (小五 19 ≠ 20) fail; (b) 詠鵝's first pinyin line one syllable short → `content.test.js` fails (「yong-e line 1」); (c) one character of 靜夜思 changed → the SHA-256 lock fails.
- **Verified (Playwright, test mode `?today=2026-10-12`, 820 and 390; only `chineseOps:test` written, `chineseOps:v1` stays `null`, console errors 0):** 詩詞學習 小五 20 rows / 小六 34 / 全部 97 / 中一 33 / 中二 10, no 「陸續加入」 note at any level; all 13 detail pages open with every line, 顯示拼音 (every pinyin line), 詞語註釋 (every term and meaning), 譯文, 背景, the form pill, 🔊 普通話 / 粵語, no horizontal overflow, text ≥ 13 px, taps ≥ 44 px; one 15-question session at 小五, 小六, 全部 and 中二 each finished with the normal result page (`attempts` +15, `sessions` +1). Not verified on a real iPad / the real CDN / the real TTS voices.
- **我自己做的決定（用戶沒有明說，請看）:** 明日歌 form 「雜言古詩」 (new value); 詠鵝 五言古詩 and 詠雪 七言絕句 labels; the two `DYNASTY_BORDERS` additions; ids and the order (appended after the old 84, in the user's list order — p5 nine first, then p6 four); 背景 sentences about authors / versions are mine and kept to facts found in the 教育局 summaries (生卒年 from the 教育局 pages: 賀知章 659–744, 羅隱 833–910, 楊萬里 1127–1206, 唐寅 1470–1523, 鄭燮 1693–1765, 王維 701–761, 杜甫 712–770, 于謙 1398–1457, 錢福 1461–1504, 曹植 192–232); 譯文 / 解釋 / 註釋 wording is mine (書面語). 客至's 背景 says the guest is 「姓崔的縣令」 from the 詩題小注 「喜崔明府相過」 — please check.
- **已知限制 / 不肯定（只記錄）:** the points under 核對方法 that were not seen on a 教育局 page (江南, 蜂, 明日歌, 客至 5–8, 七步詩 5–6); 蜂's closing 「！」 vs 「。」; 客至 盤飧 / 盤餐 and 樽酒 / 尊酒; 金縷衣 and 七步詩 authorship stays disputed (said in the 背景); no 粵拼 was added to any new poem.

### 階段 10i — 審核後修正 (Dec 2026, commit `4ce2f0c`, 已合併)
只改兩首詩嘅 `background`（`poetryContent.jsx`）加一條測試；舊 84 首（SHA-256 鎖）同其餘 11 首新詩一字未動，詩句本身一字未改。
1. **明日歌 (`ming-ri-ge`)：** 刪走整句「清代錢泳在《履園叢話》中稱讚這首詩「最妙」。」——出處核對唔到，所以唔寫。刪後 background 為「…勸人珍惜光陰，凡事及時去做，不要拖延。第五句另有版本作「世人若被明日累」，這裏採用「苦」。…」，標點通順，冇多餘空格。
2. **石灰吟 (`shi-hui-yin`)：** 「第一句另有作「千錘萬鑿」的版本；這首詩寫於何時，也有不同的說法。」改為「第一句另有作「千錘萬鑿」的版本，第三句另有作「渾不怕」的版本；這首詩寫於何時，也有不同的說法。」補上「渾不怕」異文；app 所用版本仍是教育局版（千錘萬擊、全不怕），詩句唔改。
- **用戶對照教育局原文確認：** 石灰吟（千錘萬擊／全不怕）同詠雪（梅花）同 app 版本完全一致，毋須改。
- **殘留檢查：** `poetryContent.jsx`（及全 repo 內容檔）冇「履園叢話」。
- **測試：** 舊測試冇寫死被改嘅句子（只有 `shi-hui-yin` background 含「千錘萬鑿」嗰條，仍然成立），所以冇改任何舊斷言；新增 `content.test.js` 一條（142 → 143）：明日歌 background 唔含「履園叢話」／「錢泳」／「最妙」、含「不要拖延。第五句另有版本作「世人若被明日累」」、冇空白字元；石灰吟 background 含「第三句另有作「渾不怕」的版本」；詩句仍含「粉骨碎身全不怕」。變異檢查：把《履園叢話》一句放回去，該測試失敗，已還原。全套 15 個檔案、**407 個測試**通過。
- **已知限制（用戶核對後接受，只記錄）：** ① 七步詩用六句版，冇教育局原文可對（教育局標題只見前四句）。② 江南、蜂、明日歌嘅教育局原文冇睇到（只見標題），詩文取自通行版。③ 詠鵝（五言古詩）、詠雪（七言絕句）嘅詩體標籤按外形而定，冇格律依據。④ 涼州詞（葡萄美酒夜光杯）、出塞、題西林壁官方列為小四至小六，但 app 標 `s1`，唔動。⑤ 客至 background 嘅「姓崔的縣令」來自詩題小注，用戶接受。

## 階段 10j — 成語新增 67 條（小五 +30、中二 +37）(Dec 2026) — **已審核並已合併**（Charles 核對 `d0a6ac1`，審核後修正 `8992dd9` + `b8b0c56`，以 fast-forward 合併入 master，417 個測試在 master 通過，Pages 部署成功；見本節末「審核後修正」）
Changes: `src/content/idiomContent.jsx` (67 idioms appended after the old 756 + 42 new `IDIOM_SYNONYM_GROUPS`), `src/idiomQuiz.jsx` (usage-note marker, see below), `src/IdiomModule.jsx` (detail heading for usage notes), `tests/content.test.js`, `tests/idiom-quiz.test.js`, `tests/level.test.js`, this file. No storage / backup change, no new stored field; 成語稱號 unchanged (`STAGE_SIZE` 8).
成語學習 756 → **823: 小五 100 → 130 / 小六 333 / 中一 263 / 中二 60 → 97**. **`level` 只是程式內部的篩選標記**: no screen, origin or clue says an idiom 「屬於」 a level (tested); 「中三」 appears nowhere.
- **The request named 70; 67 were added.** Three names are variant writings of idioms already in the library (the same rule as 階段 10f's 卧薪嘗膽 / 臥薪嘗膽): **紙貴洛陽 = 洛陽紙貴** (old, p6), **登峰造極 = 登峯造極** (old, p6), **惟妙惟肖 = 維妙維肖** (old, p6). They were not added (a test pins it). The duplicate test now also treats 惟/維, 峰/峯, 樑/梁, 彩/綵 as the same character. Near neighbours that ARE separate idioms and were added: 齊心協力 (old 同心協力), 夢筆生花 (old 妙筆生花, same Li Bai story — told with 「相傳」, no book), 滴水穿石 (old library has no 水滴石穿; 成語典 lists 滴水穿石 as a reference form of 水滴石穿).
- **Old 756 untouched:** `content.test.js` pins the SHA-256 of `JSON.stringify(IDIOMS.slice(0, 756))` (`788447640796088b8f93237e85661898d9f78f1644e5866b926997be9dd8e4a9`); the 67 come after them, in the order 小五 30 then 中二 37.
- **Fields:** `id` (toneless pinyin, hyphens), `idiom`, `pinyin` (tone marks, base tones, one syllable per character), `level` (`p5` / `s2`), `meaning` (one sentence, unique), `origin` (all 67 have one), `clue` (unique). **No `annotations` (粵拼) was added** — none could be verified. Traditional characters throughout (懸樑刺股 with 樑).
- **Two kinds of `origin` (the 「典」 / 「形」 split is not stored; only the marker is):** 「典」 (30 when first built, 29 after the review) = book / chapter + a short story, or 「相傳」, only what was found; 「形」 (37 when first built, 38 after the review — 過河拆橋 joined) = **`origin` starts with 「用法說明：」** and says in what situation the word is used (no story, no invented source). `自告奮勇` (listed as 典) is a 形 (only a 清 書證 《官場現形記》 exists, no story); `危如累卵` is a 形 because 成語典 (《韓非子．十過》) and other sources disagree on the book.
- **Program change (needed because the module / generator treat every `origin` as a story):** `IdiomQuiz.storyUsable(item)` is false and `IdiomQuiz.sameStory(a, b)` (after the shared-run comparison only, see 審核後修正) is false whenever an origin starts with 「用法說明：」 (exports `isUsageOrigin`, `USAGE_PREFIX`), so a usage note is never a 「故事猜成語」 stem and never counts as a shared story. `IdiomModule` detail shows the section title 「用法說明」 (text without the prefix) instead of 「出處及故事」. 故事猜成語 usable: 296 of 368 origins when first built (p5 33 / p6 148 / s1 64 / s2 51; was 266 of 301) — 295 after 過河拆橋 became a usage note in the review. Test (`idiom-quiz.test.js`) independent story check ignores usage-note origins of wrong options. **If a later batch adds 「形」 idioms, start the origin with 「用法說明：」.**
- **「典」 sources written (from search summaries of 成語典 / 漢典 — no dictionary page was opened in full):** 草船借箭 小說《三國演義》第四十六回 (marked as 小說) · 懸樑刺股 《戰國策．秦策一》(蘇秦) + 相傳 (孫敬) · 滴水穿石 《尸子》 · 開卷有益 《澠水燕談錄》 · 一言九鼎 《史記．平原君虞卿列傳》 · 同舟共濟 《孫子．九地》 · 集思廣益 《三國志．蜀書．董和傳》 · 專心致志 《孟子．告子上》 · 名列前茅 《左傳．宣公十二年》 · 出類拔萃 《孟子．公孫丑上》 · 問鼎中原 《左傳．宣公三年》 · 城下之盟 《左傳．桓公十二年》 · 假途滅虢 《左傳》僖公二年、五年 · 鳩占鵲巢 《詩經．召南．鵲巢》「維鵲有巢，維鳩居之」 · 黃雀在後 《說苑．正諫》 · 夜郎自大 《史記．西南夷列傳》 · 殺雞取卵 《伊索寓言》(成語典) · 三足鼎立 《史記．淮陰侯列傳》 · 曲突徙薪 《漢書．霍光傳》 · 兔死狗烹 《史記．越王勾踐世家》 · 鳥盡弓藏 《史記．淮陰侯列傳》 · 倚馬可待 《藝文類聚》引《典略》(阮瑀，另提袁虎) · 如履薄冰 《詩經．小雅．小旻》 · 進退維谷 《詩經．大雅．桑柔》 · 朝令夕改 晁錯〈論貴粟疏〉(《漢書．食貨志》) · 風雨飄搖 《詩經．豳風．鴟鴞》.
- **出處未核實 / 不寫書名（待人手核對）:** 懸樑刺股 的孫敬部分（相傳）· 騎虎難下（成語典《晉中興書》，漢典《晉書．溫嶠傳》，不寫書名，只寫「相傳」）· 夢筆生花（成語典《雲仙雜記》，漢典《開元天寶遺事》，不寫書名）· 胸有成竹（蘇軾〈文與可畫筼筜谷偃竹記〉與晁補之詩兩說，只寫「相傳北宋畫家文與可」）· 危如累卵（書名有分歧，改為用法說明）· 滴水穿石（成語典以水滴石穿為正形、漢典指《漢書．枚乘傳》；採《尸子》）· 名列前茅、假途滅虢、鳩占鵲巢、曲突徙薪、倚馬可待、兔死狗烹、鳥盡弓藏 依用戶指定的出處撰寫，沒有逐一另行搜尋。所有核對只有搜尋摘要。
- **兔死狗烹 / 鳥盡弓藏 / 坐井觀天 的 meaning 區分:** 兔死狗烹 meaning 寫「著重『用完即殺』」，鳥盡弓藏 寫「著重『功成被棄』」；坐井觀天 meaning 重「所見的天地狹小」（眼界狹窄），井底之蛙（舊）重「見識淺陋的人」。
- **IDIOM_SYNONYM_GROUPS 102 → 144 groups (covering 306 → 380 idioms; old groups untouched, 42 groups appended with a 階段 10j comment):** 井底之蛙／坐井觀天／以管窺天／夜郎自大 · 鼠目寸光／急功近利 · 殺雞取卵／飲鴆止渴／急功近利 · 螳螂捕蟬／黃雀在後 · 兔死狗烹／鳥盡弓藏／過河拆橋 · 如履薄冰／危如累卵／風雨飄搖 · 危如累卵／岌岌可危／危在旦夕／千鈞一髮／風雨飄搖 · 兢兢業業／小心翼翼／如履薄冰 · 出神入化／登峯造極／爐火純青 · 一氣呵成／一鼓作氣 · 維妙維肖／栩栩如生／巧奪天工 · 異口同聲／齊心協力 · 齊心協力／同心協力／萬眾一心／團結一致／眾志成城／同舟共濟／風雨同舟／群策群力 · 集思廣益／群策群力 · 津津有味／眉飛色舞 · 眉飛色舞／得意洋洋／揚揚自得／興高采烈 · 歡天喜地／興高采烈／心花怒放／手舞足蹈／喜出望外 · 提心吊膽／憂心忡忡／忐忑不安／七上八下 · 提心吊膽／膽戰心驚／心驚肉跳 · 垂頭喪氣／無精打采 · 人山人海／摩肩接踵／門庭若市／車水馬龍／絡繹不絕 · 一言九鼎／一諾千金／說一不二 · 專心致志／全神貫注／聚精會神／一心一意 · 滴水穿石／持之以恆／堅持不懈／鍥而不捨 · 懸樑刺股／鑿壁偷光／囊螢映雪／韋編三絕／手不釋卷／勤學苦練 · 出類拔萃／出人頭地／鶴立雞群／脫穎而出 · 名列前茅／獨佔鰲頭 · 自告奮勇／毛遂自薦 · 滿腹經綸／學富五車／才高八斗／才華橫溢 · 滔滔不絕／口若懸河 · 字字珠璣／一字千金 · 力透紙背／入木三分 · 明察秋毫／洞若觀火／目光如炬 · 雲泥之別／天壤之別／天淵之別 · 相形見絀／黯然失色 · 五彩繽紛／五顏六色／花團錦簇／萬紫千紅 · 胸有成竹／穩操勝券 · 曲突徙薪／未雨綢繆／防患未然／有備無患 · 夢筆生花／妙筆生花 · 進退維谷／騎虎難下 · 朝令夕改／朝三暮四／出爾反爾 · 假途滅虢／唇亡齒寒. The old groups were not edited (a wider group only removes more wrong options). The automatic guard `meaningsSimilar` additionally flags 懸樑刺股–囊螢映雪, 同舟共濟–同心協力, 出類拔萃–德才兼備, 五彩繽紛–花團錦簇, 齊心協力–群策群力, 黃雀在後–急功近利 / 螳螂捕蟬 / 殺雞取卵, 鼠目寸光–螳螂捕蟬, 兢兢業業–謙虛謹慎 / 粗心大意 / 小心翼翼, 力透紙背–入木三分.
- **Simulation (500 sessions per pool with the real generator, seeded; script in the session scratchpad, not in the repo):** 小五池 130 / 中二池 97 / 全部池 823 — every session 15 questions, 3 of each of the five kinds, no kind twice in a row, 4 distinct non-empty options (2 for 是非題), no wrong option related (group / meaning guard) to the asked idiom, every asked idiom inside the pool and **0 wrong options from another level**, the correct answer spread over the four slots (24.1–25.8 % per slot in 小五池, 24.4–25.6 % in 中二池, 24.7–25.4 % in 全部池; 是非題 50.9 / 49.1 %, 49.5 / 50.5 %, 50.1 / 49.9 %), no usage note ever used as a 故事 stem (1500 story questions per pool). The new idioms were asked 1708 / 7500 (小五池), 2797 / 7500 (中二池), 657 / 7500 (全部池).
- **Tests (whole suite 15 files, 415 tests):** `content.test.js` 143 → 150: the count test is 823 (with the 惟/維 峰/峯 樑/梁 彩/綵 variants), the origin count 158 + 54 + 58 + 31 + 67, the 10f level test now expects 130 / 333 / 263 / 97 and checks the 60 original 中二 idioms apart from the 37 new ones, the 10f origin / annotation test is restricted to the original 60; **7 new tests**: old 756 SHA-256 + order; 67 / 30 + 37 / levels / the three skipped variants; fields, pinyin syllables, unique id / meaning / clue, no annotations; origin / clue never name the idiom or 3-runs; exactly the 37 「形」 idioms start with 「用法說明：」 (old idioms never do) and 「典」 ones name a source or say 相傳; the settled facts and the sources that are deliberately not named; no level wording, colloquial words or stray 「同」. `idiom-quiz.test.js` 16 → 17 (groups 144 / 380 instead of 102 / 306, one new test: the named groups, usage notes never story stems, `related` for the named pairs; the independent story check ignores usage-note origins of wrong options). `level.test.js` (count unchanged, 15): 823 / 中二 97 / 小五 130. **Mutation-checked (each made the named test fail, then reverted):** a new idiom's pinyin one syllable short → `content.test.js` fails (「草船借箭: pinyin syllables」); one character of an old idiom changed → the SHA-256 test fails; `storyUsable` without the usage check → `idiom-quiz.test.js` fails.
- **Verified (Playwright, test mode `?today=2026-10-12`, 820 and 390; only `chineseOps:test` written, `chineseOps:v1` stays `null`, console errors 0):** 成語學習 list 小五 130 / 小六 333 / 中一 263 / 中二 97 / 全部 823 rows, no 「陸續加入」 note; all 67 new detail pages open with pinyin tiles, meaning, origin text, 🔊 普通話 / 粵語, 「開始成語猜猜」, heading 「出處及故事」 (典) or 「用法說明」 without the prefix (形), no 「中三」, no overflow, text ≥ 13 px, taps ≥ 44 px; one 15-question session per level (小五 / 小六 / 中一 / 中二 / 全部) finished with the result page, `attempts` +15, `sessions` +1. Not verified on a real iPad / the real CDN / the real TTS voices.
- **已知限制 / 不肯定（只記錄）:** every source above rests on search summaries only; 「形」 notes are written as general usage descriptions (some include an invented 例子 situation, not a quotation); 同舟共濟 / 風雨同舟 / 同心協力 / 齊心協力 are close in meaning (grouped); 夢筆生花 and 妙筆生花 tell the same story; 紙貴洛陽, 登峰造極 and 惟妙惟肖 (the request's three) are available as the old variants only.


### 階段 10j — 審核後修正 (Dec 2026, commits `8992dd9` + `b8b0c56`, 已審核並已合併, master fast-forward 自 `4416df2`)
Charles 審核 `d0a6ac1`（67 條逐條對過 meaning / origin / clue / 拼音），接受：3 條異體不加、自告奮勇和危如累卵改列「形」、近義組新增 42 組、出題器對「用法說明」的處理；**不補 3 條，維持 67 條**。只改以下三處，其他內容一字未動（舊 756 條 SHA-256 鎖仍通過）：
1. **夜郎自大 origin（id 不變）：** 「該國國君從沒離開過自己的領地，竟然問使者」→「國君因為道路不通，一向不知道漢朝有多大，竟然問使者」。原因：「從沒離開過自己的領地」核對不到出處，《史記》只講道路不通、不知漢朝廣大。origin 不含「夜郎自大」四字，也不含「夜郎」二字（測試鎖定）。
2. **過河拆橋 origin：** 由《元史》徹里帖木兒一段（人名和科舉細節）改為「用法說明：用於形容人在事情成功之後，就把曾經幫助過自己的人或事物拋開，不念舊情，甚至加以排斥，帶貶義。」原因：該出處和人物細節核對不到，依「查不到就不寫」的原則，與危如累卵同樣處理；meaning、clue 不變。因此過河拆橋由「典」變「形」：用法說明 origin 37 → 38 條，典 30 → 29 條，故事猜成語可用 origin 296 → 295。
3. **`IdiomQuiz.sameStory` 次序修正（`src/idiomQuiz.jsx`，只改這一個函數）：** 10j 原本一開頭就 `if (isUsageOrigin(a) || isUsageOrigin(b)) return false`，令題幹 origin（故事類）提到的用法說明類成語仍可做錯誤選項（例如好高騖遠的 origin 提到腳踏實地，腳踏實地曾可作為該題的錯誤選項；過河拆橋改為「形」後，隨機抽樣變動令這個舊漏洞被 `idiom-quiz.test.js` 的 5000 節測試抽中）。現在次序是：(1) `b.origin` 包含 `a.idiom` → true；(2) `a.origin` 包含 `b.idiom` → true；(3) 才判斷用法說明 → false（用法說明不參與「共同三字」比對）；(4) 其後照舊。`storyUsable` 仍排除用法說明 origin（未動），用法說明 origin 不會做題幹。
- **受影響的測試斷言（只改這幾個數字）：** `content.test.js`「形」名單 `IDIOM_10J_USAGE` +過河拆橋、用法說明 origin 條數 37 → 38（標題「29 條典」）；`idiom-quiz.test.js` 用法說明條數 37 → 38、故事可用數 `>= 296` → `>= 295`。
- **新測試（全套 415 → 417）：** `content.test.js`「idiom 10j review」（夜郎自大 origin 不含「從沒離開過」和「夜郎」、含「道路不通」「不知道漢朝有多大」；過河拆橋 origin 以「用法說明：」開頭、不含徹里帖木兒／許有壬／普化／科舉／《元史》；兩條 id 不變）；`idiom-quiz.test.js`「階段 10j review」（掃全庫：凡 A 的 origin 提到另一條成語 B，`sameStory(A, B)` 與 `sameStory(B, A)` 均為 true；好高騖遠故事題 3000 次不出現腳踏實地；用法說明 origin 都不是 `storyUsable`）。**變異測試：** 把 `sameStory` 還原成舊次序，上述兩項（5000 節測試和新測試）均失敗；還原後 0 失敗。
- **模擬（每池 500 節，真生成器，seeded）：** 小五池 130 / 中二池 97 / 全部池 823 — 每節 15 題、5 種題型各 3 題（500/500）、無連續同題型、選項無重複、無近義錯誤選項、無池外成語、**故事題 1500 題 × 4500 個錯誤選項，「題幹 origin 提到的成語做錯誤選項」= 0**、無用法說明做故事題幹；4 選項答案位置每格 24.1–25.8 %。
- **Playwright（測試模式，820 / 390，`chineseOps:v1` 保持 `null`，console 0 錯誤）：** 列表小五 130 / 小六 333 / 中一 263 / 中二 97 / 全部 823、無「陸續加入」提示；67 個詳情頁正常；夜郎自大詳情頁含新句、不含舊句；過河拆橋詳情頁標題顯示「用法說明」（沒有「出處及故事」）、含新文字、不含徹里帖木兒；各程度一節成語猜猜完成（attempts +15）。
- **已知限制（用戶核對後接受，只記錄）：**
  1. 實際新增 67 條（小五 +30、中二 +37）；3 條異體（洛陽紙貴、登峯造極、維妙維肖）本來已在庫，不補。
  2. 出處未核實（只寫「相傳」或不寫書名）：懸樑刺股（孫敬）、騎虎難下、夢筆生花、胸有成竹。
  3. 殺雞取卵的出處已核對《成語典》（《伊索寓言》〈生金蛋的雞〉）。
  4. 「形」類用法說明裏的例子情境是編寫的，不是引文。
  5. 異口同聲／齊心協力那一組近義組只是用來避免兩者同題出現，意思並非完全相同。

## 階段 10k — 核實後的 5 項小修正 (Dec 2026) — **已審核並已合併**（Charles 核對 `9ae668e`，另加註解修正 `dbcd462`，以 fast-forward 合併入 master，418 個測試在 master 通過）
只改文字，不加新內容（`historyContent.jsx`、`idiomContent.jsx`、`tests/content.test.js`、本檔；沒有動 `idiomQuiz.jsx` 或任何出題邏輯）。
1. **祖逖聞雞起舞（`zu-ti-wen-ji-qi-wu`）：** story 第一句「東晉時，祖逖和朋友睡在同一張被子裏。」→「祖逖年輕時，和朋友劉琨睡在同一張被子裏。」；後面「就把朋友劉琨踢醒」→「就把劉琨踢醒」。原因：《晉書》記聞雞起舞是祖逖、劉琨同任司州主簿時，屬西晉。`period`（東晉／十六國）、`sortYear`（313）、`sourceRef` 不變。
2. **懸樑刺股（p5）：** 「相傳東漢孫敬讀書時」→「相傳漢代孫敬讀書時」（孫敬的朝代有不同說法，「漢代」較穩妥）；蘇秦半句不變。屬 10j 新增，不在舊 756 條的 SHA-256 鎖內。
3. **夢筆生花（s2）：** origin 句末加「（見《開元天寶遺事》）」。 4. **胸有成竹（s2）：** origin 第一句句末加「（見蘇軾《文與可畫篔簹谷偃竹記》）」。
5. **西門豹治鄴、張良圯橋進履：** 已對照《史記》原文（《滑稽列傳》褚少孫補述、《留侯世家》），`sourceNote` 去掉「原文待核」字眼，改為「情節已對照《史記》原文。」，其他不變；西門豹故事的「引漳水」保持原狀（《史記》原文寫「引河水」，但該句未對照到）。
6. `historyContent.jsx` 階段 10h 的檔頭註解同步更新（西門豹、張良不再列為待核）；只改註解。
- **測試：** `HISTORY_10H_PENDING` 由 6 條減為 4 條；「西門豹 sourceNote 含『原文待核』」改為檢查「情節已對照《史記》原文」；夢筆生花、胸有成竹原本「origin 不可含《》」的斷言改為檢查新出處（危如累卵、騎虎難下仍不可含《》）；新增 1 條鎖定測試（祖逖開頭、`period` / `sortYear` / `sourceRef` 不變、懸樑刺股「漢代」、西門豹和張良 `sourceNote`）。
- **仍然「待核」：** 祖逖（擊楫一句未核到原文）、昆陽之戰、鄭成功收復台灣、鄧世昌與黃海海戰；**騎虎難下保持原狀**（只寫「相傳」，不寫書名）。
- **已知限制：** 祖逖 `sortYear` 313 疑偏早，未核實，沒有改。

## 階段 11a — 文言文選讀新增「文言字詞」練習（第一批 44 題）(Dec 2026) — **已審核並已合併**（Charles 核對題庫與原稿逐字 0 差異；審核後修正 `a88dd8d`；以 fast-forward 合併入 master，445 個測試通過）
Changes: `src/content/classicalWordContent.jsx` (new, `window.App.Content.CLASSICAL_WORD_ITEMS`), `src/classicalWordQuiz.jsx` (new, 出題邏輯，無 JSX / React → `window.App.ClassicalWordQuiz`), `src/ClassicalProseModule.jsx` (「文言字詞」入口卡片 + `WordPracticeSession`, view `"word"`), `index.html` (兩個 script tag，在 `classicalProseQuiz.jsx` 之後、`ClassicalProseModule.jsx` 之前), `tests/classical-word-quiz.test.js` (new, 27 tests), this file. `QuestionBlock`、`Storage.jsx`、`Root.jsx` 和其他模組一字未動；**沒有新增任何儲存欄位**。
- **題庫（Charles 撰寫並逐題核對，程式一字不改，錯誤選項全部由資料決定）：44 題 = 通假字 12 + 一字多義 16 + 詞類活用 16，涉及十篇課文**（論四端、愚公移山、傷仲永、賣柑者言、習慣說、楊修之死、岳飛之少年時代、鄒忌諷齊王納諫、貓捕雀、為學一首示子姪）。欄位 `id (wyc-01…44) / passageId / type (tongjia|duoyi|huoyong) / word / sentence / prompt / options (4) / answerIndex / explanation`；`sentence` 必須是該篇 `lines` 合併後的子字串，`word` 必須在 `sentence` 內（測試鎖定）。題目本身沒有 `level`，**一律跟隨所屬篇章的 level**（`ClassicalWordQuiz.itemsWithLevel`）；畫面不寫「某題屬於某級」或「教育局」。
- **出題：** 一節 10 題（`QUESTION_COUNT`），不夠就有幾多出幾多；選項每次出題重新打亂（同 `FixedQuizFlow`），`correctIndex` 隨之重算。入口放在文言文選讀列表「綜合練習」卡片下面，同樣跟隨列表的程度揀選。畫面：標示被問的字（粗體、顏色、底線）、《篇名》、題型標籤，答完顯示對錯和「解釋」。`onRecordPractice(correct, total)` 於「完成」時只呼叫一次；答錯時 `onAnswerItem(passageId, false)`（篇章層級，與 階段 9e 綜合練習一樣），答對從不移除錯題。
- **審核後兩項修正（`a88dd8d`，只改 `classicalWordQuiz.jsx` 和測試）：**
  1. **同字不重複出：** 且、賢、將、及、為、惡 每個字有 2–3 題，同一節抽到同一個字的兩題時，其中一題的選項會洩露另一題的答案（例如 wyc-17 的選項有 wyc-16 的答案「勝過、超過」；約 30% 的練習節會撞到）。`buildQuestions` 現在先 shuffle，再按 id 去重，再按 `passageId|word` 去重（保留 shuffle 後第一個），然後 slice 到 10 題；去重後不夠 10 題就有幾多出幾多，不報錯。全庫去重後有 37 個不同的字。
  2. **程度題數少於 5 就當作冇內容：** 44 題之中 43 題屬中二篇章、1 題屬中一（wyc-41，為學一首示子姪）、小五小六 0 題，原本中一一節只有 1 題。`MIN_LEVEL_QUESTIONS = 5`：具體程度篩出少於 5 題時，`poolForLevel` 回傳全部 44 題並 `empty: true`，畫面沿用現有的 `A2LevelNotice`（「中一內容陸續加入，暫時顯示全部程度的內容」）。中二（43 題）和「全部」（44 題）行為不變；UI 沒改。
- **測試（`classical-word-quiz.test.js` 27，全套 16 個檔案 445 個測試）：** 題庫完整性（44 題、id 唯一、type、options 4 個互不相同、answerIndex 0–3、sentence 為篇章子字串、word 在 sentence 內、explanation 非空、explanation 不提及選項次序）；繁體中文（自編簡體字表）、無「中三」「中二」、無粵語口語字、「同」只用於一般詞語；程度跟隨篇章、小五小六中一 empty true / 中二 43 empty false / 全部 44；門檻 4 題 vs 5 題；一節 10 題不重複、同一 (passageId, word) 600 節不撞、同字題的答案不出現在同節另一題的選項、選項真的被打亂且答案位置 15%–35%；畫面接線（讀原始碼）；index.html 載入順序；沒有新增儲存欄位、舊存檔照常載入、測試模式只寫 `chineseOps:test`。變異檢查（各令測試失敗後還原）：不去重 / 不跟程度篩選 / 答案位置不重算 / 不打亂 / 節長改 8 / 不按字去重 / 門檻改 1 / 門檻改 50。
- **Playwright（測試模式，820 和 390，審核前的版本）：** 中二、小五、小六、中一、全部各跑一節完整練習，題目、標示、解釋、完成畫面、`attempts` / `correct` / `sessions`、錯題都對，0 console error，`chineseOps:v1` 全程 `null`。審核後修正只改出題邏輯（有單元測試），沒有重跑瀏覽器。未在真 iPad 驗證。
- **仲未做：** 《大同與小康》及其餘篇章的字詞題；古今異義、虛詞、讀音題（這批沒有）。
- **已知但冇納入嘅項目（只記錄）：** 「怪」「干」兩個字因為標註有爭議，沒有出題；《鄒忌諷齊王納諫》、《為學一首示子姪》、《楊修之死》的部分標註，因為所涉句子不在庫內的節錄之中，沒有出題。
- **已知限制：** 中一（只有 1 題）、小五、小六都沒有自己的題，顯示全部 44 題加提示；同一字的多題（例如 將 ×3）每節只會抽到其中一題。

## 階段 11b — 文言字詞第二批 14 題 + 新題型「古今異義」(Dec 2026) — **已審核並已合併**（Charles 核對題庫 58 題與原稿逐字 0 差異，並自行跑全套 449 個測試全過；以 fast-forward 由 `claude/word-quiz-2` 合併入 master，`ef2af75` → `4a771a4`）
Changes: `src/content/classicalWordContent.jsx` (wyc-45 … wyc-58 appended, header comment lists `gujin`), `src/classicalWordQuiz.jsx` (`TYPE_LABEL.gujin = "古今異義"` only), `src/ClassicalProseModule.jsx` (entry-card sentence only: 「通假字、一字多義、詞類活用和古今異義」), `tests/classical-word-quiz.test.js`, this file. 出題邏輯（同字去重 `passageId|word`、`MIN_LEVEL_QUESTIONS` 5、選項打亂、錯題）、儲存欄位、其他模組一字未動。
- **第二批 14 題（題目、選項、答案、解釋逐字照 Charles 原稿）：** 大同與小康 12（通假字 4：與、知、刑、埶；古今異義 2：孤、獨；詞類活用 6：正、篤、和、賢、功、刑）+ 愛蓮說 2（詞類活用：蔓、枝）。
- **新題型 `gujin`（古今異義）：** prompt 格式「下列句子中，「X」的古義是甚麼？」，畫面標籤「文言字詞 · 古今異義」，解釋寫明古義與今義不同。
- **題庫共 58 題：** 通假字 16、一字多義 16、詞類活用 24、古今異義 2；涉及 12 篇；程度分佈 中二 55 / 中一 3（為學 1 + 愛蓮說 2）/ 小五 0 / 小六 0。「刑」有兩題（wyc-47 通假、wyc-56 活用），同字去重令同一節不會同時出現。
- **測試：** `classical-word-quiz.test.js` 27 → 31（新增：gujin 格式、第二批 id / 篇章、gujin 可出題及標籤、「刑」不同節）；舊數字 44 → 58、43 → 55、10 篇 → 12 篇等已更新；「六個字各出一題」測試限定第一批 44 題（賢、為、惡在大同與小康屬另一篇章，會被當作另一個字）。全套 16 個檔案 / **449 個測試**。
- **Playwright（測試模式，820 / 390）：** 中二、小五、小六、中一、全部各一節，卡片數字 55 / 58 與提示正確，古今異義題標籤、標示字、選項、解釋、完成畫面、統計、錯題都正常，0 console error，`chineseOps:v1` 全程 `null`。未在真 iPad 驗證。
- **仍然未做：** 荀巨伯、管寧華歆、陋室銘（教育局文件冇字詞標註，所以冇題）· 桃花源記、賣油翁（在詩詞庫，不在文言文庫，要另外決定）· 虛詞題、讀音題。
- **已知但冇納入：** 「志」（大同與小康「而有志焉」，教育局只寫「一說通「誌」」，本身不肯定，不出題）· 「怪」「干」兩個字因為標註有爭議（11a 已記）。
- **已知限制：** 中一（為學 1 題 + 愛蓮說 2 題 = 3 題）仍然少於 5 題門檻，所以揀中一會顯示全部題目加提示；古今異義只有 2 題。

## 階段 11c — 文言字詞加入《桃花源記》《賣油翁》21 題 (Dec 2026) — **已審核並已合併**（Charles 逐題核對 21 題差異 0；審核後只修正 `docs/idiom-audit.md` 一行；分支 `claude/word-quiz-3` 以 fast-forward 合併入 master，master 由 `e6e05fd` → `afbe50c`，16 個檔案／456 個測試通過）
Changes: `src/content/classicalWordPassages.jsx` (new), `src/content/classicalWordContent.jsx` (wyc-59 … wyc-79 appended, 逐字照 Charles 原稿), `src/classicalWordQuiz.jsx`, `src/ClassicalProseModule.jsx` (兩處), `index.html` (一個 script tag), `tests/classical-word-quiz.test.js`, `docs/idiom-audit.md` (+2 行), this file. 其他模組、儲存欄位、`classicalProseContent.jsx`、詩詞庫、`idiomContent.jsx` 一字未動。
- **新增檔案 `classicalWordPassages.jsx`：** 輸出 `window.App.Content.CLASSICAL_WORD_EXTRA_PASSAGES`（《桃花源記》`wyc-tao-hua-yuan-ji`、《賣油翁》`wyc-mai-you-weng`，教育局版全文，level 都是 `s1`），**只供「文言字詞」驗證原句（`sentence` 必須是 `lines` 合併後的子字串）和判斷程度**；不在文言文選讀的篇章列表、綜合練習、錯題本，也冇改動詩詞庫。載入次序：`classicalProseContent.jsx` → `classicalWordPassages.jsx` → `classicalWordContent.jsx` → `classicalWordQuiz.jsx`。
- **題庫 79 題（第一批 44 + 11b 14 + 11c 21）：** 通假字 20、一字多義 22、詞類活用 30、古今異義 7。11c 的 21 題：桃花源記 19（一字多義 6：尋×2、向×2、得×2；通假字 4：舍、具×2、要；古今異義 5：豁然開朗、交通、妻子、絕境、無論；詞類活用 4：異、窮、盡、語）+ 賣油翁 2（詞類活用：輕、射）。程度分佈：中二 55 / 中一 24（為學 1 + 愛蓮說 2 + 桃花源記 19 + 賣油翁 2）/ 小五 0 / 小六 0 / 全部 79。
- **出題邏輯：** `itemsWithLevel` 查程度時合併 `CLASSICAL_PROSE_ITEMS` 同 `CLASSICAL_WORD_EXTRA_PASSAGES`（id 不重複，有測試）；新增 `ClassicalWordQuiz.titleOf(passageId)`（先查文言文選讀，再查全文資料，查唔到回傳 ""）同 `isProsePassage(passageId)`（只在 `CLASSICAL_PROSE_ITEMS` 內為 true）。`MIN_LEVEL_QUESTIONS`（5）、同字去重（`passageId|word`）、`QUESTION_COUNT`（10）一字未改。**中一而家有 24 題（≥ 5），所以揀中一只出中一題，不再顯示「陸續加入」提示並用全部；小五、小六仍是 0 題，照舊顯示提示並用全部 79 題。**
- **畫面（`ClassicalProseModule.jsx`，只改兩行）：** 標題改用 `ClassicalWordQuiz.titleOf`（否則新兩篇冇標題）；答錯時只有 `isProsePassage(q.passageId)` 為 true 先 `onAnswerItem(q.passageId, false)`。**錯題本略過原因：** 新兩篇唔存在於 `CLASSICAL_PROSE_ITEMS`，放入文言文選讀錯題本會出現一個打唔開嘅 id（列表按 `CLASSICAL_PROSE_ITEMS` 篩選，只計數唔顯示）。答對、計分、`onRecordPractice` 照舊。畫面其他文字唔改。
- **用字：** 全文用教育局版「舍」「才」（便舍船、初極狹，才通人）；詩詞庫（`poetryContent.jsx`）嘅《桃花源記》《賣油翁》節錄用「捨」「纔」——兩邊用字唔同係已知而且有意嘅，詩詞庫唔改。
- **刻意冇做：** 虛詞題（爾、汝、吾、我、他）· 讀音題 · 詩詞庫嘅桃花源記／賣油翁（照舊）。
- **測試：** `classical-word-quiz.test.js` 31 → 38（+7）。**改動咗嘅原有測試：** ① 題庫總數／id 範圍 58 → 79（`wyc-01 … wyc-79`）② 類型數量 16/16/24/2 → 20/22/30/7 ③ 篇章數 12 → 14 同程度分佈 s1 3 → 24 ④ `itemsWithLevel` 長度 58 → 79、全部 79、中二 55、新增中一 24 ⑤ 「程度題數少於 5」測試：中一由 empty true（58 題）改為 empty false（24 題），只有小五／小六 empty true（79 題）⑥ 3000 節覆蓋 58 → 79 ⑦ 程度篩選測試加入中一池 ⑧ index.html 載入次序加入新檔、「新檔案不碰 localStorage」加入新檔 ⑨ `passageId` 對應篇章改為查「文言文選讀 + 全文資料」⑩ 11b 嘅 gujin 測試限定大同與小康兩題、11b 第二批測試限定 `slice(44, 58)` ⑪ 模組接線測試嘅答錯檢查由 `else onAnswerItem(...)` 改為 `else if (isProsePassage(...)) onAnswerItem(...)`。新增 7 個：21 題 id／篇章／類型數、全文資料只供出題用（id 不重複、不在文言文選讀、用字舍／才）、`titleOf`／`isProsePassage`、同字兩題（尋／向／得／具）3000 節不同節 + 79 題都被抽到、5 題古今異義、錯題本邏輯（見下）、新題程度為 s1。
  **錯題本測試點驗證：** React 畫面無法喺 node 掛載，所以 (1) 從原始碼讀出 `selectOption` 本體，檢查答錯只有一個 `onAnswerItem`，且受 `isProsePassage` 把關；(2) 用真嘅 `isProsePassage` 將同一段判斷寫成函數，逐題逐選項模擬點擊：答對 0 次呼叫、答錯新篇章 0 次呼叫、答錯舊篇章 1 次 `onAnswerItem(passageId, false)`。真實畫面行為由 Playwright 驗證（見報告）。
- **已知限制：** 同一字的兩題（尋、向、得、具）每節只會抽到其中一題；古今異義共 7 題；桃花源記佔中一池 24 題中的 19 題，揀中一時幾乎都係桃花源記。
- **狀態：已審核並已合併**（master `afbe50c`；審核後修正：`docs/idiom-audit.md` §4.2「依樣畫葫蘆」一行刪去誤抄的「hǔ hǔ／hū hū」，只留「輕聲 lu／lú」；馬馬虎虎一行不變）。
