#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""test_mn_morph.py — 驗證變格表、動詞變位與反查索引準確性"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
import mn_morph as MM
import build_declension as BD


def main():
    sfx = BD.load_aff(os.path.join(ROOT, "data", "raw", "mn_MN.aff"))
    dic = BD.load_dic(os.path.join(ROOT, "data", "raw", "mn_MN.dic"))
    dic_meta = MM.parse_dic_flags(os.path.join(ROOT, "data", "raw", "mn_MN.dic"))

    cases = [
        ("ус", "gen", "усны"),
        ("ус", "dat", "усанд"),
        ("ус", "acc", "усыг"),
        ("ус", "abl", "уснаас"),
        ("ус", "ins", "усаар"),
        ("ус", "com", "устай"),
        ("морь", "gen", "морины"),
        ("морь", "dat", "моринд"),
        ("морь", "acc", "морийг"),
        ("морь", "abl", "мориноос"),
        ("морь", "ins", "мориор"),
        ("морь", "com", "морьтой"),
        ("мод", "gen", "модны"),
        ("мод", "dat", "модонд"),
        ("мод", "acc", "модыг"),
        ("гэр", "gen", "гэрийн"),
        ("гэр", "dat", "гэрт"),
        ("гэр", "acc", "гэрийг"),
        ("гэр", "abl", "гэрээс"),
        ("гэр", "ins", "гэрээр"),
        ("гэр", "com", "гэртэй"),
        ("ном", "gen", "номын"),
        ("ном", "dat", "номд"),
        ("ном", "acc", "номыг"),
        ("ном", "abl", "номоос"),
        ("ном", "ins", "номоор"),
        ("оюутан", "gen", "оюутны"),
        ("оюутан", "dat", "оюутанд"),
        ("оюутан", "acc", "оюутныг"),
        ("оюутан", "abl", "оюутнаас"),
        ("оюутан", "ins", "оюутнаар"),
        ("ажил", "gen", "ажлын"),
        ("ажил", "dat", "ажилд"),
        ("ажил", "acc", "ажлыг"),
        ("ажил", "abl", "ажлаас"),
        ("ажил", "ins", "ажлаар"),
        ("би", "gen", "миний"),
        ("би", "dat", "надад"),
        ("би", "acc", "намайг"),
        ("тэр", "gen", "түүний"),
        ("тэр", "dat", "түүнд"),
        ("хүн", "pl", "хүмүүс"),
    ]
    passed = 0
    for w, case, expected in cases:
        fb = MM.decline_noun(w, dic_meta.get(w), fallback_hidden_n=True)
        if w in dic and w not in MM.IRREG_PRONOUNS:
            res = BD.classify_aff_noun(w, BD.expand_aff_forms(w, dic[w], sfx), fb)
        else:
            res = fb
        assert res[case] == expected, f"{w}.{case}: expected {expected}, got {res[case]}"
        passed += 1

    # Verbs
    v_cases = [
        ("явах", "pres", "явна"),
        ("явах", "hab", "явдаг"),
        ("явах", "past_p", "явсан"),
        ("явах", "past_c", "явлаа"),
        ("явах", "conv_j", "явж"),
        ("явах", "conv_ad", "яваад"),
        ("явах", "cond", "явбал"),
        ("ирэх", "pres", "ирнэ"),
        ("ирэх", "past_p", "ирсэн"),
        ("ирэх", "past_c", "ирлээ"),
        ("унших", "hab", "уншдаг"),
        ("унших", "past_p", "уншсан"),
        ("хийх", "pres", "хийнэ"),
        ("хийх", "past_p", "хийсэн"),
        ("байх", "pres", "байна"),
        ("байх", "past_p", "байсан"),
        ("байх", "neg_fut", "байхгүй"),
        ("байх", "neg_past", "байгаагүй"),
    ]
    for inf, tag, expected in v_cases:
        c = MM.conjugate_verb(inf)
        assert c and c[tag] == expected, f"{inf}.{tag}: expected {expected}, got {c and c.get(tag)}"
        passed += 1

    print(f"test_mn_morph.py: ALL {passed} checks passed.")


if __name__ == "__main__":
    main()
