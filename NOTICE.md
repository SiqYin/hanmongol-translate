# NOTICE

## 數據來源與授權狀態

本項目的詞典數據與構詞規則來自許可明確的開源資料：

| 來源 | 許可 | 用途 |
|---|---|---|
| CC-CEDICT（漢文詞頭、拼音） | CC BY-SA 4.0 | 已確認 |
| bataak/dict-mn（西里爾蒙文詞表與正字法規則） | MPL-2.0 | 已確認 |
| Kaikki.org / Wiktionary（蒙語詞條與變格表） | CC BY-SA 4.0 | 已確認 |
| wikidict-zh（蒙漢條目映射） | CC BY-SA | 已確認 |

代碼（MIT）與數據（CC BY-SA 4.0 / MPL-2.0）分別授權，轉載或再分發衍生數據須依原授權署名並以相同方式共享。

## 例句與翻譯服務聲明

雙語例句的蒙語／漢語對譯全部經由 **Index-Translate** 免費公共網關（`https://index-translate.bilibili.com/v1`）生成：
- 不調用任何付費或第三方商業翻譯接口
- 不讀取本機任何 `*_API_KEY` 環境變數
- 不使用本機其他模型替代翻譯結果

管線硬攔截實現見 `tools/guard.py`，請求記錄見 `data/cache/translate_audit.jsonl`。

## 第三方組件

- **CC-CEDICT** — CC BY-SA 4.0
- **bataak/dict-mn** — MPL-2.0
- **Kaikki / Wiktextract** — CC BY-SA 4.0
- **OpenCC** 繁簡轉換表 — Apache License 2.0
- **Index-Translate** — Apache License 2.0
- **Electron** — MIT License
- **霞鶩文楷 LXGW WenKai** — SIL Open Font License 1.1
- **Gentium Plus** — SIL Open Font License 1.1
- **MongolQagan Traditional** — 傳統蒙文 Unicode 連字字體（`app/fonts/mongol-trad.woff2`）
- **@gege-mn/gege-converter** — MIT License（打包為 `app/mn_script.js` 供雙文顯示與轉寫分頁離線運行）
- **Wikimedia Commons `File:Mongol_Uls_Folded_Script.svg`** — CC BY 4.0（擷取豎排蒙文疊篆 `ᠮᠣᠩᠭᠣᠯ` 路徑用於項目徽標）
