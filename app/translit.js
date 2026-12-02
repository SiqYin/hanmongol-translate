/* translit.js — 西里爾蒙文 ⇄ 傳統蒙文 雙向轉寫分頁
 *
 * 互動規範：
 *   1. 「轉寫」內傳統蒙文的輸入框與輸出框一律採用自上而下、從左到右豎排（writing-mode: vertical-lr）；
 *   2. 單框就地轉換：在輸入態填入原文，點擊「輸出」後同一個框直接切換為目標文字的輸出態。
 */
(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }
  function t(k, v) { return window.I18N ? window.I18N.t(k, v) : k; }

  var box = $("trBox");
  var inWrap = $("trInWrap");
  var outWrap = $("trOutWrap");
  var inp = $("trIn");
  var outEl = $("trOut");
  var outLabel = $("trOutLabel");
  var cntEl = $("trCount");
  var clearBtn = $("trClear");
  var goBtn = $("trGo");
  var editBtn = $("trEdit");
  var copyBtn = $("trCopy");
  var swapBtn = $("trSwap");
  var sampleBtn = $("trSample");
  if (!box || !inp || !outEl) return;

  var DIR_KEY = "hanmn.tr.dir";
  var st = { dir: "cyr2trad", mode: "input", outText: "" };
  try {
    var d0 = localStorage.getItem(DIR_KEY);
    if (d0 === "cyr2trad" || d0 === "trad2cyr") st.dir = d0;
  } catch (e) {}

  function updateCount() {
    var len = (inp.value || "").length;
    cntEl.textContent = String(len);
    clearBtn.hidden = !len;
    goBtn.disabled = !inp.value.trim();
  }

  function syncUI() {
    box.setAttribute("data-dir", st.dir);
    box.setAttribute("data-state", st.mode);
    document.querySelectorAll("#trDirSeg button").forEach(function (b) {
      b.classList.toggle("on", b.getAttribute("data-tr-dir") === st.dir);
    });

    var isTradIn = st.dir === "trad2cyr";
    inp.classList.toggle("tr-vert", isTradIn);
    inp.setAttribute("placeholder", t(isTradIn ? "tr_ph_t2c" : "tr_ph_c2t"));

    var isTradOut = st.dir === "cyr2trad";
    outEl.classList.toggle("tr-vert", isTradOut);
    if (outLabel) outLabel.textContent = t(isTradOut ? "tr_out_trad" : "tr_out_cyr");

    inWrap.hidden = st.mode !== "input";
    outWrap.hidden = st.mode !== "output";
    updateCount();
  }

  function setDir(d, keepInput) {
    if (d !== "cyr2trad" && d !== "trad2cyr") return;
    st.dir = d;
    st.mode = "input";
    if (!keepInput) st.outText = "";
    try { localStorage.setItem(DIR_KEY, d); } catch (e) {}
    syncUI();
  }

  function runConvert() {
    var raw = inp.value.trim();
    if (!raw || !window.MnScript) return;
    var converted = st.dir === "cyr2trad"
      ? window.MnScript.cyrToTrad(raw)
      : window.MnScript.tradToCyr(raw);
    st.outText = converted;
    st.mode = "output";
    outEl.textContent = converted;
    syncUI();
  }

  document.querySelectorAll("#trDirSeg button").forEach(function (b) {
    b.addEventListener("click", function () {
      setDir(b.getAttribute("data-tr-dir"), false);
      inp.focus();
    });
  });

  inp.addEventListener("input", updateCount);
  inp.addEventListener("keydown", function (ev) {
    if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
      ev.preventDefault();
      runConvert();
    }
  });

  goBtn.addEventListener("click", runConvert);

  editBtn.addEventListener("click", function () {
    st.mode = "input";
    syncUI();
    inp.focus();
  });

  clearBtn.addEventListener("click", function () {
    inp.value = "";
    st.outText = "";
    st.mode = "input";
    syncUI();
    inp.focus();
  });

  sampleBtn.addEventListener("click", function () {
    inp.value = st.dir === "cyr2trad"
      ? "Сайн байна уу? Монгол хэл сурч байна."
      : "ᠰᠠᠢᠨ ᠪᠠᠢᠨ\u180Eᠠ ᠤᠤ? ᠮᠣᠩᠭᠣᠯ ᠬᠡᠯᠡ ᠰᠤᠷᠴᠤ ᠪᠠᠢᠨ\u180Eᠠ.";
    updateCount();
  });

  copyBtn.addEventListener("click", function () {
    if (!st.outText || !navigator.clipboard) return;
    navigator.clipboard.writeText(st.outText).then(function () {
      copyBtn.textContent = t("tr_copied");
      setTimeout(function () { copyBtn.textContent = t("tr_copy"); }, 1200);
    }).catch(function () {});
  });

  swapBtn.addEventListener("click", function () {
    var nextDir = st.dir === "cyr2trad" ? "trad2cyr" : "cyr2trad";
    inp.value = st.outText || inp.value;
    setDir(nextDir, true);
    inp.focus();
  });

  if (window.I18N && window.I18N.onChange) {
    window.I18N.onChange(syncUI);
  }

  syncUI();
})();
