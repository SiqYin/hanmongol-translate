#!/usr/bin/env node
/**
 * test_mn_script.js — Automated tests for app/mn_script.js (Cyrillic ⇄ Traditional Mongolian)
 */
"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const code = fs.readFileSync(path.join(ROOT, "app", "mn_script.js"), "utf8");

const sandbox = {
  window: {},
  console,
  localStorage: { _m: {}, getItem(k) { return this._m[k] || null; }, setItem(k, v) { this._m[k] = String(v); } },
  document: { documentElement: { _a: {}, setAttribute(k, v) { this._a[k] = v; } } },
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(code, sandbox);

const MnScript = sandbox.MnScript;
assert(MnScript, "window.MnScript must be defined");

let passed = 0;
function check(label, cond, extra) {
  if (!cond) {
    console.error("FAIL:", label, extra || "");
    process.exit(1);
  }
  passed++;
}

// 1. Display mode switcher state
check("default mode is both", MnScript.getMode() === "both", MnScript.getMode());
MnScript.setMode("cyr");
check("setMode cyr", MnScript.getMode() === "cyr" && sandbox.document.documentElement._a["data-mn-script"] === "cyr");
MnScript.setMode("trad");
check("setMode trad", MnScript.getMode() === "trad" && sandbox.document.documentElement._a["data-mn-script"] === "trad");
MnScript.setMode("both");

// 2. Key Cyrillic -> Traditional Mongolian
const c2tCases = [
  ["монгол", "ᠮᠣᠩᠭᠣᠯ"],
  ["ус", "ᠤᠰᠤ"],
  ["морь", "ᠮᠣᠷᠢ"],
  ["гэр", "ᠭᠡᠷ"],
  ["явах", "ᠶᠠᠪᠤᠬᠤ"],
  ["явсан", "ᠶᠠᠪᠤᠭᠰᠠᠨ"],
  ["сайн", "ᠰᠠᠢᠨ"],
  ["ном", "ᠨᠣᠮ"],
  ["оюутан", "ᠣᠶᠤᠲᠠᠨ"],
  ["сургууль", "ᠰᠤᠷᠭᠠᠭᠤᠯᠢ"],
  ["улаанбаатар", "ᠤᠯᠠᠭᠠᠨᠪᠠᠭᠠᠲᠤᠷ"],
  ["бичиг", "ᠪᠢᠴᠢᠭ"],
];
for (const [cyr, expTrad] of c2tCases) {
  const got = MnScript.cyrToTrad(cyr);
  check(`c2t(${cyr}) -> ${got}`, got === expTrad, `expected ${expTrad}`);
}

// 3. Preserves punctuation, Han characters, numbers
const mixed = "水：ус (усыг)";
const mixedTrad = MnScript.cyrToTrad(mixed);
check("mixed preserves Han/punct", mixedTrad.startsWith("水：") && MnScript.hasTrad(mixedTrad) && !MnScript.hasCyr(mixedTrad), mixedTrad);

// 4. Suffix NNBSP / MVS behavior
const acc = MnScript.cyrToTrad("усыг");
check("усыг has NNBSP U+202F", acc.includes("\u202F"), JSON.stringify(acc));
const bayina = MnScript.cyrToTrad("байна");
check("байна keeps MVS U+180E", bayina.includes("\u180E"), JSON.stringify(bayina));

// 5. Traditional Mongolian -> Cyrillic reverse roundtrip
const t2cExactCases = [
  ["ᠮᠣᠩᠭᠣᠯ", "монгол"],
  ["ᠤᠰᠤ", "ус"],
  ["ᠮᠣᠷᠢ", "морь"],
  ["ᠭᠡᠷ", "гэр"],
  ["ᠶᠠᠪᠤᠬᠤ", "явах"],
  ["ᠶᠠᠪᠤᠭᠰᠠᠨ", "явсан"],
  ["ᠰᠠᠢᠨ", "сайн"],
  ["ᠪᠠᠢᠨ\u180Eᠠ", "байна"],
  ["ᠨᠣᠮ", "ном"],
  ["ᠣᠶᠤᠲᠠᠨ", "оюутан"],
  ["ᠰᠤᠷᠭᠠᠭᠤᠯᠢ", "сургууль"],
  ["ᠤᠯᠠᠭᠠᠨᠪᠠᠭᠠᠲᠤᠷ", "улаанбаатар"],
  ["ᠪᠢᠴᠢᠭ", "бичиг"],
  ["ᠲᠣᠯᠢ ᠪᠢᠴᠢᠭ", "толь бичиг"],
  ["ᠤᠰᠤ\u202Fᠶᠢ", "усыг"],
  ["ᠮᠣᠷᠢᠨ\u202Fᠤ", "морины"],
  ["ᠭᠡᠷ\u202Fᠲᠦ\u202Fᠪᠡᠨ", "гэртээ"],
  ["ᠮᠣᠩᠭᠣᠯ ᠪᠢᠴᠢᠭ", "монгол бичиг"],
];
for (const [trad, expCyr] of t2cExactCases) {
  const got = MnScript.tradToCyr(trad);
  check(`t2c(${trad}) -> ${got}`, got === expCyr, `expected ${expCyr}`);
}

// 6. Full sentence roundtrip (cyr -> trad -> cyr)
const sents = [
  "Сайн байна уу?",
  "Монгол хэл сурах",
  "Оюутан ном уншина.",
  "Ганц аяга ус ууж, хоолойгоо чийглээрэй.",
];
for (const s of sents) {
  const tr = MnScript.cyrToTrad(s);
  const bk = MnScript.tradToCyr(tr);
  check(`roundtrip sent "${s}" -> "${tr}" -> "${bk}"`, MnScript.hasTrad(tr) && !MnScript.hasCyr(tr) && MnScript.hasCyr(bk) && !MnScript.hasTrad(bk));
}

// 7. Also accept space-separated case suffix when user types Traditional Mongolian
const spaced = MnScript.tradToCyr("ᠤᠰᠤ ᠶᠢ");
check(`spaced suffix "ᠤᠰᠤ ᠶᠢ" -> ${spaced}`, spaced === "усыг");

console.log(`test_mn_script.js: ALL ${passed} checks passed.`);
