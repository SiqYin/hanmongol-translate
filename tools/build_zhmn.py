#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""build_zhmn.py — 構建漢→蒙詞庫（app/zhmn.js）與漢文側例句庫（app/zhex.js）

輸入：
  - data/clean/zh_seed.jsonl（60,000 漢文詞頭，含繁簡與拼音）
  - data/zh_func_words.tsv（高頻功能詞人工定稿）
  - data/cache/zh2mn_gloss.jsonl（Index-Translate 譯詞緩存）
  - data/cache/mn2zh_gloss.jsonl（蒙→漢反演補全）
  - data/cache/examples_mn.jsonl（Index-Translate 漢→蒙雙語例句緩存）

輸出：
  - app/zhmn.js   window.ZM = [[trad, simp, py, mn_joined, pos, core_exs?], ...]
  - app/zhex.js   window.ZHEX = {"<simp>": [[zh_sent, mn_sent], ...]}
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

SEED_PATH = os.path.join(DATA, "clean", "zh_seed.jsonl")
FUNC_PATH = os.path.join(DATA, "zh_func_words.tsv")
ZH2MN_PATH = os.path.join(DATA, "cache", "zh2mn_gloss.jsonl")
MN2ZH_PATH = os.path.join(DATA, "cache", "mn2zh_gloss.jsonl")
WIKI_PATH = os.path.join(DATA, "raw", "mn-zh_wiki.txt")
EX_PATH = os.path.join(DATA, "cache", "examples_mn.jsonl")

CYR_RE = re.compile(r"[\u0400-\u04FF]")
HAN_RE = re.compile(r"[\u4e00-\u9fff\u3400-\u4dbf]")
LATIN_RE = re.compile(r"[A-Za-z\u00c0-\u024f]")
CLASSIFIER_RE = re.compile(r"(?:тоолох\s+(?:нэгж|нэр|хэлбэр)|тоологч\s*:|\(cl:|\[[a-z]+\d?\])", re.I)
FORM_GLOSS_RE = re.compile(
    r"(?:的.{0,14}(?:主|属|与|與|位|宾|賓|从|從|造|工具|共同|联合|聯合|方位|单数|單數|复数|複數|命令|过去|過去|现在|現在|完成|未完成|条件|條件|否定|分词|分詞).{0,6}(?:格|形式|态|態)?|(?:单数|复数|單數|複數)形式|元音和[谐諧]形式|的[缩縮][写寫])"
)


def load_opencc_t2s():
    t2s = {}
    p = os.path.join(ROOT, "tools", "opencc", "TSCharacters.txt")
    if os.path.exists(p):
        with open(p, encoding="utf-8") as f:
            for ln in f:
                parts = ln.strip().split("\t")
                if len(parts) >= 2:
                    t2s[parts[0]] = parts[1].split()[0]
    return t2s


def to_simp(s, t2s):
    return "".join(t2s.get(ch, ch) for ch in s)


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
        return s
    s = s.replace("中文", "汉文")
    if ("中国" in s or "中國" in s) and "蒙古" in s:
        return ""
    return s


