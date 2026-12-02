/* translate.js — 翻譯分頁（漢 → 蒙 / 蒙 → 漢）
 *
 * 紅線約束：
 *   1. 翻譯端點唯一允許 Index-Translate 免費公共網關（https://index-translate.bilibili.com/v1），硬鎖定白名單；
 *   2. 絕不在本地編造譯文，失敗則提示並提供離線詞庫逐詞對照；
 *   3. 譯文與源文均支援逐詞點擊（蒙文詞自動走變格還原彈出本詞釋義與變格標註）。
 */
(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function t(k, v) { return window.I18N ? window.I18N.t(k, v) : k; }
  function HV() { return window.HV || {}; }

  var CFG_KEY = "hanmn.ai.cfg";
  var DEF = {
    base: "https://index-translate.bilibili.com/v1",
    model: "Index-Translate-35B-A3B",
    key: "EMPTY"
  };

  function loadCfg() {
    var c = {};
    try { c = JSON.parse(localStorage.getItem(CFG_KEY) || "{}") || {}; } catch (e) { c = {}; }
    var base = c.base || DEF.base;
    if (String(base).indexOf("index-translate.bilibili.com") < 0) base = DEF.base;
    return { base: base, model: c.model || DEF.model, key: DEF.key };
  }
  function saveCfg(c) {
    try { localStorage.setItem(CFG_KEY, JSON.stringify(c)); } catch (e) {}
  }

  var st = { view: "dict", dir: "zh2mn", script: "hans", busy: false, out: "", meta: "", offline: false };
  try {
    var v0 = localStorage.getItem("hanmn.view");
    var d0 = localStorage.getItem("hanmn.ai.dir");
    var s0 = localStorage.getItem("hanmn.ai.script");
    if (v0 === "dict" || v0 === "ai" || v0 === "tr") st.view = v0;
    if (d0 === "zh2mn" || d0 === "mn2zh") st.dir = d0;
    if (s0 === "hans" || s0 === "hant") st.script = s0;
  } catch (e) {}

  function saveState() {
    try {
      localStorage.setItem("hanmn.view", st.view);
      localStorage.setItem("hanmn.ai.dir", st.dir);
      localStorage.setItem("hanmn.ai.script", st.script);
    } catch (e) {}
  }

  function setView(v) {
    if (v !== "dict" && v !== "ai" && v !== "tr") v = "dict";
    st.view = v;
    saveState();
    document.querySelectorAll("#tabs .tab").forEach(function (b) {
      var on = b.getAttribute("data-view") === v;
      b.classList.toggle("on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    $("dictBar").hidden = v !== "dict";
    $("dictView").hidden = v !== "dict";
    $("aiBar").hidden = v !== "ai";
    $("aiView").hidden = v !== "ai";
    var trBar = $("trBar"), trView = $("trView");
    if (trBar) trBar.hidden = v !== "tr";
    if (trView) trView.hidden = v !== "tr";
    if (v === "ai" && window.DeclQuery && !window.DeclQuery.ready()) {
      window.DeclQuery.ensure(function () {});
    }
    var cntEl = $("count");
    if (cntEl) {
      var meta = window.LEX_META || {};
      var totalN = (meta.entries || 0) + (meta.mnEntries || 0);
      if (v === "tr") cntEl.textContent = t("foot_tr");
      else if (v === "ai" && totalN) cntEl.textContent = t("foot_ai", { n: totalN.toLocaleString() });
      else if (v === "dict" && (!($("q") && $("q").value.trim())) && totalN) cntEl.textContent = t("foot_count", { n: totalN.toLocaleString() });
    }
  }

  function syncDirUI() {
    document.querySelectorAll("#dirSeg button").forEach(function (b) {
      b.classList.toggle("on", b.getAttribute("data-dir") === st.dir);
    });
    document.querySelectorAll("#scriptSeg button").forEach(function (b) {
      b.classList.toggle("on", b.getAttribute("data-script") === st.script);
    });
    $("scriptSeg").hidden = st.dir !== "mn2zh";
    var src = $("src");
    src.classList.toggle("mn", st.dir === "mn2zh");
    src.setAttribute("placeholder", t(st.dir === "zh2mn" ? "ai_src_ph_zh2mn" : "ai_src_ph_mn2zh"));
  }

  function updateCount() {
    var v = $("src").value;
    $("srcCount").textContent = v.length > 400 ? t("ai_len_warn", { n: v.length }) : String(v.length);
    $("clearSrc").hidden = !v.length;
  }

  function renderTokensHTML(text, lang) {
    var hv = HV();
    if (hv.renderTokens) return hv.renderTokens(text, lang);
    var segs = lang === "zh"
      ? (hv.segZh ? hv.segZh(text) : [{ t: text, w: false }])
      : (hv.segMn ? hv.segMn(text) : [{ t: text, w: false }]);
    return segs.map(function (s) {
      if (!s.w) return esc(s.t);
      return '<span class="tok" data-lang="' + lang + '" data-w="' + esc(s.t) + '">' + esc(s.t) + '</span>';
    }).join("");
  }

  function buildPrompt(text) {
    if (st.dir === "zh2mn") {
      return "请把下面这段话翻译成自然、地道的现代喀尔喀蒙古语（西里尔蒙文）。只输出西里尔蒙文译文，不要拉丁转写，不要解释，不要引号：\n\n" + text;
    }
    if (st.script === "hant") {
      return "請把下面這段西里爾蒙文翻譯成自然流暢的現代漢語。必須全部使用繁體漢字，不要出現簡體字，請以「漢文／漢語」稱呼漢語，不要解釋：\n\n" + text;
    }
    return "请把下面这段西里尔蒙文翻译成自然流畅的现代汉语。必须全部使用简体汉字，请以「汉文／汉语」称呼汉语，不要解释：\n\n" + text;
  }

  var HIST_AI_KEY = "hanmn.hist.ai";
  function getAiHist() {
    try { return JSON.parse(localStorage.getItem(HIST_AI_KEY) || "[]") || []; } catch (e) { return []; }
  }
  function pushAiHist(src, out, dir) {
    var arr = getAiHist().filter(function (x) { return x.s !== src; });
    arr.unshift({ s: src.slice(0, 120), o: out.slice(0, 200), d: dir });
    try { localStorage.setItem(HIST_AI_KEY, JSON.stringify(arr.slice(0, 8))); } catch (e) {}
    renderAiHist();
  }
  function renderAiHist() {
    var box = $("histAi");
    var arr = getAiHist();
    if (!arr.length) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = '<div class="hist-head"><span>' + esc(t("hist_ai")) + '</span>' +
      '<button type="button" class="linky" id="clearHistAi">' + esc(t("hist_clear")) + '</button></div>' +
      '<div class="hist-chips">' + arr.map(function (it, idx) {
        return '<button type="button" class="chip" data-ai-hist="' + idx + '">' + esc(it.s.slice(0, 22)) + (it.s.length > 22 ? "…" : "") + '</button>';
      }).join("") + '</div>';
  }

  function showOut(text, meta, isOffline) {
    st.out = text;
    st.meta = meta || "";
    st.offline = !!isOffline;
    $("err").hidden = true;
    $("out").hidden = false;
    var targetLang = st.dir === "zh2mn" ? "mn" : "zh";
    $("outLabel").textContent = st.dir === "zh2mn"
      ? t("ai_out_mn")
      : (st.script === "hant" ? t("ai_out_zh_hant") : t("ai_out_zh"));
    $("outMeta").textContent = isOffline ? t("ai_out_offline") : (meta || "");
    var tokEl = $("tokens");
    tokEl.className = "tokline " + targetLang;
    tokEl.innerHTML = renderTokensHTML(text, targetLang);
  }

  function normMnInput(s) {
    if (window.MnScript && window.MnScript.hasTrad && window.MnScript.hasTrad(s)) {
      return window.MnScript.tradToCyr(s);
    }
    return s;
  }

  function offlineLookup(srcText) {
    var hv = HV();
    if (st.dir === "zh2mn" && hv.segZh) {
      var segs = hv.segZh(srcText);
      return segs.map(function (s) {
        if (!s.w) return s.t;
        var idx = hv.bySimp.has(s.t) ? hv.bySimp.get(s.t) : (hv.byTrad.has(s.t) ? hv.byTrad.get(s.t) : -1);
        if (idx > -1) {
          var sense = String(hv.ZM[idx][3] || "").split("；")[0];
          if (sense) return sense;
        }
        return s.t;
      }).join(" ");
    }
    var cyrSrc = normMnInput(srcText);
    var msegs = hv.segMn ? hv.segMn(cyrSrc) : [{ t: cyrSrc, w: true }];
    return msegs.map(function (s) {
      if (!s.w) return s.t;
      var low = s.t.toLowerCase();
      var lem = low;
      if (hv.hasMnLemma && !hv.hasMnLemma(low) && window.DeclQuery) {
        var hits = window.DeclQuery.lookup(low);
        if (hits.length) lem = hits[0][0];
      }
      var gl = hv.mnGlossText ? hv.mnGlossText(lem, st.script === "hant" ? "hant" : "hans") : "";
      return gl ? gl.split("；")[0] : s.t;
    }).join(" ");
  }

  function translate() {
    var text = $("src").value.trim();
    if (!text || st.busy) return;
    var reqText = st.dir === "mn2zh" ? normMnInput(text) : text;
    st.busy = true;
    $("go").disabled = true;
    $("go").textContent = t("ai_busy");
    $("err").hidden = true;

    var cfg = loadCfg();
    var t0 = Date.now();
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 35000) : null;

    fetch(cfg.base.replace(/\/+$/, "") + "/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + cfg.key
      },
      signal: ctrl ? ctrl.signal : undefined,
      body: JSON.stringify({
        model: cfg.model,
        messages: [{ role: "user", content: buildPrompt(reqText) }],
        temperature: 0.1,
        max_tokens: 1500,
        stream: false,
        chat_template_kwargs: { enable_thinking: false }
      })
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (d) {
      var out = ((d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content) || "").trim();
      if (!out) throw new Error("empty");
      var ms = Date.now() - t0;
      showOut(out, cfg.model + " · " + (ms / 1000).toFixed(1) + "s", false);
      pushAiHist(text, out, st.dir);
    }).catch(function (err) {
      $("out").hidden = true;
      $("err").hidden = false;
      var msg = (err && err.name === "AbortError") ? t("ai_err_timeout") : String(err && err.message || err);
      $("errMsg").textContent = t("ai_err_title", { msg: msg }) + " — " + t("ai_err_hint");
    }).finally(function () {
      if (timer) clearTimeout(timer);
      st.busy = false;
      $("go").disabled = false;
      $("go").textContent = t("ai_go");
    });
  }

  // 事件綁定
  document.querySelectorAll("#tabs .tab").forEach(function (b) {
    b.addEventListener("click", function () { setView(b.getAttribute("data-view")); });
  });
  document.querySelectorAll("#dirSeg button").forEach(function (b) {
    b.addEventListener("click", function () {
      st.dir = b.getAttribute("data-dir");
      saveState();
      syncDirUI();
    });
  });
  document.querySelectorAll("#scriptSeg button").forEach(function (b) {
    b.addEventListener("click", function () {
      st.script = b.getAttribute("data-script");
      saveState();
      syncDirUI();
    });
  });

  $("src").addEventListener("input", updateCount);
  $("src").addEventListener("keydown", function (ev) {
    if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") translate();
  });
  $("go").addEventListener("click", translate);
  $("again").addEventListener("click", translate);
  $("clearSrc").addEventListener("click", function () {
    $("src").value = "";
    updateCount();
    $("out").hidden = true;
    $("err").hidden = true;
    $("src").focus();
  });
  $("sample").addEventListener("click", function () {
    if (st.dir === "zh2mn") {
      $("src").value = "今天天气很好，我打算去图书馆看书。";
    } else {
      var s = "Өнөөдөр цаг агаар сайхан байна, би номын санд очиж ном уншина.";
      $("src").value = (window.MnScript && window.MnScript.getMode() === "trad") ? window.MnScript.cyrToTrad(s) : s;
    }
    updateCount();
  });
  $("copy").addEventListener("click", function () {
    if (!st.out || !navigator.clipboard) return;
    var clip = st.out;
    if (st.dir === "zh2mn" && window.MnScript) {
      var m = window.MnScript.getMode();
      if (m === "trad") clip = window.MnScript.cyrToTrad(st.out);
      else if (m === "both") clip = st.out + "\n" + window.MnScript.cyrToTrad(st.out);
    }
    navigator.clipboard.writeText(clip).then(function () {
      var b = $("copy");
      b.textContent = t("ai_copied");
      setTimeout(function () { b.textContent = t("ai_copy"); }, 1200);
    }).catch(function () {});
  });
  $("offline").addEventListener("click", function () {
    var text = $("src").value.trim();
    if (text) showOut(offlineLookup(text), "", true);
  });
  $("toCfg").addEventListener("click", function () { $("cfg").open = true; });

  // 翻譯設定（硬鎖定 Index-Translate 免費端點）
  function syncCfgInputs() {
    var c = loadCfg();
    $("cfgBase").value = c.base;
    $("cfgModel").value = c.model;
    $("cfgKey").value = c.key;
  }
  $("cfgSave").addEventListener("click", function () {
    var base = $("cfgBase").value.trim();
    if (base.indexOf("index-translate.bilibili.com") < 0) base = DEF.base;
    saveCfg({ base: base, model: $("cfgModel").value.trim() || DEF.model, key: DEF.key });
    syncCfgInputs();
    var b = $("cfgSave");
    b.textContent = t("ai_cfg_saved");
    setTimeout(function () { b.textContent = t("ai_cfg_save"); }, 1200);
  });
  $("cfgReset").addEventListener("click", function () {
    saveCfg(DEF);
    syncCfgInputs();
  });

  document.addEventListener("click", function (ev) {
    var hb = ev.target.closest("[data-ai-hist]");
    if (hb) {
      var arr = getAiHist();
      var item = arr[parseInt(hb.getAttribute("data-ai-hist"), 10)];
      if (item) {
        st.dir = item.d || st.dir;
        saveState();
        syncDirUI();
        $("src").value = item.s;
        updateCount();
        showOut(item.o, "", false);
      }
      return;
    }
    if (ev.target.id === "clearHistAi") {
      try { localStorage.removeItem(HIST_AI_KEY); } catch (e) {}
      renderAiHist();
    }
  });

  if (window.I18N) {
    window.I18N.onChange(function () {
      syncDirUI();
      renderAiHist();
      if (st.view === "tr" && $("count")) $("count").textContent = t("foot_tr");
      if (!$("out").hidden && st.out) showOut(st.out, st.meta, st.offline);
    });
  }
  if (window.MnScript && window.MnScript.onChange) {
    window.MnScript.onChange(function () {
      if (!$("out").hidden && st.out && st.dir === "zh2mn") showOut(st.out, st.meta, st.offline);
    });
  }

  syncCfgInputs();
  syncDirUI();
  updateCount();
  renderAiHist();
  setView(st.view);
})();
