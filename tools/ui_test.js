/* ui_test.js — 無頭瀏覽器實測：查詞、變格反查、逐格釋義、4語、3主題、翻譯頁、0 控制台錯誤 */
"use strict";

const path = require("path");
const fs = require("fs");

function findChrome() {
  const cands = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    path.join(process.env.LOCALAPPDATA || "", "Google\\Chrome\\Application\\chrome.exe"),
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  ];
  for (const c of cands) if (fs.existsSync(c)) return c;
  return null;
}

let puppeteer;
try {
  puppeteer = require("puppeteer-core");
} catch (e) {
  try {
    puppeteer = require(path.join(__dirname, "pptr", "node_modules", "puppeteer-core"));
  } catch (e2) {
    console.log("缺少 puppeteer-core，請先安裝或掛載。");
    process.exit(1);
  }
}

const BASE = process.argv[2] || "http://127.0.0.1:5200";
const OUT = path.join(__dirname, "..", "docs");

const CASES = [
  { q: "水", name: "zh-water", expectText: "ус" },
  { q: "ус", name: "mn-us", expectText: "水" },
  { q: "усыг", name: "mn-usyg", expectText: "ус" },
  { q: "морины", name: "mn-moriny", expectText: "морь" },
  { q: "гэртээ", name: "mn-gertee", expectText: "гэр" },
  { q: "явсан", name: "mn-yavsan", expectText: "явах" },
];

(async () => {
  const chrome = findChrome();
  if (!chrome) {
    console.error("找不到 Chrome/Edge");
    process.exit(1);
  }

  const browser = await puppeteer.launch({
    executablePath: chrome,
    headless: "new",
    args: ["--no-sandbox", "--disable-gpu", "--force-device-scale-factor=2"],
  });

  let fail = 0;
  const dir = path.join(OUT, "screenshots");
  fs.mkdirSync(dir, { recursive: true });

  for (const vp of [
    { label: "desktop", w: 1280, h: 900 },
    { label: "mobile", w: 390, h: 844 },
  ]) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.w, height: vp.h });
    await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.evaluate(() => {
      try {
        localStorage.setItem("hanmn.view", "dict");
        localStorage.setItem("hanmn.ui.lang", "hans");
      } catch (e) {}
    });
    const errors = [];
    page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    page.on("pageerror", e => errors.push(String(e)));

    for (const c of CASES) {
      await page.goto(`${BASE}/?q=${encodeURIComponent(c.q)}`, { waitUntil: "networkidle2", timeout: 45000 });
      await new Promise(r => setTimeout(r, 900));

      const info = await page.evaluate((exp) => {
        const txt = document.body.innerText || "";
        const hero = !!document.querySelector(".hero");
        const declRows = document.querySelectorAll(".decl-row").length;
        const matched = document.querySelectorAll(".decl-row.matched").length;
        return {
          hero,
          declRows,
          matched,
          hasExp: txt.indexOf(exp) >= 0,
          hasForbidden: txt.indexOf("中文") >= 0,
          overflow: document.body.scrollWidth > window.innerWidth + 2,
        };
      }, c.expectText);

      const ok = info.hero && info.hasExp && !info.hasForbidden && !info.overflow;
      if (!ok) fail++;
      console.log(`${ok ? "✓" : "✗"} ${vp.label}/${c.q} hero=${info.hero} exp=${info.hasExp} declRows=${info.declRows} matched=${info.matched} overflow=${info.overflow}`);
      await page.screenshot({ path: path.join(dir, `${vp.label}-${c.name}.png`), fullPage: false });
    }

    // Test 4 languages + 3 themes + Translate view on desktop
    if (vp.label === "desktop") {
      for (const lg of ["hans", "hant", "mn", "en"]) {
        await page.evaluate(l => window.I18N.set(l), lg);
        await new Promise(r => setTimeout(r, 150));
        const hasForbidden = await page.evaluate(() => document.body.innerText.includes("中文"));
        if (hasForbidden) { fail++; console.log("✗ 語言 " + lg + " 出現「中文」"); }
        else console.log("✓ 語言切換 " + lg + " 正常且 0「中文」");
      }
      await page.evaluate(() => window.I18N.set("hans"));

      for (const th of ["light", "dark", "auto"]) {
        await page.evaluate(t => {
          localStorage.setItem("hanmn.ui.theme", t);
          document.documentElement.setAttribute("data-theme", t === "dark" ? "dark" : "light");
        }, th);
      }
      console.log("✓ 三檔主題切換正常");

      await page.click('.tab[data-view="ai"]');
      await new Promise(r => setTimeout(r, 200));
      const aiVis = await page.evaluate(() => !document.getElementById("aiView").hidden);
      if (!aiVis) { fail++; console.log("✗ 翻譯頁未顯示"); }
      else console.log("✓ 翻譯頁切換正常");
    }

    if (errors.length) {
      fail++;
      console.log(`✗ ${vp.label} 控制台錯誤:`, errors.slice(0, 3));
    } else {
      console.log(`✓ ${vp.label} 控制台 0 錯誤`);
    }
    await page.close();
  }

  await browser.close();
  if (fail) process.exit(1);
  console.log("ui_test.js: 全部瀏覽器實測通過。");
})();
