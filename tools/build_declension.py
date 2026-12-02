#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""build_declension.py — 生成蒙語變格／變位表（app/decl.js）與反查索引（app/form_index.js）

結合三重真源：
  1. 不規則代詞與不規則複數手工定稿表（IRREG_PRONOUNS / IRREG_PLURAL）
  2. Kaikki Wiktionary 實測變格表（剝除重音符 U+0301）
  3. bataak/dict-mn（mn_MN.dic + mn_MN.aff）達木丁蘇倫正字法詞尾展開 + mn_morph.py 規則兜底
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
sys.path.insert(0, os.path.join(ROOT, "tools"))
import mn_morph as MM

RAW = os.path.join(ROOT, "data", "raw")
DATA = os.path.join(ROOT, "data")
APP = os.path.join(ROOT, "app")

CYR_WORD_RE = re.compile(r"^[а-яёөү]+$")


def load_aff(aff_path):
    sfx = defaultdict(list)
    with open(aff_path, encoding="utf-8") as f:
        for ln in f:
            if ln.startswith("SFX "):
                p = ln.split()
                if len(p) >= 5:
                    strip, add, cond = p[2], p[3], p[4]
                    rx = None if cond == "." else re.compile(cond + "$")
                    suf, sub = add.split("/", 1) if "/" in add else (add, "")
                    sfx[p[1]].append((strip, suf, sub, rx))
    return sfx


def load_dic(dic_path):
    dic = {}
    with open(dic_path, encoding="utf-8") as f:
        for ln in f:
            ln = ln.strip()
            if not ln or ln.startswith("#") or "/" not in ln:
                continue
            w, fl = ln.split("/", 1)
            if not CYR_WORD_RE.match(w):
                continue
            flags = [fl[i:i + 2] for i in range(0, len(fl) - len(fl) % 2, 2)]
            dic.setdefault(w, []).extend(flags)
    return dic


def expand_aff_forms(word, flags, sfx):
    """展開 Hunspell 兩層（含 04/05/06/07 聯合格、複數與反身），回傳 {form: depth}"""
    forms = {}
    queue = [(word, flags, 0)]
    seen = set()
    while queue:
        cur, fls, depth = queue.pop(0)
        for fl in fls:
            if (cur, fl) in seen:
                continue
            seen.add((cur, fl))
            for strip, suf, sub, rx in sfx.get(fl, []):
                if rx is not None and not rx.search(cur):
                    continue
                if strip == "0":
                    base = cur
                elif cur.endswith(strip):
                    base = cur[:-len(strip)]
                else:
                    continue
                nf = base + suf
                if nf not in forms:
                    forms[nf] = depth
                if sub and depth == 0:
                    sub_flags = [sub[i:i + 2] for i in range(0, len(sub) - len(sub) % 2, 2)]
                    # Follow comitative (04-07) and plural/possessive
                    keep = [sf for sf in sub_flags if sf in ("00", "01", "02", "03", "04", "05", "06", "07")]
                    if keep:
                        queue.append((nf, keep, 1))
    return forms


