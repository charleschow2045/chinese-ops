// 朗讀控制（暫停／停止）— SpeechUtils.splitIntoChunks and SpeechUtils.createSpeechPlayer (speechUtils.jsx), the logic behind AudioButtons.
// Driven by a fake speechSynthesis / SpeechSynthesisUtterance, so no browser or voice is needed. Runs — node tests/speech-player.test.js
// Env var SPEECH_UTILS_FILE points the test at a mutated copy of speechUtils.jsx (used for the mutation checks).
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { makeRunner } = require("./helpers");
const t = makeRunner("speech-player");
// values coming out of the vm sandbox have another Array prototype, so compare as JSON
const eq = (a, b) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b));

const FILE = process.env.SPEECH_UTILS_FILE || path.join(__dirname, "..", "src", "speechUtils.jsx");
const SOURCE = fs.readFileSync(FILE, "utf8");
const U = (() => {
  const ctx = { window: { App: {} }, console, setTimeout, clearTimeout };
  vm.createContext(ctx);
  vm.runInContext(SOURCE, ctx);
  return ctx.window.App.SpeechUtils;
})();

// A fake engine: speak() queues an utterance; `finish()` ends the one being read; cancel() drops it and — like Chrome / iOS — reports an
// error for it (optionally LATE, via `flushLate()`, to model the race where the old utterance's callback arrives after a new speak()).
function makeEnv({ lateCancelCallbacks = false } = {}) {
  const log = [];
  const synth = {
    speaking: null,
    late: [],
    spoken: [],
    cancelCount: 0,
    speak(u) {
      this.speaking = u;
      this.spoken.push(u.text);
      log.push("speak:" + u.text);
    },
    cancel() {
      this.cancelCount++;
      log.push("cancel");
      const u = this.speaking;
      this.speaking = null;
      if (u) {
        const fire = () => {
          if (u.onerror) u.onerror({ error: "canceled" });
          if (u.onend) u.onend({});
        };
        if (lateCancelCallbacks) this.late.push(fire);
        else fire();
      }
    },
    finish() {
      const u = this.speaking;
      assert(u, "nothing is being read");
      this.speaking = null;
      u.onend && u.onend({});
    },
    flushLate() {
      const l = this.late;
      this.late = [];
      l.forEach((f) => f());
    },
  };
  function Utterance(text) {
    this.text = text;
  }
  const listeners = { win: {}, doc: {} };
  const mk = (bucket) => ({
    addEventListener(n, f) {
      (bucket[n] = bucket[n] || []).push(f);
    },
    removeEventListener(n, f) {
      bucket[n] = (bucket[n] || []).filter((x) => x !== f);
    },
  });
  const win = mk(listeners.win);
  const doc = Object.assign(mk(listeners.doc), { visibilityState: "visible" });
  return { synth, Utterance, win, doc, listeners, log };
}
function makePlayer(env, states) {
  return U.createSpeechPlayer({ env, onState: (s, info) => states && states.push(s + (info && info.label ? ":" + info.label : "")) });
}
const pending = [];
const TEXT = "第一句。第二句！第三句？";

