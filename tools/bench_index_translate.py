#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""bench_index_translate.py — 測試 Index-Translate 翻譯漢文例句→西里爾蒙文的最優批大小與並發數"""
import concurrent.futures as cf
import json
import os
import re
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
from guard import assert_endpoint, post_chat

POOL = os.path.join(ROOT, "data", "clean", "zh_examples_pool.jsonl")
CYR_RE = re.compile(r"[\u0400-\u04FF]")
HAN_RE = re.compile(r"[\u4e00-\u9fff\u3400-\u4dbf]")

PROMPT = """请把下面每一行汉语句子翻译成地道、自然的现代喀尔喀蒙古语（西里尔蒙文）。
要求：
1. 严格一行对一行，输出条数与输入完全相同，不合并、不拆分、不增删。
2. 只输出西里尔蒙文译文，不要拉丁转写，不要编号、不要解释、不要 markdown 代码块。
3. 保留原句标点与语气（问句用 ?，感叹句用 !）。

输出格式：{"s": ["<译文1>", "<译文2>", ...]}

输入：
"""


def parse_lines(raw, n):
    if not raw:
        return None
    t = raw.strip()
    if t.startswith("```"):
        t = re.sub(r"^```[a-zA-Z]*\n?", "", t)
        t = re.sub(r"\n?```$", "", t).strip()
    m = re.search(r'\{\s*"s"\s*:\s*\[.*\]\s*\}', t, re.S)
    if m:
        try:
            obj = json.loads(m.group(0))
            arr = obj.get("s")
            if isinstance(arr, list) and len(arr) == n:
                return [str(x or "").strip() for x in arr]
        except Exception:
            pass
    try:
        obj = json.loads(t)
        if isinstance(obj, dict) and isinstance(obj.get("s"), list) and len(obj["s"]) == n:
            return [str(x or "").strip() for x in obj["s"]]
        if isinstance(obj, list) and len(obj) == n:
            return [str(x or "").strip() for x in obj]
    except Exception:
        pass
    lines = [ln.strip() for ln in t.splitlines() if ln.strip()]
    if len(lines) == n:
        return lines
    return None


def main():
    assert_endpoint()
    sents = []
    with open(POOL, encoding="utf-8") as f:
        for i, ln in enumerate(f):
            if i >= 240:
                break
            sents.append(json.loads(ln)["s"])

    for batch, workers in [(8, 6), (12, 6), (16, 8)]:
        sample = sents[:batch * workers]
        batches = [sample[i:i + batch] for i in range(0, len(sample), batch)]
        t0 = time.time()
        ok = 0
        valid = 0

        def run_one(b):
            txt = PROMPT + "\n".join(b)
            res = post_chat(txt, max_tokens=2048, temperature=0.1, timeout=90, retries=2, audit_tag=f"bench_{batch}_{workers}")
            arr = parse_lines(res, len(b))
            if not arr:
                return 0, 0
            v = sum(1 for x in arr if CYR_RE.search(x) and not HAN_RE.search(x))
            return len(arr), v

        with cf.ThreadPoolExecutor(max_workers=workers) as ex:
            for a, v in ex.map(run_one, batches):
                ok += a
                valid += v
        dt = time.time() - t0
        print(f"batch={batch} workers={workers}: total={len(sample)} ok={ok} valid={valid} time={dt:.2f}s rate={valid/dt:.2f} sents/s")


if __name__ == "__main__":
    main()
