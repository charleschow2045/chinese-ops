// Shared 🔊 普通話 / 🔊 粵語 pronunciation buttons, built for Module 5's
// per-character pinyin cards and reused across most modules so they get the
// same read-aloud capability without duplicating the voice-loading logic.
//
// Reading is controlled by a chunked player (`SpeechUtils.createSpeechPlayer`, see
// speechUtils.jsx): idle = the two 🔊 buttons; playing = ⏸ 暫停 + ⏹ 停止; paused =
// ▶ 繼續 + ⏹ 停止. Leaving the page (unmount, text change, pagehide / tab hidden)
// always stops the reading. This file is only the screen; all logic lives in the player.
window.App = window.App || {};

(function () {
  const { useState, useEffect, useRef } = React;
  const { InkButton, MODULE_ACCENTS } = window.App.UI;
  const { withVoices, pickMandarinVoice, pickCantoneseVoice, createSpeechPlayer } = window.App.SpeechUtils;

  const NO_MANDARIN = "此裝置未找到普通話語音，朗讀可能不是普通話。可到 設定 → 輔助使用 → 朗讀內容 → 聲音 → 中文 下載。";
  const NO_CANTONESE = "此裝置未找到粵語語音，朗讀可能不是粵語。可到 設定 → 輔助使用 → 朗讀內容 → 聲音 → 中文 下載粵語語音。";

  const LINE = { fontSize: 14, lineHeight: "20px", marginTop: 4, color: window.App.UI.A2.sub, fontFamily: window.App.UI.A2.font, overflowWrap: "anywhere" };

  // `text` is read aloud in full on each button press; `accent` is a
  // MODULE_ACCENTS entry (see theme.jsx) matching the calling module's own
  // color family, so these buttons always sit in the same palette as the
  // rest of that module rather than a fixed legacy color.
  function AudioButtons({ text, accent, className = "" }) {
    const [play, setPlay] = useState({ state: "idle", label: "" });
    const [notice, setNotice] = useState(""); // shown only after a tap; kept until the next tap
    const [voiceText, setVoiceText] = useState("");
    const playerRef = useRef(null);

    // one player per button group; destroyed (and the speech cancelled) when it unmounts
    useEffect(() => {
      const p = createSpeechPlayer({ onState: (state, info) => setPlay({ state, label: info.label }) });
      playerRef.current = p;
      return () => {
        p.destroy();
        playerRef.current = null;
      };
    }, []);

    // a different text (another story / poem shown by the same component) must not keep reading the old one
    useEffect(() => {
      return () => {
        if (playerRef.current) playerRef.current.stop();
      };
    }, [text]);

    // The voice list is read at the moment of the tap (never from a list remembered at mount, which may have been empty).
    // No suitable voice → the engine is still asked with `lang`, and a notice says the reading may be in the wrong language.
    function start(kind) {
      const mandarin = kind === "mandarin";
      withVoices((voices) => {
        const p = playerRef.current;
        if (!p) return; // unmounted while the voice list was loading
        const voice = mandarin ? pickMandarinVoice(voices) : pickCantoneseVoice(voices);
        const lang = mandarin ? "zh-CN" : "zh-HK";
        setNotice(voice ? "" : mandarin ? NO_MANDARIN : NO_CANTONESE);
        setVoiceText(voice ? `${voice.name}（${voice.lang}）` : `系統預設（${lang}）`);
        p.play(text, { voice, lang, label: mandarin ? "普通話" : "粵語" });
      });
    }
    const a = accent || MODULE_ACCENTS.essay;
    const player = () => playerRef.current;

    let buttons;
    let status = "";
    if (play.state === "playing") {
      status = `正在朗讀（${play.label}）`;
      buttons = (
        <>
          <InkButton accent={a} className="flex-1 !py-2 !text-sm" onClick={() => player() && player().pause()}>
            ⏸ 暫停
          </InkButton>
          <InkButton accent={a} className="flex-1 !py-2 !text-sm" onClick={() => player() && player().stop()}>
            ⏹ 停止
          </InkButton>
        </>
      );
    } else if (play.state === "paused") {
      status = "已暫停";
      buttons = (
        <>
          <InkButton accent={a} className="flex-1 !py-2 !text-sm" onClick={() => player() && player().resume()}>
            ▶ 繼續
          </InkButton>
          <InkButton accent={a} className="flex-1 !py-2 !text-sm" onClick={() => player() && player().stop()}>
            ⏹ 停止
          </InkButton>
        </>
      );
    } else {
      buttons = (
        <>
          <InkButton
            accent={a}
            className="flex-1 !py-2 !text-sm"
            onClick={() => start("mandarin")}
          >
            🔊 普通話
          </InkButton>
          <InkButton
            accent={a}
            className="flex-1 !py-2 !text-sm"
            onClick={() => start("cantonese")}
          >
            🔊 粵語
          </InkButton>
        </>
      );
    }

    return (
      <div className={className}>
        <div className="flex gap-2">{buttons}</div>
        {/* the status line is always rendered (fixed height) so the layout does not jump when reading starts */}
        <div aria-live="polite" style={{ ...LINE, minHeight: 20 }}>
          {status}
        </div>
        {play.state !== "idle" && voiceText && <div style={LINE}>語音：{voiceText}</div>}
        {notice && (
          <div role="status" style={{ ...LINE, color: window.App.UI.A2.hot, marginTop: 4 }}>
            {notice}
          </div>
        )}
      </div>
    );
  }

  window.App.AudioButtons = AudioButtons;
})();
