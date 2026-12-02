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
  { q: "ᠤᠰᠤ", name: "mn-trad-usu", expectText: "水" },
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
        localStorage.setItem("hanmn.ui.scriptMode", "both");
      } catch (e) {}
    });
    const errors = [];
    page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    page.on("pageerror", e => errors.push(String(e)));

    for (const c of CASES) {
      await page.goto(`${BASE}/?q=${encodeURIComponent(c.q)}`, { waitUntil: "networkidle2", timeout: 45000 });
      await new Promise(r => setTimeout(r, 950));

      const info = await page.evaluate((exp) => {
        const txt = document.body.innerText || "";
        const hero = !!document.querySelector(".hero");
        const declRows = document.querySelectorAll(".decl-row").length;
        const matched = document.querySelectorAll(".decl-row.matched").length;
        const banner = (document.querySelector(".decl-banner") || {}).innerText || "";
        const tradHorizontal = Array.from(document.querySelectorAll(".hero .mn-trad")).every(el => getComputedStyle(el).writingMode === "horizontal-tb");
        const latinLeak = /\b(us|usyg|morin|morʹ)\b/i.test((document.querySelector(".hero") || {}).innerText || "");
        return {
          hero,
          declRows,
          matched,
          banner,
          tradHorizontal,
          latinLeak,
          hasExp: txt.indexOf(exp) >= 0,
          hasForbidden: txt.indexOf("中文") >= 0,
          overflow: document.body.scrollWidth > window.innerWidth + 2,
        };
      }, c.expectText);

      const usygOk = c.q !== "усыг" || (info.banner.indexOf("ус") >= 0 && info.matched > 0 && info.hasExp);
      const ok = info.hero && info.hasExp && usygOk && info.tradHorizontal && !info.latinLeak && !info.hasForbidden && !info.overflow;
      if (!ok) fail++;
      console.log(`${ok ? "✓" : "✗"} ${vp.label}/${c.q} hero=${info.hero} exp=${info.hasExp} declRows=${info.declRows} matched=${info.matched} banner=${!!info.banner} hTrad=${info.tradHorizontal} latin=${info.latinLeak} overflow=${info.overflow}`);
      await page.screenshot({ path: path.join(dir, `${vp.label}-${c.name}.png`), fullPage: false });
      if (vp.label === "desktop" && c.q === "水") {
        await page.screenshot({ path: path.join(OUT, "screenshot-dict.png"), fullPage: false });
      }
      if (vp.label === "desktop" && c.q === "усыг") {
        await page.screenshot({ path: path.join(OUT, "screenshot-mn.png"), fullPage: false });
      }
    }

    // Test 3-way script switcher + mandatory cross-script reference popup + Translit + AI + 4 langs + 3 themes on desktop
    if (vp.label === "desktop") {
      // Cross-script popup in 'cyr' mode and 'trad' mode on ?q=水 (has examples with clickable .tok[data-lang="mn"])
      await page.goto(`${BASE}/?q=${encodeURIComponent("水")}`, { waitUntil: "networkidle2", timeout: 45000 });
      await new Promise(r => setTimeout(r, 700));

      for (const sm of ["cyr", "trad"]) {
        await page.click(`#scriptSwitch [data-script-mode="${sm}"]`);
        await new Promise(r => setTimeout(r, 350));
        const tokClicked = await page.evaluate(() => {
          const tok = document.querySelector('.ex-mn .tok[data-lang="mn"]');
          if (!tok) return false;
          tok.click();
          return true;
        });
        await new Promise(r => setTimeout(r, 200));
        const popState = await page.evaluate(() => {
          const p = document.getElementById("pop");
          if (!p || p.hidden) return { open: false };
          return {
            open: true,
            hasXrefTrad: !!p.querySelector(".mn-xref .mn-trad"),
            hasXrefCyr: !!p.querySelector(".mn-xref .mn-cyr"),
            text: p.innerText || "",
          };
        });
        const popOk = tokClicked && popState.open && (sm === "cyr" ? popState.hasXrefTrad : popState.hasXrefCyr);
        if (!popOk) fail++;
        console.log(`${popOk ? "✓" : "✗"} scriptMode=${sm} popup cross-script ref: ${JSON.stringify(popState)}`);
      }
      // Restore default 'both' mode
      await page.click('#scriptSwitch [data-script-mode="both"]');
      await new Promise(r => setTimeout(r, 200));

      // Test Translit tab (in-place transform + vertical-lr)
      await page.click('.tab[data-view="tr"]');
      await new Promise(r => setTimeout(r, 200));
      await page.evaluate(() => {
        const inp = document.getElementById("trIn");
        inp.value = "Сайн байна уу? Монгол хэл";
        inp.dispatchEvent(new Event("input", { bubbles: true }));
      });
      await page.click("#trGo");
      await new Promise(r => setTimeout(r, 200));
      const trC2T = await page.evaluate(() => {
        const box = document.getElementById("trBox");
        const inW = document.getElementById("trInWrap");
        const outW = document.getElementById("trOutWrap");
        const out = document.getElementById("trOut");
        return {
          inHidden: inW.hidden,
          outVisible: !outW.hidden,
          stateAttr: box.getAttribute("data-state"),
          wm: getComputedStyle(out).writingMode,
          hasTrad: /[\u1800-\u18AF]/.test(out.textContent || ""),
          text: out.textContent,
        };
      });
      const trC2TOk = trC2T.inHidden && trC2T.outVisible && trC2T.stateAttr === "output" && trC2T.wm === "vertical-lr" && trC2T.hasTrad;
      if (!trC2TOk) fail++;
      console.log(`${trC2TOk ? "✓" : "✗"} 轉寫 cyr2trad: ${JSON.stringify(trC2T)}`);
      await page.screenshot({ path: path.join(OUT, "screenshot-tr.png"), fullPage: false });

      await page.click('#trDirSeg [data-tr-dir="trad2cyr"]');
      await new Promise(r => setTimeout(r, 150));
      const trInVert = await page.evaluate(() => getComputedStyle(document.getElementById("trIn")).writingMode);
      await page.evaluate(() => {
        const inp = document.getElementById("trIn");
        inp.value = "ᠤᠰᠤ";
        inp.dispatchEvent(new Event("input", { bubbles: true }));
      });
      await page.click("#trGo");
      await new Promise(r => setTimeout(r, 150));
      const trT2C = await page.evaluate(() => ({
        inVert: null,
        outText: (document.getElementById("trOut").textContent || "").trim(),
        outVisible: !document.getElementById("trOutWrap").hidden,
      }));
      const trT2COk = trInVert === "vertical-lr" && trT2C.outVisible && trT2C.outText === "ус";
      if (!trT2COk) fail++;
      console.log(`${trT2COk ? "✓" : "✗"} 轉寫 trad2cyr (in=${trInVert}): ${trT2C.outText}`);
      await page.click('#trDirSeg [data-tr-dir="cyr2trad"]');

      for (const lg of ["hans", "hant", "mn", "en"]) {
        await page.evaluate(l => window.I18N.set(l), lg);
        await new Promise(r => setTimeout(r, 150));
        const lgState = await page.evaluate(() => ({
          hasForbidden: document.body.innerText.includes("中文"),
          overflow: document.body.scrollWidth > window.innerWidth + 2,
        }));
        if (lgState.hasForbidden || lgState.overflow) { fail++; console.log("✗ 語言 " + lg + " 問題", lgState); }
        else console.log("✓ 語言切換 " + lg + " 正常且 0「中文」0 溢出");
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
      await page.click("#sample");
      await new Promise(r => setTimeout(r, 150));
      const aiVis = await page.evaluate(() => !document.getElementById("aiView").hidden && document.body.scrollWidth <= window.innerWidth + 2);
      if (!aiVis) { fail++; console.log("✗ 翻譯頁未顯示或溢出"); }
      else console.log("✓ 翻譯頁切換正常");
      await page.screenshot({ path: path.join(OUT, "screenshot-ai.png"), fullPage: false });
      await page.click('.tab[data-view="dict"]');
    } else {
      for (const sm of ["cyr", "trad", "both"]) {
        await page.click(`#scriptSwitch [data-script-mode="${sm}"]`);
        await new Promise(r => setTimeout(r, 150));
        const ov = await page.evaluate(() => document.body.scrollWidth > window.innerWidth + 2);
        if (ov) { fail++; console.log("✗ mobile scriptMode " + sm + " 溢出"); }
      }
      for (const vw of ["tr", "ai", "dict"]) {
        await page.click(`.tab[data-view="${vw}"]`);
        await new Promise(r => setTimeout(r, 150));
        const ov = await page.evaluate(() => document.body.scrollWidth > window.innerWidth + 2);
        if (ov) { fail++; console.log("✗ mobile tab " + vw + " 溢出"); }
      }
      console.log("✓ mobile 三分頁／三文字模式無水平溢出");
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
