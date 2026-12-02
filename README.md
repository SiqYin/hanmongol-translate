# 汉蒙辞典 · Хан–Монгол толь бичиг

<p align="center"><img src="docs/logo.png" width="200" alt="汉蒙辞典"></p>

[简体汉文](README.md) · [繁體漢文](README.hant.md) · [English](README.en.md) · [Монгол (Кирилл)](README.mn.md) · [ᠮᠣᠩᠭᠣᠯ ᠪᠢᠴᠢᠭ](README.mn-trad.md)

**汉文 ⇄ 西里尔蒙文双向词典** · 一本主要帮助汉人学习蒙古语，同时也方便蒙古人学习汉语的双向辞典 · 网页 / Windows / Android 三端离线可用

**[▶ 在线使用](https://siqyin.github.io/hanmongol-translate/)** · **[下载三端 (v0.1.0)](https://github.com/SiqYin/hanmongol-translate/releases/latest)**

<p align="center">
  <img src="docs/screenshot-dict.png" width="270" alt="汉→蒙查词">
  <img src="docs/screenshot-mn.png" width="270" alt="蒙文变格反查">
  <img src="docs/screenshot-ai.png" width="270" alt="双向翻译">
</p>

---

## 它和一般汉蒙词典不一样的地方

查「水」，一般汉蒙词典只给你 `ус` 就结束了；遇到句子里的 `усыг`、`усанд`、`усны`、`усаар`、`уснаас`，初学者往往不知从哪还原。

这本辞典采用**双向设计**：既帮助汉文读者从汉语字词、拼音直接学通蒙语词义与格位变化，也帮助蒙古语读者把任意西里尔蒙文词汇与屈折词形对应回地道汉语：

```text
水  shuǐ  ㄕㄨㄟˇ                    简体 水 / 繁体 水
1  ус        水；河流（名词）  [展开 7 格变格与复数释义]
   ├ 属格    усны       水（的）
   ├ 与位格  усанд      在水里／向水
   ├ 宾格    усыг       水（作宾语）
   ├ 造格    усаар      用水／顺着水
   ├ 共同格  устай      有水的／和水一起
   └ 从格    уснаас     从水中／比水

反查  усыг / морины / гэртээ / явсан
   → 自动还原原词 ус（宾格）、морь（属格）、гэр（与位格反身）、явах（过去分词）并高亮对应变格行
```

- **变格不仅列出，更附逐格词汇释义。** 每个可展开词条均根据蒙语元音和谐与正字法生成完整格位及复数／动词变化，并随当前界面语言给出每一格的实际语义说明。
- **点任意变格词，直接回到本词。** 搜索栏、词族与例句中的所有西里尔蒙文词形都能逆向还原词根、标注语法格标签，并跳转高亮完整变格表。
- **真正双向学习。** 汉文词条配蒙语核心义项与词族展开；蒙语词条配汉语核心释义与反跳，汉、蒙两语读者均可顺畅互查。

## 核心功能

**双向查词**

- 汉文 → 蒙语：同时兼容简体汉文、繁体汉文、汉文拼音输入；展示词头、拼音、繁简对照、词性、西里尔蒙文释义，以及「以某词开头 / 包含某词」的同词族词条。
- 蒙语 → 汉文：完整西里尔蒙文词头与反查索引，输入原词或任意格位／动词变形即可直达汉语释义与本词词条。
- 单字亦按常用义项给出地道蒙语对应，而非生硬拼凑。

**蒙语变格与变位引擎**

- 收录 **50,302** 张名词／代词／形容词 7 格变格及 `-х` 动词核心变化表，并预建 **511,531** 条变格与变位反查词形（全库经喀尔喀达木丁苏伦正字法词表与实测语料交叉验证）。
- 名词 7 格（主格、属格、与位格、宾格、造格、共同格、从格）+ 复数形态逐行展示，命中反查词形时高亮对应行。
- 动词呈现原形、现在／过去／完成／未完成／可能／否定及副动词（`-ж/-ч`、`-аад`）等常用形态。

**103,449 条双语例句与双向词库**

- 内置 **54,493** 条汉文→蒙文词条、**65,201** 条蒙文→汉文词条以及 **103,449** 条汉蒙双语例句，汉文侧与西里尔蒙文侧均支持逐词点击：点击汉文词直接查词，点击蒙文词自动剥离格位后缀查本词并标出格位标签。

**AI 双向翻译**

- `汉 → 蒙`、`蒙 → 汉`（可选择输出简体汉文或繁体汉文）双向整句翻译。
- 统一接入免费公共网关 [Index-Translate](https://github.com/bilibili/Index-Translate)（`Index-Translate-35B-A3B`），不经由任何第三方收费接口。
- 译文支持逐词点击即时查词与蒙语变格还原，并自动保存查词记录与翻译历史。

**界面与离线体验**

- Material You 视觉风格，汉文红与蒙文青蓝双语分色体系，支持 **浅色 / 深色 / 跟随系统** 三档主题。
- **四语界面**：简体汉文 / 繁體漢文 / Монгол / English。
- Web、Windows、Android 共用同一套静态架构，核心词典与变格索引完全离线可用。

## 版本路线说明（v0.1.0 与后续规划）

- **v0.1.0（当前版本）**：全面聚焦**汉文 ⇄ 西里尔蒙文**（`Кирилл монгол бичиг`）双向互译、变格释义与例句检索，不附带拉丁蒙文转写。
- **后续版本规划**：将在保持现有功能的基础上，逐步为全库西里尔蒙文词条与界面补充**传统蒙文**（`ᠮᠣᠩᠭᠣᠯ ᠪᠢᠴᠢᠭ`）对照。

## 下载与使用

| 平台 | 入口 / 文件 | 说明 |
|---|---|---|
| 网页版 | [siqyin.github.io/hanmongol-translate](https://siqyin.github.io/hanmongol-translate/) | 浏览器免安装打开，首次访问后支持离线缓存 |
| Windows | [HanMongolDict-0.1.0-setup.exe](https://github.com/SiqYin/hanmongol-translate/releases/download/v0.1.0/HanMongolDict-0.1.0-setup.exe) | Windows 安装包（Electron 构建，未签名前首次运行可在 SmartScreen 点「更多信息 → 仍要运行」） |
| Android | [HanMongolDict-0.1.0-android.apk](https://github.com/SiqYin/hanmongol-translate/releases/download/v0.1.0/HanMongolDict-0.1.0-android.apk) | 正式签名安装包（Android 6.0+） |
| 静态包 | [HanMongolDict-0.1.0-web.zip](https://github.com/SiqYin/hanmongol-translate/releases/download/v0.1.0/HanMongolDict-0.1.0-web.zip) | 纯静态 HTML/JS 资源包，可自行托管 |

## 本地开发与构建

```bash
# 本地预览网页端
python tools/serve.py 5200

# 运行蒙语变格引擎与多语言自检
python tools/test_mn_morph.py
node tools/test_mn_morph.js
node tools/check_i18n.js
python tools/qa_check.py

# 打包 Windows NSIS 安装包
npm install
npx electron-builder --win nsis --config.directories.output=release-out
```

## 数据来源与许可

- 本项目源码以 **MIT** 许可发布。
- 词典与正字法变格来源：[CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict)（CC BY-SA 4.0）、[bataak/dict-mn](https://github.com/bataak/dict-mn)（MPL-2.0）、[Kaikki Mongolian](https://kaikki.org/dictionary/Mongolian/)（CC BY-SA 4.0）、[wikidict-zh](https://github.com/open-dict-data/wikidict-zh)（CC BY-SA）。
- 例句译制与翻译网关：[Index-Translate](https://github.com/bilibili/Index-Translate)（`Index-Translate-35B-A3B`，Apache-2.0）。
- 徽标蒙文叠篆纹章衍生自 Wikimedia Commons [`File:Mongol_Uls_Folded_Script.svg`](https://commons.wikimedia.org/wiki/File:Mongol_Uls_Folded_Script.svg)（CC BY 4.0，仅撷取竖排「ᠮᠣᠩᠭᠣᠯ」路径）。详情请参阅 [SOURCES.md](SOURCES.md) 与 [NOTICE.md](NOTICE.md)。
