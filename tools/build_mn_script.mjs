#!/usr/bin/env node
/**
 * build_mn_script.mjs — Build browser-ready bidirectional Cyrillic ⇄ Traditional Mongolian bundle (app/mn_script.js)
 *
 * Uses MIT-licensed @gege-mn/gege-converter + build-time reverse index across 90k+ Khalkha/Classical words.
 */
import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRATCH_NODE = "C:/Users/29736/.gemini/antigravity/brain/32042012-7f44-4d99-b0d9-80e399da0861/scratch/gege_tmp/node_modules";

const esbuild = require(path.join(SCRATCH_NODE, "esbuild"));
const gege = await import("file:///" + path.join(SCRATCH_NODE, "@gege-mn/gege-converter/dist/index.js").replace(/\\/g, "/"));
const toli = await import("file:///" + path.join(SCRATCH_NODE, "@gege-mn/gege-converter/dist/data/toli-lexicon.js").replace(/\\/g, "/"));

const MNDETAIL_PATH = path.join(ROOT, "app", "mndetail.js");
const FUNC_PATH = path.join(ROOT, "data", "mn_func_words.tsv");
const TMP_ENTRY = path.join(ROOT, "tools", "_mn_script_entry.js");
const OUT_JS = path.join(ROOT, "app", "mn_script.js");

// High-frequency Khalkha stems + hidden-n / irregular forms to guarantee exact reverse conversion
const OVERRIDES_REV = {
  "ᠮᠣᠩᠭᠣᠯ": "монгол",
  "ᠮᠣᠩᠭᠤᠯ": "монгол",
  "ᠮᠣᠩᠭᠣᠯᠴᠤᠳ": "монголчууд",
  "ᠮᠣᠩᠭᠤᠯᠴᠤᠳ": "монголчууд",
  "ᠤᠰᠤ": "ус",
  "ᠤᠰᠤᠨ": "ус",
  "ᠮᠣᠷᠢ": "морь",
  "ᠮᠣᠷᠢᠨ": "морь",
  "ᠮᠣᠷᠢᠨ\u180Eᠤ": "морины",
  "ᠮᠣᠷᠢᠨ\u180Eᠳᠤ": "моринд",
  "ᠮᠣᠷᠢ\u180Eᠶᠢ": "морийг",
  "ᠤᠰᠤ\u180Eᠶᠢ": "усыг",
  "ᠤᠰᠤᠨ\u180Eᠤ": "усны",
  "ᠤᠰᠤᠨ\u180Eᠳᠤ": "усанд",
  "ᠤᠰᠤ\u180Eᠪᠠᠷ": "усаар",
  "ᠤᠰᠤ\u180Eᠠᠴᠠ": "уснаас",
  "ᠭᠡᠷ": "гэр",
  "ᠭᠡᠷ\u180Eᠲᠦ": "гэрт",
  "ᠭᠡᠷ\u180Eᠲᠦ\u180Eᠪᠡᠨ": "гэртээ",
  "ᠭᠡᠷ\u180Eᠦᠨ": "гэрийн",
  "ᠭᠡᠷ\u180Eᠢ": "гэрийг",
  "ᠶᠠᠪᠤᠬᠤ": "явах",
  "ᠶᠠᠪᠤᠭᠰᠠᠨ": "явсан",
  "ᠶᠠᠪᠤᠵᠤ": "явж",
  "ᠶᠠᠪᠤᠭᠠᠳ": "яваад",
  "ᠪᠠᠢᠨ\u180Eᠠ": "байна",
  "ᠪᠠᠢᠬᠤ": "байх",
  "ᠪᠠᠢᠭᠰᠠᠨ": "байсан",
  "ᠪᠠᠶᠠᠷᠯᠠᠯᠤᠭ\u180Eᠠ": "баярлалаа",
  "ᠪᠠᠶᠠᠷᠯᠠᠯ\u180Eᠠ": "баярлалаа",
  "ᠰᠠᠢᠨ": "сайн",
  "ᠰᠠᠢᠬᠠᠨ": "сайхан",
  "ᠤᠯᠠᠭᠠᠨᠪᠠᠭᠠᠲᠤᠷ": "улаанбаатар",
  "ᠪᠢᠴᠢᠭ": "бичиг",
  "ᠪᠠᠭᠰᠢ": "багш",
  "ᠣᠶᠤᠲᠠᠨ": "оюутан",
  "ᠰᠤᠷᠭᠠᠭᠤᠯᠢ": "сургууль",
  "ᠬᠦᠮᠦᠨ": "хүн",
  "ᠥᠳᠦᠷ": "өдөр",
  "ᠥᠨᠦᠳᠦᠷ": "өнөөдөр",
  "ᠴᠠᠭ": "цаг",
  "ᠠᠭᠠᠷ": "агаар",
  "ᠨᠣᠮ": "ном",
  "ᠨᠣᠮ\u180Eᠤᠨ": "номын",
  "ᠰᠠᠩ": "сан",
  "ᠤᠩᠰᠢᠬᠤ": "унших",
  "ᠤᠩᠰᠢᠨ\u180Eᠠ": "уншина",
  "ᠣᠴᠢᠬᠤ": "очих",
  "ᠣᠴᠢᠵᠤ": "очиж",
  "ᠲᠩᠷᠢ": "тэнгэр",
  "ᠨᠠᠷᠠ": "нар",
  "ᠨᠠᠷᠠᠨ": "нар",
  "ᠰᠠᠷ\u180Eᠠ": "сар",
  "ᠰᠠᠷᠠᠨ": "сар",
  "ᠭᠣᠣᠯ": "гол",
  "ᠠᠭᠤᠯ\u180Eᠠ": "уул",
  "ᠬᠣᠲ\u180Eᠠ": "хот",
  "ᠤᠯᠤᠰ": "улс",
  "ᠴᠠᠢ": "цай",
  "ᠰᠦ": "сүү",
  "ᠰᠦᠨ": "сүү",
  "ᠲᠠᠯ\u180Eᠠ": "тал",
  "ᠠᠶᠠᠭ\u180Eᠠ": "аяга",
  "ᠭᠠᠭᠴᠠ": "ганц",
  "ᠤᠭᠤᠬᠤ": "уух",
  "ᠤᠭᠤᠵᠤ": "ууж",
  "ᠬᠣᠭᠤᠯᠠᠢ": "хоолой",
  "ᠴᠢᠢᠭᠯᠡᠬᠦ": "чийглэх",
  "ᠬᠡᠯᠡ": "хэл",
  "ᠬᠡᠯᠡᠨ": "хэл",
  "ᠦᠭᠡ": "үг",
  "ᠦᠭᠡᠨ": "үг",
  "ᠥᠭᠦᠯᠡᠪᠦᠷᠢ": "өгүүлбэр",
  "ᠲᠣᠯᠢ": "толь",
  "ᠬᠠᠨ": "хан",
};

