/* test_mn_morph.js — 蒙語變格、動詞變位與詞形還原單元測試 */
"use strict";

const assert = require("assert");
const M = require("../app/mn_morph.js");

let passed = 0;
function check(name, actual, expected) {
  assert.strictEqual(actual, expected, name + ": expected " + expected + ", got " + actual);
  passed++;
}

// 1. Vowel harmony
check("harm ус", M.harmony("ус"), "а");
check("harm мод", M.harmony("мод"), "о");
check("harm гэр", M.harmony("гэр"), "э");
check("harm өдөр", M.harmony("өдөр"), "ө");
check("harm бичиг", M.harmony("бичиг"), "э");

// 2. Irregular pronouns (7 cases)
const bi = M.declineNoun("би");
check("би gen", bi.gen, "миний");
check("би dat", bi.dat, "надад");
check("би acc", bi.acc, "намайг");
check("би abl", bi.abl, "надаас");
check("би ins", bi.ins, "надаар");
check("би com", bi.com, "надтай");

const ter = M.declineNoun("тэр");
check("тэр gen", ter.gen, "түүний");
check("тэр dat", ter.dat, "түүнд");
check("тэр ins", ter.ins, "түүгээр");

// 3. Regular declension fallback
const ger = M.declineNoun("гэр");
check("гэр gen", ger.gen, "гэрийн");
check("гэр dat", ger.dat, "гэрт");
check("гэр acc", ger.acc, "гэрийг");
check("гэр abl", ger.abl, "гэрээс");
check("гэр ins", ger.ins, "гэрээр");
check("гэр com", ger.com, "гэртэй");
check("гэр pl", ger.pl, "гэрүүд");

const nom = M.declineNoun("ном");
check("ном gen", nom.gen, "номын");
check("ном dat", nom.dat, "номд");
check("ном acc", nom.acc, "номыг");
check("ном abl", nom.abl, "номоос");
check("ном ins", nom.ins, "номоор");
check("ном com", nom.com, "номтой");

// 4. Reverse lookup / morphological analysis
const vocab = new Set(["ус", "морь", "гэр", "ном", "оюутан", "хүн", "би", "явах", "унших", "ирэх"]);
const has = w => vocab.has(w);

function hasHit(form, expectLem, expectTag) {
  const hits = M.analyze(form, has);
  const ok = hits.some(h => h[0] === expectLem && (!expectTag || h[1] === expectTag));
  assert.ok(ok, "analyze(" + form + ") missing [" + expectLem + ", " + expectTag + "], got " + JSON.stringify(hits));
  passed++;
}

hasHit("усны", "ус", "gen");
hasHit("усанд", "ус", "dat");
hasHit("усыг", "ус", "acc");
hasHit("уснаас", "ус", "abl");
hasHit("усаар", "ус", "ins");
hasHit("устай", "ус", "com");
hasHit("морины", "морь", "gen");
hasHit("моринд", "морь", "dat");
hasHit("морийг", "морь", "acc");
hasHit("гэрт", "гэр", "dat");
hasHit("гэртээ", "гэр", "dat");
hasHit("гэрүүдээс", "гэр", "abl");
hasHit("хүмүүс", "хүн", "pl");
hasHit("миний", "би", "gen");
hasHit("надад", "би", "dat");
hasHit("явсан", "явах", "past_p");
hasHit("явна", "явах", "pres");
hasHit("явж", "явах", "conv_j");
hasHit("уншдаг", "унших", "hab");
hasHit("уншсан", "унших", "past_p");
hasHit("ирлээ", "ирэх", "past_c");
hasHit("ирээгүй", "ирэх", "neg_past");
hasHit("оюутны", "оюутан", "gen");
hasHit("оюутнаас", "оюутан", "abl");
hasHit("оюутанд", "оюутан", "dat");
hasHit("уснаас", "ус", "abl");
hasHit("мориор", "морь", "ins");
hasHit("гэртээ", "гэр", "dat");
hasHit("номд", "ном", "dat");
hasHit("номоор", "ном", "ins");
hasHit("хүнтэй", "хүн", "com");
hasHit("хүнээс", "хүн", "abl");

// 5. Case glosses in 4 UI languages (no "中文" allowed!)
["hans", "hant", "mn", "en"].forEach(lang => {
  ["nom", "gen", "dat", "acc", "abl", "ins", "com", "pl", "past_p"].forEach(tag => {
    const gl = M.caseGloss("水", tag, lang);
    assert.ok(gl && gl.length > 0, "caseGloss empty for " + lang + " " + tag);
    assert.ok(!gl.includes("中文"), "caseGloss contains forbidden term in " + lang);
    passed++;
  });
});

console.log("test_mn_morph.js: ALL " + passed + " checks passed.");
