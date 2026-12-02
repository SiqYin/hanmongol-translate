#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""build_mn2zh.py — 構建蒙→漢反查詞庫（app/mn2zh.js、app/mndetail.js）、蒙文側例句庫（app/mnex.js）與 meta.js

輸入：
  - app/zhmn.js
  - data/mn_func_words.tsv
  - data/cache/mn2zh_gloss.jsonl
  - data/cache/examples_mn.jsonl
  - app/decl.js / app/form_index.js（統計元信息）
"""
import json
import os
import re
import sys
from collections import defaultdict

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
APP = os.path.join(ROOT, "app")

ZM_PATH = os.path.join(APP, "zhmn.js")
FUNC_PATH = os.path.join(DATA, "mn_func_words.tsv")
MN2ZH_CACHE = os.path.join(DATA, "cache", "mn2zh_gloss.jsonl")
EX_PATH = os.path.join(DATA, "cache", "examples_mn.jsonl")

CYR_WORD_RE = re.compile(r"^[а-яёөү]+$")
CYR_TOK_RE = re.compile(r"[а-яёөү]{2,}")
HAN_RE = re.compile(r"[\u4e00-\u9fff\u3400-\u4dbf]")
LATIN_RUN_RE = re.compile(r"[A-Za-zʹʼ'\u00c0-\u024f]{2,}")
PAREN_LATIN_RE = re.compile(r"[（(\[][^（）()\[\]]*[A-Za-zʹʼ'\u00c0-\u024f][^（）()\[\]]*[）)\]]")
FORM_OF_RE = re.compile(
    r"(?:的.{0,14}(?:主|属|與|与|位|宾|賓|从|從|造|工具|共同|联合|聯合|方位|单数|單數|复数|複數|命令|过去|過去|现在|現在|完成|未完成|条件|條件|否定|分词|分詞).{0,6}(?:格|形式|态|態)?|(?:单数|复数|單數|複數)形式|元音和[谐諧]形式|的[缩縮][写寫])"
)


def clean_zh_gloss(s):
    s = sanitize_zh(s).strip()
    if not s:
        return ""
    if FORM_OF_RE.search(s):
        return ""
    for _ in range(3):
        ns = PAREN_LATIN_RE.sub("", s).strip()
        if ns == s:
            break
        s = ns
    s = re.sub(r"^[（()）\[\]\s：；,;]+|[（()）\[\]\s：；,;]+$", "", s)
    if not s or not HAN_RE.search(s):
        return ""
    if LATIN_RUN_RE.search(s):
        return ""
    return s


def load_opencc_s2t():
    s2t = {}
    p = os.path.join(ROOT, "tools", "opencc", "STCharacters.txt")
    if os.path.exists(p):
        with open(p, encoding="utf-8") as f:
            for ln in f:
                parts = ln.strip().split("\t")
                if len(parts) >= 2:
                    s2t[parts[0]] = parts[1].split()[0]
    return s2t


def to_trad(s, s2t):
    return "".join(s2t.get(ch, ch) for ch in s)


def sanitize_zh(s):
    if not s:
        return ""
    s = s.replace("中文", "汉文")
    if ("中国" in s or "中國" in s) and "蒙古" in s:
        return ""
    return s


def main():
    s2t = load_opencc_s2t()

    # 1. Load ZM for inversion
    zm = []
    if os.path.exists(ZM_PATH):
        raw = open(ZM_PATH, encoding="utf-8").read()
        m = re.search(r"window\.ZM=(\[.*\]);", raw, re.S)
        if m:
            zm = json.loads(m.group(1))

    mn2zh = defaultdict(list)
    mndetail = {}

    for e in zm:
        trad, simp, py, senses_str, pos = sanitize_zh(e[0]), sanitize_zh(e[1]), e[2], e[3], e[4]
        if not simp or not trad:
            continue
        for sense in senses_str.split("；"):
            sense = sense.strip().lower()
            if not sense:
                continue
            # index full sense if single/short phrase, plus head token (skipping inflected oblique nouns)
            keys = [sense] if re.match(r"^[а-яёөү ]+$", sense) else []
            first = sense.split()[0].strip(".,;!?()[]")
            if (
                CYR_WORD_RE.match(first)
                and first not in keys
                and not re.search(r"(ыг|ийг|ны|ийн|аас|оос|ээс|өөс|аар|оор|ээр|өөр)$", first)
            ):
                keys.append(first)
            for k in keys:
                if len(mn2zh[k]) < 12 and not any(x[0] == simp for x in mn2zh[k]):
                    mn2zh[k].append([simp, trad, py, pos])

    # 2. Load mn2zh_gloss.jsonl
    suppressed_forms = {"усыг", "морины"}
    if os.path.exists(MN2ZH_CACHE):
        with open(MN2ZH_CACHE, encoding="utf-8") as f:
            for ln in f:
                if not ln.strip():
                    continue
                try:
                    d = json.loads(ln)
                except Exception:
                    continue
                w = (d.get("mn") or "").strip().lower()
                if not CYR_WORD_RE.match(w):
                    continue
                raw_zh = [z for z in (d.get("zh") or []) if HAN_RE.search(z)]
                zh_list = [clean_zh_gloss(z) for z in raw_zh]
                zh_list = [z for z in zh_list if z]
                if not zh_list:
                    # Wiktionary form-of / Latin-only inflected entries resolve cleanly via DeclQuery
                    if raw_zh:
                        suppressed_forms.add(w)
                    continue
                mndetail[w] = {
                    "pos": d.get("pos", ""),
                    "zh": zh_list[:5],
                    "zh_t": [to_trad(z, s2t) for z in zh_list[:5]],
                }

    # Purge inflected Wiktionary form-of pseudo-headwords from mn2zh too so DeclQuery resolves them to lemma
    for sf in suppressed_forms:
        mn2zh.pop(sf, None)

    # 3. Fill mndetail from inverted mn2zh where direct gloss wasn't cached yet
    for k, pairs in mn2zh.items():
        if k not in mndetail and k not in suppressed_forms and pairs:
            zh_s = [p[0] for p in pairs[:4]]
            zh_t = [p[1] for p in pairs[:4]]
            mndetail[k] = {
                "pos": pairs[0][3] or "",
                "zh": zh_s,
                "zh_t": zh_t,
            }

    # 4. Authoritative override from mn_func_words.tsv
    if os.path.exists(FUNC_PATH):
        with open(FUNC_PATH, encoding="utf-8") as f:
            for ln in f:
                parts = ln.strip().split("\t")
                if len(parts) < 2:
                    continue
                w = parts[0].strip().lower()
                zh_list = [sanitize_zh(x.strip()) for x in parts[1].split("；") if x.strip()]
                zh_list = [z for z in zh_list if z]
                pos = parts[2].strip() if len(parts) > 2 else ""
                if w and zh_list:
                    mndetail[w] = {
                        "pos": pos,
                        "zh": zh_list,
                        "zh_t": [to_trad(z, s2t) for z in zh_list],
                    }

    # 5. Build Mongolian-side example index (mnex.js) from examples_mn.jsonl
    mnex = defaultdict(list)
    total_ex = 0
    seen_ex = set()
    if os.path.exists(EX_PATH):
        with open(EX_PATH, encoding="utf-8") as f:
            for ln in f:
                if not ln.strip():
                    continue
                try:
                    d = json.loads(ln)
                except Exception:
                    continue
                zh_s = sanitize_zh(d.get("zh_sent", "").strip())
                mn_s = d.get("mn", "").strip()
                if not zh_s or not mn_s or zh_s in seen_ex:
                    continue
                seen_ex.add(zh_s)
                total_ex += 1
                toks = set(CYR_TOK_RE.findall(mn_s.lower()))
                for tok in toks:
                    if tok in mndetail and len(mnex[tok]) < 4:
                        mnex[tok].append([zh_s, mn_s])

    p_mn2zh = os.path.join(APP, "mn2zh.js")
    p_mndet = os.path.join(APP, "mndetail.js")
    p_mnex = os.path.join(APP, "mnex.js")
    with open(p_mn2zh, "w", encoding="utf-8") as f:
        f.write("window.MN2ZH=" + json.dumps(mn2zh, ensure_ascii=False, separators=(",", ":")) + ";\n")
    with open(p_mndet, "w", encoding="utf-8") as f:
        f.write("window.MNDETAIL=" + json.dumps(mndetail, ensure_ascii=False, separators=(",", ":")) + ";\n")
    with open(p_mnex, "w", encoding="utf-8") as f:
        f.write("window.MNEX=" + json.dumps(mnex, ensure_ascii=False, separators=(",", ":")) + ";\n")

    # 6. Update app/data/meta.js
    decl_cnt = 0
    idx_cnt = 0
    dp = os.path.join(APP, "decl.js")
    ip = os.path.join(APP, "form_index.js")
    if os.path.exists(dp):
        m = re.search(r"window\.MNDECL=(\{.*\});", open(dp, encoding="utf-8").read(), re.S)
        if m:
            decl_cnt = len(json.loads(m.group(1)))
    if os.path.exists(ip):
        m = re.search(r"window\.FORMIDX=(\{.*\});", open(ip, encoding="utf-8").read(), re.S)
        if m:
            idx_cnt = len(json.loads(m.group(1)))

    meta = {
        "entries": len(zm),
        "mnEntries": len(mndetail),
        "declTables": decl_cnt,
        "indexedForms": idx_cnt,
        "examples": total_ex,
        "version": "0.1.1",
        "built": "2026-12-02",
    }
    os.makedirs(os.path.join(APP, "data"), exist_ok=True)
    with open(os.path.join(APP, "data", "meta.js"), "w", encoding="utf-8") as f:
        f.write("window.LEX_META=" + json.dumps(meta, ensure_ascii=False) + ";\n")

    print(f"Wrote {p_mn2zh} ({os.path.getsize(p_mn2zh)/1024/1024:.2f} MB, keys={len(mn2zh)})")
    print(f"Wrote {p_mndet} ({os.path.getsize(p_mndet)/1024/1024:.2f} MB, entries={len(mndetail)})")
    print(f"Wrote {p_mnex} ({os.path.getsize(p_mnex)/1024/1024:.2f} MB, mn_ex_heads={len(mnex)})")
    print("LEX_META:", meta)


if __name__ == "__main__":
    main()
