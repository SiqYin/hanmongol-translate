#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""prepare_zh_examples.py — 構建乾淨的漢文例句池（目標 ≥ 110,000 句）

來源：
  1. 漢南歸檔 examples.json（114,601 條漢文側）
  2. 漢法歸檔 corpus_zh.jsonl（剔除元模板句後補充）
輸出：
  data/clean/zh_examples_pool.jsonl  每行 {"id": int, "zh": 詞頭, "s": 漢文例句}
"""
import json
import os
import re
import sys

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "clean", "zh_examples_pool.jsonl")
HANAN_EX = os.path.normpath(os.path.join(
    ROOT, "..", "..", "..", "2026-11-7 汉南辞典", "02_数据管线", "产出", "examples.json"
))
HANFR_CORPUS = os.path.normpath(os.path.join(
    ROOT, "..", "..", "..", "2026-11-18汉法辞典", "01_源码", "hanfr-app", "data", "corpus_zh.jsonl"
))
HSK_PATH = os.path.join(ROOT, "data", "hsk_all.tsv")
MC_PATH = os.path.join(ROOT, "data", "modern_chinese_words.tsv")

BAD_RE = re.compile(
    r"(很少用|很少使用|很少見到|古籍中|文言文|已經不用|已不再使用|https?://|www\.|[A-Za-z]{4,}|[\u0600-\u06FF\u0400-\u04FF])"
)
# Also avoid sentences violating terminology rule ("中文" or "中国"+"蒙古")
TERM_BAD_RE = re.compile(r"中文")


def load_priority_words():
    prio = {}
    if os.path.exists(HSK_PATH):
        with open(HSK_PATH, encoding="utf-8") as f:
            for i, ln in enumerate(f):
                parts = ln.strip().split("\t")
                if parts and parts[0]:
                    prio[parts[0]] = i
    if os.path.exists(MC_PATH):
        with open(MC_PATH, encoding="utf-8") as f:
            for ln in f:
                if ln.startswith("频序号"):
                    continue
                parts = ln.strip().split("\t")
                if len(parts) >= 2 and parts[1] and parts[1] not in prio:
                    try:
                        prio[parts[1]] = 10000 + int(parts[0])
                    except ValueError:
                        pass
    return prio


def valid_sent(head, s):
    s = str(s or "").strip()
    head = str(head or "").strip()
    if not head or not s:
        return False
    if len(head) > 6:
        return False
    if head not in s:
        return False
    if len(s) < 4 or len(s) > 45:
        return False
    if BAD_RE.search(s) or TERM_BAD_RE.search(s):
        return False
    if ("中国" in s or "中國" in s) and "蒙古" in s:
        return False
    return True


def main():
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    prio = load_priority_words()
    items = []
    seen_sent = set()
    seen_head = set()

    if os.path.exists(HANAN_EX):
        with open(HANAN_EX, encoding="utf-8") as f:
            data = json.load(f)
        for head, val in data.items():
            sent = val[0] if isinstance(val, list) and val else val
            if not valid_sent(head, sent):
                continue
            sent = sent.strip()
            if sent in seen_sent:
                continue
            seen_sent.add(sent)
            seen_head.add(head)
            items.append((prio.get(head, 999999), head, sent))

    from_hanan = len(items)
    from_hanfr = 0
    if os.path.exists(HANFR_CORPUS):
        with open(HANFR_CORPUS, encoding="utf-8") as f:
            for ln in f:
                if not ln.strip():
                    continue
                try:
                    d = json.loads(ln)
                except Exception:
                    continue
                if d.get("src") == "rare":
                    continue
                head = d.get("zh", "")
                sent = d.get("s", "")
                if not valid_sent(head, sent):
                    continue
                sent = sent.strip()
                if sent in seen_sent:
                    continue
                # Prefer heads we don't have yet, or add extra natural sentences if needed
                if head in seen_head and len(items) >= 115000:
                    continue
                seen_sent.add(sent)
                seen_head.add(head)
                items.append((prio.get(head, 999999), head, sent))
                from_hanfr += 1

    items.sort(key=lambda x: (x[0], len(x[1]), x[1]))
    with open(OUT, "w", encoding="utf-8") as f:
        for idx, (_, head, sent) in enumerate(items):
            f.write(json.dumps({"id": idx, "zh": head, "s": sent}, ensure_ascii=False) + "\n")

    print(f"Prepared {len(items)} clean Han sentences (hanan={from_hanan}, hanfr={from_hanfr}, unique_heads={len(seen_head)}) -> {OUT}")


if __name__ == "__main__":
    main()