// ---- a. splitIntoChunks -------------------------------------------------------------------------------------------------------------------------
t("切句：多種標點、接返埋 === 原文、冇空 chunk", () => {
  const samples = [
    TEXT,
    "床前明月光，疑是地上霜。舉頭望明月，低頭思故鄉。",
    "他說：「今天去哪裏？」我答：「去公園。」然後我們出發了；路上很熱！\n第二段開始。\n\n第三段",
    "沒有標點的一句話",
    "……",
    "「」",
    "水調歌頭……",
    "。。。第一句。",
    "A sentence. 中英混合 text！",
    "結尾沒有句號",
    "\n\n  \n",
    " ",
  ];
  for (const s of samples) {
    const c = U.splitIntoChunks(s);
    assert.strictEqual(c.join(""), s, "join mismatch for " + JSON.stringify(s));
    for (const x of c) assert(x.length > 0, "empty chunk in " + JSON.stringify(s));
  }
  eq(U.splitIntoChunks(""), []);
  eq(U.splitIntoChunks(null), []);
  eq(U.splitIntoChunks(TEXT), ["第一句。", "第二句！", "第三句？"]);
});
t("切句：closing quote stays with its sentence; nothing-to-say pieces join a neighbour", () => {
  eq(U.splitIntoChunks("他說：「走吧。」我們走了。"), ["他說：「走吧。」", "我們走了。"]);
  eq(U.splitIntoChunks("甲。……\n乙。"), ["甲。……\n", "乙。"]);
  eq(U.splitIntoChunks("甲。\n乙。"), ["甲。\n", "乙。"]);
  for (const c of U.splitIntoChunks("……甲。\n\n乙。 ")) assert(/[一-鿿]/.test(c));
});
t("切句：long sentences are cut at ，、 and every chunk ≤ 60 when it can be", () => {
  const piece = "這是一個相當長的分句內容啊啊啊"; // 15 chars incl. nothing else
  const long = (piece + "，").repeat(12) + "結束。"; // 192+ chars, one sentence
  const c = U.splitIntoChunks(long);
  assert.strictEqual(c.join(""), long);
  assert(c.length >= 3);
  for (const x of c) assert(x.length <= 60, "too long: " + x.length);
  // 、 also cuts
  const d = ("甲乙丙丁戊己庚辛壬癸、").repeat(12) + "。";
  const dc = U.splitIntoChunks(d);
  assert.strictEqual(dc.join(""), d);
  for (const x of dc) assert(x.length <= 60);
  // no ，、 at all: cannot be cut, but nothing is lost
  const solid = "字".repeat(150) + "。";
  eq(U.splitIntoChunks(solid), [solid]);
  // a piece longer than 60 on its own stays whole, the others are still cut
  const mixed = "短，" + "字".repeat(70) + "，尾。";
  const mc = U.splitIntoChunks(mixed);
  assert.strictEqual(mc.join(""), mixed);
});
t("切句：the real texts (story / poem / prose) are never lost or empty", () => {
  const ctx = { window: { App: {} }, console };
  vm.createContext(ctx);
  for (const f of ["historyContent", "poetryContent", "classicalProseContent", "idiomContent"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "src", "content", f + ".jsx"), "utf8"), ctx);
  }
  const C = ctx.window.App.Content;
  const texts = [];
  for (const k of Object.keys(C)) {
    if (!Array.isArray(C[k])) continue;
    for (const it of C[k]) {
      if (it && typeof it.story === "string") texts.push(it.story);
      if (it && Array.isArray(it.lines) && it.lines.every((l) => typeof l === "string")) texts.push(it.lines.join(""));
      if (it && typeof it.idiom === "string") texts.push(it.idiom);
    }
  }
  assert(texts.length > 300, "found only " + texts.length + " texts");
  let tooLong = 0;
  for (const s of texts) {
    const c = U.splitIntoChunks(s);
    assert.strictEqual(c.join(""), s);
    for (const x of c) {
      assert(x.length > 0);
      if (x.length > 60 && /[，、]/.test(x.slice(0, -1))) {
        // allowed only when it is a single unbreakable piece plus its end mark(s)
        const inner = x.replace(/[。！？；\n」』”’）)]+$/, "");
        const cuts = inner.split(/(?<=[，、])/);
        if (cuts.length > 1 && cuts.every((p) => p.length <= 60)) tooLong++;
      }
    }
  }
  assert.strictEqual(tooLong, 0, "chunks that could have been cut");
});

// ---- b. play / finish -----------------------------------------------------------------------------------------------------------------------------
t("play → playing; each chunk finishing reads the next; the last one → idle", () => {
  const env = makeEnv();
  const states = [];
  const p = makePlayer(env, states);
  assert.strictEqual(p.getState(), "idle");
  assert.strictEqual(p.play(TEXT, { lang: "zh-CN", label: "普通話" }), true);
  assert.strictEqual(p.getState(), "playing");
  eq(env.synth.spoken, ["第一句。"]);
  env.synth.finish();
  eq(env.synth.spoken, ["第一句。", "第二句！"]);
  assert.strictEqual(p.getState(), "playing");
  env.synth.finish();
  env.synth.finish();
  eq(env.synth.spoken, ["第一句。", "第二句！", "第三句？"]);
  assert.strictEqual(p.getState(), "idle");
  assert.strictEqual(p.getIndex(), 0);
  eq(states, ["playing:普通話", "idle"]);
  p.destroy();
});
t("play: utterance gets the voice and its lang, or the fallback lang; empty text does nothing", () => {
  const env = makeEnv();
  const seen = [];
  const speak = env.synth.speak.bind(env.synth);
  env.synth.speak = (u) => {
    seen.push({ lang: u.lang, voice: u.voice, rate: u.rate });
    speak(u);
  };
  const p = makePlayer(env);
  const v = { lang: "zh-HK", name: "x" };
  p.play("甲。", { voice: v, lang: "zh-HK" });
  assert.strictEqual(seen[0].voice, v);
  assert.strictEqual(seen[0].lang, "zh-HK");
  assert.strictEqual(seen[0].rate, 0.85);
  p.play("乙。", { lang: "zh-HK" });
  assert.strictEqual(seen[1].voice, undefined);
  assert.strictEqual(seen[1].lang, "zh-HK");
  assert.strictEqual(p.play("", {}), false);
  assert.strictEqual(p.getState(), "idle");
  p.destroy();
  // no speechSynthesis at all: nothing happens, no error
  const q = U.createSpeechPlayer({ env: { synth: null, Utterance: env.Utterance, win: null, doc: null } });
  assert.strictEqual(q.play("甲。"), false);
  assert.strictEqual(q.getState(), "idle");
});