def main():
    t2s = load_opencc_t2s()
    s2t = load_opencc_s2t()

    # 1. Load zh_seed skeleton
    seed = {}
    if os.path.exists(SEED_PATH):
        with open(SEED_PATH, encoding="utf-8") as f:
            for idx, ln in enumerate(f):
                d = json.loads(ln)
                simp = sanitize_zh(d["simp"])
                trad = sanitize_zh(d["trad"])
                if not simp or simp in seed:
                    continue
                seed[simp] = {
                    "trad": trad,
                    "simp": simp,
                    "py": d.get("py", ""),
                    "mn": [],
                    "pos": "",
                    "order": idx,
                }

    # 2. Load zh2mn_gloss.jsonl
    if os.path.exists(ZH2MN_PATH):
        with open(ZH2MN_PATH, encoding="utf-8") as f:
            for ln in f:
                if not ln.strip():
                    continue
                try:
                    d = json.loads(ln)
                except Exception:
                    continue
                zh = sanitize_zh(d.get("zh", ""))
                if zh in seed:
                    for m in d.get("mn") or []:
                        m = m.strip().lower()
                        if (
                            CYR_RE.search(m)
                            and not HAN_RE.search(m)
                            and not LATIN_RE.search(m)
                            and not CLASSIFIER_RE.search(m)
                            and m not in seed[zh]["mn"]
                        ):
                            seed[zh]["mn"].append(m)
                    if not seed[zh]["pos"] and d.get("pos"):
                        seed[zh]["pos"] = d["pos"]

    # 3. Invert from mn2zh_gloss.jsonl & mn-zh_wiki.txt to enrich missing Han entries
    if os.path.exists(MN2ZH_PATH):
        with open(MN2ZH_PATH, encoding="utf-8") as f:
            for ln in f:
                if not ln.strip():
                    continue
                try:
                    d = json.loads(ln)
                except Exception:
                    continue
                mn = (d.get("mn") or "").strip().lower()
                if not CYR_RE.search(mn) or LATIN_RE.search(mn):
                    continue
                for z in d.get("zh") or []:
                    z = sanitize_zh(z.strip())
                    if not z or LATIN_RE.search(z) or FORM_GLOSS_RE.search(z):
                        continue
                    zs = to_simp(z, t2s)
                    if zs in seed:
                        if mn not in seed[zs]["mn"] and len(seed[zs]["mn"]) < 4:
                            seed[zs]["mn"].append(mn)
                    elif len(zs) <= 4 and re.match(r"^[\u4e00-\u9fff]+$", zs):
                        seed[zs] = {
                            "trad": to_trad(zs, s2t),
                            "simp": zs,
                            "py": "",
                            "mn": [mn],
                            "pos": d.get("pos", ""),
                            "order": 900000,
                        }

    if os.path.exists(WIKI_PATH):
        with open(WIKI_PATH, encoding="utf-8") as f:
            for ln in f:
                parts = ln.strip().split("\t")
                if len(parts) < 2:
                    continue
                mn_w, zh_w = parts[0].strip().lower(), sanitize_zh(parts[1].strip())
                if (
                    not zh_w
                    or ":" in mn_w
                    or not CYR_RE.search(mn_w)
                    or LATIN_RE.search(mn_w)
                    or LATIN_RE.search(zh_w)
                ):
                    continue
                zs = to_simp(zh_w, t2s)
                if zs in seed and mn_w not in seed[zs]["mn"] and len(seed[zs]["mn"]) < 4:
                    seed[zs]["mn"].append(mn_w)

    # 4. Authoritative override from zh_func_words.tsv
    if os.path.exists(FUNC_PATH):
        with open(FUNC_PATH, encoding="utf-8") as f:
            for idx, ln in enumerate(f):
                parts = ln.strip().split("\t")
                if len(parts) < 2:
                    continue
                simp = parts[0].strip()
                mn_list = [x.strip() for x in parts[1].split(";") if x.strip()]
                pos = parts[2].strip() if len(parts) > 2 else ""
                if simp in seed:
                    seed[simp]["mn"] = mn_list
                    if pos:
                        seed[simp]["pos"] = pos
                    seed[simp]["order"] = min(seed[simp]["order"], idx)
                else:
                    seed[simp] = {
                        "trad": to_trad(simp, s2t),
                        "simp": simp,
                        "py": "",
                        "mn": mn_list,
                        "pos": pos,
                        "order": idx,
                    }

    # 5. Load bilingual examples
    ex_by_head = defaultdict(list)
    seen_ex = set()
    total_ex = 0
    if os.path.exists(EX_PATH):
        with open(EX_PATH, encoding="utf-8") as f:
            for ln in f:
                if not ln.strip():
                    continue
                try:
                    d = json.loads(ln)
                except Exception:
                    continue
                zh_h = d.get("zh", "").strip()
                zh_s = sanitize_zh(d.get("zh_sent", "").strip())
                mn_s = d.get("mn", "").strip()
                if not zh_h or not zh_s or not mn_s or not CYR_RE.search(mn_s) or HAN_RE.search(mn_s):
                    continue
                if zh_s in seen_ex:
                    continue
                seen_ex.add(zh_s)
                total_ex += 1
                if len(ex_by_head[zh_h]) < 3:
                    ex_by_head[zh_h].append([zh_s, mn_s])

    # Assemble ZM (keep only entries with Mongolian glosses) and ZHEX
    rows = [v for v in seed.values() if v["mn"]]
    rows.sort(key=lambda x: (x["order"], len(x["simp"]), x["simp"]))

    zm = []
    zhex = {}
    core_ex_limit = 8000
    for idx, r in enumerate(rows):
        exs = ex_by_head.get(r["simp"]) or ex_by_head.get(r["trad"]) or []
        item = [r["trad"], r["simp"], r["py"], "；".join(r["mn"][:5]), r["pos"]]
        if exs:
            if idx < core_ex_limit:
                item.append(exs)
            else:
                zhex[r["simp"]] = exs
        zm.append(item)

    # Also store remaining examples whose headwords are in ex_by_head
    core_heads = {r["simp"] for r in rows[:core_ex_limit]}
    for h, exs in ex_by_head.items():
        if h not in zhex and len(exs) > 0 and h not in core_heads:
            zhex[h] = exs

    zm_path = os.path.join(APP, "zhmn.js")
    zx_path = os.path.join(APP, "zhex.js")
    with open(zm_path, "w", encoding="utf-8") as f:
        f.write("window.ZM=" + json.dumps(zm, ensure_ascii=False, separators=(",", ":")) + ";\n")
    with open(zx_path, "w", encoding="utf-8") as f:
        f.write("window.ZHEX=" + json.dumps(zhex, ensure_ascii=False, separators=(",", ":")) + ";\n")

    print(f"Wrote {zm_path} ({os.path.getsize(zm_path)/1024/1024:.2f} MB, entries={len(zm)})")
    print(f"Wrote {zx_path} ({os.path.getsize(zx_path)/1024/1024:.2f} MB, heads={len(zhex)}, total_valid_examples={total_ex})")


if __name__ == "__main__":
    main()
