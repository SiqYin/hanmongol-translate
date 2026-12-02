# 數據來源與許可

> 最後更新：2026-12-02　｜　本項目所有第三方數據均附明確許可

## 1. 詞典數據

| 來源 | 文件 | 規模 | 許可 | 用途 |
|---|---|---:|---|---|
| **CC-CEDICT** | `cedict.u8` | 125,427 條 | **CC BY-SA 4.0** | 漢文詞頭、拼音、繁簡、義項骨架 |
| **bataak/dict-mn** | `mn_MN.dic` / `mn_MN.aff` | 621,287 條 | **MPL-2.0** | 西里爾蒙文詞表與達木丁蘇倫正字法變格規則 |
| **Kaikki Mongolian** | `kaikki-mongolian.jsonl` | 6,346 西里爾詞條 | **CC BY-SA 4.0** | 蒙語詞性、實測變格／變位表與釋義 |
| **wikidict-zh** | `mn-zh_wiki.txt` | 13,902 條 | **CC BY-SA** | 蒙漢雙語詞對參考 |

## 2. 字體

| 字體 | 文件 | 許可 | 用途 |
|---|---|---|---|
| 霞鶩文楷 LXGW WenKai | `app/fonts/wenkai.woff2` | SIL OFL 1.1 | 漢字與漢文標點 |
| Gentium Plus | `app/fonts/gentium-regular.woff2` | SIL OFL 1.1 | 西里爾蒙文（完整覆蓋 `Ө ө Ү ү Ё ё`） |
| MongolQagan Traditional | `app/fonts/mongol-trad.woff2` | SIL OFL 1.1 | 傳統蒙文 Unicode 連字字體（支援橫排混排與豎排轉寫） |
| `@gege-mn/gege-converter` | `tools/build_mn_script.mjs` -> `app/mn_script.js` | MIT | 離線西里爾 ⇄ 傳統蒙文雙向轉寫與聯綴規範化 |

## 3. 設計資產與徽標

| 來源 | 文件 | 許可 | 用途 |
|---|---|---|---|
| Wikimedia Commons (`File:Mongol_Uls_Folded_Script.svg`) | `03_设计资产/logo/v2_candidates/ref/Mongol_Uls_Folded_Script.svg` | **CC BY 4.0** | 擷取前 3 條路徑構成豎排蒙文篆體（疊篆）`ᠮᠣᠩᠭᠣᠯ` 主徽標 |

## 4. 例句與翻譯模型

| 項目 | 值 |
|---|---|
| 端點 | `https://index-translate.bilibili.com/v1` |
| 模型 | `Index-Translate-35B-A3B` |
| 許可 | Apache-2.0 |
| 性質 | 免費公共網關 |

本項目所有詞條翻譯補全與 10 萬+ 雙語例句譯文均只經由 `Index-Translate` 免費公共網關生成，腳本層（`tools/guard.py`）與前端（`app/translate.js`）均硬編碼白名單攔截，不讀取本機任何 API Key，不使用任何其他或付費接口。

## 5. 代碼授權

本項目代碼以 **MIT** 發布。詞典與語料衍生數據依其上游授權分別遵循 **CC BY-SA 4.0** 與 **MPL-2.0**；徽標疊篆紋章衍生自 Wikimedia Commons 之 CC BY 4.0 向量作品。
