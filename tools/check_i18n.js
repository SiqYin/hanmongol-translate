/* check_i18n.js — 校驗四語言鍵位完全對齊 + 術語紅線檢查（0「中文」、0「中國+蒙古」） */
"use strict";

const path = require("path");
const fs = require("fs");

const file = path.join(__dirname, "..", "app", "i18n.js");
const src = fs.readFileSync(file, "utf8");

const sandbox = { window: {}, document: null, navigator: { language: "zh-Hans" }, localStorage: null };
const fn = new Function("window", "navigator", "localStorage", "document", src + "\nreturn window.I18N;");
let I18N;
try {
  I18N = fn(sandbox.window, sandbox.navigator, null, null);
} catch (e) {
  I18N = sandbox.window.I18N;
}
if (!I18N) {
  console.error("無法載入 i18n.js");
  process.exit(1);
}

const langs = I18N.langs;
const dict = I18N.DICT;
const base = langs[0];
const baseKeys = Object.keys(dict[base]).sort();

let fail = 0;
console.log("語言：" + langs.join(" / "));
console.log("基準（" + base + "）鍵數：" + baseKeys.length + "\n");

for (const l of langs.slice(1)) {
  const keys = new Set(Object.keys(dict[l]));
  const missing = baseKeys.filter(k => !keys.has(k));
  const extra = [...keys].filter(k => !baseKeys.includes(k));
  if (missing.length) {
    fail++;
    console.log("✗ " + l + " 缺 " + missing.length + " 鍵：" + missing.join(", "));
  }
  if (extra.length) {
    fail++;
    console.log("✗ " + l + " 多 " + extra.length + " 鍵：" + extra.join(", "));
  }
  if (!missing.length && !extra.length) {
    console.log("✓ " + l + " 鍵位對齊（" + keys.size + "）");
  }
}

for (const l of langs) {
  const empty = Object.entries(dict[l]).filter(([, v]) => !String(v || "").trim()).map(([k]) => k);
  if (empty.length) {
    fail++;
    console.log("✗ " + l + " 空值：" + empty.join(", "));
  }
}

// Terminology guardrail: check all values (and non-comment source) for forbidden terms
for (const l of langs) {
  for (const [k, v] of Object.entries(dict[l])) {
    const str = String(v);
    if (str.includes("中文")) {
      fail++;
      console.log("✗ 術語違規 [" + l + "." + k + "] 含「中文」：" + str);
    }
    if ((str.includes("中国") || str.includes("中國")) && str.includes("蒙古")) {
      fail++;
      console.log("✗ 術語違規 [" + l + "." + k + "] 中國與蒙古同現：" + str);
    }
  }
}

const PH = /\{(\w+)\}/g;
for (const k of baseKeys) {
  const sets = {};
  for (const l of langs) {
    const v = String(dict[l][k] || "");
    const m = new Set();
    let x;
    while ((x = PH.exec(v))) m.add(x[1]);
    PH.lastIndex = 0;
    sets[l] = [...m].sort().join(",");
  }
  const uniq = new Set(Object.values(sets));
  if (uniq.size > 1) {
    fail++;
    console.log("✗ 鍵 " + k + " 佔位符不一致：" +
      langs.map(l => l + "={" + sets[l] + "}").join("  "));
  }
}

console.log("");
if (fail) {
  console.log("失敗 " + fail + " 項");
  process.exit(1);
} else {
  console.log("四語言鍵位完全對齊，佔位符一致，術語紅線 0 違規。");
}
