#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""make_hanmn_logo.py — 生成《漢蒙辭典》正式版純向量豎排蒙文篆體 ᠮᠣᠩᠭᠣᠯ Logo

規格（對齊《漢南辭典》《漢維辭典》《漢法辭典》）：
  - 左上→右下線性漸變：#000000 → #3A6DA2（x1="0" y1="0" x2="1" y2="1"）
  - 中間：純白色 #FFFFFF 豎排傳統蒙文篆體（疊篆 Эвхмэл бичиг）ᠮᠣᠩᠭᠣᠯ
  - 直接保留 Wikimedia Commons File:Mongol_Uls_Folded_Script.svg (CC BY 4.0)
    前 3 個 <path>（即「ᠮᠣᠩᠭᠣᠯ」本詞含左側兩點，不含第 4 個 <path>「ᠤᠯᠤᠰ」）
  - 紋章高度收斂至與前三個辭典相近比例（圓形 target_h=560、圓角方形 target_h=610）
"""
import io
import os
import shutil
import subprocess
import tempfile
import xml.etree.ElementTree as ET

import numpy as np
from PIL import Image

try:
    sys_stdout = __import__("sys").stdout
    sys_stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DESIGN = os.path.normpath(os.path.join(ROOT, "..", "..", "03_设计资产", "logo"))
REF_DIR = os.path.join(DESIGN, "v2_candidates", "ref")
FOLDED_SVG = os.path.join(REF_DIR, "Mongol_Uls_Folded_Script.svg")

HANVIET_REF = r"D:\项目上下文归档\2026-11-7 汉南辞典\03_设计资产\logo\logo_v15_512.png"
HANFR_REF = r"D:\项目上下文归档\2026-11-18汉法辞典\01_源码\hanfr-app\app\assets\logo-512.png"
HANUY_PNG = os.path.join(REF_DIR, "hanuyghur-512.png")
HANUY_SVG = os.path.join(REF_DIR, "hanuyghur-logo.svg")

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


def extract_seal_paths():
    """提取 Mongol_Uls_Folded_Script.svg 中 ᠮᠣᠩᠭᠣᠯ（前 3 條 path）並精確量測緊緻包圍盒"""
    if not os.path.exists(FOLDED_SVG):
        raise FileNotFoundError(f"Missing {FOLDED_SVG}")
    tree = ET.parse(FOLDED_SVG)
    root = tree.getroot()
    ns = {"svg": "http://www.w3.org/2000/svg"}
    g = root.find("svg:g", ns)
    if g is None:
        g = root.find("g")
    transform_attr = g.attrib.get("transform", "")
    paths = [el for el in list(g) if el.tag.endswith("path")]
    if len(paths) < 3:
        raise RuntimeError(f"Expected >=3 paths in {FOLDED_SVG}, got {len(paths)}")

    kept_paths = paths[:3]
    black_paths = "".join(f'<path d="{p.attrib["d"]}" fill="#000000"/>' for p in kept_paths)
    white_paths = "".join(f'<path d="{p.attrib["d"]}" fill="#ffffff"/>' for p in kept_paths)

    probe_w, probe_h = 1000, 3400
    probe_svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 850" width="{probe_w}" height="{probe_h}">'
        f'<rect x="0" y="0" width="250" height="850" fill="#ffffff"/>'
        f'<g transform="{transform_attr}">{black_paths}</g></svg>'
    )
    with tempfile.TemporaryDirectory() as td:
        probe_png = os.path.join(td, "probe.png")
        html = (
            "<!DOCTYPE html><html><head><meta charset='utf-8'>"
            f"<style>html,body{{margin:0;padding:0;background:#fff;overflow:hidden}}"
            f"svg{{display:block;width:{probe_w}px;height:{probe_h}px}}</style></head>"
            f"<body>{probe_svg}</body></html>"
        )
        chrome_screenshot(html, probe_png, probe_w, probe_h, transparent=False)
        arr = np.array(Image.open(probe_png).convert("L"))
    ys, xs = np.where(arr < 200)
    min_x = float(xs.min()) / 4.0
    max_x = float(xs.max() + 1) / 4.0
    min_y = float(ys.min()) / 4.0
    max_y = float(ys.max() + 1) / 4.0
    return transform_attr, white_paths, min_x, min_y, max_x - min_x, max_y - min_y


def build_svg(transform_attr, white_paths, min_x, min_y, bw, bh, is_circle=False):
    target_h = 560.0 if is_circle else 610.0
    sc = target_h / bh
    tx = 512.0 - (min_x + bw / 2.0) * sc
    ty = 512.0 - (min_y + bh / 2.0) * sc
    grad_id = "bg-hanmn-circle" if is_circle else "bg-hanmn-app"

    inner = (
        f'<g transform="translate({tx:.2f},{ty:.2f}) scale({sc:.6f})">'
        f'<g transform="{transform_attr}">{white_paths}</g>'
        f"</g>"
    )
    if is_circle:
        return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <title>漢蒙辭典 Han-Mongolian Dictionary</title>
  <defs>
    <clipPath id="rc-hanmn"><circle cx="512" cy="512" r="512"/></clipPath>
    <linearGradient id="{grad_id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#000000"/>
      <stop offset="1" stop-color="#3A6DA2"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#rc-hanmn)">
    <rect x="0" y="0" width="1024" height="1024" fill="url(#{grad_id})"/>
    {inner}
  </g>
</svg>
"""
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <title>漢蒙辭典 Han-Mongolian Dictionary</title>
  <defs>
    <linearGradient id="{grad_id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#000000"/>
      <stop offset="1" stop-color="#3A6DA2"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="1024" height="1024" rx="199.7" fill="url(#{grad_id})"/>
  {inner}
