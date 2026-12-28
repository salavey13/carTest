#!/usr/bin/env node
/**
 * render_overlay.mjs — детерминированный рендер HTML-типографики в RGBA-кадры.
 *
 * Контракт (см. tokens.json):
 *   - шаблон получает window.__DATA (контент) и ??FONTS??-плейсхолдер (абс. путь);
 *   - шаблон обязан определить window.__DURATION_FRAMES (int) и
 *     window.__renderFrame(i) — ЧИСТУЮ функцию номера кадра (без Date/random);
 *   - рендер: для i in [0..frames) → evaluate(__renderFrame) → screenshot
 *     (omitBackground → RGBA PNG) в <out>/frame_%04d.png + manifest.json.
 *   - Воспроизводимость: два запуска = побайтово одинаковые PNG (QA-хэш).
 *
 * Usage:
 *   node render_overlay.mjs <template.html> <data.json> <outdir> [--fps 30]
 */
import { chromium } from "playwright";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const [, , tplPath, dataPath, outDir] = process.argv;
if (!tplPath || !dataPath || !outDir) {
  console.error("usage: render_overlay.mjs <template.html> <data.json> <outdir>");
  process.exit(2);
}
const HERE = dirname(fileURLToPath(import.meta.url));
const FONTS_DIR = resolve(HERE, "../fonts");
const data = JSON.parse(readFileSync(dataPath, "utf8"));
let html = readFileSync(tplPath, "utf8").replaceAll("??FONTS??", FONTS_DIR);
// setContent не прогоняет addInitScript — инжектим данные инлайн-скриптом в <head>.
if (!html.includes("<head>")) throw new Error("template without <head>");
html = html.replace("<head>", `<head><script>window.__DATA = ${JSON.stringify(data)};</script>`);

mkdirSync(outDir, { recursive: true });
// ГЕЙТ: кадры прошлых рендеров (другой длительности) не должны попадать в
// секвенцию — чистим frame_*.png перед рендером (иначе mux читает хвост).
const fsSync = await import("node:fs");
for (const f of fsSync.readdirSync(outDir)) {
  if (f.startsWith("frame_") && f.endsWith(".png")) {
    fsSync.unlinkSync(`${outDir}/${f}`);
  }
}
// Кэш браузеров песочницы может отставать от версии playwright — используем
// явный executablePath с фолбэком на штатную резолюцию.
const CANDIDATE = `${process.env.HOME}/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome`;
const fs = await import("node:fs");
const launchOpts = { args: ["--no-sandbox", "--force-color-profile=srgb"] };
if (fs.existsSync(CANDIDATE)) launchOpts.executablePath = CANDIDATE;
const browser = await chromium.launch(launchOpts);
const page = await browser.newPage({
  viewport: { width: 1080, height: 1920 },
  deviceScaleFactor: 1,
});
page.on("pageerror", (e) => console.error("PAGEERROR:", e.message));
await page.setContent(html, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
await page.waitForFunction(() => typeof window.__renderFrame === "function" && Number.isInteger(window.__DURATION_FRAMES));

const frames = await page.evaluate(() => window.__DURATION_FRAMES);
if (frames < 1 || frames > 900) throw new Error(`bad __DURATION_FRAMES: ${frames}`);

for (let i = 0; i < frames; i++) {
  await page.evaluate((k) => window.__renderFrame(k), i);
  const buf = await page.screenshot({
    omitBackground: true,
    clip: { x: 0, y: 0, width: 1080, height: 1920 },
  });
  writeFileSync(`${outDir}/frame_${String(i).padStart(4, "0")}.png`, buf);
}

const manifest = {
  template: tplPath,
  data,
  frames,
  fps: 30,
  size: [1080, 1920],
  alpha: true,
  fonts_dir: FONTS_DIR,
  generator: "render_overlay.mjs (playwright/chromium, deterministic per-frame render)",
};
writeFileSync(`${outDir}/manifest.json`, JSON.stringify(manifest, null, 2));
await browser.close();
console.log(`render ok: ${outDir} (${frames} frames RGBA)`);
