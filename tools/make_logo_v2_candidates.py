#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""make_logo_v2_candidates.py — 生成《漢蒙辭典》v2 Logo 候選方案對比圖

改進重點：
  1. 背景漸變與《漢南辭典》《漢維辭典》《漢法辭典》100% 統一：
     linearGradient x1="0" y1="0" x2="1" y2="1" (#000000 -> #3A6DA2)
  2. 替換掉偏現代無襯線（黑體風）的 Noto Sans Mongolian，改提供四組傳統／篆體方案：
     - A_evhmel_seal:  蒙文篆體（疊篆 Эвхмэл бичиг）ᠮᠣᠩᠭᠣᠯ（純原始向量路徑）
     - B_qagan_baiti:  傳統白體 MongolQagan-Regular.ttf ᠮᠣᠩᠭᠣᠯ
     - C_monbaiti:     經典白體 Windows Mongolian Baiti (monbaiti.ttf) ᠮᠣᠩᠭᠣᠯ
     - D_sudar:        傳統木刻經典體 MongolSudar.ttf ᠮᠣᠩᠭᠣᠯ
  3. 對比預覽圖改以獨立渲染 PNG 拼接於中性淺色畫布（無 SVG ID 衝突、無純黑底吞併左上角），
     頂部並排展示 漢南 / 漢維 / 漢法 原版圓徽標以供直接比對漸變色感。
"""
import io
import os
import re
import shutil
import subprocess
import tempfile
import xml.etree.ElementTree as ET

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE_DESIGN = os.path.normpath(os.path.join(ROOT, "..", "..", "03_设计资产", "logo"))
OUT_DIR = os.path.join(BASE_DESIGN, "v2_candidates")
REF_DIR = os.path.join(OUT_DIR, "ref")
FONTS_DIR = os.path.normpath(os.path.join(ROOT, "..", "..", "04_字体"))

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
if not os.path.exists(CHROME):
    for cand in [
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    ]:
        if os.path.exists(cand):
            CHROME = cand
            break

HANVIET_REF = r"D:\项目上下文归档\2026-11-7 汉南辞典\03_设计资产\logo\logo_v15_512.png"
HANFR_REF = r"D:\项目上下文归档\2026-11-18汉法辞典\01_源码\hanfr-app\app\assets\logo-512.png"
HANUY_SVG = os.path.join(REF_DIR, "hanuyghur-logo.svg")
FOLDED_SVG = os.path.join(REF_DIR, "Mongol_Uls_Folded_Script.svg")


def chrome_screenshot(html_str, out_png, width, height, transparent=False):
    with tempfile.TemporaryDirectory() as td:
        hp = os.path.join(td, "page.html")
        with io.open(hp, "w", encoding="utf-8") as f:
            f.write(html_str)
        cmd = [
            CHROME,
            "--headless=new",
            "--disable-gpu",
            "--hide-scrollbars",
            f"--window-size={width},{height}",
            "--screenshot=" + out_png,
        ]
        if transparent:
            cmd.append("--default-background-color=00000000")
        cmd.append("file:///" + hp.replace("\\", "/"))
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def render_svg_png(svg_text, out_png, size):
    html = (
        "<!DOCTYPE html><html><head><meta charset='utf-8'>"
        f"<style>html,body{{margin:0;padding:0;background:transparent;overflow:hidden}}"
        f"svg{{display:block;width:{size}px;height:{size}px}}</style></head>"
        f"<body>{svg_text}</body></html>"
    )
    chrome_screenshot(html, out_png, size, size, transparent=True)


def build_unified_svg(inner_markup, grad_id, clip_id, title_text, is_circle):
    if is_circle:
        return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <title>{title_text}</title>
  <defs>
    <clipPath id="{clip_id}"><circle cx="512" cy="512" r="512"/></clipPath>
    <linearGradient id="{grad_id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#000000"/>
      <stop offset="1" stop-color="#3A6DA2"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#{clip_id})">
    <rect x="0" y="0" width="1024" height="1024" fill="url(#{grad_id})"/>
    {inner_markup}
  </g>
</svg>
"""
    else:
        return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <title>{title_text}</title>
  <defs>
    <linearGradient id="{grad_id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#000000"/>
      <stop offset="1" stop-color="#3A6DA2"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="1024" height="1024" rx="199.7" fill="url(#{grad_id})"/>
  {inner_markup}
</svg>
"""


def build_candidate_a_seal():
    """Candidate A: 蒙文篆體（疊篆 Эвхмэл бичиг）ᠮᠣᠩᠭᠣᠯ，直接保留原始純淨 SVG 路徑"""
    tree = ET.parse(FOLDED_SVG)
    root = tree.getroot()
    ns = {"svg": "http://www.w3.org/2000/svg"}
    g = root.find("svg:g", ns)
    if g is None:
        g = root.find("g")
    transform_attr = g.attrib.get("transform", "")
    paths = [el for el in list(g) if el.tag.endswith("path")]
    if len(paths) < 3:
        raise RuntimeError(f"Expected >=3 paths in Mongol_Uls_Folded_Script.svg, got {len(paths)}")

    # First 3 paths are ᠮᠣᠩᠭᠣᠯ (main folded body + 2 dots of ᠭ). Path 4 is ᠤᠯᠤᠰ (omit).
    kept_paths = paths[:3]
    path_tags = "".join(f'<path d="{p.attrib["d"]}" fill="#000000"/>' for p in kept_paths)

    # Measure tight rendered bbox in original viewBox (0 0 250 850) by rendering at 1000x3400 (scale=4)
    probe_w, probe_h = 1000, 3400
    probe_svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 850" width="{probe_w}" height="{probe_h}">'
        f'<rect x="0" y="0" width="250" height="850" fill="#ffffff"/>'
        f'<g transform="{transform_attr}">{path_tags}</g></svg>'
    )
    probe_png = os.path.join(OUT_DIR, "_raw_A_evhmel_probe.png")
    html = (
        "<!DOCTYPE html><html><head><meta charset='utf-8'>"
        f"<style>html,body{{margin:0;padding:0;background:#fff;overflow:hidden}}"
        f"svg{{display:block;width:{probe_w}px;height:{probe_h}px}}</style></head>"
        f"<body>{probe_svg}</body></html>"
    )
    chrome_screenshot(html, probe_png, probe_w, probe_h, transparent=False)

    arr = np.array(Image.open(probe_png).convert("L"))
    ys, xs = np.where(arr < 200)
    # Convert pixel coords back to SVG viewBox (0..250, 0..850)
    min_x = float(xs.min()) / 4.0
    max_x = float(xs.max() + 1) / 4.0
    min_y = float(ys.min()) / 4.0
    max_y = float(ys.max() + 1) / 4.0
    bw = max_x - min_x
    bh = max_y - min_y
    print(f"[A_evhmel_seal] original viewBox tight bbox: x=[{min_x:.2f},{max_x:.2f}] y=[{min_y:.2f},{max_y:.2f}] ({bw:.2f}x{bh:.2f})")

    white_paths = "".join(f'<path d="{p.attrib["d"]}" fill="#ffffff"/>' for p in kept_paths)

    results = {}
    for variant, target_h, grad_id, clip_id, is_circle in [
        ("circle", 650.0, "bg-a-circle", "rc-a-circle", True),
        ("app", 700.0, "bg-a-app", "rc-a-app", False),
    ]:
        sc = target_h / bh
        # Center tight bbox inside 1024x1024
        tx = 512.0 - (min_x + bw / 2.0) * sc
        ty = 512.0 - (min_y + bh / 2.0) * sc
        inner = (
            f'<g transform="translate({tx:.2f},{ty:.2f}) scale({sc:.6f})">'
            f'<g transform="{transform_attr}">{white_paths}</g>'
            f'</g>'
        )
        svg_text = build_unified_svg(inner, grad_id, clip_id, "漢蒙辭典 - 蒙文篆體", is_circle)
        svg_out = os.path.join(OUT_DIR, f"A_evhmel_seal_{variant}.svg")
        png_out = os.path.join(OUT_DIR, f"A_evhmel_seal_{variant}.png")
        with io.open(svg_out, "w", encoding="utf-8") as f:
            f.write(svg_text)
        render_svg_png(svg_text, png_out, 1024)
        results[variant] = (svg_out, png_out)
    return results


def render_font_hi_res(font_path, tag):
    """在 2048x2048 畫布渲染高解析度黑字白底傳統豎排蒙文 ᠮᠣᠩᠭᠣᠯ（不加粗描邊以免糊掉白體筆鋒）"""
    font_uri = "file:///" + font_path.replace("\\", "/")
    out_raw = os.path.join(OUT_DIR, f"_raw_{tag}.png")
    html = f"""<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
@font-face {{ font-family: 'MnTest'; src: url('{font_uri}'); }}
html, body {{
  margin: 0; padding: 0; width: 2048px; height: 2048px;
  background: #ffffff;
  display: flex; align-items: center; justify-content: center;
  overflow: hidden;
}}
.mn {{
  font-family: 'MnTest';
  writing-mode: vertical-lr;
  text-orientation: sideways;
  color: #000000;
  font-size: 480px;
  line-height: 1.0;
  font-weight: normal;
  font-feature-settings: "kern" 1, "liga" 1, "calt" 1;
}}
</style></head>
<body><div class="mn">ᠮᠣᠩᠭᠣᠯ</div></body></html>"""
    chrome_screenshot(html, out_raw, 2048, 2048, transparent=False)
    return out_raw


def vectorize_glyph_tight(png_path, tag):
    """精細矢量化，保留白體/木刻體原有粗細對比與襯線筆鋒"""
    img = np.array(Image.open(png_path).convert("L"))
    _, bw = cv2.threshold(img, 140, 255, cv2.THRESH_BINARY_INV)
    contours, _ = cv2.findContours(bw, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_TC89_KCOS)

    xs, ys, polys = [], [], []
    for cnt in contours:
        if len(cnt) < 3 or cv2.contourArea(cnt) < 8:
            continue
        approx = cv2.approxPolyDP(cnt, 0.45, True)
        pts = [(int(p[0][0]), int(p[0][1])) for p in approx]
        if len(pts) < 3:
            continue
        polys.append(pts)
        for x, y in pts:
            xs.append(x)
            ys.append(y)

    if not xs:
        raise RuntimeError(f"No contours extracted for {tag}")

    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)
    gw = max_x - min_x
    gh = max_y - min_y
    if min_y <= 5 or max_y >= 2042:
        print(f"WARNING [{tag}]: glyph close to vertical edge y=[{min_y},{max_y}]")

    d = "".join("M" + "L".join(f"{x - min_x},{y - min_y}" for x, y in pts) + "Z" for pts in polys)
    print(f"[{tag}] bbox={gw}x{gh}, polys={len(polys)}, path_len={len(d)}")
    return d, gw, gh


def build_font_candidate(tag, font_path, title_text, grad_prefix):
    raw_png = render_font_hi_res(font_path, tag)
    path_d, gw, gh = vectorize_glyph_tight(raw_png, tag)
    results = {}
    for variant, target_h, is_circle in [
        ("circle", 700.0, True),
        ("app", 740.0, False),
    ]:
        sc = target_h / gh
        rw = gw * sc
        rh = gh * sc
        tx = (1024.0 - rw) / 2.0
        ty = (1024.0 - rh) / 2.0
        inner = (
            f'<g transform="translate({tx:.2f},{ty:.2f}) scale({sc:.6f})">'
            f'<path d="{path_d}" fill="#ffffff" fill-rule="evenodd"/>'
            f'</g>'
        )
        svg_text = build_unified_svg(
            inner,
            f"bg-{grad_prefix}-{variant}",
            f"rc-{grad_prefix}-{variant}",
            title_text,
            is_circle,
        )
        svg_out = os.path.join(OUT_DIR, f"{tag}_{variant}.svg")
        png_out = os.path.join(OUT_DIR, f"{tag}_{variant}.png")
        with io.open(svg_out, "w", encoding="utf-8") as f:
            f.write(svg_text)
        render_svg_png(svg_text, png_out, 1024)
        results[variant] = (svg_out, png_out)
    return results


def build_compare_sheet(hanuy_png, cand_map, out_png):
    def uri(p):
        return "file:///" + p.replace("\\", "/")

    cards = [
        ("A_evhmel_seal", "方案 A：蒙文篆體（疊篆 Эвхмэл）", "純直線疊篆幾何結構，筆畫飽滿、32px 小圖標極清晰"),
        ("B_qagan_baiti", "方案 B：傳統白體（Mongol Qagan）", "Open Typography 白體，豎排傳統連寫、襯線優雅"),
        ("C_monbaiti", "方案 C：經典白體（Mongolian Baiti）", "傳統白體字形，無破壞性加粗、保留原始筆鋒"),
        ("D_sudar", "方案 D：傳統木刻經典體（Mongol Sudar）", "古籍木刻雕版書法風格，筆畫起收富韻律感"),
    ]

    cards_html = []
    for key, label, desc in cards:
        c_png = uri(cand_map[key]["circle"][1])
        a_png = uri(cand_map[key]["app"][1])
        cards_html.append(f"""
        <div class="cand-card">
          <div class="cand-title">{label}</div>
          <div class="cand-sub">{desc}</div>
          <div class="cand-row">
            <div class="col">
              <div class="lbl">Web / README 圓形版</div>
              <div class="sizes">
                <img class="c220" src="{c_png}">
                <img class="c56" src="{c_png}">
                <img class="c28" src="{c_png}">
              </div>
            </div>
            <div class="divider"></div>
            <div class="col">
              <div class="lbl">Windows / Android App 版</div>
              <div class="sizes">
                <img class="a150" src="{a_png}">
                <img class="a56" src="{a_png}">
              </div>
            </div>
          </div>
        </div>""")

    html = f"""<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
* {{ box-sizing: border-box; }}
body {{
  margin: 0; padding: 28px; width: 1400px;
  font-family: "Microsoft YaHei UI", "PingFang SC", system-ui, sans-serif;
  background: #eff3f8; color: #1a222c;
}}
.header {{ text-align: center; margin-bottom: 18px; }}
.header h1 {{ margin: 0 0 6px; font-size: 22px; font-weight: 700; }}
.header p {{ margin: 0; font-size: 13px; color: #4a5568; }}
.ref-strip {{
  background: #ffffff; border-radius: 16px; padding: 14px 24px;
  box-shadow: 0 2px 10px rgba(0,0,0,.06); margin-bottom: 20px;
  display: flex; align-items: center; justify-content: space-between;
}}
.ref-info {{ max-width: 440px; }}
.ref-info .t {{ font-size: 15px; font-weight: 700; margin-bottom: 4px; }}
.ref-info .s {{ font-size: 12.5px; color: #526071; line-height: 1.5; }}
.ref-items {{ display: flex; align-items: center; gap: 36px; }}
.ref-item {{ display: flex; align-items: center; gap: 12px; }}
.ref-item img {{ width: 92px; height: 92px; display: block; }}
.ref-item span {{ font-size: 13.5px; font-weight: 600; color: #2d3748; }}
.grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }}
.cand-card {{
  background: #ffffff; border-radius: 18px; padding: 18px 20px;
  box-shadow: 0 3px 14px rgba(0,0,0,.07);
}}
.cand-title {{ font-size: 16px; font-weight: 700; color: #111827; }}
.cand-sub {{ font-size: 12.5px; color: #526071; margin: 3px 0 14px; }}
.cand-row {{ display: flex; align-items: center; justify-content: space-between; gap: 12px; }}
.col {{ flex: 1; text-align: center; }}
.lbl {{ font-size: 11.5px; color: #64748b; margin-bottom: 10px; }}
.sizes {{ display: flex; align-items: center; justify-content: center; gap: 14px; }}
.divider {{ width: 1px; height: 150px; background: #e2e8f0; }}
.c220 {{ width: 190px; height: 190px; display: block; }}
.c56 {{ width: 52px; height: 52px; display: block; }}
.c28 {{ width: 28px; height: 28px; display: block; }}
.a150 {{ width: 150px; height: 150px; display: block; }}
.a56 {{ width: 52px; height: 52px; display: block; }}
</style></head>
<body>
  <div class="header">
    <h1>《漢蒙辭典》Logo v2 候選方案對比（統一漸變 #000000 → #3A6DA2）</h1>
    <p>中間統一為純白豎排傳統蒙文 ᠮᠣᠩᠭᠣᠯ · 頂部並列前三部辭典原版以便直接檢驗漸變色調一致性</p>
  </div>
  <div class="ref-strip">
    <div class="ref-info">
      <div class="t">系列原版漸變基準（#000000 左上 → #3A6DA2 右下）</div>
      <div class="s">與下方案 A–D 採用完全同一 SVG 線性漸變參數（x1=0, y1=0 → x2=1, y2=1），左上角、中段與右下藍調像素級一致。</div>
    </div>
    <div class="ref-items">
      <div class="ref-item"><img src="{uri(HANVIET_REF)}"><span>漢南辭典（原版）</span></div>
      <div class="ref-item"><img src="{uri(hanuy_png)}"><span>漢維辭典（原版）</span></div>
      <div class="ref-item"><img src="{uri(HANFR_REF)}"><span>漢法辭典（原版）</span></div>
    </div>
  </div>
  <div class="grid">{"".join(cards_html)}</div>
</body></html>"""

    chrome_screenshot(html, out_png, 1400, 960, transparent=False)


def verify_gradients(cand_map):
    pts = [(0.18, 0.18), (0.25, 0.25), (0.75, 0.75), (0.82, 0.82)]
    refs = {"hanviet_ref": HANVIET_REF, "hanfr_ref": HANFR_REF}
    for k, d in cand_map.items():
        refs[f"{k}_circle"] = d["circle"][1]
        refs[f"{k}_app"] = d["app"][1]
    print("\n=== Gradient Pixel Verification ===")
    for name, path in refs.items():
        im = Image.open(path).convert("RGBA")
        w, h = im.size
        vals = []
        for fx, fy in pts:
            r, g, b, _ = im.getpixel((int(w * fx), int(h * fy)))
            vals.append(f"({fx:.2f},{fy:.2f})=#{r:02x}{g:02x}{b:02x}")
        print(f"  {name:22s} " + " ".join(vals))


def main():
    os.makedirs(OUT_DIR, exist_ok=True)

    # Render hanuyghur reference SVG to PNG
    hanuy_png = os.path.join(REF_DIR, "hanuyghur-512.png")
    with io.open(HANUY_SVG, encoding="utf-8") as f:
        render_svg_png(f.read(), hanuy_png, 512)

    cand_map = {}
    cand_map["A_evhmel_seal"] = build_candidate_a_seal()
    cand_map["B_qagan_baiti"] = build_font_candidate(
        "B_qagan_baiti",
        os.path.join(FONTS_DIR, "MongolQagan-Regular.ttf"),
        "漢蒙辭典 - 傳統白體 Qagan",
        "b",
    )
    cand_map["C_monbaiti"] = build_font_candidate(
        "C_monbaiti",
        r"C:\Windows\Fonts\monbaiti.ttf",
        "漢蒙辭典 - 經典白體 Mongolian Baiti",
        "c",
    )
    cand_map["D_sudar"] = build_font_candidate(
        "D_sudar",
        os.path.join(FONTS_DIR, "MongolSudar.ttf"),
        "漢蒙辭典 - 傳統木刻經典體 Sudar",
        "d",
    )

    compare_png = os.path.join(OUT_DIR, "hanmn_logo_v2_compare.png")
    build_compare_sheet(hanuy_png, cand_map, compare_png)
    verify_gradients(cand_map)
    print("\nGenerated v2 comparison sheet:", compare_png)


if __name__ == "__main__":
    main()
