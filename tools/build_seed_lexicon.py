#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""build_seed_lexicon.py — 建立漢文詞頭池與西里爾蒙文詞頭池

輸出：
  data/clean/zh_seed.jsonl  （約 55,000–65,000 現代漢文詞頭 + 常用單字，含簡繁、拼音、英文義項供翻譯消歧）
  data/clean/mn_seed.jsonl  （約 30,000+ 西里爾蒙文詞頭，合併 Kaikki、wikidict-zh、mn_MN.dic 原形詞幹）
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
RAW = os.path.join(ROOT, "data", "raw")
DATA = os.path.join(ROOT, "data")
OUT_ZH = os.path.join(ROOT, "data", "clean", "zh_seed.jsonl")
OUT_MN = os.path.join(ROOT, "data", "clean", "mn_seed.jsonl")

CEDICT_RE = re.compile(r"^(\S+)\s+(\S+)\s+\[([^\]]+)\]\s+/(.+)/\s*$")
CYR_WORD_RE = re.compile(r"^[а-яёөү]+$")
HAN_ONLY_RE = re.compile(r"^[\u4e00-\u9fff\u3400-\u4dbf]+$")


def load_hsk():
    hsk = {}
    p = os.path.join(DATA, "hsk_all.tsv")
    if os.path.exists(p):
        with open(p, encoding="utf-8") as f:
            for ln in f:
                parts = ln.strip().split("\t")
                if parts and parts[0]:
                    hsk[parts[0]] = parts[1] if len(parts) > 1 else "1"
    return hsk


def load_modern_words():
    mc = {}
    p = os.path.join(DATA, "modern_chinese_words.tsv")
    if os.path.exists(p):
        with open(p, encoding="utf-8") as f:
            for ln in f:
                if ln.startswith("频序号"):
                    continue
                parts = ln.strip().split("\t")
                if len(parts) >= 2 and parts[1]:
                    try:
                        mc[parts[1]] = int(parts[0])
                    except ValueError:
                        pass
    return mc


def build_zh_seed():
    hsk = load_hsk()
    mc = load_modern_words()
    entries = {}

    ce_path = os.path.join(RAW, "cedict.u8")
    with open(ce_path, encoding="utf-8") as f:
        for ln in f:
            if not ln or ln.startswith("#"):
                continue
            m = CEDICT_RE.match(ln.strip())
            if not m:
                continue
            trad, simp, py, defs = m.groups()
            if not HAN_ONLY_RE.match(simp):
                continue
            is_proper = py and py[0].isupper()
            # Filter out archaic/variant-only/surname noise
            defs_list = [d.strip() for d in defs.split("/") if d.strip()]
            clean_defs = [
                d for d in defs_list
                if not d.startswith(("variant of ", "old variant of ", "surname ", "Taiwan pr."))
            ]
            if not clean_defs:
                clean_defs = [d for d in defs_list if not d.startswith("surname ")] or defs_list[:1]
            is_hsk = simp in hsk
            rank = mc.get(simp, 999999)
            if not is_hsk and rank == 999999:
                if len(simp) > 4:
                    continue
                if all(d.startswith(("variant of ", "old variant ", "archaic ", "surname ", "Taiwan pr.")) for d in defs_list):
                    continue
            if simp not in entries:
                entries[simp] = {
                    "trad": trad,
                    "simp": simp,
                    "py": py,
                    "en": "; ".join(clean_defs[:3]),
                    "rank": 0 if is_hsk else rank,
                    "_proper": is_proper,
                }
            else:
                # Prefer non-proper-noun (lowercase pinyin) reading over surname reading
                if entries[simp]["_proper"] and not is_proper and clean_defs:
                    entries[simp]["py"] = py
                    entries[simp]["en"] = "; ".join(clean_defs[:3])
                    entries[simp]["_proper"] = False
                elif not is_proper and len(clean_defs) > 0 and "variant" in entries[simp]["en"].lower():
                    entries[simp]["py"] = py
                    entries[simp]["en"] = "; ".join(clean_defs[:3])

    # Sort by priority: HSK & modern frequency first, then length, then alphabetical
    rows = sorted(entries.values(), key=lambda x: (x["rank"], len(x["simp"]), x["simp"]))
    # Cap at ~60,000 high quality Han headwords (covers 100% HSK + 100% modern_chinese_words + core CEDICT)
    rows = rows[:60000]
    with open(OUT_ZH, "w", encoding="utf-8") as f:
        for r in rows:
            r.pop("_proper", None)
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    print(f"zh_seed written: {len(rows)} entries -> {OUT_ZH}")