def load_kaikki_gold(kaikki_path):
    gold_map = {}
    tag_map = {
        "genitive": "gen", "dative": "dat", "accusative": "acc",
        "ablative": "abl", "instrumental": "ins", "comitative": "com",
    }
    with open(kaikki_path, encoding="utf-8") as f:
        for ln in f:
            if not ln.strip():
                continue
            d = json.loads(ln)
            w = (d.get("word") or "").strip().lower()
            if not CYR_WORD_RE.match(w):
                continue
            pos = d.get("pos", "")
            if pos not in ("noun", "adj", "pron", "num", "name"):
                continue
            cases = {}
            pl_cand = None
            all_forms = []
            for fm in d.get("forms") or []:
                tags = set(fm.get("tags") or [])
                if "error-unrecognized-form" in tags or "romanization" in tags:
                    continue
                form = (fm.get("form") or "").strip().lower().replace("\u0301", "")
                if not form or " " in form or not CYR_WORD_RE.match(form):
                    continue
                if "plural" in tags and "nominative" in tags and "possessive" not in tags:
                    if not pl_cand:
                        pl_cand = form
                if "plural" not in tags and "possessive" not in tags:
                    for kt, ct in tag_map.items():
                        if kt in tags and ct not in cases:
                            cases[ct] = form
                # Keep all valid forms for reverse index
                for kt, ct in tag_map.items():
                    if kt in tags:
                        all_forms.append((form, ct))
                if "possessive" in tags and not (tags & set(tag_map.keys())):
                    all_forms.append((form, "refl"))
                if "plural" in tags and "nominative" in tags:
                    all_forms.append((form, "pl"))
            if cases or all_forms:
                gold_map[w] = {"cases": cases, "pl": pl_cand, "all": all_forms}
    return gold_map


def classify_aff_noun(w, aff_forms, fallback):
    """從 aff_forms 精確挑選各格標準詞形，缺項以 fallback 補齊"""
    h = MM.harmony_group(w)
    lv = MM.long_v(h)
    res = dict(fallback)
    d0 = [f for f, d in aff_forms.items() if d == 0 and f != w]
    d1 = [f for f, d in aff_forms.items() if d == 1 and f != w]

    # Comitative: depth 1 from 04-07
    com_suf = {"а": "тай", "о": "той", "э": "тэй", "ө": "тэй"}[h]
    coms = [f for f in d1 if f.endswith(com_suf) and not f.endswith("гүй" + com_suf) and len(f) <= len(w) + 5]
    if coms:
        # prefer shortest matching stem
        coms.sort(key=len)
        res["com"] = coms[0]

    # Genitive
    gens = [
        f for f in d0
        if (f.endswith(("гийн", "ийн", "ний", "ны", "ын", "ий", "ы")) or (w.endswith("и") and f == w + "йн") or (w.endswith("й") and f == w + "н"))
        and not f.endswith(("гийнх", "ийнх", "ных", "ынх"))
        and len(f) <= len(w) + 5
    ]
    if gens:
        gens.sort(key=lambda x: (abs(len(x) - len(fallback["gen"])), x != fallback["gen"], len(x)))
        res["gen"] = gens[0]

    # Dative
    dats = [
        f for f in d0
        if re.search(r"(?:анд|энд|онд|өнд|инд|нд|ад|эд|од|өд|д|т)$", f)
        and not f.endswith(("аад", "ээд", "оод", "өөд", "ууд", "үүд", "иуд", "иүд", "ынд", "ийнд", "гийнд", "ныд", "нийд"))
        and len(f) <= len(w) + 4
    ]
    if dats:
        # Prefer -анд/-онд/-энд/-өнд/-инд/-д/-т matching aff
        dats.sort(key=lambda x: (x != fallback["dat"], len(x)))
        res["dat"] = dats[0]

    # Accusative
    accs = [
        f for f in d0
        if re.search(r"(?:ийг|ыг|йг|г)$", f)
        and len(f) <= len(w) + 4
    ]
    if accs:
        accs.sort(key=lambda x: (x != fallback["acc"], len(x)))
        res["acc"] = accs[0]

    # Ablative
    abls = [f for f in d0 if f.endswith((lv + "с", "иас", "иос", "иас", "иэс")) and len(f) <= len(w) + 5]
    if abls:
        abls.sort(key=lambda x: (x != fallback["abl"], len(x)))
        res["abl"] = abls[0]

    # Instrumental
    inss = [f for f in d0 if f.endswith((lv + "р", "иар", "иор", "иэр", "иөр")) and len(f) <= len(w) + 5]
    if inss:
        inss.sort(key=lambda x: (x != fallback["ins"], len(x)))
        res["ins"] = inss[0]

    return res


