#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""translate_zh2mn.py — 使用 Index-Translate 將漢文詞頭批量譯為西里爾蒙文（小批高併發 + 斷點續跑）"""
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

SEED_PATH = os.path.join(ROOT, "data", "clean", "zh_seed.jsonl")
OUT_PATH = os.path.join(ROOT, "data", "cache", "zh2mn_gloss.jsonl")

CYR_RE = re.compile(r"[\u0400-\u04FF]")
HAN_RE = re.compile(r"[\u4e00-\u9fff\u3400-\u4dbf]")
LAT_RUN_RE = re.compile(r"[A-Za-z]{4,}")

PROMPT = """逐条将汉语词（括号内仅消歧）译为最常用现代喀尔喀西里尔蒙文词条，禁止按姓氏音译。输出 JSON {"s":[["蒙文","词性"],...]}，条数必须一致：
"""


def parse_resp(raw, n):
    if not raw:
        return None
    t = raw.strip()
    if t.startswith("```"):
        t = re.sub(r"^```[a-zA-Z]*\n?", "", t)
        t = re.sub(r"\n?```$", "", t).strip()
    i, j = t.find("{"), t.rfind("}")
    if i >= 0 and j > i:
        t = t[i:j + 1]
    try:
        obj = json.loads(t)
        arr = obj.get("s") if isinstance(obj, dict) else (obj if isinstance(obj, list) else None)
        if isinstance(arr, list) and len(arr) == n:
            out = []
            for item in arr:
                if isinstance(item, list) and len(item) >= 1:
                    out.append((str(item[0] or "").strip(), str(item[1] if len(item) > 1 else "").strip()))
                else:
                    out.append((str(item or "").strip(), ""))
            return out
    except Exception:
        pass
    return None


def valid_gloss(mn_txt):
    if not mn_txt or len(mn_txt) > 120:
        return False
    if not CYR_RE.search(mn_txt):
        return False
    if HAN_RE.search(mn_txt) or LAT_RUN_RE.search(mn_txt):
        return False
    return True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=45000)
    ap.add_argument("--batch", type=int, default=10)
    ap.add_argument("--workers", type=int, default=12)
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
                    if d.get("zh"):
                        done.add(d["zh"])
                except Exception:
                    continue

    todo = []
    with open(SEED_PATH, encoding="utf-8") as f:
        for ln in f:
            d = json.loads(ln)
            if d["simp"] not in done:
                todo.append(d)
            if len(done) + len(todo) >= args.limit:
                break

    print(f"zh2mn done={len(done)}, todo={len(todo)}, target={args.limit}, batch={args.batch}, workers={args.workers}", flush=True)
    if not todo:
        return

    batches = [todo[i:i + args.batch] for i in range(0, len(todo), args.batch)]
    lock = threading.Lock()
    stats = {"ok": 0, "fail": 0, "streak": 0, "done_b": 0}
    t0 = time.time()
    fout = open(OUT_PATH, "a", encoding="utf-8")

    def work(b):
        lines = [f"{idx}. {item['simp']} ({(item.get('en') or '')[:50]})" for idx, item in enumerate(b, 1)]
        raw = post_chat(PROMPT + "\n".join(lines), max_tokens=1200, temperature=0.1, timeout=40, retries=2, audit_tag="zh2mn")
        parsed = parse_resp(raw, len(b))
        if not parsed:
            return None
        out = []
        for item, (mn_txt, pos) in zip(b, parsed):
            if not valid_gloss(mn_txt):
                continue
            senses = [x.strip().lower() for x in re.split(r"[;；/]", mn_txt) if valid_gloss(x.strip())]
            if senses:
                out.append({"zh": item["simp"], "mn": senses[:4], "pos": pos[:16], "src": "index-translate"})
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
                        stats["done_b"] += 1
                        if out is None:
                            stats["fail"] += 1
                            stats["streak"] += 1
                        else:
                            stats["streak"] = 0
                            for rec in out:
                                fout.write(json.dumps(rec, ensure_ascii=False) + "\n")
                            fout.flush()
                            stats["ok"] += len(out)
                        if stats["done_b"] % 40 == 0 or not inflight:
                            dt = time.time() - t0
                            print(f"[zh2mn] done={len(done)+stats['ok']}/{args.limit} (+{stats['ok']}) fail={stats['fail']} rate={stats['ok']/max(dt,0.1):.2f}/s", flush=True)
                        if stats["streak"] >= 20:
                            print("ABORT zh2mn: 20 consecutive failed batches!", file=sys.stderr, flush=True)
                            raise SystemExit(3)
    finally:
        fout.close()


if __name__ == "__main__":
    main()
