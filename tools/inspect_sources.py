#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""inspect_sources.py — 探查漢蒙辭典開源語料統計與結構"""
import json
import os
import re
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data", "raw")
DATA = os.path.join(ROOT, "data")

CYR_RE = re.compile(r"[\u0400-\u04FF]")
HAN_RE = re.compile(r"[\u4e00-\u9fff\u3400-\u4dbf]")

print("=== 1. guard.py 自檢 ===")
import sys
sys.path.insert(0, os.path.join(ROOT, "tools"))
from guard import assert_endpoint, API_BASE, MODEL
assert_endpoint()
print("guard OK:", API_BASE, MODEL)

print("\n=== 2. Kaikki Mongolian (kaikki-mongolian.jsonl) ===")
k_path = os.path.join(RAW, "kaikki-mongolian.jsonl")
total_k = 0
cyr_k = 0
cyr_with_forms = 0
cyr_with_zh = 0
pos_counts = {}
sample_cyr = []
with open(k_path, encoding="utf-8") as f:
    for line in f:
        if not line.strip(): continue
        total_k += 1
        d = json.loads(line)
        w = d.get("word", "")
        if CYR_RE.search(w) and not re.search(r"[\u1800-\u18AF]", w):
            cyr_k += 1
            p = d.get("pos", "")
            pos_counts[p] = pos_counts.get(p, 0) + 1
            if d.get("forms"):
                cyr_with_forms += 1
            tr = d.get("translations") or []
            if any(t.get("code") in ("zh", "cmn") for t in tr):
                cyr_with_zh += 1
            if len(sample_cyr) < 3 and d.get("forms"):
                sample_cyr.append((w, p, len(d.get("forms", [])), [f.get("form") for f in d.get("forms", [])[:6]]))
print(f"Total entries: {total_k}, Cyrillic entries: {cyr_k}, with forms: {cyr_with_forms}, with zh trans: {cyr_with_zh}")
print("Top POS:", sorted(pos_counts.items(), key=lambda x: -x[1])[:12])
for s in sample_cyr:
    print("  Sample:", s)

print("\n=== 3. mn_MN.dic (bataak/dict-mn) ===")
dic_path = os.path.join(RAW, "mn_MN.dic")
with open(dic_path, encoding="utf-8", errors="replace") as f:
    lines = [ln.strip() for ln in f if ln.strip()]
print("mn_MN.dic line count (incl header):", len(lines), "header:", lines[0])
print("First 10 entries:", lines[1:11])

print("\n=== 4. lotus_data.zip ===")
lotus_path = os.path.join(RAW, "lotus_data.zip")
with zipfile.ZipFile(lotus_path) as zf:
    names = zf.namelist()
    print("Lotus files:", names[:30])
    for nm in names:
        if nm.endswith(".jsonl") or nm.endswith(".json") or nm.endswith(".txt") or nm.endswith(".tsv"):
            with zf.open(nm) as zf_in:
                head = [zf_in.readline().decode("utf-8", "replace").strip() for _ in range(3)]
            print(" ", nm, "-> head:", head[:2])

print("\n=== 5. mn-zh_wiki.txt ===")
wiki_path = os.path.join(RAW, "mn-zh_wiki.txt")
if os.path.exists(wiki_path):
    with open(wiki_path, encoding="utf-8", errors="replace") as f:
        wlines = [ln.strip() for ln in f if ln.strip()]
    print("mn-zh_wiki.txt lines:", len(wlines))
    for ln in wlines[:8]:
        print(" ", ln)

print("\n=== 6. cedict.u8 & modern_chinese_words.tsv ===")
ce_path = os.path.join(RAW, "cedict.u8")
ce_cnt = 0
with open(ce_path, encoding="utf-8") as f:
    for ln in f:
        if ln and not ln.startswith("#"): ce_cnt += 1
print("CEDICT entries:", ce_cnt)
mc_path = os.path.join(DATA, "modern_chinese_words.tsv")
with open(mc_path, encoding="utf-8") as f:
    mc_cnt = sum(1 for _ in f)
print("modern_chinese_words.tsv lines:", mc_cnt)