def build_mn_seed():
    mn_map = {}

    # 1. Kaikki Mongolian Wiktionary
    k_path = os.path.join(RAW, "kaikki-mongolian.jsonl")
    with open(k_path, encoding="utf-8") as f:
        for ln in f:
            if not ln.strip():
                continue
            d = json.loads(ln)
            w = (d.get("word") or "").strip().lower()
            pos = (d.get("pos") or "").strip()
            if not CYR_WORD_RE.match(w):
                continue
            if pos in ("suffix", "character", "symbol", "punct"):
                continue
            glosses = []
            for s in d.get("senses") or []:
                for g in s.get("glosses") or []:
                    if g and not g.startswith("Alternative ") and not g.startswith("Misspelling"):
                        glosses.append(g)
            rec = mn_map.setdefault(w, {"mn": w, "pos": pos, "en": [], "zh_hint": [], "forms": [], "prio": 1})
            if not rec["pos"]:
                rec["pos"] = pos
            for g in glosses[:3]:
                if g not in rec["en"]:
                    rec["en"].append(g)
            for fm in d.get("forms") or []:
                fval = (fm.get("form") or "").strip().lower()
                tags = fm.get("tags") or []
                if fval and CYR_WORD_RE.match(fval) and "romanization" not in tags:
                    rec["forms"].append({"f": fval, "t": tags})

    # 2. wikidict-zh (mn-zh_wiki.txt)
    wiki_path = os.path.join(RAW, "mn-zh_wiki.txt")
    if os.path.exists(wiki_path):
        with open(wiki_path, encoding="utf-8") as f:
            for ln in f:
                parts = ln.strip().split("\t")
                if len(parts) < 2:
                    continue
                mn_w, zh_w = parts[0].strip().lower(), parts[1].strip()
                if ":" in mn_w or not CYR_WORD_RE.match(mn_w):
                    continue
                if "中文" in zh_w or (("中国" in zh_w or "中國" in zh_w) and "蒙古" in zh_w):
                    continue
                rec = mn_map.setdefault(mn_w, {"mn": mn_w, "pos": "noun", "en": [], "zh_hint": [], "forms": [], "prio": 2})
                if zh_w not in rec["zh_hint"]:
                    rec["zh_hint"].append(zh_w)

    # 3. mn_MN.dic noun/adj/adv stems (flags starting with A/B/C/D) and base verb stems (F0-F3, G0-G3)
    dic_path = os.path.join(RAW, "mn_MN.dic")
    dic_nouns = 0
    dic_verbs = 0
    with open(dic_path, encoding="utf-8") as f:
        for ln in f:
            ln = ln.strip()
            if not ln or ln.startswith("#") or "/" not in ln:
                continue
            w, fl = ln.split("/", 1)
            if not CYR_WORD_RE.match(w) or len(w) < 2 or len(w) > 22:
                continue
            flags = [fl[i:i + 2] for i in range(0, len(fl) - len(fl) % 2, 2)]
            if any(x in ("--", "!!") for x in flags):
                continue
            is_noun = any(x[0] in "ABCD" for x in flags)
            is_verb_base = any(x in ("F0", "F1", "F2", "F3", "G0", "G1", "G2", "G3") for x in flags)
            if is_noun:
                rec = mn_map.setdefault(w, {"mn": w, "pos": "noun", "en": [], "zh_hint": [], "forms": [], "prio": 3})
                rec["dic_flags"] = fl
                dic_nouns += 1
            elif is_verb_base:
                # Base verbs in dict are stems without -х; infinitive adds -х/-ах/-эх/-ох/-өх
                # Only keep concise base stems (<= 10 chars) to avoid heavily stacked derived verbs
                if len(w) <= 10:
                    inf = None
                    # Exact infinitive will be generated by mn_morph/aff; mark stem
                    rec = mn_map.get(w)
                    if rec:
                        rec["dic_flags"] = fl
                        dic_verbs += 1

    rows = sorted(mn_map.values(), key=lambda x: (x["prio"], len(x["mn"]), x["mn"]))
    with open(OUT_MN, "w", encoding="utf-8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    print(f"mn_seed written: {len(rows)} entries (dic_nouns={dic_nouns}, dic_verbs_matched={dic_verbs}) -> {OUT_MN}")


if __name__ == "__main__":
    os.makedirs(os.path.dirname(OUT_ZH), exist_ok=True)
    build_zh_seed()
    build_mn_seed()