</svg>
"""


def make_preview(circle_png, app_png, out_preview):
    if not os.path.exists(HANUY_PNG) and os.path.exists(HANUY_SVG):
        with io.open(HANUY_SVG, encoding="utf-8") as f:
            render_svg_png(f.read(), HANUY_PNG, 512)

    def uri(p):
        return "file:///" + p.replace("\\", "/")

    html = f"""<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
* {{ box-sizing: border-box; }}
body {{
  margin: 0; padding: 28px; width: 1200px;
  font-family: "Microsoft YaHei UI", "PingFang SC", system-ui, sans-serif;
  background: #eff3f8; color: #1a222c;
}}
.header {{ text-align: center; margin-bottom: 18px; }}
.header h1 {{ margin: 0 0 6px; font-size: 21px; font-weight: 700; }}
.header p {{ margin: 0; font-size: 13px; color: #4a5568; }}
.card {{
  background: #ffffff; border-radius: 18px; padding: 20px 26px;
  box-shadow: 0 3px 14px rgba(0,0,0,.07); margin-bottom: 18px;
}}
.strip {{ display: flex; align-items: center; justify-content: space-around; gap: 20px; }}
.item {{ text-align: center; }}
.item img.ref {{ width: 150px; height: 150px; display: block; margin: 0 auto 10px; }}
.item .lbl {{ font-size: 14px; font-weight: 600; color: #1f2937; }}
.item.hl .lbl {{ color: #1d4ed8; }}
.grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }}
.subcard {{
  background: #ffffff; border-radius: 18px; padding: 20px 24px; text-align: center;
  box-shadow: 0 3px 14px rgba(0,0,0,.07);
}}
.row {{ display: flex; align-items: center; justify-content: center; gap: 24px; margin: 12px 0; }}
.s1 {{ width: 220px; height: 220px; display: block; }}
.s2 {{ width: 64px; height: 64px; display: block; }}
.s3 {{ width: 32px; height: 32px; display: block; }}
.cap {{ font-size: 13.5px; color: #475569; font-weight: 600; margin-top: 8px; }}
</style></head>
<body>
  <div class="header">
    <h1>《漢蒙辭典》定案 Logo（方案 A · 蒙文疊篆 ᠮᠣᠩᠭᠣᠯ，尺寸對齊系列辭典）</h1>
    <p>圓形底目標篆文高度 560px · 圓角方形 App 版 610px · 漸變與前作完全統一 (#000000 → #3A6DA2)</p>
  </div>
  <div class="card">
    <div class="strip">
      <div class="item"><img class="ref" src="{uri(HANVIET_REF)}"><div class="lbl">漢南辭典</div></div>
      <div class="item"><img class="ref" src="{uri(HANUY_PNG)}"><div class="lbl">漢維辭典</div></div>
      <div class="item"><img class="ref" src="{uri(HANFR_REF)}"><div class="lbl">漢法辭典</div></div>
      <div class="item hl"><img class="ref" src="{uri(circle_png)}"><div class="lbl">漢蒙辭典（定案）</div></div>
    </div>
  </div>
  <div class="grid">
    <div class="subcard">
      <div class="row">
        <img class="s1" src="{uri(circle_png)}">
        <img class="s2" src="{uri(circle_png)}">
        <img class="s3" src="{uri(circle_png)}">
      </div>
      <div class="cap">Web / README 圓形版（220 / 64 / 32 px）</div>
    </div>
    <div class="subcard">
      <div class="row">
        <img class="s1" src="{uri(app_png)}">
        <img class="s2" src="{uri(app_png)}">
        <img class="s3" src="{uri(app_png)}">
      </div>
      <div class="cap">Windows / Android App 圓角方形版（220 / 64 / 32 px）</div>
    </div>
  </div>
</body></html>"""
    chrome_screenshot(html, out_preview, 1200, 660, transparent=False)


def main():
    os.makedirs(DESIGN, exist_ok=True)
    transform_attr, white_paths, min_x, min_y, bw, bh = extract_seal_paths()
    print(f"Extracted ᠮᠣᠩᠭᠣᠯ folded seal bbox: ({min_x:.2f},{min_y:.2f}) {bw:.2f}x{bh:.2f}")

    circle_svg = build_svg(transform_attr, white_paths, min_x, min_y, bw, bh, is_circle=True)
    app_svg = build_svg(transform_attr, white_paths, min_x, min_y, bw, bh, is_circle=False)

    with io.open(os.path.join(DESIGN, "hanmn-circle.svg"), "w", encoding="utf-8") as f:
        f.write(circle_svg)
    with io.open(os.path.join(DESIGN, "hanmn-app.svg"), "w", encoding="utf-8") as f:
        f.write(app_svg)

    circle_png = os.path.join(DESIGN, "hanmn-circle-1024.png")
    app_png = os.path.join(DESIGN, "hanmn-app-1024.png")
    prev_png = os.path.join(DESIGN, "logo_preview.png")

    render_svg_png(circle_svg, circle_png, 1024)
    render_svg_png(app_svg, app_png, 1024)
    make_preview(circle_png, app_png, prev_png)
    print("Generated finalized Logo SVGs, 1024px PNGs, and comparison preview:", prev_png)


if __name__ == "__main__":
    main()