def collect_lemmas():
    """收集詞庫裡全部活躍西里爾蒙文詞條"""
    lemmas = {}
    # 1. mn_func_words.tsv
    func_p = os.path.join(DATA, "mn_func_words.tsv")
    if os.path.exists(func_p):
        with open(func_p, encoding="utf-8") as f:
            for ln in f:
                parts = ln.strip().split("\t")
                if len(parts) >= 2 and CYR_WORD_RE.match(parts[0]):
                    lemmas[parts[0]] = parts[2] if len(parts) > 2 else "n."
    # 2. mn_seed.jsonl
    seed_p = os.path.join(DATA, "clean", "mn_seed.jsonl")
    if os.path.exists(seed_p):
        with open(seed_p, encoding="utf-8") as f:
            for ln in f:
                d = json.loads(ln)
                w = d["mn"]
                if CYR_WORD_RE.match(w):
                    lemmas.setdefault(w, d.get("pos") or "n.")
    # 3. mn2zh_gloss.jsonl & zh2mn_gloss.jsonl
    for cache_name in ("mn2zh_gloss.jsonl", "zh2mn_gloss.jsonl"):
        cp = os.path.join(DATA, "cache", cache_name)
        if not os.path.exists(cp):
            continue
        with open(cp, encoding="utf-8") as f:
            for ln in f:
                if not ln.strip():
                    continue
                try:
                    d = json.loads(ln)
                except Exception:
                    continue
                if cache_name.startswith("mn2zh"):
                    w = d.get("mn", "")
                    if CYR_WORD_RE.match(w):
                        lemmas.setdefault(w, d.get("pos") or "n.")
                else:
                    for m in d.get("mn") or []:
                        for tok in str(m).split():
                            tok = tok.strip(".,;!?()[]").lower()
                            if CYR_WORD_RE.match(tok) and len(tok) >= 2:
                                lemmas.setdefault(tok, d.get("pos") or "n.")
    # Ensure core pronouns & irregulars
    for w in MM.IRREG_PRONOUNS:
        lemmas[w] = "pron."
    for w in MM.IRREG_PLURAL:
        lemmas.setdefault(w, "n.")
    return lemmas