// ---- c. pause / resume ----------------------------------------------------------------------------------------------------------------------------
t("pause → resume restarts the SAME chunk (not from the top, not skipped)", () => {
  const env = makeEnv();
  const states = [];
  const p = makePlayer(env, states);
  p.play(TEXT, { label: "粵語" });
  env.synth.finish(); // 第一句 done, reading 第二句
  assert.strictEqual(p.getIndex(), 1);
  p.pause();
  assert.strictEqual(p.getState(), "paused");
  assert.strictEqual(p.getIndex(), 1);
  assert.strictEqual(env.synth.speaking, null);
  p.pause(); // pausing twice changes nothing
  assert.strictEqual(p.getState(), "paused");
  p.resume();
  assert.strictEqual(p.getState(), "playing");
  eq(env.synth.spoken, ["第一句。", "第二句！", "第二句！"]);
  env.synth.finish();
  env.synth.finish();
  eq(env.synth.spoken, ["第一句。", "第二句！", "第二句！", "第三句？"]);
  assert.strictEqual(p.getState(), "idle");
  eq(states, ["playing:粵語", "paused:粵語", "playing:粵語", "idle"]);
  p.resume(); // resume while idle does nothing
  assert.strictEqual(p.getState(), "idle");
  assert.strictEqual(env.synth.speaking, null);
  p.destroy();
});
t("pause while the engine reports the old chunk's end late: nothing is skipped", () => {
  const env = makeEnv({ lateCancelCallbacks: true });
  const p = makePlayer(env);
  p.play(TEXT);
  p.pause();
  p.resume();
  env.synth.flushLate(); // the cancelled chunk's error / end arrive AFTER resume has started the chunk again
  assert.strictEqual(p.getState(), "playing");
  assert.strictEqual(p.getIndex(), 0);
  eq(env.synth.spoken, ["第一句。", "第一句。"]);
  p.destroy();
});

// ---- d. stop --------------------------------------------------------------------------------------------------------------------------------------
t("stop: cancel called, idle, index reset; stop from paused works; a later play starts from the top", () => {
  const env = makeEnv();
  const states = [];
  const p = makePlayer(env, states);
  p.play(TEXT, { label: "普通話" });
  env.synth.finish();
  const before = env.synth.cancelCount;
  p.stop();
  assert(env.synth.cancelCount > before);
  assert.strictEqual(p.getState(), "idle");
  assert.strictEqual(p.getIndex(), 0);
  assert.strictEqual(env.synth.speaking, null);
  p.play(TEXT, {});
  assert.strictEqual(env.synth.spoken[env.synth.spoken.length - 1], "第一句。");
  p.pause();
  p.stop();
  assert.strictEqual(p.getState(), "idle");
  p.resume(); // nothing to resume after a stop
  assert.strictEqual(p.getState(), "idle");
  assert.strictEqual(env.synth.speaking, null);
  p.stop(); // stop while idle is harmless
  eq(states, ["playing:普通話", "idle", "playing", "paused", "idle"]);
  p.destroy();
});

