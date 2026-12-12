// Shared helpers for text-to-speech (speechSynthesis) and speech recognition
// (SpeechRecognition), used by MandarinModule. Browser support for both is
// inconsistent (especially recognition, which needs mic permission and
// network access, and is unreliable/unsupported on some browsers) — every
// caller MUST handle the null/unsupported cases and offer a manual fallback.
window.App = window.App || {};

(function () {
  // ---- Voice choice -----------------------------------------------------------------------------------------
  // A Mandarin button must never read Cantonese and a Cantonese button must never fall back to a Mandarin voice
  // (the old "any zh* voice" fallback did both on an iPad that only had zh-HK installed). When there is no suitable
  // voice these return null and the caller says so on screen. `lang` / `name` of a voice are never rewritten.
  function normLang(v) {
    return ((v && v.lang) || "").toString().toLowerCase().replace(/_/g, "-");
  }
  function isChineseLang(l) {
    return /^(zh|yue|cmn)(-|$)/.test(l);
  }
  const CANTONESE_NAME_RE = /sin-?ji|aasing|粵|廣東|广东|cantonese/i;
  function isCantoneseVoice(v) {
    const l = normLang(v);
    if (!isChineseLang(l)) return false;
    return /hk|yue|canton/.test(l) || CANTONESE_NAME_RE.test((v && v.name) || "");
  }

  function pickMandarinVoice(voices) {
    const list = (voices || []).filter((v) => isChineseLang(normLang(v)) && !isCantoneseVoice(v));
    const by = (re) => list.find((v) => re.test(normLang(v)));
    return (
      by(/^(zh-cn|zh-hans-cn|cmn-cn|cmn-hans-cn|cmn-hans)$/) ||
      by(/^(zh-tw|zh-hant-tw|cmn-tw|cmn-hant-tw)$/) ||
      list[0] ||
      null
    );
  }

  function pickCantoneseVoice(voices) {
    const list = (voices || []).filter(isCantoneseVoice);
    const by = (re) => list.find((v) => re.test(normLang(v)));
    return by(/^zh-(hant-)?hk$/) || by(/^(yue|zh-yue)(-|$)/) || list[0] || null;
  }

  // Voice lists load asynchronously in most browsers; resolves once populated
  // (or after a short timeout, with whatever's available at that point).
  function getVoicesAsync() {
    return new Promise((resolve) => {
      if (!window.speechSynthesis) {
        resolve([]);
        return;
      }
      let voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        resolve(voices);
        return;
      }
      const handler = () => {
        voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
          window.speechSynthesis.removeEventListener("voiceschanged", handler);
          resolve(voices);
        }
      };
      window.speechSynthesis.addEventListener("voiceschanged", handler);
      setTimeout(() => {
        window.speechSynthesis.removeEventListener("voiceschanged", handler);
        resolve(window.speechSynthesis.getVoices());
      }, 1000);
    });
  }

  // Calls cb(voices) at the moment a button is pressed: at once (synchronously — iOS wants speak() inside the tap)
  // when the list is already loaded, otherwise as soon as it loads or after getVoicesAsync's 1 s timeout.
  // Never uses a list remembered from an earlier moment.
  function withVoices(cb) {
    const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
    const now = synth && synth.getVoices ? synth.getVoices() : [];
    if (now && now.length > 0) {
      cb(now);
      return;
    }
    getVoicesAsync().then(cb);
  }

  // `fallbackLang` is used when no matching voice was found at all (e.g. no
  // zh-HK voice installed) — still hints the right language to the engine
  // rather than silently defaulting to zh-CN for a Cantonese request.
  function speak(text, voice, fallbackLang) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    if (voice) {
      utter.voice = voice;
      utter.lang = voice.lang;
    } else {
      utter.lang = fallbackLang || "zh-CN";
    }
    utter.rate = 0.85;
    window.speechSynthesis.speak(utter);
  }

  // ---- Chunked read-aloud player (pause / resume / stop) -------------------
  // Used by AudioButtons. speechSynthesis.pause()/resume() are unreliable on
  // iOS Safari, and long single utterances stop part-way on iOS / Chrome, so the
  // text is cut into sentence-sized chunks that are queued one at a time.
  //   pause  = cancel the current chunk and remember its index
  //   resume = read again from the START of that chunk
  // Pure JavaScript (no React) so tests can drive it with a fake speechSynthesis.
  const SENTENCE_END = "。！？；\n";
  const CLOSERS = "」』”’）)";
  const MAX_CHUNK = 60;
  const HAS_WORD = /[㐀-鿿A-Za-z0-9]/;

  // Returns chunks whose concatenation is exactly `text`; no empty chunk.
  function splitIntoChunks(text, maxLen) {
    const max = maxLen || MAX_CHUNK;
    const src = String(text == null ? "" : text);
    if (!src) return [];
    // 1. sentences: cut after 。！？； or a newline (plus any closing quotes / further enders right after)
    const sentences = [];
    let cur = "";
    for (let i = 0; i < src.length; i++) {
      cur += src[i];
      if (SENTENCE_END.indexOf(src[i]) >= 0) {
        while (i + 1 < src.length && (CLOSERS.indexOf(src[i + 1]) >= 0 || SENTENCE_END.indexOf(src[i + 1]) >= 0)) {
          cur += src[++i];
        }
        sentences.push(cur);
        cur = "";
      }
    }
    if (cur) sentences.push(cur);
    // 2. a piece with nothing to pronounce (spaces, 「……」, a lone 」) joins its neighbour
    const merged = [];
    let carry = "";
    for (const s of sentences) {
      if (!HAS_WORD.test(s)) {
        if (merged.length) merged[merged.length - 1] += s;
        else carry += s;
      } else {
        merged.push(carry + s);
        carry = "";
      }
    }
    if (carry) merged.push(carry);
    // 3. a long sentence is cut after ，、 and the pieces are packed up to `max`
    const out = [];
    for (const s of merged) {
      if (s.length <= max) {
        out.push(s);
        continue;
      }
      const pieces = [];
      let p = "";
      for (let i = 0; i < s.length; i++) {
        p += s[i];
        if (s[i] === "，" || s[i] === "、") {
          while (i + 1 < s.length && CLOSERS.indexOf(s[i + 1]) >= 0) p += s[++i];
          pieces.push(p);
          p = "";
        }
      }
      if (p) pieces.push(p);
      let acc = "";
      for (const piece of pieces) {
        if (acc && acc.length + piece.length > max) {
          out.push(acc);
          acc = "";
        }
        acc += piece;
      }
      if (acc) out.push(acc);
    }
    return out;
  }

  // Only one player reads at a time: starting a new one stops the previous one.
  let activePlayer = null;

  // opts.env (all optional, for tests): { synth, Utterance, win, doc }
  // opts.onState(state, info): state = "idle" | "playing" | "paused", info = { label }
  function createSpeechPlayer(opts) {
    const o = opts || {};
    const env = o.env || {};
    const synth = env.synth !== undefined ? env.synth : typeof window !== "undefined" ? window.speechSynthesis : null;
    const Utt = env.Utterance || (typeof SpeechSynthesisUtterance !== "undefined" ? SpeechSynthesisUtterance : null);
    const win = env.win !== undefined ? env.win : typeof window !== "undefined" ? window : null;
    const doc = env.doc !== undefined ? env.doc : typeof document !== "undefined" ? document : null;
    let onState = o.onState || null;

    let state = "idle";
    let chunks = [];
    let index = 0;
    let gen = 0; // bumped on every cancel; a late callback of an older utterance is ignored
    let current = null; // keep a reference so the engine cannot garbage-collect the utterance before it ends
    let voice = null;
    let fallbackLang = "zh-CN";
    let label = "";
    let destroyed = false;
    let listening = false;
    const self = {};

    function setState(s) {
      state = s;
      if (onState) onState(state, { label: state === "idle" ? "" : label });
    }
    function cancelEngine() {
      gen++;
      current = null;
      if (synth) {
        try {
          synth.cancel();
        } catch (e) {}
      }
    }
    function onHide() {
      if (state !== "idle") self.stop();
    }
    function onVisibility() {
      if (doc && doc.visibilityState === "hidden") onHide();
    }
    function listen() {
      if (listening) return;
      listening = true;
      if (win && win.addEventListener) win.addEventListener("pagehide", onHide);
      if (doc && doc.addEventListener) doc.addEventListener("visibilitychange", onVisibility);
    }
    function unlisten() {
      if (!listening) return;
      listening = false;
      if (win && win.removeEventListener) win.removeEventListener("pagehide", onHide);
      if (doc && doc.removeEventListener) doc.removeEventListener("visibilitychange", onVisibility);
    }

    function speakChunk() {
      if (destroyed || state !== "playing") return;
      if (index >= chunks.length) {
        index = 0;
        chunks = [];
        current = null;
        unlisten();
        if (activePlayer === self) activePlayer = null;
        setState("idle");
        return;
      }
      const myGen = gen;
      const u = new Utt(chunks[index]);
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang;
      } else {
        u.lang = fallbackLang;
      }
      u.rate = 0.85;
      u.onend = function () {
        if (myGen !== gen) return; // stale: this chunk was cancelled (pause / stop / new play)
        index++;
        speakChunk();
      };
      u.onerror = function () {
        if (myGen !== gen) return; // cancel() makes the engine report an error for the old chunk — not a failure
        self.stop();
      };
      current = u;
      synth.speak(u);
    }

    self.play = function (text, playOpts) {
      if (destroyed || !synth || !Utt) return false;
      const po = playOpts || {};
      const list = splitIntoChunks(text);
      if (activePlayer && activePlayer !== self) activePlayer.stop();
      cancelEngine();
      if (!list.length) {
        index = 0;
        chunks = [];
        if (state !== "idle") setState("idle");
        return false;
      }
      activePlayer = self;
      chunks = list;
      index = 0;
      voice = po.voice || null;
      fallbackLang = po.lang || "zh-CN";
      label = po.label || "";
      listen();
      setState("playing");
      speakChunk();
      return true;
    };
    self.pause = function () {
      if (destroyed || state !== "playing") return;
      cancelEngine(); // keep `index`: resume re-reads this chunk from its start
      setState("paused");
    };
    self.resume = function () {
      if (destroyed || state !== "paused") return;
      if (activePlayer && activePlayer !== self) activePlayer.stop();
      activePlayer = self;
      cancelEngine();
      setState("playing");
      speakChunk();
    };
    self.stop = function () {
      if (destroyed) return;
      const was = state;
      if (was !== "idle" || activePlayer === self) cancelEngine();
      else gen++;
      index = 0;
      chunks = [];
      unlisten();
      if (activePlayer === self) activePlayer = null;
      if (was !== "idle") setState("idle");
    };
    self.destroy = function () {
      if (destroyed) return;
      onState = null; // no callback may reach an unmounted component
      if (state !== "idle" || activePlayer === self) cancelEngine();
      else gen++;
      unlisten();
      if (activePlayer === self) activePlayer = null;
      destroyed = true;
      state = "idle";
      chunks = [];
      index = 0;
    };
    self.getState = function () {
      return state;
    };
    self.getIndex = function () {
      return index;
    };
    return self;
  }

  // Strips tone-mark diacritics and non-letter characters so pinyin typed
  // without tone marks (or with different spacing) still matches.
  // Built from numeric char codes (0x0300-0x036f = combining diacritical
  // marks) rather than a "̀" regex literal, to sidestep any tooling
  // that might mangle backslash-u escapes when this file is edited.
  const DIACRITICS_RE = new RegExp("[" + String.fromCharCode(0x0300) + "-" + String.fromCharCode(0x036f) + "]", "g");

  function normalizePinyin(s) {
    return (s || "")
      .toString()
      .toLowerCase()
      .normalize("NFD")
      .replace(DIACRITICS_RE, "")
      .replace(/[^a-z]/g, "");
  }

  function normalizeHanzi(s) {
    return (s || "").toString().replace(/[，。！？、\s,.!?]/g, "");
  }

  function isRecognitionSupported() {
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  function createRecognizer() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    const rec = new SR();
    rec.lang = "zh-CN";
    rec.interimResults = false;
    rec.maxAlternatives = 3;
    return rec;
  }

  window.App.SpeechUtils = {
    pickMandarinVoice,
    pickCantoneseVoice,
    getVoicesAsync,
    withVoices,
    speak,
    splitIntoChunks,
    createSpeechPlayer,
    normalizePinyin,
    normalizeHanzi,
    isRecognitionSupported,
    createRecognizer,
  };
})();