def main():
    sfx = load_aff(os.path.join(RAW, "mn_MN.aff"))
    dic = load_dic(os.path.join(RAW, "mn_MN.dic"))
    dic_meta = MM.parse_dic_flags(os.path.join(RAW, "mn_MN.dic"))
    kaikki = load_kaikki_gold(os.path.join(RAW, "kaikki-mongolian.jsonl"))
    lemmas = collect_lemmas()

    print(f"Building declension tables for {len(lemmas)} Mongolian lemmas...", flush=True)
    decl_tbl = {}
    form_idx = defaultdict(list)

    def add_idx(form, lemma, tag, pos):
        if not form or form == lemma or not CYR_WORD_RE.match(form):
            return
        lst = form_idx[form]
        for x in lst:
            if x[0] == lemma and x[1] == tag:
                return
        if len(lst) < 6:
            lst.append([lemma, tag, pos])

    n_nouns = 0
    n_verbs = 0
    for w, pos in sorted(lemmas.items()):
        is_verb = (pos.startswith("v") or pos == "verb") and w.endswith("х") and len(w) >= 3
        if is_verb:
            conj = MM.conjugate_verb(w)
            if conj:
                arr = [
                    conj["inf"], conj["pres"], conj["hab"], conj["past_p"],
                    conj["past_c"], conj["past_n"], conj["past_i"],
                    conj["conv_j"], conj["conv_ad"], conj["cond"],
                    conj["neg_fut"], conj["neg_past"],
                ]
                decl_tbl[w] = ["v", arr]
                n_verbs += 1
                tags = ["inf", "pres", "hab", "past_p", "past_c", "past_n", "past_i", "conv_j", "conv_ad", "cond", "neg_fut", "neg_past"]
                for tag, fm in zip(tags, arr):
                    add_idx(fm, w, tag, "v.")
                continue

        # Noun / Pronoun / Adj / Num
        fb = MM.decline_noun(w, dic_meta.get(w), fallback_hidden_n=True)
        if w in MM.IRREG_PRONOUNS:
            res = fb
            pos_tag = "pron."
        else:
            pos_tag = "adj." if pos.startswith("adj") else "n."
            if w in dic:
                primary_flags = [fl for fl in dic[w] if fl[0] in "ABCD"]
                use_flags = primary_flags[:1] if primary_flags else dic[w][:1]
                aff_forms = expand_aff_forms(w, use_flags, sfx)
                res = classify_aff_noun(w, aff_forms, fb)
                # Index depth-0 primary case forms (avoids 360MB blowup from stacked suffixes)
                for af, dp in aff_forms.items():
                    if dp == 0 and af != w and CYR_WORD_RE.match(af) and len(af) <= len(w) + 5:
                        if af.endswith(("ны", "ний", "ын", "ийн", "гийн")): add_idx(af, w, "gen", pos_tag)
                        elif af.endswith(("анд", "энд", "онд", "өнд", "инд", "нд", "ад", "эд", "од", "өд", "д", "т")): add_idx(af, w, "dat", pos_tag)
                        elif af.endswith(("ыг", "ийг", "г")): add_idx(af, w, "acc", pos_tag)
                        elif af.endswith(("аас", "ээс", "оос", "өөс", "иас", "иос")): add_idx(af, w, "abl", pos_tag)
                        elif af.endswith(("аар", "ээр", "оор", "өөр", "иар", "иор")): add_idx(af, w, "ins", pos_tag)
            else:
                res = fb
            # Kaikki override where available (excluding weird chemistry typos)
            if w in kaikki and len(kaikki[w]["cases"]) >= 6:
                kc = kaikki[w]["cases"]
                for k in ("gen", "dat", "acc", "abl", "ins", "com"):
                    if k in kc:
                        res[k] = kc[k]
                if kaikki[w]["pl"]:
                    res["pl"] = kaikki[w]["pl"]

        arr = [res["nom"], res["gen"], res["dat"], res["acc"], res["abl"], res["ins"], res["com"], res["pl"]]
        decl_tbl[w] = ["n", arr]
        n_nouns += 1
        for tag, fm in zip(["nom", "gen", "dat", "acc", "abl", "ins", "com", "pl"], arr):
            add_idx(fm, w, tag, pos_tag)

        # Also index reflexive and Kaikki extra forms (e.g. гэртээ, усандаа)
        h = MM.harmony_group(w)
        lv = MM.long_v(h)
        # Reflexive dative/nominative common forms
        add_idx(res["dat"] + lv, w, "dat", pos_tag)
        add_idx(res["abl"] + lv, w, "abl", pos_tag)
        add_idx(res["ins"] + lv, w, "ins", pos_tag)
        if w in kaikki:
            for fm, tag in kaikki[w]["all"]:
                add_idx(fm, w, tag, pos_tag)

    decl_path = os.path.join(APP, "decl.js")
    idx_path = os.path.join(APP, "form_index.js")
    with open(decl_path, "w", encoding="utf-8") as f:
        f.write("window.MNDECL=" + json.dumps(decl_tbl, ensure_ascii=False, separators=(",", ":")) + ";\n")
    with open(idx_path, "w", encoding="utf-8") as f:
        f.write("window.FORMIDX=" + json.dumps(form_idx, ensure_ascii=False, separators=(",", ":")) + ";\n")

    print(f"Wrote {decl_path} ({os.path.getsize(decl_path)/1024/1024:.2f} MB, nouns={n_nouns}, verbs={n_verbs})")
    print(f"Wrote {idx_path} ({os.path.getsize(idx_path)/1024/1024:.2f} MB, indexed_forms={len(form_idx)})")


if __name__ == "__main__":
    main()
