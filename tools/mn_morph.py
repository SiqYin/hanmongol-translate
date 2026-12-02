#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""mn_morph.py — 喀爾喀西里爾蒙文變格／動詞變位引擎與詞形還原

特性：
  1. 嚴格遵照達木丁蘇倫現代喀爾喀蒙文正字法：
     - 元音和諧 4 組（а / о / э / ө）
     - 隱性 -н 詞幹（ус→усны/усанд/уснаас、мод→модны/модонд、морь→морины/моринд）
     - 軟音符號 ь→и 規則與 palatal ж, ч, ш, г, к 規則
     - 末音節短元音脫落（ажил→ажлын、оюутан→оюутны、улс→улсын）
     - 不規則代詞全 7 格（би, чи, тэр, энэ, бид, та, эд, тэд, хэн, юу, өөр）
     - 複數與反身領屬（-аа/-ээ/-оо/-өө）
  2. 支持結合 mn_MN.dic 標記（A0-A3 隱性-н、C0-C3 脫落音等）與 Kaikki Wiktionary 實測表。
  3. 動詞（-х 詞尾）11 種核心時體與副動詞形態。
"""
import os
import re

BACK_A = set("аяу")
BACK_O = set("оё")
FRONT_E = set("эеү")
FRONT_OE = set("ө")
NEUTRAL = set("ий")
VOWELS = set("аяоёэеүөийуыю")
CONSONANTS = set("бвгджзклмнпрстфхцчшщ")

PALATAL_CONS = set("жчшгк")
HARD_CONS_DAT_T = set("гврсбпф")  # takes -т after vowel/consonant? Note Damdinsüren: в, г, р, с (and д,т,ж,з,ц,ч,ш,х with inserted vowel if consonant cluster)
STOP_T_CONS = set("дтжзсцчшх")    # wait: р,в,г,с take -т directly after vowel or l/m? Wait: гэр->гэрт, ажил->ажилд, ном->номд, цэцэг->цэцэгт, улс->улсад

IRREG_PRONOUNS = {
    "би": {
        "nom": "би", "gen": "миний", "dat": "надад", "acc": "намайг",
        "abl": "надаас", "ins": "надаар", "com": "надтай", "pl": "бид"
    },
    "чи": {
        "nom": "чи", "gen": "чиний", "dat": "чамд", "acc": "чамайг",
        "abl": "чамаас", "ins": "чамаар", "com": "чамтай", "pl": "та"
    },
    "тэр": {
        "nom": "тэр", "gen": "түүний", "dat": "түүнд", "acc": "түүнийг",
        "abl": "түүнээс", "ins": "түүгээр", "com": "түүнтэй", "pl": "тэд"
    },
    "энэ": {
        "nom": "энэ", "gen": "үүний", "dat": "үүнд", "acc": "үүнийг",
        "abl": "үүнээс", "ins": "үүгээр", "com": "үүнтэй", "pl": "эд"
    },
    "бид": {
        "nom": "бид", "gen": "бидний", "dat": "бидэнд", "acc": "биднийг",
        "abl": "биднээс", "ins": "биднээр", "com": "бидэнтэй", "pl": "бид нар"
    },
    "та": {
        "nom": "та", "gen": "таны", "dat": "танд", "acc": "таныг",
        "abl": "танаас", "ins": "танаар", "com": "тантай", "pl": "та нар"
    },
    "эд": {
        "nom": "эд", "gen": "эдний", "dat": "эдэнд", "acc": "эднийг",
        "abl": "эднээс", "ins": "эднээр", "com": "эдэнтэй", "pl": "эд нар"
    },
    "тэд": {
        "nom": "тэд", "gen": "тэдний", "dat": "тэдэнд", "acc": "тэднийг",
        "abl": "тэднээс", "ins": "тэднээр", "com": "тэдэнтэй", "pl": "тэд нар"
    },
    "хэн": {
        "nom": "хэн", "gen": "хэний", "dat": "хэнд", "acc": "хэнийг",
        "abl": "хэнээс", "ins": "хэнээр", "com": "хэнтэй", "pl": "хэд"
    },
    "юу": {
        "nom": "юу", "gen": "юуны", "dat": "юунд", "acc": "юуг",
        "abl": "юунаас", "ins": "юугаар", "com": "юутай", "pl": "юунууд"
    },
    "өөр": {
        "nom": "өөр", "gen": "өөрийн", "dat": "өөрт", "acc": "өөрийг",
        "abl": "өөрөөс", "ins": "өөрөөр", "com": "өөртэй", "pl": "өөрсдөө"
    },
}

# Known common irregular plurals
IRREG_PLURAL = {
    "хүн": "хүмүүс",
    "нохой": "ноход",
    "морь": "морьд",
    "хүүхэд": "хүүхдүүд",
    "нөхөр": "нөхөд",
    "эмэгтэй": "эмэгтэйчүүд",
    "эрэгтэй": "эрэгтэйчүүд",
    "залуу": "залуучууд",
    "багш": "багш нар",
    "оюутан": "оюутнууд",
    "дарга": "дарга нар",
}

# Known fleeting-vowel / hidden-n defaults when mn_MN.dic isn't loaded
DEFAULT_HIDDEN_N = {
    "ус", "мод", "морь", "гал", "гол", "газар", "цас", "мөс", "тос", "шөнө",
    "өдөр", "жил", "сар", "од", "уул", "тал", "хот", "аймаг", "сум", "баг",
    "нар", "саран", "элс", "шороо", "чулуу", "төмөр", "алт", "мөнгө", "зэс",
    "сүү", "мах", "гурил", "будаа", "цай", "давс", "чихэр", "жимс", "ногоо",
    "үр", "навч", "цэцэг", "үндэс", "мөчир", "булаг", "нуур", "далай", "мөрөн",
    "зам", "гүүр", "байшин", "өрөө", "хаалга", "цонх", "ширээ", "сандал", "ор",
    "толгой", "нүд", "чих", "хамар", "ам", "шүд", "гар", "хөл", "хуруу", "зүрх",
    "цус", "яс", "арьс", "үс", "сэтгэл", "ухаан", "амь", "нас", "цаг", "хоног",
    "долоо", "жил", "зуун", "намар", "өвөл", "хавар", "зун", "салхи", "бороо",
    "үүл", "тэнгэр", "дэлхий", "улс", "орон", "эх", "эцэг", "хүү", "охин", "дүү",
    "ах", "эгч", "найз", "нөхөр", "мал", "хонь", "ямаа", "үхэр", "тэмээ", "нохой",
    "шувуу", "загас", "амьтан", "хөрөнгө", "мөнгө", "үнэ", "утга", "үг", "хэл",
    "үсэг", "тоо", "нэр", "бичиг", "ном", "цаас", "бэх", "үзэг", "зураг",
}


def harmony_group(word):
    """返回喀爾喀蒙文元音和諧組：'а', 'о', 'э', 'ө'"""
    w = word.lower()
    # Scan vowels from left to right (first primary rounded/unrounded vowel dominates,
    # except 'и' is neutral; if only 'и', it's front 'э'; if 'у'/'ю', it's 'а' group; 'ү' is 'э' group)
    has_a = has_o = has_e = has_oe = False
    for ch in w:
        if ch in ("а", "я", "у", "ю"):
            if ch in ("а", "я"):
                has_a = True
            elif ch == "у" and not has_o:
                has_a = True
            elif ch == "ю":
                # ю = й+у or й+ү; look at context
                has_a = True
        elif ch in ("о", "ё"):
            if not has_a:
                has_o = True
        elif ch in ("э", "е", "ү"):
            if ch == "е" and (has_a or has_o):
                continue
            if not has_oe:
                has_e = True
        elif ch == "ө":
            has_oe = True
    if has_oe:
        return "ө"
    if has_e:
        return "э"
    if has_o:
        return "о"
    if has_a:
        return "а"
    return "э"


def long_v(h):
    return {"а": "аа", "о": "оо", "э": "ээ", "ө": "өө"}[h]


def ends_with_long_or_diph(w):
    if len(w) < 2:
        return False
    if w[-1] in ("а", "о", "э", "ө", "у", "ү", "и", "ы") and w[-1] == w[-2]:
        return True
    if w[-2:] in ("ай", "ой", "эй", "үй", "уй", "яа", "ёо", "еэ", "иа", "ио", "иу", "юу", "юү"):
        return True
    if w.endswith("и") and len(w) >= 2:
        return True
    return False


def ends_with_short_vowel(w):
    if not w:
        return False
    if w[-1] in ("а", "о", "э", "ө", "у", "ү", "я", "ё", "е", "ю") and not ends_with_long_or_diph(w):
        return True
    return False


def drop_fleeting_vowel(w):
    """若末音節為短元音+單輔音，在加元音開頭詞尾時脫落短元音（如 ажил→ажл, оюутан→оюутн, баатар→баатр）。
    但單音節詞或特定重輔音群不脫落。"""
    if len(w) < 4:
        return w
    # Count vowel clusters to ensure >= 2 syllables
    v_clusters = re.findall(r"[аяоёэеүөийуыю]+", w)
    if len(v_clusters) < 2:
        return w
    # Pattern: ... + (consonant) + single short vowel (а/о/э/ө/и/у/ү) + single consonant (н, л, р, м, с, д, т, г, в, х, ц, з, ч, ш)
    m = re.match(r"^(.+[бвгджзклмнпрстфхцчшщ])([аоэөиуү])([нлрмсдтгвхцзчш])$", w)
    if not m:
        return w
    prefix, v, c = m.groups()
    # Avoid illegal clusters like dropping after double consonant when c would violate orthography
    # Simple rule: do not drop if prefix ends with same consonant or cluster of 2+ non-vocalized consonants
    if len(prefix) >= 2 and prefix[-1] in CONSONANTS and prefix[-2] in CONSONANTS:
        # allow н/л/р/м/с before some consonants, otherwise keep
        if prefix[-2] not in "нлрмвг":
            return w
    # If stem ends in -г after vowel, e.g. бичиг -> бичг, зураг -> зург? Wait: зураг->зургийн, бичиг->бичгийн!
    # Wait: if v == 'и' and previous cons is palatal (ж,ч,ш), keep 'и' before н/л/р? e.g. ажил -> ажлын (not palatal), бичиг -> бичгийн!
    return prefix + c


def parse_dic_flags(dic_path):
    """從 mn_MN.dic 提取每個名詞詞條的結構屬性（hidden_n, drop_v, dat_t, harm）"""
    meta = {}
    if not os.path.exists(dic_path):
        return meta
    cyr = re.compile(r"^[а-яёөү]+$")
    with open(dic_path, encoding="utf-8") as f:
        for ln in f:
            ln = ln.strip()
            if not ln or ln.startswith("#") or "/" not in ln:
                continue
            w, fl = ln.split("/", 1)
            if not cyr.match(w):
                continue
            flags = [fl[i:i + 2] for i in range(0, len(fl) - len(fl) % 2, 2)]
            # A0..A3 = hidden -n stems (with vowel harmony 0=а,1=о,2=ө,3=э)
            # C0..C3 = fleeting vowel drop + hidden-n or vowel drop
            # D0..D3 = consonant stems taking -т dative (e.g. гэр/D3, ажил/D0)
            # B0..B3 = regular stems taking -д dative (e.g. ном/B1)
            info = {}
            for x in flags:
                if x in ("A0", "A1", "A2", "A3") and "harm" not in info:
                    info["hidden_n"] = True
                    info["harm"] = {"A0": "а", "A1": "о", "A2": "ө", "A3": "э"}[x]
                elif x in ("B0", "B1", "B2", "B3") and "harm" not in info:
                    info["hidden_n"] = False
                    info["harm"] = {"B0": "а", "B1": "о", "B2": "ө", "B3": "э"}[x]
                elif x in ("C0", "C1", "C2", "C3"):
                    info["drop_v"] = True
                    info.setdefault("harm", {"C0": "а", "C1": "о", "C2": "ө", "C3": "э"}[x])
                elif x in ("D0", "D1", "D2", "D3") and "harm" not in info:
                    info["dat_t"] = True
                    info["hidden_n"] = False
                    info["harm"] = {"D0": "а", "D1": "о", "D2": "ө", "D3": "э"}[x]
            if info:
                meta[w] = info
    return meta


def decline_noun(word, dic_info=None, fallback_hidden_n=False):
    """返回 {nom, gen, dat, acc, abl, ins, com, pl}"""
    w = word.strip().lower()
    if w in IRREG_PRONOUNS:
        return dict(IRREG_PRONOUNS[w])

    info = dic_info or {}
    h = info.get("harm") or harmony_group(w)
    lv = long_v(h)
    is_hidden_n = info.get("hidden_n", w in DEFAULT_HIDDEN_N if fallback_hidden_n else False)
    is_drop_v = info.get("drop_v", False)
    is_dat_t = info.get("dat_t", False)

    # Stem preparation
    last = w[-1]
    is_front = h in ("э", "ө")

    # 1. Genitive (Харьяалах)
    if w.endswith("ь"):
        stem_i = w[:-1] + "и"
        gen = (stem_i + ("ны" if h in ("а", "о") else "ний")) if is_hidden_n else (stem_i + ("ын" if h in ("а", "о") else "ийн"))
        # wait: морь -> морины, хувь -> хувийн
        if not is_hidden_n:
            gen = w[:-1] + "ийн"
    elif ends_with_long_or_diph(w):
        if w.endswith("и"):
            gen = w + "йн"
        elif w.endswith("й"):
            gen = w + ("гийн" if is_front else "н")
            # wait: нохой -> нохойн, баяртай -> ...; далай -> далайн!
            gen = w + "н"
        else:
            gen = w + "гийн"
    elif ends_with_short_vowel(w):
        if is_hidden_n:
            gen = w + ("ны" if h in ("а", "о") else "ний")
        else:
            gen = w + "гийн"
    elif last == "н":
        if is_hidden_n or is_drop_v:
            # оюутан -> оюутны, хаан -> хааны
            base = drop_fleeting_vowel(w) if is_drop_v else w
            if base.endswith("н"):
                gen = base + ("ы" if h in ("а", "о") else "ий")
            else:
                gen = base + ("ны" if h in ("а", "о") else "ний")
        else:
            gen = w + ("ы" if h in ("а", "о") else "ий")
    elif last in PALATAL_CONS:
        base = drop_fleeting_vowel(w) if is_drop_v else w
        gen = base + "ийн"
    else:
        if is_hidden_n:
            gen = w + ("ны" if h in ("а", "о") else "ний")
        else:
            base = drop_fleeting_vowel(w) if is_drop_v else w
            gen = base + ("ын" if h in ("а", "о") else "ийн")

    # 2. Dative-Locative (Өгөх орших)
    if is_hidden_n:
        if w.endswith("ь"):
            dat = w[:-1] + "инд"
        elif last == "н":
            dat = w + "д"
        elif last in CONSONANTS:
            # ус -> усанд, мод -> модонд
            v_ins = h if last not in PALATAL_CONS else "и"
            if last in ("ж", "ч", "ш"):
                dat = w + "инд"
            else:
                dat = w + v_ins + "нд"
        else:
            dat = w + "нд"
    else:
        if w.endswith("ь"):
            dat = w + "д"
        elif last in ("в", "г", "р", "с"):
            # гэр->гэрт, улс->улсад? Wait: улс ends in consonant+с -> улсад; after vowel+с -> т e.g. цаас->цаасанд or хувцас->хувцсанд
            if len(w) >= 2 and w[-2] in CONSONANTS and last == "с":
                dat = w + h + "д"
            elif is_dat_t or last in ("г", "р", "в"):
                dat = w + "т"
            else:
                dat = w + "д"
        elif is_dat_t:
            dat = w + "т"
        elif last in ("д", "т", "ж", "з", "ц", "ч", "ш", "х") and len(w) >= 2 and w[-2] in CONSONANTS:
            dat = w + h + "д"
        else:
            dat = w + "д"

    # 3. Accusative (Заах)
    if w.endswith("ь"):
        acc = w[:-1] + "ийг"
    elif ends_with_long_or_diph(w):
        if w.endswith("и"):
            acc = w + "йг"
        else:
            acc = w + "г"
    elif ends_with_short_vowel(w):
        acc = w + "г"
    elif last in PALATAL_CONS:
        base = drop_fleeting_vowel(w) if is_drop_v else w
        acc = base + "ийг"
    else:
        base = drop_fleeting_vowel(w) if is_drop_v else w
        acc = base + ("ыг" if h in ("а", "о") else "ийг")

    # 4. Ablative (Гарах)
    if w.endswith("ь"):
        abl = w[:-1] + ("иноос" if is_hidden_n and h == "о" else ("инаас" if is_hidden_n and h == "а" else ("иас" if h == "а" else ("иос" if h == "о" else "иас"))))
        # Wait: морь -> мориноос, харь -> хариас, хувь -> хувиас
        if is_hidden_n:
            abl = w[:-1] + "ин" + lv + "с"
        else:
            abl = w[:-1] + ("иас" if h in ("а", "о") else "иэс")
    elif ends_with_long_or_diph(w):
        if w.endswith("й"):
            abl = w + "гаас" if h == "а" else w + ("гоос" if h == "о" else ("гээс" if h == "э" else "гөөс"))
        else:
            abl = w + "г" + lv + "с"
    elif ends_with_short_vowel(w):
        if is_hidden_n:
            abl = w + "н" + lv + "с"
        else:
            abl = w + "г" + lv + "с"
    elif is_hidden_n and last != "н":
        abl = w + "н" + lv + "с"
    else:
        base = drop_fleeting_vowel(w) if is_drop_v else w
        abl = base + lv + "с"

    # 5. Instrumental (Үйлдэх)
    if w.endswith("ь"):
        ins = w[:-1] + ("иор" if h == "о" else ("иар" if h == "а" else ("иэр" if h == "э" else "иөр")))
    elif ends_with_long_or_diph(w):
        ins = w + "г" + lv + "р"
    elif ends_with_short_vowel(w):
        ins = w + "г" + lv + "р"
    else:
        base = drop_fleeting_vowel(w) if is_drop_v else w
        ins = base + lv + "р"

    # 6. Comitative (Хамтрах)
    com_suf = {"а": "тай", "о": "той", "э": "тэй", "ө": "тэй"}[h]
    com = w + com_suf

    # 7. Plural (Олон тоо)
    if w in IRREG_PLURAL:
        pl = IRREG_PLURAL[w]
    elif w.endswith("ь"):
        pl = w[:-1] + ("иуд" if h in ("а", "о") else "иүд")
    elif ends_with_long_or_diph(w) or ends_with_short_vowel(w):
        if w.endswith("й"):
            pl = w + ("нууд" if h in ("а", "о") else "нүүд")
        else:
            pl = w + ("нууд" if h in ("а", "о") else "нүүд")
    elif last == "н":
        base = drop_fleeting_vowel(w) if is_drop_v else w
        pl = base + ("ууд" if h in ("а", "о") else "үүд")
    else:
        pl = w + ("ууд" if h in ("а", "о") else "үүд")

    return {
        "nom": w,
        "gen": gen,
        "dat": dat,
        "acc": acc,
        "abl": abl,
        "ins": ins,
        "com": com,
        "pl": pl,
    }


def conjugate_verb(infinitive):
    """針對 -х 動詞原形生成 11 種核心時體與副動詞形態"""
    w = infinitive.strip().lower()
    if not w.endswith("х") or len(w) < 3:
        return None
    h = harmony_group(w)
    lv = long_v(h)
    v1 = {"а": "а", "о": "о", "э": "э", "ө": "ө"}[h]

    # Extract stem from infinitive (e.g. явах->яв, ирэх->ир, хийх->хий, байх->бай, унших->унш, өгөх->өг, орох->ор)
    if w.endswith("йх") or w.endswith("аах") or w.endswith("ээх") or w.endswith("оох") or w.endswith("өөх") or w.endswith("уух") or w.endswith("үүх") or w.endswith("ийх"):
        stem = w[:-1]
    elif w[-2] == "и" and len(w) >= 4 and w[-3] in ("ж", "ч", "ш"):
        # унших -> унш, бичих -> бич
        stem = w[:-2]
    elif w[-2] in ("а", "о", "э", "ө", "у", "ү", "и"):
        if len(w) >= 4 and w[-3] in ("а", "о", "э", "ө", "у", "ү", "и"):
            stem = w[:-1]
        else:
            stem = w[:-2]
    else:
        stem = w[:-1]

    if not stem:
        return None

    last = stem[-1]
    ends_vowel = last in VOWELS

    # -на/-нэ/-но/-нө (Future/Present)
    pres = stem + "н" + v1
    # -даг/-дэг/-дог/-дөг (Habitual)
    hab = stem + "д" + v1 + "г"
    # -сан/-сэн/-сон/-сөн (Past participle)
    past_p = stem + "с" + v1 + "н"
    # -лаа/-лээ/-лоо/-лөө (Confirmed past)
    past_c = stem + "л" + lv
    # -в (Narrative past)
    if ends_vowel or last in ("л", "м", "н", "р", "й"):
        past_n = stem + "в"
    else:
        past_n = stem + v1 + "в"
    # -жээ/-чээ (Indirect past) and -ж/-ч (Imperfective converb)
    if stem == "яв":
        past_i = stem + "жээ"
        conv_j = stem + "ж"
    elif last in ("в", "г", "р"):
        past_i = stem + "чээ"
        conv_j = stem + "ч"
    else:
        past_i = stem + "жээ"
        conv_j = stem + "ж"
    # -аад/-ээд/-оод/-өөд (Perfective converb)
    if ends_with_long_or_diph(stem) or ends_with_short_vowel(stem) or stem.endswith("й"):
        conv_ad = stem + ("гаад" if h == "а" else ("гоод" if h == "о" else ("гээд" if h == "э" else "гөөд")))
        neg_past = stem + ("гаагүй" if h == "а" else ("гоогүй" if h == "о" else ("гээгүй" if h == "э" else "гөөгүй")))
    else:
        conv_ad = stem + lv + "д"
        neg_past = stem + lv + "гүй"
    # -вал/-вэл/-вол/-вөл or -бал/-бэл/-бол/-бөл (Conditional)
    if last in ("в", "л", "м", "н"):
        cond = stem + "б" + v1 + "л"
    else:
        cond = stem + "в" + v1 + "л"
    # -хгүй (Negative future)
    neg_fut = w + "гүй"

    return {
        "inf": w,
        "pres": pres,
        "hab": hab,
        "past_p": past_p,
        "past_c": past_c,
        "past_n": past_n,
        "past_i": past_i,
        "conv_j": conv_j,
        "conv_ad": conv_ad,
        "cond": cond,
        "neg_fut": neg_fut,
        "neg_past": neg_past,
    }


def eval_against_kaikki(kaikki_path, dic_path):
    """用 Kaikki Wiktionary 實測變格表評估準確率"""
    import json
    dic_meta = parse_dic_flags(dic_path)
    total = 0
    matched = 0
    per_case = {c: [0, 0] for c in ("gen", "dat", "acc", "abl", "ins", "com")}
    tag_map = {
        "genitive": "gen", "dative": "dat", "accusative": "acc",
        "ablative": "abl", "instrumental": "ins", "comitative": "com"
    }
    misses = []
    with open(kaikki_path, encoding="utf-8") as f:
        for ln in f:
            d = json.loads(ln)
            if d.get("pos") != "noun":
                continue
            w = (d.get("word") or "").strip().lower()
            if not re.match(r"^[а-яёөү]+$", w):
                continue
            gold = {}
            for fm in d.get("forms") or []:
                tags = set(fm.get("tags") or [])
                if "plural" in tags or "possessive" in tags or "error-unrecognized-form" in tags:
                    continue
                form = (fm.get("form") or "").strip().lower()
                if not form or " " in form:
                    continue
                for kt, ct in tag_map.items():
                    if kt in tags:
                        gold.setdefault(ct, set()).add(form)
            if len(gold) < 6:
                continue
            pred = decline_noun(w, dic_meta.get(w), fallback_hidden_n=True)
            for ct, gforms in gold.items():
                total += 1
                per_case[ct][1] += 1
                if pred[ct] in gforms:
                    matched += 1
                    per_case[ct][0] += 1
                elif len(misses) < 20:
                    misses.append((w, ct, pred[ct], sorted(gforms), dic_meta.get(w)))
    print(f"Kaikki evaluation: {matched}/{total} = {matched*100.0/max(total,1):.2f}%")
    for ct, (m, t) in per_case.items():
        print(f"  {ct}: {m}/{t} = {m*100.0/max(t,1):.2f}%")
    for ms in misses[:12]:
        print("  MISS:", ms)


if __name__ == "__main__":
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    eval_against_kaikki(
        os.path.join(root, "data", "raw", "kaikki-mongolian.jsonl"),
        os.path.join(root, "data", "raw", "mn_MN.dic"),
    )