// ---- e. one reader at a time ----------------------------------------------------------------------------------------------------------------------
t("starting a second player stops the first (which returns to idle)", () => {
  const env = makeEnv();
  const s1 = [];
  const s2 = [];
  const p1 = makePlayer(env, s1);
  const p2 = makePlayer(env, s2);
  p1.play("甲甲。乙乙。", { label: "普通話" });
  p2.play("丙丙。丁丁。", { label: "粵語" });
  assert.strictEqual(p1.getState(), "idle");
  assert.strictEqual(p2.getState(), "playing");
  eq(s1, ["playing:普通話", "idle"]);
  env.synth.finish();
  eq(env.synth.spoken, ["甲甲。", "丙丙。", "丁丁。"]); // p1's text never continues
  // a paused player is stopped too when another one starts, and can no longer resume over it
  const p3 = makePlayer(env);
  p3.play("戊戊。己己。");
  p3.pause();
  p2.play("庚庚。辛辛。");
  assert.strictEqual(p3.getState(), "idle");
  p3.resume();
  assert.strictEqual(p3.getState(), "idle");
  assert.strictEqual(p2.getState(), "playing");
  assert.strictEqual(env.synth.speaking.text, "庚庚。");
  p1.destroy();
  p2.destroy();
  p3.destroy();
});

// ---- f. destroy / unmount; leaving the page ----------------------------------------------------------------------------------------------------
t("destroy: cancels, no callback reaches the screen afterwards, listeners removed", () => {
  const env = makeEnv({ lateCancelCallbacks: true });
  const states = [];
  const p = makePlayer(env, states);
  p.play(TEXT, { label: "普通話" });
  assert.strictEqual((env.listeners.win.pagehide || []).length, 1);
  assert.strictEqual((env.listeners.doc.visibilitychange || []).length, 1);
  const before = env.synth.cancelCount;
  const old = env.synth.speaking;
  p.destroy();
  assert(env.synth.cancelCount > before, "destroy must cancel the speech");
  assert.strictEqual(env.synth.speaking, null);
  assert.strictEqual((env.listeners.win.pagehide || []).length, 0);
  assert.strictEqual((env.listeners.doc.visibilitychange || []).length, 0);
  const n = states.length;
  env.synth.flushLate(); // the old utterance reports in late
  old.onend && old.onend({});
  old.onerror && old.onerror({});
  assert.strictEqual(states.length, n, "no state change after destroy");
  eq(env.synth.spoken, ["第一句。"], "nothing more is read after destroy");
  p.play(TEXT);
  p.pause();
  p.resume();
  eq(env.synth.spoken, ["第一句。"], "a destroyed player stays silent");
  p.destroy();
});
t("destroying an idle player does not cancel somebody else's speech", () => {
  const env = makeEnv();
  const a = makePlayer(env);
  const b = makePlayer(env);
  a.play(TEXT);
  const c = env.synth.cancelCount;
  b.destroy();
  assert.strictEqual(env.synth.cancelCount, c);
  assert.strictEqual(a.getState(), "playing");
  a.destroy();
});
t("pagehide and a hidden tab stop the reading; a visible tab does not", () => {
  const env = makeEnv();
  const states = [];
  const p = makePlayer(env, states);
  p.play(TEXT);
  env.doc.visibilityState = "visible";
  env.listeners.doc.visibilitychange.forEach((f) => f());
  assert.strictEqual(p.getState(), "playing");
  env.doc.visibilityState = "hidden";
  env.listeners.doc.visibilitychange.forEach((f) => f());
  assert.strictEqual(p.getState(), "idle");
  assert.strictEqual(env.synth.speaking, null);
  assert.strictEqual((env.listeners.win.pagehide || []).length, 0);
  p.play(TEXT);
  p.pause();
  env.listeners.win.pagehide.forEach((f) => f());
  assert.strictEqual(p.getState(), "idle");
  eq(states, ["playing", "idle", "playing", "paused", "idle"]);
  p.destroy();
});