function buildReverseMap() {
  const words = new Set();
  if (fs.existsSync(FUNC_PATH)) {
    for (const ln of fs.readFileSync(FUNC_PATH, "utf8").split(/\r?\n/)) {
      const w = (ln.split("\t")[0] || "").trim().toLowerCase();
      if (/^[а-яёөү]+$/.test(w)) words.add(w);
    }
  }
  for (const k of toli.toliIndex.keys()) {
    if (/^[а-яёөү]+$/.test(k)) words.add(k);
  }
  if (fs.existsSync(MNDETAIL_PATH)) {
    const raw = fs.readFileSync(MNDETAIL_PATH, "utf8");
    const md = JSON.parse(raw.slice(raw.indexOf("=") + 1).replace(/;\s*$/, ""));
    for (const k of Object.keys(md)) {
      if (/^[а-яёөү]+$/.test(k)) words.add(k);
    }
  }

  const rev = new Map(Object.entries(OVERRIDES_REV));
  for (const w of words) {
    let tr = "";
    try {
      tr = gege.convert(w);
    } catch {
      continue;
    }
    const key = tr.replace(/[\u180E\u202F]/g, "\u180E");
    if (key && !rev.has(key)) rev.set(key, w);
    const stem = key.split("\u180E")[0];
    if (stem && stem.length >= 2 && !rev.has(stem)) rev.set(stem, w);
  }

  // Ensure both ᠮᠣᠩᠭᠣᠯ (standard ᠣ) and ᠮᠣᠩᠭᠤᠯ (gege output) resolve to монгол
  rev.set("ᠮᠣᠩᠭᠣᠯ", "монгол");
  rev.set("ᠮᠣᠩᠭᠤᠯ", "монгол");
  return Object.fromEntries(rev);
}

const revObj = buildReverseMap();
console.log("Built reverse trad->cyr map entries:", Object.keys(revObj).length);

