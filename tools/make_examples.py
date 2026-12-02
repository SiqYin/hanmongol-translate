#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""make_examples.py — 漢文例句 → Index-Translate → 西里爾蒙文譯文（小批高併發 + 斷點續跑）

優化要點：
  - B 站網關存在 30 秒硬超時（504），西里爾蒙文 token 較長，採用小批（--batch 5）高併發（--workers 16）
    與 `as_completed` 滾動提交，單次請求數秒內返回，504 趨近於 0。
"""
import argparse
import concurrent.futures as cf
import json
import os
import re
import sys
import threading
import time

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
from guard import assert_endpoint, post_chat

POOL_PATH = os.path.join(ROOT, "data", "clean", "zh_examples_pool.jsonl")
OUT_PATH = os.path.join(ROOT, "data", "cache", "examples_mn.jsonl")

CYR_RE = re.compile(r"[\u0400-\u04FF]")
HAN_RE = re.compile(r"[\u4e00-\u9fff\u3400-\u4dbf]")
LAT_RUN_RE = re.compile(r"[A-Za-z]{4,}")
REFUSAL_RE = re.compile(r"(翻译|译文|抱歉|sorry|translate|cannot|note:|注：)", re.I)

PROMPT = """逐行将下列汉语句子译为现代喀尔喀西里尔蒙文，严格一对一输出 JSON {"s":["..."]}，不要解释或拉丁转写：
"""


def parse_lines(raw, n):
    if not raw:
        return None
    t = raw.strip()
    if t.startswith("```"):
        t = re.sub(r"^```[a-zA-Z]*\n?", "", t)
        t = re.sub(r"\n?```$", "", t).strip()
    i, j = t.find("{"), t.rfind("}")
    if i >= 0 and j > i:
        try:
            obj = json.loads(t[i:j + 1])
            arr = obj.get("s")
            if isinstance(arr, list) and len(arr) == n:
                return [str(x or "").strip() for x in arr]
        except Exception:
            pass
    lines = [ln.strip() for ln in t.splitlines() if ln.strip()]
    if len(lines) == n:
        return lines
    return None


def valid_mn(s):
    if not s or len(s) < 2 or len(s) > 260:
        return False
    if not CYR_RE.search(s):
        return False
    if HAN_RE.search(s):
        return False
    if LAT_RUN_RE.search(s):
        return False
    if REFUSAL_RE.search(s):
        return False
    return True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=108000)
    ap.add_argument("--batch", type=int, default=5)
    ap.add_argument("--workers", type=int, default=16)
    ap.add_argument("--timeout", type=int, default=40)
    ap.add_argument("--retries", type=int, default=2)
    args = ap.parse_args()

    assert_endpoint()
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)

    done = set()
    if os.path.exists(OUT_PATH):
        with open(OUT_PATH, encoding="utf-8") as f:
            for ln in f:
                if not ln.strip():
                    continue
                try:
                    d = json.loads(ln)
                    if d.get("zh_sent"):
                        done.add(d["zh_sent"])
                except Exception:
                    continue

    todo = []
    with open(POOL_PATH, encoding="utf-8") as f:
        for ln in f:
            d = json.loads(ln)
            if d["s"] not in done:
                todo.append((d["zh"], d["s"]))
            if len(done) + len(todo) >= args.limit:
                break

    print(f"Already done: {len(done)}, todo: {len(todo)}, target: {args.limit}, batch={args.batch}, workers={args.workers}", flush=True)
    if not todo:
        return

    batches = [todo[i:i + args.batch] for i in range(0, len(todo), args.batch)]
    lock = threading.Lock()
    stats = {"ok": 0, "fail_batches": 0, "streak": 0, "done_batches": 0}
    t0 = time.time()
    fout = open(OUT_PATH, "a", encoding="utf-8")

    def work(batch_items):
        sents = [x[1] for x in batch_items]
        prompt = PROMPT + "\n".join(sents)
        raw = post_chat(prompt, max_tokens=1200, temperature=0.1, timeout=args.timeout, retries=args.retries, audit_tag="examples_mn")
        arr = parse_lines(raw, len(sents))
        if not arr:
            return None
        out = []
        now = int(time.time())
        for (head, zh_s), mn_s in zip(batch_items, arr):
            if valid_mn(mn_s):
                out.append({"zh": head, "zh_sent": zh_s, "mn": mn_s, "src": "index-translate", "ts": now})
        return out if out else None

    try:
        with cf.ThreadPoolExecutor(max_workers=args.workers) as ex:
            it = iter(batches)
            inflight = {}
            for _ in range(min(args.workers * 2, len(batches))):
                b = next(it, None)
                if b is not None:
                    inflight[ex.submit(work, b)] = b

            while inflight:
                done_futs, _ = cf.wait(inflight.keys(), return_when=cf.FIRST_COMPLETED)
                for fut in done_futs:
                    inflight.pop(fut)
                    nb = next(it, None)
                    if nb is not None:
                        inflight[ex.submit(work, nb)] = nb
                    try:
                        out = fut.result()
                    except Exception:
                        out = None
                    with lock:
                        stats["done_batches"] += 1
                        if out is None:
                            stats["fail_batches"] += 1
                            stats["streak"] += 1
                        else:
                            stats["streak"] = 0
                            for rec in out:
                                fout.write(json.dumps(rec, ensure_ascii=False) + "\n")
                            fout.flush()
                            stats["ok"] += len(out)
                        if stats["done_batches"] % 40 == 0 or not inflight:
                            dt = time.time() - t0
                            rate = stats["ok"] / max(dt, 0.1)
                            print(f"[progress] done={len(done)+stats['ok']}/{args.limit} (+{stats['ok']}) fail={stats['fail_batches']} rate={rate:.2f}/s elapsed={dt:.0f}s", flush=True)
                        if stats["streak"] >= 20:
                            print("ABORT: 20 consecutive failed batches!", file=sys.stderr, flush=True)
                            raise SystemExit(3)
    finally:
        fout.close()


if __name__ == "__main__":
    main()