// ---- g. stale callbacks after cancel --------------------------------------------------------------------------------------------------------------
t("an old chunk's onend / onerror after cancel is NOT taken as 「讀完」 (stop, pause, new play)", () => {
  // stop → play again: the old utterance's late end must not advance the new reading
  {
    const env = makeEnv({ lateCancelCallbacks: true });
    const p = makePlayer(env);
    p.play(TEXT);
    p.stop();
    p.play(TEXT);
    env.synth.flushLate();
    assert.strictEqual(p.getState(), "playing");
    assert.strictEqual(p.getIndex(), 0);
    eq(env.synth.spoken, ["第一句。", "第一句。"]);
    p.destroy();
  }
  // pause: the cancelled chunk's end arrives while paused → still paused, same index, nothing new read
  {
    const env = makeEnv({ lateCancelCallbacks: true });
    const p = makePlayer(env);
    p.play(TEXT);
    env.synth.finish();
    p.pause();
    env.synth.flushLate();
    assert.strictEqual(p.getState(), "paused");
    assert.strictEqual(p.getIndex(), 1);
    eq(env.synth.spoken, ["第一句。", "第二句！"]);
    p.destroy();
  }
  // a second player starts: the first one's cancelled chunk reports in late and must not touch it
  {
    const env = makeEnv({ lateCancelCallbacks: true });
    const p1 = makePlayer(env);
    const p2 = makePlayer(env);
    p1.play("甲甲。乙乙。");
    p2.play("丙丙。丁丁。");
    env.synth.flushLate();
    assert.strictEqual(p1.getState(), "idle");
    assert.strictEqual(p2.getState(), "playing");
    eq(env.synth.spoken, ["甲甲。", "丙丙。"]);
    p1.destroy();
    p2.destroy();
  }
});
t("a real error on the current chunk ends the reading (idle) instead of looping or skipping", () => {
  const env = makeEnv();
  const p = makePlayer(env);
  p.play(TEXT);
  const u = env.synth.speaking;
  u.onerror({ error: "synthesis-failed" });
  assert.strictEqual(p.getState(), "idle");
  eq(env.synth.spoken, ["第一句。"]);
  p.destroy();
});

