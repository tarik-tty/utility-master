"use strict";
/* Utility Master — clean README screenshots (fresh browser profile). */
const { chromium } = require("/home/hatch/workspace/crazygames/tidekeeper/playtest/pw/node_modules/playwright-core");
const path = require("path");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({
    executablePath: "/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome",
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const DIR = "/home/hatch/workspace/hackathons/cloud9/screenshots";

  await page.goto("file:///home/hatch/workspace/hackathons/cloud9/index.html", { waitUntil: "load" });
  await sleep(600);
  await page.screenshot({ path: path.join(DIR, "1-menu.png") });

  // Mid-game: Level 6, power + data lines complete (2 of 3 lit), water untouched
  await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    window.UM.startLevel(6, "campaign");
    await sleep(200);
    // power: (0,4) S rot0, (0,5) S rot0, (0,6) corner S+E? (0,6) opens W+S -> C rot2
    window.UM.place(0, 4, "S", 0);
    window.UM.place(0, 5, "S", 0);
    window.UM.place(0, 6, "C", 2);
    // data: (3,1..3,5) straight, last corner faces E to d(3,6)
    window.UM.place(3, 1, "S", 0);
    window.UM.place(3, 2, "S", 0);
    window.UM.place(3, 3, "S", 0);
    window.UM.place(3, 4, "S", 0);
    window.UM.place(3, 5, "S", 0);
    await sleep(300);
  });
  await page.screenshot({ path: path.join(DIR, "2-game.png") });

  // Level complete: solve Level 1, screenshot the result overlay
  await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    window.UM.startLevel(1, "campaign");
    await sleep(200);
    window.UM.place(0, 1, "S", 0);
    window.UM.place(0, 2, "S", 0);
    window.UM.place(0, 3, "S", 0);
    await sleep(400);
  });
  await page.screenshot({ path: path.join(DIR, "3-level-complete.png") });

  console.log("screenshots done, pageerrors:", errors.join(" | ") || "none");
  await browser.close();
})().catch((e) => { console.error("SCREENSHOT CRASH:", e); process.exit(1); });
