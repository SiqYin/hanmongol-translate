#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""run_pipelines.py — 依序執行全量 Index-Translate 翻譯管線（零競爭、斷點續跑、嚴守紅線）

順序：
  1. translate_zh2mn.py  目標 45,000 漢→蒙詞條
  2. translate_mn2zh.py  目標 38,000 蒙→漢詞條
  3. make_examples.py    目標 104,000 漢蒙雙語例句（確保過濾後仍 ≥ 100,000）
"""
import os
import subprocess
import sys
import time

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOOLS = os.path.join(ROOT, "tools")
CACHE = os.path.join(ROOT, "data", "cache")


def count_lines(fname):
    p = os.path.join(CACHE, fname)
    if not os.path.exists(p):
        return 0
    with open(p, encoding="utf-8") as f:
        return sum(1 for ln in f if ln.strip())


def run_step(script, args, target_file, min_count, max_passes=2):
    for p in range(1, max_passes + 1):
        cur = count_lines(target_file)
        if cur >= min_count:
            print(f"[pipeline] {target_file} already reached {cur} >= {min_count}, skipping.", flush=True)
            return
        print(f"[pipeline] Pass {p}/{max_passes}: {script} {' '.join(args)} (current {cur}/{min_count})", flush=True)
        cmd = [sys.executable, os.path.join(TOOLS, script)] + args
        rc = subprocess.call(cmd)
        after = count_lines(target_file)
        print(f"[pipeline] {script} pass {p} exited rc={rc}, count={after}", flush=True)
        if rc != 0:
            if p == max_passes:
                raise SystemExit(rc)
            time.sleep(15)


def main():
    t0 = time.time()
    run_step("translate_zh2mn.py", ["--limit", "45000", "--batch", "10", "--workers", "20"], "zh2mn_gloss.jsonl", 43500, max_passes=2)
    run_step("translate_mn2zh.py", ["--limit", "38000", "--batch", "10", "--workers", "20"], "mn2zh_gloss.jsonl", 36500, max_passes=2)
    run_step("make_examples.py", ["--limit", "105000", "--batch", "8", "--workers", "24"], "examples_mn.jsonl", 102000, max_passes=3)
    dt = (time.time() - t0) / 60.0
    print(f"[pipeline] ALL DONE in {dt:.1f} min: zh2mn={count_lines('zh2mn_gloss.jsonl')}, mn2zh={count_lines('mn2zh_gloss.jsonl')}, examples={count_lines('examples_mn.jsonl')}", flush=True)


if __name__ == "__main__":
    main()
