# 漢蒙辭典 · Хан–Монгол толь бичиг

<p align="center"><img src="docs/logo.png" width="200" alt="漢蒙辭典"></p>

[简体汉文](README.md) · [繁體漢文](README.hant.md) · [English](README.en.md) · [Монгол (Кирилл)](README.mn.md) · [ᠮᠣᠩᠭᠣᠯ ᠪᠢᠴᠢᠭ](README.mn-trad.md)

**漢文 ⇄ 西里爾／傳統蒙文雙向詞典** · 一本主要幫助漢人學習蒙古語，同時也方便蒙古人學習漢語的雙向辭典 · 網頁 / Windows / Android 三端離線可用

**[▶ 線上使用](https://siqyin.github.io/hanmongol-translate/)** · **[下載三端 (v0.1.1)](https://github.com/SiqYin/hanmongol-translate/releases/latest)**

<p align="center">
  <img src="docs/screenshot-dict.png" width="215" alt="漢→蒙雙文查詞">
  <img src="docs/screenshot-mn.png" width="215" alt="蒙文變格反查">
  <img src="docs/screenshot-tr.png" width="215" alt="豎排雙向轉寫">
  <img src="docs/screenshot-ai.png" width="215" alt="雙向翻譯">
</p>

---

## 它和一般漢蒙詞典不一樣的地方

查「水」，一般漢蒙詞典只給你 `ус` 就結束了；遇到句子裡的 `усыг`、`усанд`、`усны`、`усаар`、`уснаас`，初學者往往不知從何還原。

這本辭典採用**雙向設計**：既幫助漢文讀者從漢語字詞、拼音直接學通蒙語詞義與格位變化，也幫助蒙古語讀者把任意西里爾蒙文詞彙與屈折詞形對應回地道漢語：

```text
水  shuǐ  ㄕㄨㄟˇ                    簡體 水 / 繁體 水
1  ус        水；河流（名詞）  [展開 7 格變格與複數釋義]
   ├ 屬格    усны       水（的）
   ├ 與位格  усанд      在水裡／向水
   ├ 賓格    усыг       水（作賓語）
   ├ 造格    усаар      用水／順著水
   ├ 共同格  устай      有水的／和水一起
   └ 從格    уснаас     從水中／比水

反查  усыг / морины / гэртээ / явсан
   → 自動還原原詞 ус（賓格）、морь（屬格）、гэр（與位格反身）、явах（過去分詞）並高亮對應變格行
```

- **變格不僅列出，更附逐格詞彙釋義。** 每個可展開詞條均依據蒙語元音和諧與正字法生成完整格位及複數／動詞變化，並隨目前介面語言給出每一格的實際語義說明。
- **點任意變格詞，直接回到本詞。** 搜尋欄、詞族與例句中的所有西里爾蒙文詞形都能逆向還原詞根、標註語法格標籤，並跳轉高亮完整變格表。
- **真正雙向學習。** 漢文詞條配蒙語核心義項與詞族展開；蒙語詞條配漢語核心釋義與反跳，漢、蒙兩語讀者皆可順暢互查。

## 核心功能

**雙向查詞**

- **漢文 → 蒙語**：同時相容簡體漢文、繁體漢文、漢文拼音輸入；展示詞頭、拼音、繁簡對照、詞性、雙文蒙語釋義，以及「以某詞開頭／包含某詞」的同詞族詞條。
- **蒙語 → 漢文**：支援西里爾蒙文與傳統蒙文直接檢索，輸入原詞或任意格位／動詞變形即可直達漢語釋義與本詞詞條。
- **雙文切換與異體對照**：頂端三段滑動開關可隨時切換「西里爾蒙文 / 雙文 / 傳統蒙文」；除「轉寫」框採用豎排傳統蒙文外，全介面傳統蒙文皆採用橫排混排；點選或查詢任一蒙文詞時，即使處於單文模式，該詞旁也會自動標註另一種蒙文作為對照。

**西里爾蒙文 ⇄ 傳統蒙文雙向轉寫（v0.1.1 新增）**

- 在頂欄「查詞」「翻譯」右側新增第 3 個分頁「**轉寫**」，支援「西里爾蒙文 → 傳統蒙文」與「傳統蒙文 → 西里爾蒙文」。
- 傳統蒙文的輸入框與輸出框均按規範自上而下、從左到右**豎排顯示**；在單框內輸入原文點擊「輸出」，同框直接原地切換為目標文字輸出框。
- 單字亦按常用義項給出地道蒙語對應，而非生硬拼湊。

**蒙語變格與變位引擎**

- 收錄 **50,302** 張名詞／代詞／形容詞 7 格變格及 `-х` 動詞核心變化表，並預建 **511,531** 條變格與變位反查詞形（全庫經喀爾喀達木丁蘇倫正字法詞表與實測語料交叉驗證）。
- 名詞 7 格（主格、屬格、與位格、賓格、造格、共同格、從格）+ 複數形態逐行展示，命中反查詞形時高亮對應行。
- 動詞呈現原形、現在／過去／完成／未完成／可能／否定及副動詞（`-ж/-ч`、`-аад`）等常用形態。

**103,449 條雙語例句與雙向詞庫**

- 內置 **54,451** 條漢文→蒙文詞條、**64,414** 條蒙文→漢文詞條以及 **103,449** 條漢蒙雙語例句，全面淨化拉丁蒙文殘餘與變格偽詞條，漢文側與蒙文側均支援逐詞點擊：點擊漢文詞直接查詞，點擊蒙文詞自動剝離格位後綴查本詞並標註對照異體文字。

**AI 雙向翻譯**

- `漢 → 蒙`、`蒙 → 漢`（可選擇輸出簡體漢文或繁體漢文）雙向整句翻譯。
- 統一接入免費公共網關 [Index-Translate](https://github.com/bilibili/Index-Translate)（`Index-Translate-35B-A3B`），不經由任何第三方收費介面。
- 譯文支援逐詞點擊即時查詞與蒙語變格還原，並自動保存查詞記錄與翻譯歷史。

**介面與離線體驗**

- Material You 視覺風格，漢文紅與蒙文青藍雙語分色體系，支援 **淺色 / 深色 / 跟隨系統** 三檔主題。
- **四語介面**：简体汉文 / 繁體漢文 / Монгол / English。
- Web、Windows、Android 共用同一套靜態架構，核心詞典與變格索引完全離線可用。

## 版本說明（v0.1.1）

- **v0.1.1（目前版本）**：新增頂端「西里爾蒙文 / 雙文 / 傳統蒙文」滑動切換開關、全庫傳統蒙文橫排雙文對照、查詞／點詞強制異體旁註對照、頂欄右側「轉寫」豎排就地雙向轉換分頁，並全面清除詞庫中的拉丁蒙文與變格偽詞頭。
- **v0.1.0**：完成漢文 ⇄ 西里爾蒙文雙向詞典、5 萬+ 變格表、10 萬+ 雙語例句、Index-Translate 雙向翻譯與三端離線包。

## 下載與使用

| 平台 | 入口 / 檔案 | 說明 |
|---|---|---|
| 網頁版 | [siqyin.github.io/hanmongol-translate](https://siqyin.github.io/hanmongol-translate/) | 瀏覽器免安裝開啟，首次造訪後支援離線快取 |
| Windows | [HanMongolDict-0.1.1-setup.exe](https://github.com/SiqYin/hanmongol-translate/releases/download/v0.1.1/HanMongolDict-0.1.1-setup.exe) | Windows 安裝包（Electron 建置，未簽名前首次執行可在 SmartScreen 點「更多資訊 → 仍要執行」） |
| Android | [HanMongolDict-0.1.1-android.apk](https://github.com/SiqYin/hanmongol-translate/releases/download/v0.1.1/HanMongolDict-0.1.1-android.apk) | 正式簽名安裝包（Android 6.0+） |
| 靜態包 | [HanMongolDict-0.1.1-web.zip](https://github.com/SiqYin/hanmongol-translate/releases/download/v0.1.1/HanMongolDict-0.1.1-web.zip) | 純靜態 HTML/JS 資源包，可自行託管 |

## 本地開發與建置

```bash
# 本地預覽網頁端
python tools/serve.py 5200

# 執行蒙語變格引擎與多語言自檢
python tools/test_mn_morph.py
node tools/test_mn_morph.js
node tools/check_i18n.js
python tools/qa_check.py

# 打包 Windows NSIS 安裝包
npm install
npx electron-builder --win nsis --config.directories.output=release-out
```

## 數據來源與許可

- 本項目源碼以 **MIT** 許可發布。
- 詞典與正字法變格來源：[CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict)（CC BY-SA 4.0）、[bataak/dict-mn](https://github.com/bataak/dict-mn)（MPL-2.0）、[Kaikki Mongolian](https://kaikki.org/dictionary/Mongolian/)（CC BY-SA 4.0）、[wikidict-zh](https://github.com/open-dict-data/wikidict-zh)（CC BY-SA）。
- 例句譯製與翻譯網關：[Index-Translate](https://github.com/bilibili/Index-Translate)（`Index-Translate-35B-A3B`，Apache-2.0）。
- 徽標蒙文疊篆紋章衍生自 Wikimedia Commons [`File:Mongol_Uls_Folded_Script.svg`](https://commons.wikimedia.org/wiki/File:Mongol_Uls_Folded_Script.svg)（CC BY 4.0，僅擷取豎排「ᠮᠣᠩᠭᠣᠯ」路徑）。詳情請參閱 [SOURCES.md](SOURCES.md) 與 [NOTICE.md](NOTICE.md)。
