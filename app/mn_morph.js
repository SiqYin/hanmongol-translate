/* mn_morph.js — 喀爾喀西里爾蒙文變格／動詞變位規則引擎、詞形還原與各格詞彙釋義
 *
 * 注意：
 *   1. 本項目所有蒙文為喀爾喀西里爾蒙文，不提供拉丁轉譯，並預留未來傳統蒙文擴展槽位。
 *   2. 術語一律使用「漢文」／「漢語」。
 */
(function () {
  "use strict";

  var VOWELS = "аяоёэеүөийуыю";
  var CONS = "бвгджзклмнпрстфхцчшщ";

  var IRREG_PRON = {
    "би":   { nom:"би",   gen:"миний",  dat:"надад",  acc:"намайг",  abl:"надаас",  ins:"надаар",  com:"надтай",   pl:"бид" },
    "чи":   { nom:"чи",   gen:"чиний",  dat:"чамд",   acc:"чамайг",  abl:"чамаас",  ins:"чамаар",  com:"чамтай",   pl:"та" },
    "тэр":  { nom:"тэр",  gen:"түүний", dat:"түүнд",  acc:"түүнийг", abl:"түүнээс", ins:"түүгээр", com:"түүнтэй",  pl:"тэд" },
    "энэ":  { nom:"энэ",  gen:"үүний",  dat:"үүнд",   acc:"үүнийг",  abl:"үүнээс",  ins:"үүгээр",  com:"үүнтэй",   pl:"эд" },
    "бид":  { nom:"бид",  gen:"бидний", dat:"бидэнд", acc:"биднийг", abl:"биднээс", ins:"биднээр", com:"бидэнтэй", pl:"бид нар" },
    "та":   { nom:"та",   gen:"таны",   dat:"танд",   acc:"таныг",   abl:"танаас",  ins:"танаар",  com:"тантай",   pl:"та нар" },
    "эд":   { nom:"эд",   gen:"эдний",  dat:"эдэнд",  acc:"эднийг",  abl:"эднээс",  ins:"эднээр",  com:"эдэнтэй",  pl:"эд нар" },
    "тэд":  { nom:"тэд",  gen:"тэдний", dat:"тэдэнд", acc:"тэднийг", abl:"тэднээс", ins:"тэднээр", com:"тэдэнтэй", pl:"тэд нар" },
    "хэн":  { nom:"хэн",  gen:"хэний",  dat:"хэнд",   acc:"хэнийг",  abl:"хэнээс",  ins:"хэнээр",  com:"хэнтэй",   pl:"хэд" },
    "юу":   { nom:"юу",   gen:"юуны",   dat:"юунд",   acc:"юуг",     abl:"юунаас",  ins:"юугаар",  com:"юутай",    pl:"юунууд" },
    "өөр":  { nom:"өөр",  gen:"өөрийн", dat:"өөрт",   acc:"өөрийг",  abl:"өөрөөс",  ins:"өөрөөр",  com:"өөртэй",   pl:"өөрсдөө" }
  };

  var IRREG_FORMS = {};
  Object.keys(IRREG_PRON).forEach(function (lem) {
    var tbl = IRREG_PRON[lem];
    Object.keys(tbl).forEach(function (tag) {
      if (tag === "nom") return;
      var fm = tbl[tag];
      if (!IRREG_FORMS[fm]) IRREG_FORMS[fm] = [];
      IRREG_FORMS[fm].push([lem, tag, "pron."]);
    });
  });

  var IRREG_PL = {
    "хүн": "хүмүүс", "нохой": "ноход", "морь": "морьд",
    "хүүхэд": "хүүхдүүд", "нөхөр": "нөхөд",
    "эмэгтэй": "эмэгтэйчүүд", "эрэгтэй": "эрэгтэйчүүд",
    "залуу": "залуучууд", "багш": "багш нар",
    "оюутан": "оюутнууд", "дарга": "дарга нар"
  };

  var PL_TO_LEM = {};
  Object.keys(IRREG_PL).forEach(function (lem) {
    PL_TO_LEM[IRREG_PL[lem]] = lem;
  });

  function harmony(word) {
    var w = String(word || "").toLowerCase();
    var hasA = false, hasO = false, hasE = false, hasOe = false;
    for (var i = 0; i < w.length; i++) {
      var ch = w.charAt(i);
      if (ch === "а" || ch === "я") hasA = true;
      else if (ch === "у" && !hasO) hasA = true;
      else if (ch === "ю") hasA = true;
      else if ((ch === "о" || ch === "ё") && !hasA) hasO = true;
      else if (ch === "э" || ch === "ү" || (ch === "е" && !hasA && !hasO)) { if (!hasOe) hasE = true; }
      else if (ch === "ө") hasOe = true;
    }
    if (hasOe) return "ө";
    if (hasE) return "э";
    if (hasO) return "о";
    if (hasA) return "а";
    return "э";
  }

  function endsLongOrDiph(w) {
    if (w.length < 2) return false;
    var a = w.charAt(w.length - 2), b = w.charAt(w.length - 1);
    if ("аоэөуүиы".indexOf(b) >= 0 && a === b) return true;
    var end2 = a + b;
    if (/^(ай|ой|эй|үй|уй|яа|ёо|еэ|иа|ио|иу|юу|юү)$/.test(end2)) return true;
    if (b === "и") return true;
    return false;
  }

  function endsShortVowel(w) {
    if (!w) return false;
    var b = w.charAt(w.length - 1);
    return "аоэөуүяёею".indexOf(b) >= 0 && !endsLongOrDiph(w);
  }

  function longV(h) {
    return { "а": "аа", "о": "оо", "э": "ээ", "ө": "өө" }[h] || "ээ";
  }

  function declineNoun(word) {
    var w = String(word || "").toLowerCase().trim();
    if (!w) return null;
    if (IRREG_PRON[w]) return IRREG_PRON[w];
    var h = harmony(w), lv = longV(h);
    var last = w.charAt(w.length - 1);
    var isFront = (h === "э" || h === "ө");
    var isPal = "жчшгк".indexOf(last) >= 0;

    var gen, dat, acc, abl, ins, com, pl;

    if (w.slice(-1) === "ь") {
      gen = w.slice(0, -1) + "ийн";
      dat = w + "д";
      acc = w.slice(0, -1) + "ийг";
      abl = w.slice(0, -1) + (isFront ? "иэс" : (h === "о" ? "иос" : "иас"));
      ins = w.slice(0, -1) + (isFront ? (h === "ө" ? "иөр" : "иэр") : (h === "о" ? "иор" : "иар"));
    } else if (endsLongOrDiph(w)) {
      gen = last === "и" ? w + "йн" : (last === "й" ? w + "н" : w + "гийн");
      dat = w + "д";
      acc = last === "и" ? w + "йг" : w + "г";
      abl = w + "г" + lv + "с";
      ins = w + "г" + lv + "р";
    } else if (endsShortVowel(w)) {
      gen = w + "гийн";
      dat = w + "д";
      acc = w + "г";
      abl = w + "г" + lv + "с";
      ins = w + "г" + lv + "р";
    } else if (last === "н") {
      gen = w + (isFront ? "ий" : "ы");
      dat = w + "д";
      acc = w + (isFront ? "ийг" : "ыг");
      abl = w + lv + "с";
      ins = w + lv + "р";
    } else {
      gen = w + (isPal || isFront ? "ийн" : "ын");
      if ("гвр".indexOf(last) >= 0) dat = w + "т";
      else if ("дтжзсцчшх".indexOf(last) >= 0 && w.length >= 2 && CONS.indexOf(w.charAt(w.length - 2)) >= 0) dat = w + h + "д";
      else dat = w + "д";
      acc = w + (isPal || isFront ? "ийг" : "ыг");
      abl = w + lv + "с";
      ins = w + lv + "р";
    }
    com = w + ({ "а": "тай", "о": "той", "э": "тэй", "ө": "тэй" }[h]);
    if (IRREG_PL[w]) pl = IRREG_PL[w];
    else if (endsLongOrDiph(w) || endsShortVowel(w)) pl = w + (isFront ? "нүүд" : "нууд");
    else if (last === "ь") pl = w.slice(0, -1) + (isFront ? "иүд" : "иуд");
    else pl = w + (isFront ? "үүд" : "ууд");

    return { nom: w, gen: gen, dat: dat, acc: acc, abl: abl, ins: ins, com: com, pl: pl };
  }

  // Case and verb tag metadata across 4 UI languages
  var TAG_LABELS = {
    nom:  { hans: "主格", hant: "主格", mn: "Нэрлэх тийн ялгал", en: "Nominative" },
    gen:  { hans: "属格", hant: "屬格", mn: "Харьяалах тийн ялгал", en: "Genitive" },
    dat:  { hans: "与位格", hant: "與位格", mn: "Өгөх орших тийн ялгал", en: "Dative-Locative" },
    acc:  { hans: "宾格", hant: "賓格", mn: "Заах тийн ялгал", en: "Accusative" },
    abl:  { hans: "从格", hant: "從格", mn: "Гарах тийн ялгал", en: "Ablative" },
    ins:  { hans: "工具格", hant: "工具格", mn: "Үйлдэх тийн ялгал", en: "Instrumental" },
    com:  { hans: "联合格", hant: "聯合格", mn: "Хамтрах тийн ялгал", en: "Comitative" },
    pl:   { hans: "复数", hant: "複數", mn: "Олон тоо", en: "Plural" },
    refl: { hans: "反身领属", hant: "反身領屬", mn: "Ерөнхийлөн хамаатуулах", en: "Reflexive-Possessive" },
    inf:     { hans: "原型（不定式）", hant: "原型（不定式）", mn: "Үндсэн хэлбэр (-х)", en: "Infinitive" },
    pres:    { hans: "现在将来时", hant: "現在將來時", mn: "Одоо ирээдүй цаг (-на)", en: "Present / Future" },
    hab:     { hans: "习惯体", hant: "習慣體", mn: "Байнга давтагдах (-даг)", en: "Habitual" },
    past_p:  { hans: "过去完成分词", hant: "過去完成分詞", mn: "Өнгөрсөн цаг (-сан)", en: "Past (-сан)" },
    past_c:  { hans: "亲见过去时", hant: "親見過去時", mn: "Өнгөрсөн цаг (-лаа)", en: "Confirmed Past (-лаа)" },
    past_n:  { hans: "叙述过去时", hant: "敘述過去時", mn: "Өнгөрсөн цаг (-в)", en: "Narrative Past (-в)" },
    past_i:  { hans: "间接过去时", hant: "間接過去時", mn: "Өнгөрсөн цаг (-жээ)", en: "Indirect Past (-жээ)" },
    conv_j:  { hans: "进行副动词", hant: "進行副動詞", mn: "Зэрэгцэн үйлдэх (-ж/-ч)", en: "Imperfective Converb" },
    conv_ad: { hans: "先行副动词", hant: "先行副動詞", mn: "Урьдчилан үйлдэх (-аад)", en: "Perfective Converb" },
    cond:    { hans: "条件副动词", hant: "條件副動詞", mn: "Болзох нөхцөл (-вал/-бал)", en: "Conditional (-вал)" },
    neg_fut: { hans: "否定将来式", hant: "否定將來式", mn: "Үгүйсгэх (-хгүй)", en: "Negative Future" },
    neg_past:{ hans: "否定过去式", hant: "否定過去式", mn: "Үгүйсгэх (-агүй)", en: "Negative Past" }
  };

  function tagName(tag, lang) {
    var row = TAG_LABELS[tag];
    if (!row) return tag;
    return row[lang] || row.hans;
  }

  /** 生成各變格／變位詞彙的動態語義釋義（適配 4 種界面語言） */
  function caseGloss(baseGloss, tag, lang) {
    var g = String(baseGloss || "").split(/[;；]/)[0].trim();
    if (!g) return tagName(tag, lang);
    if (lang === "hant") {
      switch (tag) {
        case "nom": return g;
        case "gen": return "「" + g + "」的";
        case "dat": return "在／給「" + g + "」";
        case "acc": return "把「" + g + "」";
        case "abl": return "從／比「" + g + "」";
        case "ins": return "用／以「" + g + "」";
        case "com": return "有「" + g + "」；與「" + g + "」一起";
        case "pl":  return "「" + g + "」（複數）";
        case "refl": return "自己的「" + g + "」";
        case "pres": return "將／會「" + g + "」";
        case "hab": return "常「" + g + "」";
        case "past_p":
        case "past_c":
        case "past_n":
        case "past_i": return "「" + g + "」過了";
        case "conv_j": return "正在「" + g + "」並…";
        case "conv_ad": return "「" + g + "」之後";
        case "cond": return "如果「" + g + "」";
        case "neg_fut": return "不「" + g + "」";
        case "neg_past": return "沒「" + g + "」";
        default: return "「" + g + "」（" + tagName(tag, lang) + "）";
      }
    }
    if (lang === "en") {
      switch (tag) {
        case "nom": return g;
        case "gen": return "of \"" + g + "\"";
        case "dat": return "to / in / at \"" + g + "\"";
        case "acc": return "\"" + g + "\" (object)";
        case "abl": return "from / than \"" + g + "\"";
        case "ins": return "by / with \"" + g + "\"";
        case "com": return "with / having \"" + g + "\"";
        case "pl":  return "\"" + g + "\" (plural)";
        case "refl": return "one's own \"" + g + "\"";
        case "pres": return "will " + g;
        case "hab": return "usually " + g;
        case "past_p":
        case "past_c":
        case "past_n":
        case "past_i": return g + " (past)";
        case "conv_j": return g + " (while / -ing)";
        case "conv_ad": return "after " + g;
        case "cond": return "if " + g;
        case "neg_fut": return "not " + g;
        case "neg_past": return "did not " + g;
        default: return g + " (" + tagName(tag, lang) + ")";
      }
    }
    if (lang === "mn") {
      return g + " — " + tagName(tag, "mn");
    }
    // hans default
    switch (tag) {
      case "nom": return g;
      case "gen": return "「" + g + "」的";
      case "dat": return "在／给「" + g + "」";
      case "acc": return "把「" + g + "」";
      case "abl": return "从／比「" + g + "」";
      case "ins": return "用／以「" + g + "」";
      case "com": return "有「" + g + "」；与「" + g + "」一起";
      case "pl":  return "「" + g + "」（复数）";
      case "refl": return "自己的「" + g + "」";
      case "pres": return "将／会「" + g + "」";
      case "hab": return "常「" + g + "」";
      case "past_p":
      case "past_c":
      case "past_n":
      case "past_i": return "「" + g + "」过了";
      case "conv_j": return "正在「" + g + "」并…";
      case "conv_ad": return "「" + g + "」之后";
      case "cond": return "如果「" + g + "」";
      case "neg_fut": return "不「" + g + "」";
      case "neg_past": return "没「" + g + "」";
      default: return "「" + g + "」（" + tagName(tag, lang) + "）";
    }
  }

  /** 輕量級運行時詞形剝離還原（在 FORMIDX 之外兜底）
   *  @param {string} form  輸入西里爾蒙文詞
   *  @param {Function} hasLemma  檢查候選本詞是否在詞典內
   *  @returns {Array} [[lemma, tag, pos], ...]
   */
  function analyze(form, hasLemma) {
    var w = String(form || "").toLowerCase().trim();
    if (!w) return [];
    var out = [];
    var seen = {};
    function push(lem, tag, pos) {
      if (!lem || lem === w) return;
      if (hasLemma && !hasLemma(lem)) return;
      var k = lem + "|" + tag;
      if (seen[k]) return;
      seen[k] = 1;
      out.push([lem, tag, pos || ""]);
    }

    if (IRREG_FORMS[w]) {
      IRREG_FORMS[w].forEach(function (x) { push(x[0], x[1], x[2]); });
    }
    if (PL_TO_LEM[w]) {
      push(PL_TO_LEM[w], "pl", "n.");
    }

    // Strip optional reflexive suffix (-аа/-ээ/-оо/-өө / -гаа/-гээ/-гоо/-гөө)
    var bases = [[w, false]];
    var mRefl = w.match(/^(.{2,}?)(?:г?([аэоө])\2)$/);
    if (mRefl) bases.push([mRefl[1], true]);

    var CASE_SUFS = [
      ["gen", ["гийн", "ийн", "ний", "ны", "ын", "ий", "ы", "уудын", "үүдийн", "нуудын", "нүүдийн", "чуудын", "чүүдийн", "гийнх", "ийнх", "ных", "ынх"]],
      ["acc", ["ийг", "ыг", "йг", "г"]],
      ["dat", ["анд", "энд", "онд", "өнд", "инд", "нд", "ад", "эд", "од", "өд", "д", "т"]],
      ["abl", ["гаас", "гээс", "гоос", "гөөс", "наас", "нээс", "ноос", "нөөс", "аас", "ээс", "оос", "өөс", "иас", "иос"]],
      ["ins", ["гаар", "гээр", "гоор", "гөөр", "аар", "ээр", "оор", "өөр", "иар", "иор", "иэр", "иөр"]],
      ["com", ["тай", "тэй", "той"]]
    ];
    var PL_SUF = ["нууд", "нүүд", "чууд", "чүүд", "ууд", "үүд", "нар"];

    bases.forEach(function (pair) {
      var b = pair[0], isRefl = pair[1];
      if (isRefl) {
        push(b, "refl", "n.");
        if (b.slice(-1) === "н" && b.length > 2) push(b.slice(0, -1), "refl", "n.");
      }
      CASE_SUFS.forEach(function (group) {
        var tag = group[0];
        group[1].forEach(function (sf) {
          if (b.length <= sf.length + 1 || b.slice(-sf.length) !== sf) return;
          var stem = b.slice(0, -sf.length);
          push(stem, tag, "n.");
          push(stem + "ь", tag, "n.");
          if (stem.slice(-1) === "н" && stem.length > 2) {
            var s1 = stem.slice(0, -1);
            push(s1, tag, "n.");
            if (s1.slice(-1) === "и") push(s1.slice(0, -1) + "ь", tag, "n.");
          }
          if (stem.slice(-1) === "и" && stem.length > 2) {
            push(stem.slice(0, -1) + "ь", tag, "n.");
          }
          if (stem.length >= 3 && CONS.indexOf(stem.slice(-1)) >= 0) {
            var h = harmony(stem);
            var cands = [h, "и", "а", "э", "о", "ө", "у", "ү"];
            if (CONS.indexOf(stem.slice(-2, -1)) >= 0) {
              cands.forEach(function (v) {
                push(stem.slice(0, -1) + v + stem.slice(-1), tag, "n.");
              });
            }
            if (/^(ны|ний|наас|нээс|ноос|нөөс|наар|нээр|ноор|нөөр|ныг|нийг)$/.test(sf)) {
              cands.forEach(function (v) {
                push(stem + v + "н", tag, "n.");
              });
            }
          }
          PL_SUF.forEach(function (ps) {
            if (stem.length > ps.length + 1 && stem.slice(-ps.length) === ps) {
              var pstem = stem.slice(0, -ps.length);
              push(pstem, tag, "n.");
              if (pstem.slice(-1) === "н") push(pstem.slice(0, -1), tag, "n.");
              if (PL_TO_LEM[stem]) push(PL_TO_LEM[stem], tag, "n.");
            }
          });
        });
      });

      // Pure plural stripping
      PL_SUF.forEach(function (ps) {
        if (b.length > ps.length + 1 && b.slice(-ps.length) === ps) {
          var pstem = b.slice(0, -ps.length);
          push(pstem, "pl", "n.");
          if (pstem.slice(-1) === "н") push(pstem.slice(0, -1), "pl", "n.");
        }
      });

      // Verb form stripping -> candidate infinitives (-х / -ах / -эх / -ох / -өх / -их)
      var VERB_SUF = [
        [/^(.{2,}?)хгүй$/, "neg_fut"],
        [/^(.{2,}?)(?:аагүй|ээгүй|оогүй|өөгүй|гаагүй|гээгүй|гоогүй|гөөгүй)$/, "neg_past"],
        [/^(.{2,}?)(?:сан|сэн|сон|сөн)$/, "past_p"],
        [/^(.{2,}?)(?:даг|дэг|дог|дөг)$/, "hab"],
        [/^(.{2,}?)(?:лаа|лээ|лоо|лөө)$/, "past_c"],
        [/^(.{2,}?)(?:жээ|чээ)$/, "past_i"],
        [/^(.{2,}?)(?:на|нэ|но|нө)$/, "pres"],
        [/^(.{2,}?)(?:гаад|гээд|гоод|гөөд|аад|ээд|оод|өөд)$/, "conv_ad"],
        [/^(.{2,}?)(?:вал|вэл|вол|вөл|бал|бэл|бол|бөл)$/, "cond"],
        [/^(.{2,}?)[жч]$/, "conv_j"],
        [/^(.{2,}?)в$/, "past_n"]
      ];
      VERB_SUF.forEach(function (vr) {
        var m = b.match(vr[0]);
        if (!m) return;
        var st = m[1], tag = vr[1];
        var h = harmony(st);
        var cands = [st + "х", st + h + "х", st + "их"];
        if (st.slice(-1) === h && st.length > 2) cands.push(st.slice(0, -1) + h + "х");
        cands.forEach(function (inf) { push(inf, tag, "v."); });
      });
    });

    return out;
  }

  var api = {
    harmony: harmony,
    declineNoun: declineNoun,
    tagName: tagName,
    caseGloss: caseGloss,
    analyze: analyze,
    TAG_LABELS: TAG_LABELS,
    IRREG_PRON: IRREG_PRON
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    window.MNMorph = api;
  }
})();
