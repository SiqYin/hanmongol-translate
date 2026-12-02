/* i18n.js — 界面多語言（简体汉文 / 繁體漢文 / Монгол / English）
 *
 * 術語規範：
 *   1. 對漢語書面語與語言一律稱「漢文」／「漢語」（Хан бичиг / Хан хэл / Han）。
 *   2. 對應關係恆為「漢」⇄「蒙」。
 *   3. 預留未來傳統蒙文（mn_trad）擴展槽位，本版僅提供 4 種語言。
 */
(function () {
  "use strict";

  var DICT = {
    hans: {
      app_name: "汉蒙辞典",
      app_sub: "汉语 · 西里尔蒙文 · 变格查询",
      nav_dict: "查词",
      nav_ai: "翻译",

      search_ph: "输入汉文词、拼音或西里尔蒙文（支持变格词）",
      search_clear: "清除",
      search_hint: "例：水 / ус / усыг / 草原 / морь / явсан",
      empty_title: "没有找到",
      empty_sub: "可以换个说法，或试试单字、原词。",

      foot_count: "{n} 条词目",
      foot_count1: "{n} 条",
      foot_none: "0 条",
      foot_ai: "AI 翻译 · {n} 条词目可查",

      detail_pinyin: "拼音",
      detail_trad: "繁体",
      detail_simp: "简体",
      detail_pos: "词性",
      detail_example: "例句",
      detail_more: "查看完整词条 ›",

      fam_starts: "以「{w}」开头",
      fam_contains: "包含「{w}」",

      mn_hero_label: "对应汉文",
      mn_gloss_label: "汉文释义",
      zh_gloss_label: "蒙文释义",

      decl_title: "变格与词形",
      decl_verb_title: "动词常用变化",
      decl_loading: "正在加载变格索引…",
      decl_from_lemma: "此形式为「{w}」的{tag}，以下为本词释义与完整变格",
      decl_col_tag: "语法格／形态",
      decl_col_form: "蒙文词形",
      decl_col_gloss: "词汇释义",
      decl_show: "展开变格释义",
      decl_hide: "收起变格释义",

      ex_loading: "正在加载蒙文例句…",

      ai_dir_zh2mn: "汉 → 蒙",
      ai_dir_mn2zh: "蒙 → 汉",
      ai_script_hans: "简体",
      ai_script_hant: "繁体",
      ai_src_ph_zh2mn: "输入汉文，译成西里尔蒙文…",
      ai_src_ph_mn2zh: "Монгол бичгээр бичнэ үү…（输入西里尔蒙文，译成汉文）",
      ai_go: "翻译",
      ai_busy: "翻译中",
      ai_copy: "复制译文",
      ai_copied: "已复制",
      ai_again: "重新翻译",
      ai_sample: "示例",
      ai_clear: "清空",
      ai_out_mn: "西里尔蒙文",
      ai_out_zh: "简体汉文",
      ai_out_zh_hant: "繁体汉文",
      ai_tip: "鼠标移到任一个词上（手机点一下），可即时查词典释义与变格还原。",
      ai_err_title: "翻译失败：{msg}",
      ai_err_hint: "请检查网络，或稍后重试。默认接 Index-Translate 免费公共接口。",
      ai_err_timeout: "请求超时，服务没有回应。",
      ai_offline: "改用词库逐词对照",
      ai_out_offline: "词库逐词对照 · 不是译文",
      ai_len_warn: "{n} 字（偏长）",

      ai_cfg: "翻译设置",
      ai_cfg_base: "服务地址",
      ai_cfg_model: "模型",
      ai_cfg_key: "API Key",
      ai_cfg_save: "保存",
      ai_cfg_saved: "已保存",
      ai_cfg_reset: "还原默认",
      ai_cfg_note: "默认接 Index-Translate 免费公共接口（兼容 OpenAI 协议）。本项目只允许使用该接口。",

      lang_label: "界面语言",
      theme_label: "外观",
      theme_light: "浅色",
      theme_dark: "深色",
      theme_auto: "跟随系统",

      hist_dict: "查词记录",
      hist_ai: "翻译记录",
      hist_clear: "清空",

      update_title: "发现新版本",
      update_msg: "已有新版本 {v}，是否前往下载？",
      update_download: "前往下载",
      update_later: "暂不下载",

      pop_lib: "词库",
      pop_miss: "词库未收录「{w}」。",
      pop_no_zh: "找不到这个词的汉文对应。",
      pop_lemma_tag: "原词「{w}」· {tag}"
    },

    hant: {
      app_name: "漢蒙辭典",
      app_sub: "漢語 · 西里爾蒙文 · 變格查詢",
      nav_dict: "查詞",
      nav_ai: "翻譯",

      search_ph: "輸入漢文詞、拼音或西里爾蒙文（支援變格詞）",
      search_clear: "清除",
      search_hint: "例：水 / ус / усыг / 草原 / морь / явсан",
      empty_title: "沒有找到",
      empty_sub: "可以換個說法，或試試單字、原詞。",

      foot_count: "{n} 條詞目",
      foot_count1: "{n} 條",
      foot_none: "0 條",
      foot_ai: "AI 翻譯 · {n} 條詞目可查",

      detail_pinyin: "拼音",
      detail_trad: "繁體",
      detail_simp: "簡體",
      detail_pos: "詞性",
      detail_example: "例句",
      detail_more: "查看完整詞條 ›",

      fam_starts: "以「{w}」開頭",
      fam_contains: "包含「{w}」",

      mn_hero_label: "對應漢文",
      mn_gloss_label: "漢文釋義",
      zh_gloss_label: "蒙文釋義",

      decl_title: "變格與詞形",
      decl_verb_title: "動詞常用變化",
      decl_loading: "正在載入變格索引…",
      decl_from_lemma: "此形式為「{w}」的{tag}，以下為本詞釋義與完整變格",
      decl_col_tag: "語法格／形態",
      decl_col_form: "蒙文詞形",
      decl_col_gloss: "詞彙釋義",
      decl_show: "展開變格釋義",
      decl_hide: "收起變格釋義",

      ex_loading: "正在載入蒙文例句…",

      ai_dir_zh2mn: "漢 → 蒙",
      ai_dir_mn2zh: "蒙 → 漢",
      ai_script_hans: "簡體",
      ai_script_hant: "繁體",
      ai_src_ph_zh2mn: "輸入漢文，譯成西里爾蒙文…",
      ai_src_ph_mn2zh: "Монгол бичгээр бичнэ үү…（輸入西里爾蒙文，譯成漢文）",
      ai_go: "翻譯",
      ai_busy: "翻譯中",
      ai_copy: "複製譯文",
      ai_copied: "已複製",
      ai_again: "重新翻譯",
      ai_sample: "示例",
      ai_clear: "清空",
      ai_out_mn: "西里爾蒙文",
      ai_out_zh: "簡體漢文",
      ai_out_zh_hant: "繁體漢文",
      ai_tip: "滑鼠移到任一個詞上（手機點一下），可即時查詞典釋義與變格還原。",
      ai_err_title: "翻譯失敗：{msg}",
      ai_err_hint: "請檢查網路，或稍後重試。預設接 Index-Translate 免費公共介面。",
      ai_err_timeout: "請求逾時，服務沒有回應。",
      ai_offline: "改用詞庫逐詞對照",
      ai_out_offline: "詞庫逐詞對照 · 不是譯文",
      ai_len_warn: "{n} 字（偏長）",

      ai_cfg: "翻譯設定",
      ai_cfg_base: "服務位址",
      ai_cfg_model: "模型",
      ai_cfg_key: "API Key",
      ai_cfg_save: "儲存",
      ai_cfg_saved: "已儲存",
      ai_cfg_reset: "還原預設",
      ai_cfg_note: "預設接 Index-Translate 免費公共介面（相容 OpenAI 協定）。本項目只允許使用該介面。",

      lang_label: "介面語言",
      theme_label: "外觀",
      theme_light: "淺色",
      theme_dark: "深色",
      theme_auto: "跟隨系統",

      hist_dict: "查詞記錄",
      hist_ai: "翻譯記錄",
      hist_clear: "清空",

      update_title: "發現新版本",
      update_msg: "已有新版本 {v}，是否前往下載？",
      update_download: "前往下載",
      update_later: "暫不下載",

      pop_lib: "詞庫",
      pop_miss: "詞庫未收錄「{w}」。",
      pop_no_zh: "找不到這個詞的漢文對應。",
      pop_lemma_tag: "原詞「{w}」· {tag}"
    },

    mn: {
      app_name: "Хан–Монгол толь",
      app_sub: "Хан хэл · Кирилл монгол · Тийн ялгал",
      nav_dict: "Толь бичиг",
      nav_ai: "Орчуулга",

      search_ph: "Хан үг, пиньинь эсвэл монгол үг (хувилсан хэлбэр орно)",
      search_clear: "Арилгах",
      search_hint: "Жишээ: 水 / ус / усыг / 草原 / морь / явсан",
      empty_title: "Илэрц олдсонгүй",
      empty_sub: "Өөр үгээр эсвэл үндсэн хэлбэрээр хайгаад үзнэ үү.",

      foot_count: "{n} үг",
      foot_count1: "{n} илэрц",
      foot_none: "0 илэрц",
      foot_ai: "AI орчуулга · {n} үгтэй сан",

      detail_pinyin: "Пиньинь",
      detail_trad: "Уламжлалт хан",
      detail_simp: "Хялбаршуулсан хан",
      detail_pos: "Үгсийн аймаг",
      detail_example: "Жишээ өгүүлбэр",
      detail_more: "Бүтэн өгүүллийг харах ›",

      fam_starts: "«{w}»-ээр эхэлсэн",
      fam_contains: "«{w}» агуулсан",

      mn_hero_label: "Хан утга",
      mn_gloss_label: "Хан орчуулга",
      zh_gloss_label: "Монгол орчуулга",

      decl_title: "Тийн ялгал ба хувирал",
      decl_verb_title: "Үйл үгийн хувирал",
      decl_loading: "Хувирлын сан ачаалж байна…",
      decl_from_lemma: "Энэ хэлбэр нь «{w}» үгийн {tag} тул үндсэн үг ба бүтэн хувирлыг харуулав",
      decl_col_tag: "Хэлбэр / Ялгал",
      decl_col_form: "Монгол хэлбэр",
      decl_col_gloss: "Утгын тайлбар",
      decl_show: "Тийн ялгал харах",
      decl_hide: "Хураах",

      ex_loading: "Жишээ өгүүлбэр ачаалж байна…",

      ai_dir_zh2mn: "Хан → Монгол",
      ai_dir_mn2zh: "Монгол → Хан",
      ai_script_hans: "Хялбар",
      ai_script_hant: "Уламжлалт",
      ai_src_ph_zh2mn: "Хан бичгээр оруулна уу…",
      ai_src_ph_mn2zh: "Кирилл монгол бичгээр өгүүлбэр оруулна уу…",
      ai_go: "Орчуулах",
      ai_busy: "Орчуулж байна",
      ai_copy: "Хуулах",
      ai_copied: "Хуулсан",
      ai_again: "Дахин орчуулах",
      ai_sample: "Жишээ",
      ai_clear: "Цэвэрлэх",
      ai_out_mn: "Кирилл монгол",
      ai_out_zh: "Хялбаршуулсан хан",
      ai_out_zh_hant: "Уламжлалт хан",
      ai_tip: "Аливаа үг дээр дарж толь бичгийн утга болон тийн ялгалыг харна уу.",
      ai_err_title: "Орчуулга амжилтгүй: {msg}",
      ai_err_hint: "Интернэт холболтоо шалгана уу. Index-Translate үнэгүй гарцыг ашиглаж байна.",
      ai_err_timeout: "Хугацаа дууслаа, сервер хариу өгсөнгүй.",
      ai_offline: "Толь бичгээр үг бүрчлэн харах",
      ai_out_offline: "Үг бүрчилсэн тайлбар · бүтэн орчуулга биш",
      ai_len_warn: "{n} тэмдэгт (урт байна)",

      ai_cfg: "Орчуулгын тохиргоо",
      ai_cfg_base: "Серверийн хаяг",
      ai_cfg_model: "Загвар",
      ai_cfg_key: "API Key",
      ai_cfg_save: "Хадгалах",
      ai_cfg_saved: "Хадгаллаа",
      ai_cfg_reset: "Анхны төлөвт оруулах",
      ai_cfg_note: "Зөвхөн Index-Translate үнэгүй нийтийн гарцыг ашиглахыг зөвшөөрнө.",

      lang_label: "Интерфэйсийн хэл",
      theme_label: "Өнгө төрх",
      theme_light: "Цайвар",
      theme_dark: "Бараан",
      theme_auto: "Системийн дагуу",

      hist_dict: "Хайлтын түүх",
      hist_ai: "Орчуулгын түүх",
      hist_clear: "Цэвэрлэх",

      update_title: "Шинэ хувилбар гарлаа",
      update_msg: "Шинэ хувилбар {v} бэлэн байна. Татах уу?",
      update_download: "Татах",
      update_later: "Хожим",

      pop_lib: "Толь",
      pop_miss: "«{w}» тольд бүртгэлгүй байна.",
      pop_no_zh: "Энэ үгийн хан орчуулга олдсонгүй.",
      pop_lemma_tag: "Үндсэн үг «{w}» · {tag}"
    },

    en: {
      app_name: "Han–Mongolian Dictionary",
      app_sub: "Han · Cyrillic Mongolian · Declensions",
      nav_dict: "Dictionary",
      nav_ai: "Translate",

      search_ph: "Search Han, pinyin, or Cyrillic Mongolian (inflected forms supported)",
      search_clear: "Clear",
      search_hint: "Try: 水 / ус / усыг / 草原 / морь / явсан",
      empty_title: "No results found",
      empty_sub: "Try another spelling, base form, or single character.",

      foot_count: "{n} entries",
      foot_count1: "{n} entry",
      foot_none: "0 entries",
      foot_ai: "AI Translate · {n} entries indexed",

      detail_pinyin: "Pinyin",
      detail_trad: "Traditional",
      detail_simp: "Simplified",
      detail_pos: "POS",
      detail_example: "Example",
      detail_more: "Full entry ›",

      fam_starts: "Starts with “{w}”",
      fam_contains: "Contains “{w}”",

      mn_hero_label: "Han Equivalent",
      mn_gloss_label: "Han Glosses",
      zh_gloss_label: "Mongolian Glosses",

      decl_title: "Declension & Forms",
      decl_verb_title: "Verb Conjugation",
      decl_loading: "Loading declension index…",
      decl_from_lemma: "Inflected form of “{w}” ({tag}); base entry and full table shown below",
      decl_col_tag: "Case / Form",
      decl_col_form: "Mongolian Form",
      decl_col_gloss: "Inflected Meaning",
      decl_show: "Show declensions",
      decl_hide: "Hide declensions",

      ex_loading: "Loading Mongolian examples…",

      ai_dir_zh2mn: "Han → Mongolian",
      ai_dir_mn2zh: "Mongolian → Han",
      ai_script_hans: "Simplified",
      ai_script_hant: "Traditional",
      ai_src_ph_zh2mn: "Enter Han text to translate into Cyrillic Mongolian…",
      ai_src_ph_mn2zh: "Enter Cyrillic Mongolian to translate into Han…",
      ai_go: "Translate",
      ai_busy: "Translating",
      ai_copy: "Copy",
      ai_copied: "Copied",
      ai_again: "Retry",
      ai_sample: "Sample",
      ai_clear: "Clear",
      ai_out_mn: "Cyrillic Mongolian",
      ai_out_zh: "Simplified Han",
      ai_out_zh_hant: "Traditional Han",
      ai_tip: "Hover or tap any word to inspect its dictionary entry and inflected root.",
      ai_err_title: "Translation failed: {msg}",
      ai_err_hint: "Check your connection and try again. Uses the free Index-Translate public endpoint.",
      ai_err_timeout: "Request timed out.",
      ai_offline: "Word-by-word lookup",
      ai_out_offline: "Dictionary glosses · not a full translation",
      ai_len_warn: "{n} chars (long)",

      ai_cfg: "Translation Settings",
      ai_cfg_base: "Endpoint",
      ai_cfg_model: "Model",
      ai_cfg_key: "API Key",
      ai_cfg_save: "Save",
      ai_cfg_saved: "Saved",
      ai_cfg_reset: "Reset default",
      ai_cfg_note: "Locked to the free Index-Translate public endpoint (OpenAI-compatible).",

      lang_label: "Language",
      theme_label: "Appearance",
      theme_light: "Light",
      theme_dark: "Dark",
      theme_auto: "Follow system",

      hist_dict: "Search history",
      hist_ai: "Translation history",
      hist_clear: "Clear",

      update_title: "Update available",
      update_msg: "Version {v} is available. Open the download page?",
      update_download: "Download",
      update_later: "Later",

      pop_lib: "Dictionary",
      pop_miss: "“{w}” was not found in the dictionary.",
      pop_no_zh: "No Han equivalent found.",
      pop_lemma_tag: "Base “{w}” · {tag}"
    }
  };

  var LANGS = ["hans", "hant", "mn", "en"];
  var NAMES = {
    hans: "简体汉文",
    hant: "繁體漢文",
    mn: "Монгол",
    en: "English"
  };
  var HTML_LANG = {
    hans: "zh-Hans",
    hant: "zh-Hant",
    mn: "mn-Cyrl",
    en: "en"
  };

  var KEY = "hanmn.ui.lang";
  var cur = "hans";
  try {
    var saved = localStorage.getItem(KEY);
    if (saved && DICT[saved]) cur = saved;
    else if (navigator && navigator.language) {
      var nl = navigator.language.toLowerCase();
      if (nl.indexOf("hant") >= 0 || nl.indexOf("tw") >= 0 || nl.indexOf("hk") >= 0) cur = "hant";
      else if (nl.indexOf("mn") === 0) cur = "mn";
      else if (nl.indexOf("zh") === 0) cur = "hans";
      else cur = "en";
    }
  } catch (e) {}

  function t(k, vars) {
    var s = (DICT[cur] && DICT[cur][k]) || DICT.hans[k] || k;
    if (vars) {
      Object.keys(vars).forEach(function (vk) {
        s = s.replace(new RegExp("\\{" + vk + "\\}", "g"), String(vars[vk]));
      });
    }
    return s;
  }

  function apply() {
    if (typeof document === "undefined" || !document) return;
    document.documentElement.setAttribute("lang", HTML_LANG[cur] || "zh-Hans");
    document.title = t("app_name");
    var lb = document.getElementById("langBtn");
    if (lb) lb.textContent = NAMES[cur] || cur;
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-ph]").forEach(function (el) {
      el.setAttribute("placeholder", t(el.getAttribute("data-i18n-ph")));
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var v = t(el.getAttribute("data-i18n-aria"));
      el.setAttribute("aria-label", v);
      if (el.hasAttribute("title")) el.setAttribute("title", v);
    });
    document.querySelectorAll("#langlist button[data-lang]").forEach(function (b) {
      b.classList.toggle("on", b.getAttribute("data-lang") === cur);
    });
  }

  var listeners = [];
  function set(lang) {
    if (!DICT[lang]) return;
    cur = lang;
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    apply();
    listeners.forEach(function (fn) { try { fn(lang); } catch (e) {} });
  }

  window.I18N = {
    langs: LANGS,
    NAMES: NAMES,
    DICT: DICT,
    t: t,
    get: function () { return cur; },
    set: set,
    apply: apply,
    onChange: function (fn) { listeners.push(fn); }
  };

  if (typeof document !== "undefined" && document) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", apply);
    } else {
      apply();
    }
  }
})();
