#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""build_logo.py — 從 03_设计资产/logo/hanmn-*.svg 生成全端 Logo 與應用圖標"""
import io
import os
import shutil
import subprocess
import sys
import tempfile

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DESIGN_DIR = os.path.normpath(os.path.join(ROOT, "..", "..", "03_设计资产", "logo"))
APP = os.path.join(ROOT, "app")
ASSETS = os.path.join(APP, "assets")
DOCS = os.path.join(ROOT, "docs")
BUILD = os.path.join(ROOT, "build")
ELECTRON = os.path.join(ROOT, "electron")
ANDROID_RES = os.path.join(ROOT, "android", "app", "src", "main", "res")


def find_chrome():
    for c in [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    ]:
        if os.path.exists(c):
            return c
    return None


def render_png(chrome, svg_text, out_png, size):
    os.makedirs(os.path.dirname(out_png), exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        hp = os.path.join(td, "icon.html")
        with io.open(hp, "w", encoding="utf-8") as f:
            f.write(
                f"<!DOCTYPE html><html><head><meta charset='utf-8'>"
                f"<style>html,body{{margin:0;padding:0;background:transparent;overflow:hidden}}"
                f"svg{{display:block;width:{size}px;height:{size}px}}</style></head>"
                f"<body>{svg_text}</body></html>"
            )
        subprocess.run([
            chrome, "--headless=new", "--disable-gpu", "--hide-scrollbars",
            "--default-background-color=00000000",
            f"--window-size={size},{size}",
            "--screenshot=" + out_png,
            "file:///" + hp.replace("\\", "/"),
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def make_ico(png_paths, out_ico):
    from PIL import Image
    imgs = [Image.open(p).convert("RGBA") for p in png_paths]
    os.makedirs(os.path.dirname(out_ico), exist_ok=True)
    imgs[0].save(out_ico, format="ICO", sizes=[(im.width, im.height) for im in imgs])


def main():
    chrome = find_chrome()
    if not chrome:
        raise RuntimeError("Chrome/Edge not found")

    circle_svg = io.open(os.path.join(DESIGN_DIR, "hanmn-circle.svg"), encoding="utf-8").read()
    app_svg = io.open(os.path.join(DESIGN_DIR, "hanmn-app.svg"), encoding="utf-8").read()

    for d in (ASSETS, DOCS, BUILD, ELECTRON):
        os.makedirs(d, exist_ok=True)

    with io.open(os.path.join(ASSETS, "logo.svg"), "w", encoding="utf-8") as f:
        f.write(circle_svg)

    circle_pngs = []
    for sz in (512, 256, 192, 128, 64, 48, 32):
        p = os.path.join(ASSETS, f"logo-{sz}.png")
        render_png(chrome, circle_svg, p, sz)
        if sz in (256, 128, 64, 48, 32):
            circle_pngs.append(p)

    render_png(chrome, circle_svg, os.path.join(DOCS, "logo.png"), 512)

    app_pngs = []
    for sz in (512, 256, 128, 64, 48, 32):
        p = os.path.join(DESIGN_DIR, f"app-{sz}.png")
        render_png(chrome, app_svg, p, sz)
        if sz in (256, 128, 64, 48, 32):
            app_pngs.append(p)

    shutil.copy2(os.path.join(DESIGN_DIR, "app-512.png"), os.path.join(ELECTRON, "icon.png"))
    make_ico(circle_pngs, os.path.join(APP, "favicon.ico"))
    make_ico(app_pngs, os.path.join(BUILD, "icon.ico"))

    # Android mipmap launcher icons
    from PIL import Image
    app_512 = Image.open(os.path.join(DESIGN_DIR, "app-512.png")).convert("RGBA")
    round_512 = Image.open(os.path.join(ASSETS, "logo-512.png")).convert("RGBA")
    densities = {"mipmap-mdpi": 48, "mipmap-hdpi": 72, "mipmap-xhdpi": 96, "mipmap-xxhdpi": 144, "mipmap-xxxhdpi": 192}
    for folder, sz in densities.items():
        d = os.path.join(ANDROID_RES, folder)
        os.makedirs(d, exist_ok=True)
        app_512.resize((sz, sz), Image.LANCZOS).save(os.path.join(d, "ic_launcher.png"))
        round_512.resize((sz, sz), Image.LANCZOS).save(os.path.join(d, "ic_launcher_round.png"))

    print("All platform icons updated from hanmn-circle.svg & hanmn-app.svg.")


if __name__ == "__main__":
    main()
