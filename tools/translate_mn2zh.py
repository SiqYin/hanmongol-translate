#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""translate_mn2zh.py — 使用 Index-Translate 將西里爾蒙文詞條批量譯為漢文釋義（小批高併發 + 斷點續跑）"""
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

SEED_PATH = os.path.join(ROOT, "data", "clean", "mn_seed.jsonl")
ZH2MN_PATH = os.path.join(ROOT, "data", "cache", "zh2mn_gloss.jsonl")
OUT_PATH = os.path.join(ROOT, "data", "cache", "mn2zh_gloss.jsonl")

HAN_RE = re.compile(r"[\u4e00-\u9fff\u3400-\u4dbf]")
CYR_WORD_RE = re.compile(r"^[а-яёөү]+$")

PROMPT = """逐条将喀尔喀西里尔蒙文词译为简明现代简体汉语释义（多义用「；」隔开，限常用汉字）。输出 JSON {"s":[["汉文释义","词性"],...]}，条数必须一致：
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


def clean_zh_gloss(txt):
    txt = str(txt or "").strip()
    if not txt or not HAN_RE.search(txt):
        return []
    txt = txt.replace("\u4e2d\u6587", "汉文")
    if ("\u4e2d\u56fd" in txt or "\u4e2d\u570b" in txt) and "\u8499\u53e4" in txt:
        return []
    parts = [p.strip() for p in re.split(r"[;；、,/]", txt) if p.strip() and HAN_RE.search(p)]
    return parts[:4]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=40000)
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
                    if d.get("mn"):
                        done.add(d["mn"])
                except Exception:
                    continue

    items = {}
    with open(SEED_PATH, encoding="utf-8") as f:
        for ln in f:
            d = json.loads(ln)
            w = d["mn"]
            hint = "; ".join(d.get("zh_hint") or d.get("en") or [])[:50]
            items[w] = {"mn": w, "pos": d.get("pos", ""), "hint": hint, "prio": d.get("prio", 3)}

    if os.path.exists(ZH2MN_PATH):
        with open(ZH2MN_PATH, encoding="utf-8") as f:
            for ln in f:
                if not ln.strip():
                    continue
                try:
                    d = json.loads(ln)
                except Exception:
                    continue
                for m in d.get("mn") or []:
                    for tok in str(m).split():
                        tok = tok.strip(".,;!?()[]").lower()
                        if CYR_WORD_RE.match(tok) and len(tok) >= 2 and tok not in items:
                            items[tok] = {"mn": tok, "pos": d.get("pos", ""), "hint": d["zh"], "prio": 0}

    todo = [v for k, v in sorted(items.items(), key=lambda kv: (kv[1]["prio"], len(kv[0]), kv[0])) if k not in done]
    todo = todo[:max(0, args.limit - len(done))]

    print(f"mn2zh done={len(done)}, todo={len(todo)}, target={args.limit}, batch={args.batch}, workers={args.workers}", flush=True)
    if not todo:
        return

    batches = [todo[i:i + args.batch] for i in range(0, len(todo), args.batch)]
    lock = threading.Lock()
    stats = {"ok": 0, "fail": 0, "streak": 0, "done_b": 0}
    t0 = time.time()
    fout = open(OUT_PATH, "a", encoding="utf-8")

    def work(b):
        lines = [f"{idx}. {item['mn']}" + (f" ({item['hint']})" if item.get("hint") else "") for idx, item in enumerate(b, 1)]
        raw = post_chat(PROMPT + "\n".join(lines), max_tokens=1200, temperature=0.1, timeout=40, retries=2, audit_tag="mn2zh")
        parsed = parse_resp(raw, len(b))
        if not parsed:
            return None
        out = []
        for item, (zh_txt, pos) in zip(b, parsed):
            g = clean_zh_gloss(zh_txt)
            if g:
                out.append({"mn": item["mn"], "zh": g, "pos": (pos or item.get("pos", ""))[:16], "src": "index-translate"})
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
                            print(f"[mn2zh] done={len(done)+stats['ok']}/{args.limit} (+{stats['ok']}) fail={stats['fail']} rate={stats['ok']/max(dt,0.1):.2f}/s", flush=True)
                        if stats["streak"] >= 20:
                            print("ABORT mn2zh: 20 consecutive failed batches!", file=sys.stderr, flush=True)
                            raise SystemExit(3)
    finally:
        fout.close()


if __name__ == "__main__":
    main()