// ---- 揀語音 pickMandarinVoice / pickCantoneseVoice -----------------------------------------------------------------------------------------------
const V = (lang, name) => ({ lang, name: name || "voice-" + lang });
const nm = (v) => (v ? v.name : null);
const CN = V("zh-CN", "Tingting"), HK = V("zh-HK", "Sinji"), TW = V("zh-TW", "Meijia"), EN = V("en-US", "Samantha"), JA = V("ja-JP", "Kyoko");
t("揀語音 a: zh-CN + zh-HK + zh-TW → 普通話 zh-CN，粵語 zh-HK（與清單次序無關）", () => {
  for (const list of [[CN, HK, TW], [TW, HK, CN], [HK, TW, CN]]) {
    assert.strictEqual(U.pickMandarinVoice(list), CN);
    assert.strictEqual(U.pickCantoneseVoice(list), HK);
  }
});
t("揀語音 b: 只有 zh-HK → 普通話 null（不可揀粵語），粵語揀 zh-HK", () => {
  assert.strictEqual(U.pickMandarinVoice([HK]), null);
  assert.strictEqual(U.pickMandarinVoice([EN, HK, JA]), null);
  assert.strictEqual(U.pickCantoneseVoice([HK]), HK);
});
t("揀語音 c: 只有 zh-CN → 普通話 zh-CN，粵語 null（不可退而求其次用普通話）", () => {
  assert.strictEqual(U.pickMandarinVoice([CN]), CN);
  assert.strictEqual(U.pickCantoneseVoice([CN]), null);
  assert.strictEqual(U.pickCantoneseVoice([CN, TW]), null);
});
t("揀語音 d: 只有 zh-TW → 普通話 zh-TW（台灣國語），粵語 null", () => {
  assert.strictEqual(U.pickMandarinVoice([TW]), TW);
  assert.strictEqual(U.pickCantoneseVoice([TW]), null);
  assert.strictEqual(U.pickMandarinVoice([TW, HK]), TW);
});
t("揀語音 e: 底線寫法、yue-HK、zh-yue、zh-Hans-CN、cmn-*、名稱含 Sin-Ji", () => {
  assert.strictEqual(nm(U.pickMandarinVoice([V("zh_HK", "a"), V("zh_CN", "b")])), "b");
  assert.strictEqual(nm(U.pickCantoneseVoice([V("zh_CN", "b"), V("zh_HK", "a")])), "a");
  assert.strictEqual(nm(U.pickCantoneseVoice([V("yue-HK", "y")])), "y");
  assert.strictEqual(nm(U.pickCantoneseVoice([V("yue-CN", "y2")])), "y2");
  assert.strictEqual(nm(U.pickCantoneseVoice([V("zh-yue", "zy")])), "zy");
  assert.strictEqual(nm(U.pickMandarinVoice([V("yue-HK", "y"), V("zh-yue", "zy")])), null);
  assert.strictEqual(nm(U.pickMandarinVoice([V("zh-Hans-CN", "hans")])), "hans");
  assert.strictEqual(nm(U.pickMandarinVoice([V("zh-Hant-HK", "x"), V("cmn-CN", "c")])), "c");
  assert.strictEqual(nm(U.pickMandarinVoice([V("zh-Hant-HK", "x")])), null);
  // name only: a voice called Sin-Ji / Cantonese is Cantonese whatever its lang says
  assert.strictEqual(nm(U.pickMandarinVoice([V("zh-CN", "Sin-Ji")])), null);
  assert.strictEqual(nm(U.pickCantoneseVoice([V("zh-CN", "Sin-Ji")])), "Sin-Ji");
  assert.strictEqual(nm(U.pickCantoneseVoice([V("zh", "Google Cantonese")])), "Google Cantonese");
  assert.strictEqual(nm(U.pickCantoneseVoice([V("zh-CN", "粵語（香港）")])), "粵語（香港）");
  assert.strictEqual(nm(U.pickMandarinVoice([V("zh-CN", "Aasing"), V("zh-CN", "Ting-Ting")])), "Ting-Ting");
  // zh-HK beats a name-only match
  assert.strictEqual(nm(U.pickCantoneseVoice([V("zh-CN", "Sinji"), V("zh-HK", "Plain")])), "Plain");
});
t("揀語音 f/g: 空清單 → null；非中文語音被忽略；語音物件原樣返回", () => {
  assert.strictEqual(U.pickMandarinVoice([]), null);
  assert.strictEqual(U.pickCantoneseVoice([]), null);
  assert.strictEqual(U.pickMandarinVoice(null), null);
  assert.strictEqual(U.pickCantoneseVoice(undefined), null);
  assert.strictEqual(U.pickMandarinVoice([EN, JA]), null);
  assert.strictEqual(U.pickCantoneseVoice([EN, JA]), null);
  assert.strictEqual(U.pickMandarinVoice([EN, JA, CN]), CN);
  assert.strictEqual(U.pickCantoneseVoice([EN, HK, JA]), HK);
  assert.strictEqual(U.pickMandarinVoice([V("zh", "plain-zh")]).name, "plain-zh"); // bare zh is a last resort, still Mandarin
  const v = { lang: "zh_CN", name: "Ting Ting", extra: 1 };
  const got = U.pickMandarinVoice([v]);
  assert.strictEqual(got, v);
  assert.strictEqual(got.lang, "zh_CN");
  assert.strictEqual(got.name, "Ting Ting");
});
t("撳掣時取語音 (withVoices): 清單最初為空、之後載入 → 用新清單；已載入 → 即時（同步）回呼", () => {
  function load(win) {
    const ctx = { window: Object.assign({ App: {} }, win), console, setTimeout, clearTimeout };
    vm.createContext(ctx);
    vm.runInContext(SOURCE, ctx);
    return ctx.window.App.SpeechUtils;
  }
  // already loaded: synchronous, and it reads the CURRENT list every time (not one remembered earlier)
  let voices = [HK];
  const synth = { getVoices: () => voices, addEventListener() {}, removeEventListener() {} };
  const S1 = load({ speechSynthesis: synth });
  let got = null;
  S1.withVoices((v) => (got = v));
  assert.strictEqual(got.length, 1);
  voices = [HK, CN];
  S1.withVoices((v) => (got = v));
  assert.strictEqual(got.length, 2);
  assert.strictEqual(S1.pickMandarinVoice(got), CN);
  // empty at first, then voiceschanged: the callback waits and gets the new list
  let list = [];
  const handlers = [];
  const synth2 = {
    getVoices: () => list,
    addEventListener: (n, f) => n === "voiceschanged" && handlers.push(f),
    removeEventListener: (n, f) => { const i = handlers.indexOf(f); if (i >= 0) handlers.splice(i, 1); },
  };
  const S2 = load({ speechSynthesis: synth2 });
  let res = null;
  S2.withVoices((v) => (res = v));
  assert.strictEqual(res, null, "must wait while the list is empty");
  list = [HK, CN];
  handlers.slice().forEach((f) => f());
  pending.push(
    Promise.resolve().then(() => {
      assert(res, "callback after voiceschanged");
      assert.strictEqual(res.length, 2);
      assert.strictEqual(S2.pickMandarinVoice(res), CN);
    })
  );
});

// the async part of the last test is awaited here, so a failure there fails the file
Promise.all(pending).then(() => t.done(), (e) => { console.error(e); process.exit(1); });
