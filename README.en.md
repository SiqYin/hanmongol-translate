# Han–Mongolian Dictionary · 汉蒙辞典 · Хан–Монгол толь бичиг

<p align="center"><img src="docs/logo.png" width="200" alt="Han-Mongolian Dictionary"></p>

[简体汉文](README.md) · [繁體漢文](README.hant.md) · [English](README.en.md) · [Монгол (Кирилл)](README.mn.md) · [ᠮᠣᠩᠭᠣᠯ ᠪᠢᠴᠢᠭ](README.mn-trad.md)

**Bidirectional Han ⇄ Cyrillic & Traditional Mongolian Dictionary** — Designed primarily to help Han learners master Mongolian, while equally convenient for Mongolian speakers learning the Han language · Offline-first across Web, Windows, and Android.

**[▶ Open Web App](https://siqyin.github.io/hanmongol-translate/)** · **[Download All Platforms (v0.1.1)](https://github.com/SiqYin/hanmongol-translate/releases/latest)**

<p align="center">
  <img src="docs/screenshot-dict.png" width="215" alt="Han to Dual-Script Mongolian Lookup">
  <img src="docs/screenshot-mn.png" width="215" alt="Mongolian Declension Reverse Lookup">
  <img src="docs/screenshot-tr.png" width="215" alt="Vertical Bidirectional Transliteration">
  <img src="docs/screenshot-ai.png" width="215" alt="Bidirectional Translation">
</p>

---

## What Makes It Different

Look up `水` (water) in a typical Han–Mongolian dictionary and it stops at `ус`. When a learner encounters `усыг`, `усанд`, `усны`, `усаар`, or `уснаас` inside real text, an ordinary dictionary cannot tell them which case it is or trace it back to the lemma.

This dictionary is built from the ground up as a **bidirectional** learning companion:

```text
水  shuǐ  ㄕㄨㄟˇ                    Simp 水 / Trad 水
1  ус        water; river (n.)  [Expand 7 cases + plural with glosses]
   ├ Genitive     усны       of water / water's
   ├ Dative       усанд      in / to water
   ├ Accusative   усыг       water (object)
   ├ Instrumental усаар      with / by water
   ├ Comitative   устай      with / having water
   └ Ablative     уснаас     from / than water

Reverse lookup:  усыг / морины / гэртээ / явсан
   → Resolves to lemma ус (Acc), морь (Gen), гэр (Dat+Refl), явах (PastPart) & highlights the matched row
```

- **Full declensions with per-form lexical glosses.** Expand any declined Mongolian headword to inspect all 7 grammatical cases, plural forms, or core `-х` verb conjugations with localized explanations in the active UI language.
- **Instant inflection-to-lemma reverse lookup.** Paste or click any inflected Mongolian word in search, word families, translations, or example sentences to strip suffixes cleanly, label the grammatical case/tense, and jump directly to the base lemma.
- **Truly bidirectional.** Han entries include simplified/traditional script, pinyin, Mongolian equivalents, and prefix/substring word families; Mongolian entries link cleanly back to Han definitions.

## Features

**Bidirectional Dictionary**

- **Han → Mongolian**: Supports Simplified Han, Traditional Han, and Pinyin queries; shows headword, pinyin, Han variant pair, POS, dual-script Mongolian meanings, and related word families.
- **Mongolian → Han**: Look up base lemmas or inflected forms in either Cyrillic or Traditional Mongolian directly to retrieve authentic Han translations and click back to Han entries.
- **Top 3-Way Script Slider & Cross-Script Reference**: Slide between **Cyrillic / Dual / Traditional** at the top of the app; Traditional Mongolian flows horizontally everywhere outside the Translit tab, and looking up or tapping any word in single-script mode automatically shows its alternate script right beside the headword.

**Cyrillic ⇄ Traditional Mongolian Transliteration (New in v0.1.1)**

- Dedicated **Translit** tab to the right of **Translate**, supporting `Cyrillic → Traditional` and `Traditional → Cyrillic`.
- Both Traditional Mongolian input and output boxes render vertically top-to-bottom, left-to-right (`vertical-lr`), transforming the single input box directly in-place into the target output box.

**Mongolian Declension & Conjugation Engine**

- **50,302** noun, pronoun, adjective, and verb morphological tables with **511,531** pre-indexed inflected forms, validated against Khalkha Cyrillic Hunspell orthography (`bataak/dict-mn`) and Wiktionary empirical tables (`Kaikki`).
- Displays Nominative, Genitive, Dative-Locative, Accusative, Instrumental, Comitative, Ablative, and Plural forms with automatic row highlighting on reverse matches.
- Core finite tenses, participles, negations, and converbs (`-ж/-ч`, `-аад`) for Mongolian verbs.

**103,449 Bilingual Examples & Bidirectional Lexicon**

- Includes **54,451** Han→Mongolian entries, **64,414** Mongolian→Han entries, and **103,449** bilingual example sentences with zero Latin Mongolian romanization or pseudo-inflected headwords, featuring word-by-word interactive popups on both sides.

**Bidirectional AI Translation**

- `Han → Mongolian` and `Mongolian → Han` (Simplified or Traditional Han output) translation tab powered exclusively by the free [Index-Translate](https://github.com/bilibili/Index-Translate) public gateway (`Index-Translate-35B-A3B`).
- Every token in translated output is clickable for instant dictionary lookup and declension breakdown, with persistent local search and translation history.

**Interface & Offline Support**

- Material You palette pairing Han crimson red with Mongolian steppe azure blue, with **Light / Dark / System Auto** themes.
- **4-Language UI**: `简体汉文` / `繁體漢文` / `Монгол` / `English`.
- Shared offline-first architecture across Web, Windows Electron, and Android WebView.

## Changelog (v0.1.1)

- **v0.1.1 (Current)**: Added top 3-position script slider (`Cyrillic / Dual / Traditional`), full horizontal Traditional Mongolian dual-script support across entries/declensions/examples, mandatory alternate-script reference on word lookup/popup, in-place vertical `Translit` tab, and complete elimination of Latin Mongolian transliteration & pseudo-inflected headwords.
- **v0.1.0**: Initial release with Han ⇄ Cyrillic Mongolian lookup, 50,302 declension tables, 103,449 bilingual examples, Index-Translate AI tab, and Web/Windows/Android builds.

## Downloads

| Platform | Link / Artifact | Notes |
|---|---|---|
| Web | [siqyin.github.io/hanmongol-translate](https://siqyin.github.io/hanmongol-translate/) | Zero-install browser edition with offline support |
| Windows | [HanMongolDict-0.1.1-setup.exe](https://github.com/SiqYin/hanmongol-translate/releases/download/v0.1.1/HanMongolDict-0.1.1-setup.exe) | NSIS installer (if unsigned, click *More info → Run anyway* on SmartScreen) |
| Android | [HanMongolDict-0.1.1-android.apk](https://github.com/SiqYin/hanmongol-translate/releases/download/v0.1.1/HanMongolDict-0.1.1-android.apk) | Signed release APK (Android 6.0+) |
| Static Bundle | [HanMongolDict-0.1.1-web.zip](https://github.com/SiqYin/hanmongol-translate/releases/download/v0.1.1/HanMongolDict-0.1.1-web.zip) | Standalone static HTML/JS archive |

## Local Development

```bash
# Serve Web UI locally
python tools/serve.py 5200

# Run Mongolian morphology, i18n, and QA suites
python tools/test_mn_morph.py
node tools/test_mn_morph.js
node tools/check_i18n.js
python tools/qa_check.py

# Build Windows NSIS installer
npm install
npx electron-builder --win nsis --config.directories.output=release-out
```

## Data Sources & Licenses

- Source code is licensed under the **MIT License**.
- Lexicon & morphology sources: [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) (CC BY-SA 4.0), [bataak/dict-mn](https://github.com/bataak/dict-mn) (MPL-2.0), [Kaikki Mongolian](https://kaikki.org/dictionary/Mongolian/) (CC BY-SA 4.0), and [wikidict-zh](https://github.com/open-dict-data/wikidict-zh) (CC BY-SA).
- Example & sentence translation gateway: [Index-Translate](https://github.com/bilibili/Index-Translate) (`Index-Translate-35B-A3B`, Apache-2.0).
- Seal-script logo emblem derived from Wikimedia Commons [`File:Mongol_Uls_Folded_Script.svg`](https://commons.wikimedia.org/wiki/File:Mongol_Uls_Folded_Script.svg) (CC BY 4.0, isolating the vertical word `ᠮᠣᠩᠭᠣᠯ`). See [SOURCES.md](SOURCES.md) and [NOTICE.md](NOTICE.md).
