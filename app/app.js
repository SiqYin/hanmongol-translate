/* app.js — 漢蒙辭典查詞主邏輯
 *
 * 雙向查詞 + 西里爾蒙文變格／變位反查與逐格詞彙釋義：
 *   1. 漢 → 蒙：繁簡互查、拼音＋注音、詞性、西里爾蒙文釋義（每條蒙詞可展開變格與詞彙釋義）、同詞族、雙語例句；
 *   2. 蒙 → 漢：原詞與變格／變位詞均可直接輸入；命中變格詞時自動顯示原詞、標明該變格角色、並高亮對應變格釋義行；
 *   3. 所有例句漢文與蒙文逐詞可點擊彈窗查詞（蒙文單詞自動還原本詞並顯示變格標籤）。
 */
(function () {
  "use strict";

  var APP_VERSION = (window.LEX_META && window.LEX_META.version) || "0.1.1";
  var REPO_API = "https://api.github.com/repos/SiqYin/hanmongol-translate/releases/latest";
  var REPO_RELEASE_URL = "https://github.com/SiqYin/hanmongol-translate/releases/latest";

  var ZM = window.ZM || [];
  var MN2ZH = window.MN2ZH || {};
  var MNDETAIL = window.MNDETAIL || {};
  var MAX_ROWS = 60;

  var bySimp = new Map(), byTrad = new Map();
  ZM.forEach(function (e, i) {
    if (!bySimp.has(e[1])) bySimp.set(e[1], i);
    if (!byTrad.has(e[0])) byTrad.set(e[0], i);
  });

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function t(k, vars) { return window.I18N ? window.I18N.t(k, vars) : k; }
  function uiLang() { return window.I18N ? window.I18N.get() : "hans"; }
  function isHantUI() { return uiLang() === "hant"; }

  function zhLen(s) {
    return String(s).length - (String(s).match(/[\uD800-\uDBFF]/g) || []).length;
  }

  // 拼音 -> 注音
  var ZY_INIT = [["zh","ㄓ"],["ch","ㄔ"],["sh","ㄕ"],["b","ㄅ"],["p","ㄆ"],["m","ㄇ"],["f","ㄈ"],
    ["d","ㄉ"],["t","ㄊ"],["n","ㄋ"],["l","ㄌ"],["g","ㄍ"],["k","ㄎ"],["h","ㄏ"],
    ["j","ㄐ"],["q","ㄑ"],["x","ㄒ"],["r","ㄖ"],["z","ㄗ"],["c","ㄘ"],["s","ㄙ"]];
  var ZY_FIN = {"a":"ㄚ","o":"ㄛ","e":"ㄜ","ai":"ㄞ","ei":"ㄟ","ao":"ㄠ","ou":"ㄡ","an":"ㄢ","en":"ㄣ",
    "ang":"ㄤ","eng":"ㄥ","er":"ㄦ","i":"ㄧ","ia":"ㄧㄚ","ie":"ㄧㄝ","iao":"ㄧㄠ","iu":"ㄧㄡ",
    "ian":"ㄧㄢ","in":"ㄧㄣ","iang":"ㄧㄤ","ing":"ㄧㄥ","iong":"ㄩㄥ","u":"ㄨ","ua":"ㄨㄚ","uo":"ㄨㄛ",
    "uai":"ㄨㄞ","ui":"ㄨㄟ","uan":"ㄨㄢ","un":"ㄨㄣ","uang":"ㄨㄤ","ong":"ㄨㄥ","ü":"ㄩ","üe":"ㄩㄝ",
    "ue":"ㄩㄝ","üan":"ㄩㄢ","ün":"ㄩㄣ"};
  var ZY_TONE = {1:"",2:"ˊ",3:"ˇ",4:"ˋ",5:"˙"};
  var ZY_MARK = {"ā":"a","á":"a","ǎ":"a","à":"a","ē":"e","é":"e","ě":"e","è":"e","ī":"i","í":"i",
    "ǐ":"i","ì":"i","ō":"o","ó":"o","ǒ":"o","ò":"o","ū":"u","ú":"u","ǔ":"u","ù":"u","ǖ":"ü",
    "ǘ":"ü","ǚ":"ü","ǜ":"ü"};

  function zhuyinSyl(tok) {
    var m = /^([A-Za-zü:āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+)([0-5])?$/.exec(tok);
    if (!m) return "";
    var body = m[1], tone = parseInt(m[2] || "1", 10), mark = 0, erhua = false;
    if (body.length > 1 && body.slice(-1) === "r") { erhua = true; body = body.slice(0, -1); }
    body = body.replace(/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/g, function (c) {
      mark = "āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ".indexOf(c) % 4 + 1;
      return ZY_MARK[c];
    });
    if (mark) tone = mark;
    body = body.toLowerCase().replace(/u:/g, "ü");
    if (body.charAt(0) === "y") {
      var r = body.slice(1);
      body = r === "" ? "i" : (r.charAt(0) === "u" ? "ü" + r.slice(1) : (r === "ong" ? "iong" : "i" + r));
    } else if (body.charAt(0) === "w") {
      var r2 = body.slice(1);
      body = r2 ? "u" + r2 : "u";
    }
    var ini = "";
    for (var i = 0; i < ZY_INIT.length; i++) {
      if (body.indexOf(ZY_INIT[i][0]) === 0) { ini = ZY_INIT[i][1]; body = body.slice(ZY_INIT[i][0].length); break; }
    }
    var fin = "";
    if (body && !(/^[iuü]$/.test(body) && /[ㄓㄔㄕㄖㄗㄘㄙ]/.test(ini))) fin = ZY_FIN[body] || "";
    if (tone === 5) return "˙" + ini + fin + (erhua ? "ㄦ" : "");
    return ini + fin + (ZY_TONE[tone] || "") + (erhua ? "ㄦ" : "");
  }
  function zhuyin(py) { return (py || "").split(" ").map(zhuyinSyl).filter(Boolean).join(" "); }

  function sensesOf(e) { return (e[3] || "").split("；").filter(Boolean); }

  function hasCyrillic(s) { return /[\u0400-\u04FF]/.test(String(s || "")); }
  function hasTradMn(s) { return /[\u1800-\u18AF]/.test(String(s || "")); }
  function hasHan(s) { return /[\u3400-\u4dbf\u4e00-\u9fff]/.test(String(s || "")); }

  function scriptMode() {
    return (window.MnScript && window.MnScript.getMode) ? window.MnScript.getMode() : "both";
  }
  function toTrad(s) {
    return (window.MnScript && window.MnScript.cyrToTrad) ? window.MnScript.cyrToTrad(s) : String(s || "");
  }
  function toCyr(s) {
    return (window.MnScript && window.MnScript.tradToCyr) ? window.MnScript.tradToCyr(s) : String(s || "");
  }

  function renderMnText(cyr, opts) {
    var text = String(cyr == null ? "" : cyr);
    var m = scriptMode();
    if (m === "cyr") return '<span class="mn-cyr">' + esc(text) + "</span>";
    var tr = toTrad(text);
    if (m === "trad") return '<span class="mn-trad">' + esc(tr) + "</span>";
    if (opts && opts.compact) {
      return '<span class="mn-cyr">' + esc(text) + '</span> <span class="mn-dual-sep">/</span> <span class="mn-trad">' + esc(tr) + "</span>";
    }
    return '<span class="mn-dual"><span class="mn-cyr">' + esc(text) + '</span><span class="mn-trad">' + esc(tr) + "</span></span>";
  }

  function renderMnXref(cyr) {
    var m = scriptMode();
    if (m === "cyr") {
      return '<span class="mn-xref"><span class="mn-xref-lbl">' + esc(t("ref_trad")) + '</span><span class="mn-trad">' + esc(toTrad(cyr)) + "</span></span>";
    }
    if (m === "trad") {
      return '<span class="mn-xref"><span class="mn-xref-lbl">' + esc(t("ref_cyr")) + '</span><span class="mn-cyr">' + esc(cyr) + "</span></span>";
    }
    return "";
  }

  // 逐詞可點渲染：漢文例句 & 西里爾蒙文例句
  var CJK_CHAR = /[\u3400-\u4dbf\u4e00-\u9fff]/;
  function segZh(text) {
    var out = [], i = 0, n = text.length;
    while (i < n) {
      var ch = text.charAt(i);
      if (!CJK_CHAR.test(ch)) {
        var j = i;
        while (j < n && !CJK_CHAR.test(text.charAt(j))) j++;
        out.push({ t: text.slice(i, j), w: false });
        i = j;
        continue;
      }
      var hit = "", len = 1, maxL = Math.min(7, n - i);
      for (var L = maxL; L >= 2; L--) {
        var cand = text.substr(i, L);
        if (bySimp.has(cand) || byTrad.has(cand)) { hit = cand; len = L; break; }
      }
      if (!hit) { hit = ch; len = 1; }
      out.push({ t: hit, w: true });
      i += len;
    }
    return out;
  }

  function segMn(text) {
    var re = /[\u0400-\u04FF]+/g, out = [], last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) out.push({ t: text.slice(last, m.index), w: false });
      out.push({ t: m[0], w: true });
      last = m.index + m[0].length;
    }
    if (last < text.length) out.push({ t: text.slice(last), w: false });
    return out;
  }

  function renderTokens(text, lang, _forceSingleLine) {
    if (lang === "zh") {
      return segZh(text).map(function (s) {
        if (!s.w) return esc(s.t);
        return '<span class="tok" data-lang="zh" data-w="' + esc(s.t) + '">' + esc(s.t) + "</span>";
      }).join("");
    }
    var m = scriptMode();
    var segs = segMn(text);
    var cyrHtml = segs.map(function (s) {
      if (!s.w) return esc(s.t);
      return '<span class="tok" data-lang="mn" data-w="' + esc(s.t) + '">' + esc(s.t) + "</span>";
    }).join("");
    if (m === "cyr") return cyrHtml;
    var tradHtml = segs.map(function (s) {
      if (!s.w) return esc(s.t);
      return '<span class="tok mn-trad" data-lang="mn" data-w="' + esc(s.t) + '">' + esc(toTrad(s.t)) + "</span>";
    }).join("");
    if (m === "trad") return '<span class="mn-trad">' + tradHtml + "</span>";
    return '<span class="mn-dual"><span class="mn-cyr">' + cyrHtml + '</span><span class="mn-trad">' + tradHtml + "</span></span>";
  }

  // ---------- 搜尋邏輯 ----------
  function searchZh(q) {
    var exact = [], rest = [];
    var i = bySimp.has(q) ? bySimp.get(q) : (byTrad.has(q) ? byTrad.get(q) : -1);
    if (i > -1) exact.push(i);
    for (var k = 0; k < ZM.length; k++) {
      if (k === i) continue;
      var s = ZM[k][1], tr = ZM[k][0];
      if (s.indexOf(q) === 0 || tr.indexOf(q) === 0) rest.push(k);
      else if (zhLen(s) <= 6 && (s.indexOf(q) > -1 || tr.indexOf(q) > -1)) rest.push(k);
      if (rest.length > 400) break;
    }
    rest.sort(function (a, b) { return zhLen(ZM[a][1]) - zhLen(ZM[b][1]); });
    return { exact: exact, rest: rest.slice(0, MAX_ROWS) };
  }

  function searchPinyin(q) {
    var key = q.toLowerCase().replace(/[^a-z0-9ü]+/g, "");
    if (!key) return [];
    var out = [];
    for (var k = 0; k < ZM.length; k++) {
      var py = (ZM[k][2] || "").toLowerCase().replace(/[^a-z0-9ü]+/g, "");
      if (py === key || py.indexOf(key) === 0) {
        out.push(k);
        if (out.length >= 40) break;
      }
    }
    return out;
  }

  function mnKeys() {
    if (!searchMn._keys) {
      var set = new Set();
      Object.keys(MNDETAIL).forEach(function (k) { set.add(k); });
      Object.keys(MN2ZH).forEach(function (k) { set.add(k); });
      searchMn._keys = Array.from(set);
    }
    return searchMn._keys;
  }

  function hasMnLemma(lem) {
    return !!(MNDETAIL[lem] || MN2ZH[lem]);
  }

  function mnGlossText(lem, lang) {
    var d = MNDETAIL[lem];
    if (d) {
      var arr = (lang === "hant" && d.zh_t && d.zh_t.length) ? d.zh_t : d.zh;
      if (arr && arr.length) return arr.join("；");
    }
    var pairs = MN2ZH[lem];
    if (pairs && pairs.length) {
      return pairs.map(function (p) { return lang === "hant" ? p[1] : p[0]; }).slice(0, 4).join("；");
    }
    return "";
  }

  function searchMn(q) {
    var key = String(q || "").toLowerCase().trim().replace(/\s+/g, " ");
    var exact = hasMnLemma(key) ? [key] : [];
    var starts = [], contains = [];
    if (key.length >= 2) {
      var keys = mnKeys();
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (k === key) continue;
        if (k.indexOf(key) === 0 && starts.length < 30) starts.push(k);
        else if (k.indexOf(key) > -1 && contains.length < 30) contains.push(k);
      }
      starts.sort(function (a, b) { return a.length - b.length; });
      contains.sort(function (a, b) { return a.length - b.length; });
    }
    var formHits = window.DeclQuery ? window.DeclQuery.lookup(key) : [];
    return { key: key, exact: exact, starts: starts, contains: contains, formHits: formHits };
  }

  // ---------- 變格表渲染（附逐格詞彙釋義與高亮） ----------
  var NOUN_TAGS = ["nom", "gen", "dat", "acc", "abl", "ins", "com", "pl"];
  var VERB_TAGS = ["inf", "pres", "hab", "past_p", "past_c", "past_n", "past_i", "conv_j", "conv_ad", "cond", "neg_fut", "neg_past"];

  function renderDeclTable(lemma, highlightTag, baseGloss) {
    if (!window.DeclQuery || !window.MNMorph) return "";
    var tbl = window.DeclQuery.table(lemma);
    if (!tbl || !tbl[1]) return "";
    var kind = tbl[0];
    var forms = tbl[1];
    var tags = kind === "v" ? VERB_TAGS : NOUN_TAGS;
    var lang = uiLang();
    var gloss = baseGloss || mnGlossText(lemma, lang);
    var title = kind === "v" ? t("decl_verb_title") : t("decl_title");

    var rows = "";
    for (var i = 0; i < tags.length && i < forms.length; i++) {
      var tg = tags[i], fm = forms[i];
      if (!fm) continue;
      var matched = highlightTag && tg === highlightTag ? " matched" : "";
      var tagLabel = window.MNMorph.tagName(tg, lang);
      var cg = window.MNMorph.caseGloss(gloss, tg, lang);
      rows += '<tr class="decl-row' + matched + '">' +
        '<td class="decl-tag">' + esc(tagLabel) + '</td>' +
        '<td><span class="decl-form" data-mn="' + esc(fm) + '">' + renderMnText(fm, { compact: true }) + '</span></td>' +
        '<td class="decl-gloss">' + esc(cg) + '</td>' +
      '</tr>';
    }
    if (!rows) return "";
    return '<div class="decl-sec">' +
      '<div class="decl-sec-head"><span>' + esc(title) + '</span></div>' +
      '<table class="decl-table"><thead><tr>' +
        '<th>' + esc(t("decl_col_tag")) + '</th>' +
        '<th>' + esc(t("decl_col_form")) + '</th>' +
        '<th>' + esc(t("decl_col_gloss")) + '</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table>' +
    '</div>';
  }

  // ---------- 渲染卡片 ----------
  var resultsEl = document.getElementById("results");
  var emptyEl = document.getElementById("empty");
  var countEl = document.getElementById("count");
  var input = document.getElementById("q");
  var clearBtn = document.getElementById("clear");

  function renderZhHero(idx) {
    var e = ZM[idx];
    var head = isHantUI() ? e[0] : e[1];
    var altLabel = isHantUI() ? t("detail_simp") : t("detail_trad");
    var altWord = isHantUI() ? e[1] : e[0];
    var py = e[2] || "";
    var zy = zhuyin(py);
    var pos = e[4] || "";
    var ss = sensesOf(e);

    var h = '<div class="hero">';
    h += '<div class="hero-head"><div class="hz">' + esc(head) + '</div><div class="hz-side">';
    if (py) h += '<span class="py">' + esc(py) + (zy ? " · " + esc(zy) : "") + '</span>';
    if (altWord && altWord !== head) h += '<span class="trad">' + esc(altLabel) + '：' + esc(altWord) + '</span>';
    if (pos) h += '<span class="pos-tag">' + esc(pos) + '</span>';
    h += '</div></div>';

    h += '<div class="senses">';
    ss.forEach(function (mn, n) {
      var cleanMn = mn.trim();
      var firstTok = cleanMn.split(/\s+/)[0].replace(/[.,;!?()]/g, "").toLowerCase();
      h += '<div class="sense"><span class="num">' + (n + 1) + '</span>' +
        '<div class="body"><span class="mn-word" data-mn="' + esc(firstTok) + '">' + renderMnText(cleanMn) + '</span>' +
        '<button type="button" class="decl-mini-btn" data-open-mn="' + esc(firstTok) + '">' + esc(t("decl_show")) + '</button>' +
        '</div></div>';
    });
    h += '</div>';

    var exs = e[5] || (window.ZHEX && window.ZHEX[e[1]]) || null;
    if (exs && exs.length) {
      h += '<div class="det-ex"><div class="det-ex-h">' + esc(t("detail_example")) + '</div>';
      exs.slice(0, 3).forEach(function (pair, i) {
        h += '<div class="ex-item"><div class="ex-zh">' +
          renderTokens(pair[0], "zh") + '<span class="ex-n">' + (i + 1) + '</span></div>' +
          '<div class="ex-mn">' + renderTokens(pair[1], "mn") + '</div></div>';
      });
      h += '</div>';
    } else {
      h += '<div class="det-ex" id="zhex-slot" data-zh="' + esc(e[1]) + '" hidden></div>';
    }

    h += '</div>';
    return h;
  }

  function renderMnHero(lem, highlightTag, fromForm) {
    var d = MNDETAIL[lem] || {};
    var pos = d.pos || "";
    var lang = uiLang();
    var glosses = [];
    if (lang === "hant" && d.zh_t && d.zh_t.length) glosses = d.zh_t;
    else if (d.zh && d.zh.length) glosses = d.zh;
    else if (MN2ZH[lem]) glosses = MN2ZH[lem].map(function (p) { return isHantUI() ? p[1] : p[0]; });
    var baseGloss = glosses[0] || "";

    var h = '<div class="hero">';
    if (fromForm && highlightTag && window.MNMorph) {
      var lemLabel = scriptMode() === "trad" ? toTrad(lem) : lem;
      h += '<div class="decl-banner">' + esc(t("decl_from_lemma", {
        w: lemLabel,
        tag: window.MNMorph.tagName(highlightTag, lang)
      })) + '</div>';
    }
    var headShow = scriptMode() === "both" ? renderMnText(lem) : (scriptMode() === "trad" ? '<span class="mn-trad">' + esc(toTrad(lem)) + '</span>' : esc(lem));
    var xref = renderMnXref(lem);
    h += '<div class="hero-head"><div class="hz mn-big">' + headShow + '</div><div class="hz-side">';
    if (xref) h += xref;
    if (pos) h += '<span class="pos-tag">' + esc(pos) + '</span>';
    h += '</div></div>';

    if (glosses.length) {
      h += '<div class="senses">';
      glosses.slice(0, 8).forEach(function (g, n) {
        h += '<div class="sense mn-surface"><span class="num">' + (n + 1) + '</span>' +
          '<div class="body"><span class="zh-word" data-zh="' + esc(g) + '">' + esc(g) + '</span></div></div>';
      });
      h += '</div>';
    }

    if (MN2ZH[lem] && MN2ZH[lem].length) {
      h += '<div class="fam"><div class="fam-title">' + esc(t("mn_hero_label")) + '</div>';
      MN2ZH[lem].slice(0, 6).forEach(function (p) {
        var zhShow = isHantUI() ? p[1] : p[0];
        h += '<div class="fam-row" data-zh="' + esc(p[0]) + '">' +
          '<span class="fz">' + esc(zhShow) + '</span>' +
          (p[2] ? '<span class="fpy">' + esc(p[2]) + '</span>' : '') +
          '</div>';
      });
      h += '</div>';
    }

    h += '<div id="decl-slot">' + renderDeclTable(lem, highlightTag, baseGloss) + '</div>';

    var exs = window.MnExamples ? window.MnExamples.of(lem) : null;
    if (exs && exs.length) {
      h += '<div class="det-ex"><div class="det-ex-h">' + esc(t("detail_example")) + '</div>';
      exs.slice(0, 4).forEach(function (pair, i) {
        h += '<div class="ex-item"><div class="ex-zh">' + renderTokens(pair[0], "zh") +
          '<span class="ex-n">' + (i + 1) + '</span></div>' +
          '<div class="ex-mn">' + renderTokens(pair[1], "mn") + '</div></div>';
      });
      h += '</div>';
    } else {
      h += '<div class="det-ex" id="mnex-slot" data-mn="' + esc(lem) + '"><div class="ex-zh" style="font-size:12px;color:var(--muted)">' + esc(t("ex_loading")) + '</div></div>';
    }

    h += '</div>';
    return h;
  }

  function renderZhRow(idx) {
    var e = ZM[idx];
    var head = isHantUI() ? e[0] : e[1];
    return '<div class="card" data-idx="' + idx + '"><div class="row1">' +
      '<div class="hz-sm">' + esc(head) + '</div>' +
      '<div class="word"><div class="mn-sub">' + renderMnText(sensesOf(e).join("；"), { compact: true }) + '</div>' +
      (e[2] ? '<div class="py-sub">' + esc(e[2]) + '</div>' : '') + '</div>' +
    '</div></div>';
  }

  function renderMnRow(lem) {
    var gl = mnGlossText(lem, uiLang());
    return '<div class="card" data-mn-card="' + esc(lem) + '"><div class="row1">' +
      '<div class="mn-sm">' + renderMnText(lem, { compact: true }) + '</div>' +
      '<div class="word"><div class="zh-sub">' + esc(gl || "—") + '</div></div>' +
    '</div></div>';
  }

  // ---------- 延遲加載 ZHEX / MNEX / DECL ----------
  var zhexLoaded = false;
  function ensureZhExamples(cb) {
    if (zhexLoaded || window.ZHEX) { zhexLoaded = true; return cb(); }
    var s = document.createElement("script");
    s.src = "zhex.js";
    s.async = true;
    s.onload = function () { zhexLoaded = true; cb(); };
    s.onerror = function () { cb(); };
    document.head.appendChild(s);
  }

  function hydrateLazySlots() {
    var zslot = document.getElementById("zhex-slot");
    if (zslot) {
      var zhKey = zslot.getAttribute("data-zh");
      ensureZhExamples(function () {
        var cur = document.getElementById("zhex-slot");
        if (!cur || !window.ZHEX || !window.ZHEX[zhKey]) return;
        var exs = window.ZHEX[zhKey];
        var html = '<div class="det-ex-h">' + esc(t("detail_example")) + '</div>';
        exs.slice(0, 3).forEach(function (pair, i) {
          html += '<div class="ex-item"><div class="ex-zh">' + renderTokens(pair[0], "zh") +
            '<span class="ex-n">' + (i + 1) + '</span></div>' +
            '<div class="ex-mn">' + renderTokens(pair[1], "mn") + '</div></div>';
        });
        cur.innerHTML = html;
        cur.hidden = false;
      });
    }
    var mslot = document.getElementById("mnex-slot");
    if (mslot && window.MnExamples) {
      var mnKey = mslot.getAttribute("data-mn");
      window.MnExamples.ensure(function () {
        var cur = document.getElementById("mnex-slot");
        if (!cur) return;
        var exs = window.MnExamples.of(mnKey);
        if (!exs || !exs.length) { cur.hidden = true; return; }
        var html = '<div class="det-ex-h">' + esc(t("detail_example")) + '</div>';
        exs.slice(0, 4).forEach(function (pair, i) {
          html += '<div class="ex-item"><div class="ex-zh">' + renderTokens(pair[0], "zh") +
            '<span class="ex-n">' + (i + 1) + '</span></div>' +
            '<div class="ex-mn">' + renderTokens(pair[1], "mn") + '</div></div>';
        });
        cur.innerHTML = html;
      });
    }
  }

  // ---------- 歷史記錄 ----------
  var HIST_DICT_KEY = "hanmn.hist.dict";
  function getDictHist() {
    try { return JSON.parse(localStorage.getItem(HIST_DICT_KEY) || "[]") || []; } catch (e) { return []; }
  }
  function pushDictHist(q) {
    q = String(q || "").trim();
    if (!q || q.length > 30) return;
    var arr = getDictHist().filter(function (x) { return x !== q; });
    arr.unshift(q);
    try { localStorage.setItem(HIST_DICT_KEY, JSON.stringify(arr.slice(0, 14))); } catch (e) {}
    renderDictHist();
  }
  function renderDictHist() {
    var box = document.getElementById("histDict");
    if (!box) return;
    var q = (input && input.value || "").trim();
    var arr = getDictHist();
    if (q || !arr.length) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = '<div class="hist-head"><span>' + esc(t("hist_dict")) + '</span>' +
      '<button type="button" class="linky" id="clearHistDict">' + esc(t("hist_clear")) + '</button></div>' +
      '<div class="hist-chips">' + arr.map(function (w) {
        return '<button type="button" class="chip" data-hq="' + esc(w) + '">' + esc(w) + '</button>';
      }).join("") + '</div>';
  }

  // ---------- 主搜尋流程 ----------
  var lastQuery = "";
  function runSearch(raw) {
    var q = String(raw || "").trim();
    lastQuery = q;
    clearBtn.hidden = !q;
    renderDictHist();

    if (!q) {
      resultsEl.innerHTML = "";
      emptyEl.hidden = true;
      var meta = window.LEX_META || {};
      var total = (meta.entries || ZM.length) + (meta.mnEntries || mnKeys().length);
      countEl.textContent = t("foot_count", { n: total.toLocaleString() });
      return;
    }

    if (hasCyrillic(q) || hasTradMn(q)) {
      input.classList.remove("zh");
      var cyrQ = hasTradMn(q) && !hasCyrillic(q) ? toCyr(q) : q;
      if (window.DeclQuery && !window.DeclQuery.ready()) {
        // 先立即顯示本地已載入結果，同時異步加載完整 decl.js + form_index.js 並重查
        window.DeclQuery.ensure(function () {
          if (lastQuery === q) renderMnResults(cyrQ);
        });
      }
      renderMnResults(cyrQ);
      return;
    }

    input.classList.add("zh");
    var res = hasHan(q) ? searchZh(q) : { exact: [], rest: searchPinyin(q) };
    var html = "";
    res.exact.forEach(function (i) { html += renderZhHero(i); });

    if (res.exact.length && res.rest.length) {
      var starts = [], contains = [];
      res.rest.forEach(function (i) {
        var s = ZM[i][1], tr = ZM[i][0];
        if (s.indexOf(q) === 0 || tr.indexOf(q) === 0) starts.push(i);
        else contains.push(i);
      });
      if (starts.length) {
        html += '<div class="fam"><div class="fam-title">' + esc(t("fam_starts", { w: q })) + '</div>';
        starts.slice(0, 16).forEach(function (i) { html += renderZhRow(i); });
        html += '</div>';
      }
      if (contains.length) {
        html += '<div class="fam"><div class="fam-title">' + esc(t("fam_contains", { w: q })) + '</div>';
        contains.slice(0, 16).forEach(function (i) { html += renderZhRow(i); });
        html += '</div>';
      }
    } else {
      res.rest.forEach(function (i) { html += renderZhRow(i); });
    }

    resultsEl.innerHTML = html;
    var n = res.exact.length + res.rest.length;
    emptyEl.hidden = n > 0;
    countEl.textContent = n ? t("foot_count1", { n: n }) : t("foot_none");
    if (n > 0) hydrateLazySlots();
  }

  function renderMnResults(q) {
    var r = searchMn(q);
    var html = "";
    var shownLemmas = {};

    // 1. 精確命中本詞
    r.exact.forEach(function (lem) {
      shownLemmas[lem] = 1;
      html += renderMnHero(lem, null, false);
    });

    // 2. 變格／變位反查命中本詞
    if (r.formHits && r.formHits.length) {
      var lang = uiLang();
      // 若尚未精確命中且只有少數還原本詞，直接於主卡展開本詞＋高亮變格行
      r.formHits.forEach(function (hit) {
        var lem = hit[0], tag = hit[1];
        if (!shownLemmas[lem]) {
          shownLemmas[lem] = 1;
          html += renderMnHero(lem, tag, true);
        }
      });
      if (r.formHits.length > 1) {
        html += '<div class="decl-hits">';
        r.formHits.forEach(function (hit) {
          var lem = hit[0], tag = hit[1];
          var gl = mnGlossText(lem, lang);
          var tgName = window.MNMorph ? window.MNMorph.tagName(tag, lang) : tag;
          html += '<div class="decl-hit-row" data-mn-card="' + esc(lem) + '">' +
            '<div><span class="decl-hit-lemma">' + renderMnText(lem, { compact: true }) + '</span>' +
            '<span class="decl-hit-gloss">' + esc(gl) + '</span></div>' +
            '<span class="decl-hit-tag">' + esc(tgName) + '</span></div>';
        });
        html += '</div>';
      }
    }

    // 3. 以該詞開頭 / 包含
    if (r.starts.length) {
      html += '<div class="fam"><div class="fam-title">' + esc(t("fam_starts", { w: r.key })) + '</div>';
      r.starts.slice(0, 16).forEach(function (lem) { if (!shownLemmas[lem]) html += renderMnRow(lem); });
      html += '</div>';
    }
    if (r.contains.length) {
      html += '<div class="fam"><div class="fam-title">' + esc(t("fam_contains", { w: r.key })) + '</div>';
      r.contains.slice(0, 16).forEach(function (lem) { if (!shownLemmas[lem]) html += renderMnRow(lem); });
      html += '</div>';
    }

    resultsEl.innerHTML = html;
    var total = Object.keys(shownLemmas).length + r.starts.length + r.contains.length;
    emptyEl.hidden = total > 0;
    countEl.textContent = total ? t("foot_count1", { n: total }) : t("foot_none");
    if (total > 0) hydrateLazySlots();
  }

  // ---------- Sheet 詳情彈窗 ----------
  var sheet = document.getElementById("sheet");
  var sheetBody = document.getElementById("sheet-body");
  var lastSheet = null;
  function openSheet(html, meta) {
    if (meta !== undefined) lastSheet = meta;
    sheetBody.innerHTML = html;
    sheet.hidden = false;
    hydrateLazySlots();
  }
  function closeSheet() {
    sheet.hidden = true;
    lastSheet = null;
  }
  document.getElementById("close").addEventListener("click", closeSheet);
  sheet.addEventListener("click", function (ev) { if (ev.target === sheet) closeSheet(); });

  function openZhDetailIdx(idx) {
    openSheet(renderZhHero(idx), { type: "zh", idx: idx });
  }

  function openMnDetail(lem, tag) {
    lastSheet = { type: "mn", lem: lem, tag: tag || null };
    if (window.DeclQuery && !window.DeclQuery.ready()) {
      openSheet('<div class="conj-loading">' + esc(t("decl_loading")) + '</div>', lastSheet);
      window.DeclQuery.ensure(function () {
        if (!sheet.hidden && lastSheet && lastSheet.type === "mn" && lastSheet.lem === lem) {
          openSheet(renderMnHero(lem, tag, !!tag), lastSheet);
        }
      });
    } else {
      openSheet(renderMnHero(lem, tag, !!tag), lastSheet);
    }
  }

  // ---------- 點詞彈窗（氣泡） ----------
  var pop = document.getElementById("pop");
  function closePop() {
    pop.hidden = true;
    document.querySelectorAll(".tok.on").forEach(function (el) { el.classList.remove("on"); });
  }
  function placePop(el) {
    var rect = el.getBoundingClientRect();
    pop.hidden = false;
    var pw = pop.offsetWidth || 280, ph = pop.offsetHeight || 120;
    var left = Math.min(Math.max(10, rect.left), window.innerWidth - pw - 10);
    var top = rect.bottom + 8 + ph > window.innerHeight ? Math.max(10, rect.top - ph - 8) : rect.bottom + 8;
    pop.style.left = left + "px";
    pop.style.top = top + "px";
  }

  function showWordPop(el, word, lang) {
    closePop();
    el.classList.add("on");
    var html = '<div class="pop-head"><span class="pop-badge">' + esc(t("pop_lib")) + '</span>' +
      '<button class="pop-x" type="button">&times;</button></div>';

    if (lang === "zh") {
      var idx = bySimp.has(word) ? bySimp.get(word) : (byTrad.has(word) ? byTrad.get(word) : -1);
      if (idx > -1) {
        var e = ZM[idx];
        var showZ = isHantUI() ? e[0] : e[1];
        html += '<div class="pop-zh">' + esc(showZ) + '</div>' +
          (e[2] ? '<div class="pop-sub">' + esc(e[2]) + '</div>' : '') +
          '<div class="pop-gloss"><span class="mn">' + renderMnText(sensesOf(e).join("；"), { compact: true }) + '</span></div>' +
          '<div class="pop-actions"><button type="button" data-pop-zh="' + esc(e[1]) + '">' + esc(t("detail_more")) + '</button></div>';
      } else {
        html += '<div class="pop-zh">' + esc(word) + '</div><div class="pop-note">' + esc(t("pop_miss", { w: word })) + '</div>';
      }
    } else {
      var cyrW = hasTradMn(word) ? toCyr(word) : String(word || "").trim();
      var low = cyrW.toLowerCase();
      var lem = low, tag = null;
      if (!hasMnLemma(low)) {
        var hits = window.DeclQuery ? window.DeclQuery.lookup(low) : [];
        if (hits.length) { lem = hits[0][0]; tag = hits[0][1]; }
      }
      var gl = mnGlossText(lem, uiLang());
      var m = scriptMode();
      var popWordHtml = m === "trad"
        ? '<span class="mn-trad">' + esc(toTrad(cyrW)) + '</span> ' + renderMnXref(cyrW)
        : (m === "cyr"
          ? '<span class="mn-cyr">' + esc(cyrW) + '</span> ' + renderMnXref(cyrW)
          : renderMnText(cyrW, { compact: true }));
      html += '<div class="pop-mn">' + popWordHtml + '</div>';
      if (tag && window.MNMorph) {
        var lemDisp = m === "trad" ? toTrad(lem) : (m === "both" ? (lem + " / " + toTrad(lem)) : lem);
        html += '<div class="pop-sub">' + esc(t("pop_lemma_tag", { w: lemDisp, tag: window.MNMorph.tagName(tag, uiLang()) })) + '</div>';
      }
      if (gl) {
        html += '<div class="pop-gloss"><span class="zh">' + esc(gl) + '</span></div>';
      } else {
        html += '<div class="pop-note">' + esc(t("pop_no_zh")) + '</div>';
      }
      html += '<div class="pop-actions"><button type="button" data-pop-mn="' + esc(lem) + '" data-pop-tag="' + esc(tag || "") + '">' + esc(t("detail_more")) + '</button></div>';
    }

    pop.innerHTML = html;
    placePop(el);
  }

  // ---------- 全局事件委託 ----------
  document.addEventListener("click", function (ev) {
    var target = ev.target;
    if (target.closest(".pop-x")) { closePop(); return; }
    var pzh = target.closest("[data-pop-zh]");
    if (pzh) {
      closePop();
      var zi = bySimp.get(pzh.getAttribute("data-pop-zh"));
      if (zi != null) openZhDetailIdx(zi);
      return;
    }
    var pmn = target.closest("[data-pop-mn]");
    if (pmn) {
      closePop();
      openMnDetail(pmn.getAttribute("data-pop-mn"), pmn.getAttribute("data-pop-tag") || null);
      return;
    }
    var tok = target.closest(".tok");
    if (tok) {
      showWordPop(tok, tok.getAttribute("data-w"), tok.getAttribute("data-lang"));
      return;
    }
    var openMnBtn = target.closest("[data-open-mn]");
    if (openMnBtn) {
      openMnDetail(openMnBtn.getAttribute("data-open-mn"), null);
      return;
    }
    var mnWordEl = target.closest(".mn-word, .decl-form");
    if (mnWordEl && mnWordEl.getAttribute("data-mn")) {
      openMnDetail(mnWordEl.getAttribute("data-mn"), null);
      return;
    }
    var zhWordEl = target.closest("[data-zh]");
    if (zhWordEl && zhWordEl.getAttribute("data-zh") && !zhWordEl.id) {
      var zw = zhWordEl.getAttribute("data-zh");
      var zidx = bySimp.has(zw) ? bySimp.get(zw) : (byTrad.has(zw) ? byTrad.get(zw) : -1);
      if (zidx > -1) openZhDetailIdx(zidx);
      return;
    }
    var card = target.closest(".card[data-idx]");
    if (card) {
      openZhDetailIdx(parseInt(card.getAttribute("data-idx"), 10));
      return;
    }
    var mnCard = target.closest("[data-mn-card]");
    if (mnCard) {
      openMnDetail(mnCard.getAttribute("data-mn-card"), null);
      return;
    }
    var hq = target.closest("[data-hq]");
    if (hq) {
      var qw = hq.getAttribute("data-hq");
      input.value = qw;
      runSearch(qw);
      return;
    }
    if (target.id === "clearHistDict") {
      try { localStorage.removeItem(HIST_DICT_KEY); } catch (e) {}
      renderDictHist();
      return;
    }
    if (!pop.hidden && !target.closest("#pop")) closePop();
  });

  // ---------- 輸入與 URL 參數 ----------
  var timer = null;
  input.addEventListener("input", function () {
    clearTimeout(timer);
    timer = setTimeout(function () { runSearch(input.value); }, 100);
  });
  input.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter") {
      clearTimeout(timer);
      runSearch(input.value);
      pushDictHist(input.value);
    }
  });
  clearBtn.addEventListener("click", function () {
    input.value = "";
    runSearch("");
    input.focus();
  });

  // ---------- 主題切換（亮 / 暗 / 跟隨系統） ----------
  var THEME_KEY = "hanmn.ui.theme";
  var themeBtn = document.getElementById("themeBtn");
  var themeDlg = document.getElementById("theme-dialog");
  var modes = ["auto", "light", "dark"];
  function curThemeMode() {
    try { return localStorage.getItem(THEME_KEY) || "auto"; } catch (e) { return "auto"; }
  }
  function applyTheme(mode) {
    if (modes.indexOf(mode) < 0) mode = "auto";
    try { localStorage.setItem(THEME_KEY, mode); } catch (e) {}
    themeBtn.setAttribute("data-mode", mode);
    var dark = mode === "dark" || (mode === "auto" && window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    document.querySelectorAll("#themelist button").forEach(function (b) {
      b.classList.toggle("on", b.getAttribute("data-theme-opt") === mode);
    });
  }
  var pressTimer = null, longPressed = false;
  themeBtn.addEventListener("pointerdown", function () {
    longPressed = false;
    pressTimer = setTimeout(function () { longPressed = true; themeDlg.hidden = false; }, 450);
  });
  themeBtn.addEventListener("pointerup", function () {
    clearTimeout(pressTimer);
    if (!longPressed) {
      var idx = (modes.indexOf(curThemeMode()) + 1) % modes.length;
      applyTheme(modes[idx]);
    }
  });
  themeBtn.addEventListener("pointercancel", function () { clearTimeout(pressTimer); });
  themeDlg.addEventListener("click", function (ev) {
    if (ev.target === themeDlg) themeDlg.hidden = true;
    var b = ev.target.closest("[data-theme-opt]");
    if (b) { applyTheme(b.getAttribute("data-theme-opt")); themeDlg.hidden = true; }
  });
  if (window.matchMedia) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
      if (curThemeMode() === "auto") applyTheme("auto");
    });
  }

  // ---------- 語言彈窗 ----------
  var langBtn = document.getElementById("langBtn");
  var langDlg = document.getElementById("lang-dialog");
  langBtn.addEventListener("click", function () { langDlg.hidden = false; });
  langDlg.addEventListener("click", function (ev) {
    if (ev.target === langDlg) langDlg.hidden = true;
    var b = ev.target.closest("[data-lang]");
    if (b && window.I18N) {
      window.I18N.set(b.getAttribute("data-lang"));
      langDlg.hidden = true;
      runSearch(input.value);
    }
  });
  if (window.I18N) {
    window.I18N.onChange(function () { renderDictHist(); runSearch(input.value); });
  }

  // ---------- 自動更新檢測 ----------
  function cmpVer(a, b) {
    var pa = String(a).replace(/^v/, "").split(".").map(Number);
    var pb = String(b).replace(/^v/, "").split(".").map(Number);
    for (var i = 0; i < 3; i++) {
      if ((pa[i] || 0) > (pb[i] || 0)) return 1;
      if ((pa[i] || 0) < (pb[i] || 0)) return -1;
    }
    return 0;
  }
  setTimeout(function () {
    if (typeof fetch !== "function") return;
    try {
      if (location.hostname === "127.0.0.1" || location.hostname === "localhost" || location.protocol === "file:") return;
    } catch (e) {}
    fetch(REPO_API, { headers: { Accept: "application/vnd.github+json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.tag_name) return;
        if (cmpVer(d.tag_name, APP_VERSION) > 0) {
          var dlg = document.getElementById("update-dialog");
          var msg = document.getElementById("upd-msg");
          msg.textContent = t("update_msg", { v: d.tag_name });
          dlg.hidden = false;
          document.getElementById("upd-later").onclick = function () { dlg.hidden = true; };
          document.getElementById("upd-go").onclick = function () {
            window.open(REPO_RELEASE_URL, "_blank", "noopener");
            dlg.hidden = true;
          };
        }
      }).catch(function () {});
  }, 2000);

  // ---------- 頂端三段式蒙文文字滑動開關 ----------
  var scriptSwitch = document.getElementById("scriptSwitch");
  function syncScriptSwitchUI(mode) {
    var m = mode || scriptMode();
    if (document.documentElement) document.documentElement.setAttribute("data-mn-script", m);
    if (!scriptSwitch) return;
    scriptSwitch.querySelectorAll("[data-script-mode]").forEach(function (b) {
      var on = b.getAttribute("data-script-mode") === m;
      b.classList.toggle("on", on);
      b.setAttribute("aria-checked", on ? "true" : "false");
    });
  }
  function modeAtClientX(clientX) {
    if (!scriptSwitch) return scriptMode();
    var rect = scriptSwitch.getBoundingClientRect();
    var ratio = rect.width > 0 ? (clientX - rect.left) / rect.width : 0.5;
    if (ratio < 0.34) return "cyr";
    if (ratio > 0.66) return "trad";
    return "both";
  }
  if (scriptSwitch) {
    var sliding = false, dragStartX = 0, didSlide = false;
    scriptSwitch.querySelectorAll("[data-script-mode]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (didSlide) { didSlide = false; return; }
        var m = btn.getAttribute("data-script-mode");
        if (window.MnScript) window.MnScript.setMode(m);
      });
    });
    scriptSwitch.addEventListener("pointerdown", function (ev) {
      sliding = true;
      didSlide = false;
      dragStartX = ev.clientX;
    });
    window.addEventListener("pointermove", function (ev) {
      if (!sliding) return;
      if (Math.abs(ev.clientX - dragStartX) >= 12) {
        didSlide = true;
        var next = modeAtClientX(ev.clientX);
        if (window.MnScript && window.MnScript.getMode() !== next) {
          window.MnScript.setMode(next);
        }
      }
    });
    window.addEventListener("pointerup", function () {
      sliding = false;
      setTimeout(function () { didSlide = false; }, 0);
    });
    window.addEventListener("pointercancel", function () { sliding = false; didSlide = false; });
  }
  syncScriptSwitchUI();
  if (window.MnScript && window.MnScript.onChange) {
    window.MnScript.onChange(function (m) {
      syncScriptSwitchUI(m);
      closePop();
      runSearch(input.value);
      if (!sheet.hidden && lastSheet) {
        if (lastSheet.type === "zh") openZhDetailIdx(lastSheet.idx);
        else if (lastSheet.type === "mn") openMnDetail(lastSheet.lem, lastSheet.tag);
      }
    });
  }

  // ---------- 導出供 translate.js / translit.js 共用 ----------
  window.HV = {
    bySimp: bySimp,
    byTrad: byTrad,
    ZM: ZM,
    MN2ZH: MN2ZH,
    MNDETAIL: MNDETAIL,
    hasMnLemma: hasMnLemma,
    mnGlossText: mnGlossText,
    segZh: segZh,
    segMn: segMn,
    scriptMode: scriptMode,
    toTrad: toTrad,
    toCyr: toCyr,
    renderMnText: renderMnText,
    renderMnXref: renderMnXref,
    renderTokens: renderTokens,
    showWordPop: showWordPop,
    openMnDetail: openMnDetail,
    openZhDetail: function (w) {
      var i = bySimp.has(w) ? bySimp.get(w) : (byTrad.has(w) ? byTrad.get(w) : -1);
      if (i > -1) openZhDetailIdx(i);
    }
  };

  applyTheme(curThemeMode());
  try {
    var params = new URLSearchParams(location.search);
    var q0 = params.get("q");
    if (q0) { input.value = q0; runSearch(q0); }
    else runSearch("");
  } catch (e) {
    runSearch("");
  }
})();