const entryCode = `
import { convert, fromScript } from "@gege-mn/gege-converter";

const REV_MAP = ${JSON.stringify(revObj)};
const MODE_KEY = "hanmn.ui.scriptMode";
const VALID_MODES = ["cyr", "both", "trad"];
const TRAD_RE = /[\\u1800-\\u18AF]/;
const CYR_RE = /[\\u0400-\\u04FF]/;
const CYR_SEQ_RE = /[\\u0400-\\u04FF]+(?:-[\\u0400-\\u04FF]+)*/g;
const TRAD_SEQ_RE = /[\\u1800-\\u18AF][\\u1800-\\u18AF\\u180E\\u202F-]*/g;

const cyrCache = new Map();
const tradCache = new Map();

function normalizeTradPunctAndSpacing(s) {
  // Fix монгул -> монгол so dictionary matches logo/standard orthography cleanly
  s = s.replace(/\\u182E\\u1823\\u1829\\u182D\\u1824\\u182F/g, "\\u182E\\u1823\\u1829\\u182D\\u1823\\u182F");
  // Keep MVS (U+180E) before single final а/э, use NNBSP (U+202F) before gen/acc i/u and 2+ char suffixes
  s = s.replace(/\\u180E([\\u1820-\\u18AF]{2,}|[\\u1822-\\u1826](?![\\u1820-\\u18AF]))/g, "\\u202F$1");
  return s;
}

function cyrToTrad(text) {
  const s = String(text == null ? "" : text);
  if (!s || !CYR_RE.test(s)) return s;
  return s.replace(CYR_SEQ_RE, function (tok) {
    let hit = cyrCache.get(tok);
    if (hit !== undefined) return hit;
    try {
      const low = tok.toLowerCase();
      let res = convert(low);
      res = normalizeTradPunctAndSpacing(res);
      if (cyrCache.size > 20000) cyrCache.clear();
      cyrCache.set(tok, res);
      return res;
    } catch {
      return tok;
    }
  });
}

// Harmony & Khalkha Cyrillic declension helpers for detached Traditional suffixes
function harmonyOfCyr(w) {
  const s = String(w || "").toLowerCase();
  if (/[өү]/.test(s)) return "oe";
  if (/[эе]/.test(s)) return "e";
  if (/[оё]/.test(s) && !/[аяу]/i.test(s)) return "o";
  if (/[аяую]/i.test(s)) return "a";
  return "e";
}

function applyReflCyr(stem, h) {
  const vv = { a: "аа", o: "оо", e: "ээ", oe: "өө" }[h] || "аа";
  if (/[аяоёэеүөуюыийь]$/.test(stem)) {
    if (stem.endsWith("ь")) return stem.slice(0, -1) + (h === "a" || h === "o" ? "и" + vv : "и" + vv);
    if (/[аэоө]$/.test(stem)) return stem + "г" + vv;
  }
  return stem + vv;
}

function applyDatCyr(stem, h, hadHiddenN) {
  if (hadHiddenN && !stem.endsWith("н")) {
    if (stem.endsWith("ь")) stem = stem.slice(0, -1) + "ин";
    else if (/[аэоөуү]$/.test(stem)) stem = stem + "н";
    else stem = stem + ({ a: "ан", o: "он", e: "эн", oe: "өн" }[h] || "эн");
    return stem + "д";
  }
  if (/[гк]$/.test(stem) || (stem === "гэр")) return stem + "т";
  if (/[вгжзбдрлмнхстшчц]$/.test(stem)) {
    if (/[пфтсшчхцк]$/.test(stem)) return stem + "т";
    return stem + "д";
  }
  return stem + "д";
}

function applyGenCyr(stem, h) {
  if (/[жчшщ]$/.test(stem) || stem.endsWith("ь")) {
    const base = stem.endsWith("ь") ? stem.slice(0, -1) + "и" : stem;
    return base + (stem.endsWith("ь") ? "ны" : "ийн");
  }
  if (/[аэоөуү]$/.test(stem) || /[й]$/.test(stem)) return stem + "гийн";
  if (stem.endsWith("н")) return stem + ({ a: "ы", o: "ы", e: "ий", oe: "ий" }[h] || "ий");
  if (/[гк]$/.test(stem)) return stem + "ийн";
  return stem + ({ a: "ны", o: "ны", e: "ийн", oe: "ийн" }[h] || "ийн");
}

function applyAccCyr(stem, h) {
  if (stem.endsWith("ь")) return stem.slice(0, -1) + "ийг";
  if (/[жчшщгк]$/.test(stem)) return stem + "ийг";
  if (/[аэоөуүий]$/.test(stem)) return stem + "г";
  return stem + (h === "e" || h === "oe" ? "ийг" : "ыг");
}

function attachDetachedSuffixes(stemCyr, suffixesLat, hadHiddenN) {
  let w = stemCyr;
  let h = harmonyOfCyr(w);
  for (let i = 0; i < suffixesLat.length; i++) {
    const sf = suffixesLat[i];
    if (sf === "yi" || sf === "i") {
      w = applyAccCyr(w, h);
    } else if (sf === "u" || sf === "ü" || sf === "un" || sf === "ün" || sf === "yin") {
      w = applyGenCyr(w, h);
    } else if (sf === "du" || sf === "dü" || sf === "tu" || sf === "tü" || sf === "dur" || sf === "dür" || sf === "tur" || sf === "tür") {
      if (hadHiddenN && i === 0) {
        w = applyDatCyr(w, h, true);
      } else {
        if (w.endsWith("ь")) w = w.slice(0, -1) + "и";
        if (sf.startsWith("t")) w += "т";
        else w = applyDatCyr(w, h, false);
      }
    } else if (sf === "bar" || sf === "ber" || sf === "iyar" || sf === "iyer" || sf === "iγar") {
      const vv = { a: "аар", o: "оор", e: "ээр", oe: "өөр" }[h] || "аар";
      w = w.endsWith("ь") ? w.slice(0, -1) + "иар" : w + (/[аэоөуү]$/.test(w) ? "гаар" : vv);
    } else if (sf === "ača" || sf === "eče" || sf === "aca" || sf === "ece") {
      const vv = { a: "аас", o: "оос", e: "ээс", oe: "өөс" }[h] || "аас";
      w = w.endsWith("ь") ? w.slice(0, -1) + "иас" : w + vv;
    } else if (sf === "tai" || sf === "tei" || sf === "luga" || sf === "lüge") {
      const tail = { a: "тай", o: "той", e: "тэй", oe: "тэй" }[h] || "тай";
      w = w + tail;
    } else if (sf === "ban" || sf === "ben" || sf === "iyan" || sf === "iyen") {
      w = applyReflCyr(w, h);
    } else if (sf === "nugud" || sf === "nügüd" || sf === "ud" || sf === "üd" || sf === "nar" || sf === "ner") {
      w = w + ({ a: "ууд", o: "ууд", e: "үүд", oe: "үүд" }[h] || "ууд");
    } else if (sf === "uu" || sf === "üü") {
      w = w + " уу";
    }
  }
  return w;
}

function phoneticLatToCyr(lat) {
  let s = String(lat || "").toLowerCase();
  // Classical suffixes
  s = s.replace(/γsan$/g, "сан").replace(/gsen$/g, "сэн");
  s = s.replace(/baγatur/g, "баатар").replace(/ulaγan/g, "улаан");
  s = s.replace(/aγu/g, "уу").replace(/egü/g, "үү").replace(/oγo/g, "оо").replace(/ögö/g, "өө").replace(/ege/g, "ээ").replace(/aγa/g, "аа");
  s = s.replace(/ng/g, "нг").replace(/č/g, "ч").replace(/ǰ/g, "ж").replace(/š/g, "ш").replace(/γ/g, "г").replace(/q/g, "х");
  const MAP = {
    a: "а", e: "э", i: "и", o: "о", u: "у", ö: "ө", ü: "ү",
    b: "б", p: "п", k: "х", g: "г", m: "м", l: "л", s: "с",
    t: "т", d: "д", n: "н", r: "р", y: "й", v: "в", w: "в", f: "ф", z: "з", c: "ц", h: "х",
    "-": ""
  };
  let out = "";
  for (let i = 0; i < s.length; i++) out += MAP[s[i]] !== undefined ? MAP[s[i]] : s[i];
  // Basic double vowel tidy
  out = out.replace(/х$/g, "х").replace(/аи$/g, "ай").replace(/ои$/g, "ой").replace(/уи$/g, "уй").replace(/эи$/g, "эй");
  return out;
}

function tradWordToCyr(tok) {
  let hit = tradCache.get(tok);
  if (hit !== undefined) return hit;

  const normKey = tok.replace(/\\u202F/g, "\\u180E");
  if (REV_MAP[normKey]) {
    tradCache.set(tok, REV_MAP[normKey]);
    return REV_MAP[normKey];
  }

  const parts = tok.split(/[\\u202F\\u180E-]+/);
  const stemPart = parts[0];
  let stemCyr = REV_MAP[stemPart];

  // Try hidden-n stripped lookup: ᠮᠣᠷᠢᠨ -> ᠮᠣᠷᠢ
  if (!stemCyr && stemPart.endsWith("\\u1828") && REV_MAP[stemPart.slice(0, -1)]) {
    stemCyr = REV_MAP[stemPart.slice(0, -1)];
  }
  // Try adding MVS-a stem in REV_MAP if user omitted MVS (e.g. ᠪᠠᠢᠨᠠ -> bain-a)
  if (!stemCyr && stemPart.length >= 3 && REV_MAP[stemPart.slice(0, -1) + "\\u180E" + stemPart.slice(-1)]) {
    stemCyr = REV_MAP[stemPart.slice(0, -1) + "\\u180E" + stemPart.slice(-1)];
  }

  let res = "";
  const hadHiddenN = stemPart.endsWith("\\u1828") && !!stemCyr && !stemCyr.endsWith("н");
  if (stemCyr && parts.length > 1) {
    const latAll = fromScript(normKey).split("-");
    const sufLats = latAll.slice(1).map(function (x) { return x.toLowerCase(); });
    // Filter out single vowel MVS a/e from baγ-a / bain-a if full word wasn't in REV_MAP
    if (sufLats.length === 1 && (sufLats[0] === "a" || sufLats[0] === "e")) {
      res = REV_MAP[stemPart + "\\u180E" + parts[1]] || stemCyr;
    } else {
      res = attachDetachedSuffixes(stemCyr, sufLats, hadHiddenN);
    }
  } else if (stemCyr) {
    res = stemCyr;
  } else {
    // Full fallback using fromScript + phonetic Khalkha approximation
    try {
      const lat = fromScript(normKey);
      const latParts = lat.split("-");
      const base = phoneticLatToCyr(latParts[0]);
      res = latParts.length > 1 ? attachDetachedSuffixes(base, latParts.slice(1), false) : base;
    } catch {
      res = tok;
    }
  }

  if (tradCache.size > 20000) tradCache.clear();
  tradCache.set(tok, res);
  return res;
}

function tradToCyr(text) {
  const s = String(text == null ? "" : text);
  if (!s || !TRAD_RE.test(s)) return s;
  // Normalize space-separated common suffixes like "ᠤᠰᠤ ᠶᠢ" -> "ᠤᠰᠤ\\u202Fᠶᠢ" before token conversion
  const joined = s.replace(/([\\u1800-\\u18AF])\\s+(?=(\\u1836\\u1822|\\u1822|\\u1824|\\u1826|[\\u1824\\u1826]\\u1828|[\\u1833\\u1832][\\u1824\\u1826]\\u1837?|[\\u182A\\u1822][\\u1820\\u1821]\\u1837|[\\u1820\\u1821]\\u1834[\\u1820\\u1821]|[\\u1832][\\u1820\\u1821]\\u1822|[\\u182A\\u1822]?[\\u1820\\u1821]\\u1828)(?:[\\s.,;!?\\u202F]|$))/g, "$1\\u202F");
  return joined.replace(TRAD_SEQ_RE, tradWordToCyr);
}

let curMode = "both";
try {
  const saved = localStorage.getItem(MODE_KEY);
  if (VALID_MODES.indexOf(saved) > -1) curMode = saved;
} catch {}

const listeners = [];
function syncDomMode() {
  try {
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.setAttribute("data-mn-script", curMode);
    }
  } catch {}
}
syncDomMode();

export const MnScript = {
  cyrToTrad,
  tradToCyr,
  hasTrad(s) { return TRAD_RE.test(String(s || "")); },
  hasCyr(s) { return CYR_RE.test(String(s || "")); },
  getMode() { return curMode; },
  setMode(m) {
    if (VALID_MODES.indexOf(m) < 0) return curMode;
    curMode = m;
    try { localStorage.setItem(MODE_KEY, m); } catch {}
    syncDomMode();
    listeners.forEach(function (fn) { try { fn(m); } catch {} });
    return m;
  },
  onChange(fn) { if (typeof fn === "function") listeners.push(fn); }
};

if (typeof window !== "undefined") window.MnScript = MnScript;
`;

fs.writeFileSync(TMP_ENTRY, entryCode, "utf8");
await esbuild.build({
  entryPoints: [TMP_ENTRY],
  bundle: true,
  minify: true,
  charset: "utf8",
  format: "iife",
  globalName: "_MnScriptBundle",
  nodePaths: [SCRATCH_NODE],
  outfile: OUT_JS,
  platform: "browser",
  target: ["es2018"],
});
fs.unlinkSync(TMP_ENTRY);
const sz = fs.statSync(OUT_JS).size;
console.log(`Wrote ${OUT_JS} (${(sz / 1024 / 1024).toFixed(2)} MB)`);
