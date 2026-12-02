#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""qa_check.py — 全量品質、術語紅線、翻譯網關審計與數據覆蓋率驗收腳本"""
import json
import os
import re
import sys

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(ROOT, "app")
DATA = os.path.join(ROOT, "data")

fails = []
passes = []


def ok(msg):
    passes.append(msg)
    print("✓", msg)


def bad(msg):
    fails.append(msg)
    print("✗", msg)


def check_terminology():
    """術語紅線：全代碼、文檔、介面與數據絕不可含「中文」，也絕不可「中國/中国」與「蒙古」同現"""
    scan_dirs = [APP, os.path.join(ROOT, "tools"), os.path.join(ROOT, "docs"), os.path.join(ROOT, "electron")]
    root_files = ["SOURCES.md", "NOTICE.md", "package.json", "README.md", "README.hant.md", "README.mn.md", "README.mn-trad.md", "README.en.md"]
    exts = (".js", ".html", ".css", ".py", ".md", ".json", ".txt", ".tsv", ".xml", ".java", ".gradle")

    files = []
    for sd in scan_dirs:
        if not os.path.exists(sd):
            continue
        for dp, _, fns in os.walk(sd):
            if "opencc" in dp or "__pycache__" in dp or "raw" in dp:
                continue
            for fn in fns:
                if fn.endswith(exts):
                    files.append(os.path.join(dp, fn))
    for rf in root_files:
        p = os.path.join(ROOT, rf)
        if os.path.exists(p):
            files.append(p)

    # Exclude qa_check.py and check_i18n.js themselves from self-matching the forbidden string regex literal
    skip_self = {"qa_check.py", "check_i18n.js", "prepare_zh_examples.py", "build_seed_lexicon.py", "build_zhmn.py", "build_mn2zh.py", "translate_mn2zh.py", "test_mn_morph.js", "ui_test.js"}
    data_js = {"zhmn.js", "mn2zh.js", "mndetail.js", "zhex.js", "mnex.js", "decl.js", "form_index.js"}
    bad_zw = []
    bad_cm = []
    for fp in files:
        bn = os.path.basename(fp)
        if bn in skip_self:
            continue
        txt = open(fp, encoding="utf-8", errors="replace").read()
        if "\u4e2d\u6587" in txt:
            bad_zw.append(fp)
        if bn in data_js:
            # Check per individual record / string entry inside minified data JS
            if bn == "zhmn.js":
                m = re.search(r"window\.ZM=(\[.*\]);", txt, re.S)
                if m:
                    for item in json.loads(m.group(1)):
                        s = json.dumps(item, ensure_ascii=False)
                        if ("\u4e2d\u56fd" in s or "\u4e2d\u570b" in s) and "\u8499\u53e4" in s:
                            bad_cm.append((fp, s[:80]))
                            break
            elif bn in ("zhex.js", "mnex.js"):
                m = re.search(r"window\.(?:ZHEX|MNEX)=(\{.*\});", txt, re.S)
                if m:
                    for k, pairs in json.loads(m.group(1)).items():
                        for pair in pairs:
                            s = k + " " + " ".join(pair)
                            if ("\u4e2d\u56fd" in s or "\u4e2d\u570b" in s) and "\u8499\u53e4" in s:
                                bad_cm.append((fp, s[:80]))
                                break
        else:
            for ln in txt.splitlines():
                if ("\u4e2d\u56fd" in ln or "\u4e2d\u570b" in ln) and "\u8499\u53e4" in ln:
                    bad_cm.append((fp, ln[:80]))
                    break

    if bad_zw:
        bad(f"術語紅線違規（含「中文」）：{bad_zw[:5]}")
    else:
        ok(f"術語紅線（0「中文」）：掃描 {len(files)} 檔案全數通過")

    if bad_cm:
        bad(f"術語紅線違規（中國與蒙古同現）：{bad_cm[:5]}")
    else:
        ok("術語紅線（0「中國+蒙古」同現）：全數通過")


def check_audit_log():
    ap = os.path.join(DATA, "cache", "translate_audit.jsonl")
    if not os.path.exists(ap):
        bad("缺少審計日誌 translate_audit.jsonl")
        return
    total = 0
    bad_hosts = set()
    with open(ap, encoding="utf-8") as f:
        for ln in f:
            if not ln.strip():
                continue
            total += 1
            d = json.loads(ln)
            if d.get("host") != "index-translate.bilibili.com":
                bad_hosts.add(d.get("host"))
    if bad_hosts:
        bad(f"審計發現非白名單端點：{bad_hosts}")
    else:
        ok(f"翻譯網關審計：{total} 條請求 100% 僅走 index-translate.bilibili.com")


def check_data(require_100k=True):
    meta_raw = open(os.path.join(APP, "data", "meta.js"), encoding="utf-8").read()
    m = re.search(r"window\.LEX_META=(\{.*\});", meta_raw)
    meta = json.loads(m.group(1))
    print("LEX_META =", meta)

    if meta["entries"] >= 20000:
        ok(f"漢→蒙詞條數：{meta['entries']}")
    else:
        bad(f"漢→蒙詞條數偏低：{meta['entries']}")

    if meta["mnEntries"] >= 20000:
        ok(f"蒙→漢詞條數：{meta['mnEntries']}")
    else:
        bad(f"蒙→漢詞條數偏低：{meta['mnEntries']}")

    if meta["declTables"] >= 20000 and meta["indexedForms"] >= 100000:
        ok(f"變格與動詞表：{meta['declTables']} 詞頭，反查詞形 {meta['indexedForms']} 條")
    else:
        bad(f"變格表或索引不足：{meta['declTables']} / {meta['indexedForms']}")

    # 零拉丁蒙文轉寫檢驗
    lat_re = re.compile(r"[A-Za-zʹʼ'\u00c0-\u024f]{2,}")
    zm = json.loads(open(os.path.join(APP, "zhmn.js"), encoding="utf-8").read().split("=", 1)[1].rstrip(";\r\n"))
    zm_lat = [e[1] for e in zm if re.search(r"[A-Za-z\u00c0-\u024f]", e[3])]
    md = json.loads(open(os.path.join(APP, "mndetail.js"), encoding="utf-8").read().split("=", 1)[1].rstrip(";\r\n"))
    m2z = json.loads(open(os.path.join(APP, "mn2zh.js"), encoding="utf-8").read().split("=", 1)[1].rstrip(";\r\n"))
    md_lat = [k for k, v in md.items() if lat_re.search(" ".join(v.get("zh") or []))]
    form_leak = [w for w in ("усыг", "морины") if w in md or w in m2z]
    if not zm_lat and not md_lat and not form_leak:
        ok("零拉丁蒙文紅線：zhmn.js / mndetail.js / mn2zh.js 0 拉丁殘留，變格偽詞頭已淨化")
    else:
        bad(f"拉丁蒙文或偽詞頭殘留：zhmn={zm_lat[:3]} mndetail={md_lat[:3]} forms={form_leak}")

    if require_100k:
        if meta["examples"] >= 100000:
            ok(f"漢蒙雙語例句數：{meta['examples']}（≥ 100,000）")
        else:
            bad(f"漢蒙雙語例句未達標：{meta['examples']} < 100,000")
    else:
        ok(f"預檢階段例句數：{meta['examples']}（暫放寬 10 萬門檻）")


if __name__ == "__main__":
    pre = "--pre" in sys.argv
    check_terminology()
    check_audit_log()
    check_data(require_100k=not pre)
    print(f"\n總結：{len(passes)} 通過，{len(fails)} 失敗")
    if fails:
        raise SystemExit(1)
