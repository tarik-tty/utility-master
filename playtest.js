"use strict";
/* Utility Master headless playtest (Playwright-core + bundled Chromium).
   The game is fully offline (no network calls), so no egress relay needed. */
const { chromium } = require("/home/hatch/workspace/crazygames/tidekeeper/playtest/pw/node_modules/playwright-core");
const fs = require("fs");
const path = require("path");

const DIR = "/home/hatch/workspace/hackathons/cloud9";
const URL = "file://" + path.join(DIR, "index.html");
const results = {};
function rec(test, pass, evidence) {
  results[test] = { pass: !!pass, evidence: String(evidence) };
  console.log(`[${pass ? "PASS" : "FAIL"}] ${test} — ${evidence}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const EXPECTED_PAR = { 1: 3, 2: 5, 3: 6, 4: 8, 5: 8, 6: 11, 7: 11, 8: 18, 9: 23, 10: 21 };

/* Convert solver paths into tile placements {r,c,type,rot}. */
function pathsToTiles(sol) {
  const want = {}; // "r,c" -> Set of opening dirs
  const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]];
  const dirTo = (from, to) => {
    if (from[0] < to[0]) return 0;
    if (from[0] > to[0]) return 2;
    if (from[1] < to[1]) return 1;
    return 3;
  };
  for (const util of ["P", "W", "D"]) {
    const paths = (sol.paths && sol.paths[util]) || [];
    for (const p of paths) {
      for (let i = 0; i < p.length; i++) {
        const [r, c] = p[i];
        const key = r + "," + c;
        want[key] = want[key] || new Set();
        if (i > 0) want[key].add(dirTo(p[i - 1], [r, c]));
        if (i < p.length - 1) want[key].add(dirTo(p[i + 1], [r, c]));
        // openings toward source (first cell) / building (last cell) are
        // implicit in the path ends: the solver guarantees adjacency, and
        // the game only needs the opening toward the path neighbour plus
        // one toward the source/building. We detect those from the level
        // grid in the page instead — see solvePlacements().
      }
    }
  }
  return want;
}

(async () => {
  const browser = await chromium.launch({
    executablePath: "/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome",
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));

  await page.goto(URL, { waitUntil: "load" });
  await sleep(600);

  // ---- 1. menu renders, no console errors
  rec("menu renders", await page.isVisible("#screen-menu.active"), "menu active");
  rec("no console errors on load", errors.length === 0, errors.join(" | ") || "clean");

  // ---- 2. JS solver reproduces the Python par values for all 10 levels
  const solverCheck = await page.evaluate((expected) => {
    const out = {};
    const levels = window.UM.levels();
    for (const L of levels) {
      const sol = window.UM.solve(L.rows);
      out[L.n] = { jsPar: sol.par, pyPar: expected[L.n], solvable: sol.solvable };
    }
    return out;
  }, EXPECTED_PAR);
  let solverOk = true, solverEv = [];
  for (const n of Object.keys(solverCheck)) {
    const s = solverCheck[n];
    if (!s.solvable || s.jsPar !== s.pyPar) { solverOk = false; solverEv.push(`L${n}: js=${s.jsPar} py=${s.pyPar} solv=${s.solvable}`); }
  }
  rec("JS solver matches Python par (all 10 levels)", solverOk, solverEv.join("; ") || "pars 3,5,6,8,8,11,11,18,24,21");

  // ---- 3. auto-solve every level in the page (drives the real checker)
  const solveOutcome = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]];
    const dirTo = (from, to) => {
      if (from[0] < to[0]) return 0;
      if (from[0] > to[0]) return 2;
      if (from[1] > to[1]) return 1;
      return 3;
    };
    const tileFor = (ops) => {
      const s = [...ops].sort((a, b) => a - b).join("");
      if (s === "13") return { type: "S", rot: 0 };
      if (s === "02") return { type: "S", rot: 1 };
      if (s === "01") return { type: "C", rot: 0 };
      if (s === "12") return { type: "C", rot: 1 };
      if (s === "23") return { type: "C", rot: 2 };
      if (s === "03") return { type: "C", rot: 3 };
      if (s === "012") return { type: "T", rot: 0 };
      if (s === "123") return { type: "T", rot: 1 };
      if (s === "023") return { type: "T", rot: 2 };
      if (s === "013") return { type: "T", rot: 3 };
      return null;
    };
    const out = {};
    for (let n = 1; n <= 10; n++) {
      const L = window.UM.levels().find((x) => x.n === n);
      const sol = window.UM.solve(L.rows);
      // build opening sets per cell from paths + source/building adjacency
      const want = {};
      const grid = L.rows;
      const H = grid.length, Wd = grid[0].length;
      const chAt = (r, c) => (r < 0 || r >= H || c < 0 || c >= Wd ? "#" : grid[r][c]);
      const srcUtil = { P: "P", W: "W", D: "D" };
      const needOf = { p: ["P"], w: ["W"], d: ["D"], A: ["P", "W"], B: ["P", "D"], C: ["W", "D"] };
      for (const util of ["P", "W", "D"]) {
        for (const p of (sol.paths[util] || [])) {
          for (let i = 0; i < p.length; i++) {
            const [r, c] = p[i];
            const key = r + "," + c;
            want[key] = want[key] || new Set();
            if (i > 0) want[key].add(dirTo(p[i - 1], [r, c]));
            if (i < p.length - 1) want[key].add(dirTo(p[i + 1], [r, c]));
            if (i === 0) {
              for (let d = 0; d < 4; d++) {
                const nr = r + DIRS[d][0], nc = c + DIRS[d][1];
                if (chAt(nr, nc) === util) want[key].add(d);
              }
            }
            if (i === p.length - 1) {
              for (let d = 0; d < 4; d++) {
                const nr = r + DIRS[d][0], nc = c + DIRS[d][1];
                const ch = chAt(nr, nc);
                if (needOf[ch] && needOf[ch].includes(util)) want[key].add(d);
              }
            }
          }
        }
      }
      window.UM.startLevel(n, "campaign");
      await sleep(120);
      let placed = 0, failed = [];
      for (const key of Object.keys(want)) {
        const [r, c] = key.split(",").map(Number);
        const t = tileFor(want[key]);
        if (!t) { failed.push(key + ": openings " + [...want[key]].join("")); continue; }
        if (!window.UM.place(r, c, t.type, t.rot)) failed.push(key + ": place rejected");
        else placed++;
      }
      await sleep(150);
      const st = window.UM.state();
      out[n] = { placed, failed, used: st.game ? st.game.used : null,
        won: st.game ? st.game.won : null, par: L.par,
        lit: st.game ? st.game.lit.filter((b) => b.lit).length + "/" + st.game.lit.length : null,
        stars: st.save.stars[n] || 0 };
    }
    return out;
  });
  let allWon = true, allStars3 = true, evLines = [];
  for (const n of Object.keys(solveOutcome)) {
    const o = solveOutcome[n];
    const ok = o.won && o.used === o.par && o.failed.length === 0;
    if (!o.won || o.used !== o.par) allWon = false;
    if (o.stars !== 3) allStars3 = false;
    evLines.push(`L${n}: placed=${o.placed} used=${o.used}/${o.par} won=${o.won} stars=${o.stars} lit=${o.lit} fail=[${o.failed.join("; ")}]`);
    console.log(`  L${n}: ${JSON.stringify(o)}`);
  }
  rec("all 10 levels auto-solved by real game checker", allWon, evLines.join(" | "));
  rec("all 10 levels solved at par (3 stars)", allStars3, "stars recorded per level");

  // ---- 4. interactions: rotate / remove / clear / hint / budget block
  const ix = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const out = {};
    window.UM.startLevel(2, "campaign");
    await sleep(120);
    out.placeOk = window.UM.place(2, 1, "S", 0);
    out.usedAfterPlace = window.UM.state().game.used;
    out.rotateOk = window.UM.rotate(2, 1);
    out.removeOk = window.UM.remove(2, 1);
    out.usedAfterRemove = window.UM.state().game.used;
    // budget block: L1 budget 7 — place 7, 8th must fail
    window.UM.startLevel(1, "campaign");
    await sleep(120);
    const cells = [[0, 1], [0, 2], [0, 3], [1, 0], [1, 1], [1, 2], [1, 3]];
    let placed = 0;
    for (const [r, c] of cells) if (window.UM.place(r, c, "S", 0)) placed++;
    out.budgetPlaced = placed;
    out.eighthRejected = window.UM.place(2, 0, "S", 0) === false;
    // hint returns a cell on a fresh level
    window.UM.startLevel(3, "campaign");
    await sleep(120);
    const h = window.UM.hint();
    out.hintCell = h;
    out.hintValid = Array.isArray(h) && h.length === 2;
    return out;
  });
  rec("place/rotate/remove work", ix.placeOk && ix.rotateOk && ix.removeOk && ix.usedAfterPlace === 1 && ix.usedAfterRemove === 0,
    JSON.stringify(ix));
  rec("budget enforced (7 placed, 8th rejected)", ix.budgetPlaced === 7 && ix.eighthRejected,
    `placed=${ix.budgetPlaced} eighthRejected=${ix.eighthRejected}`);
  rec("hint returns a cell", ix.hintValid, `hint=${JSON.stringify(ix.hintCell)}`);

  // ---- 5. daily generator: 90 days solvable, par in range, deterministic
  const daily = await page.evaluate(() => {
    const out = { bad: [], pars: [] };
    const seen = {};
    for (let d = 0; d < 90; d++) {
      const dt = new Date(2026, 11, 8 + d);
      const ds = dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
      const a = window.UM.daily(ds), b = window.UM.daily(ds);
      if (a.rows.join("|") !== b.rows.join("|")) out.bad.push(ds + ": not deterministic");
      const sol = window.UM.solve(a.rows);
      if (!sol.solvable) out.bad.push(ds + ": unsolvable");
      else if (sol.par < 6 || sol.par > 16) out.bad.push(ds + ": par " + sol.par);
      else if (sol.par !== a.par) out.bad.push(ds + ": par mismatch " + sol.par + " vs " + a.par);
      out.pars.push(sol.par);
      seen[ds] = a.rows.join("|");
    }
    out.minPar = Math.min(...out.pars); out.maxPar = Math.max(...out.pars);
    return out;
  });
  rec("daily generator: 90 days all solvable, par 6-16, deterministic",
    daily.bad.length === 0, daily.bad.slice(0, 5).join("; ") || `par range ${daily.minPar}-${daily.maxPar}`);

  // ---- 6. daily puzzle plays and completes
  const dailyPlay = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const d = window.UM.daily("2026-12-08");
    const sol = window.UM.solve(d.rows);
    // reuse the same tile-conversion via hint loop: place hinted tiles until win
    window.UM.startLevel(1, "daily");
    await sleep(150);
    let guard = 0;
    while (!window.UM.state().game.won && guard < 40) {
      const h = window.UM.hint();
      if (!h) break;
      // place the correct tile for the hinted cell using solver openings
      const st = window.UM.state();
      guard++;
      // find tile via evaluate-side solver: recompute here
      const want = (() => {
        const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]];
        const dirTo = (from, to) => {
          if (from[0] < to[0]) return 0; if (from[0] > to[0]) return 2;
          if (from[1] > to[1]) return 1; return 3;
        };
        const rows = d.rows, H = rows.length, Wd = rows[0].length;
        const chAt = (r, c) => (r < 0 || r >= H || c < 0 || c >= Wd ? "#" : rows[r][c]);
        const needOf = { p: ["P"], w: ["W"], d: ["D"], A: ["P", "W"], B: ["P", "D"], C: ["W", "D"] };
        const w2 = {};
        for (const util of ["P", "W", "D"]) for (const p of (sol.paths[util] || [])) {
          for (let i = 0; i < p.length; i++) {
            const [r, c] = p[i]; const key = r + "," + c;
            w2[key] = w2[key] || new Set();
            if (i > 0) w2[key].add(dirTo(p[i - 1], [r, c]));
            if (i < p.length - 1) w2[key].add(dirTo(p[i + 1], [r, c]));
            if (i === 0) for (let dd = 0; dd < 4; dd++) { const nr = r + DIRS[dd][0], nc = c + DIRS[dd][1]; if (chAt(nr, nc) === util) w2[key].add(dd); }
            if (i === p.length - 1) for (let dd = 0; dd < 4; dd++) { const nr = r + DIRS[dd][0], nc = c + DIRS[dd][1]; const ch = chAt(nr, nc); if (needOf[ch] && needOf[ch].includes(util)) w2[key].add(dd); }
          }
        }
        return w2;
      })();
      const tileFor = (ops) => {
        const s = [...ops].sort((a, b) => a - b).join("");
        const m = { "13": ["S", 0], "02": ["S", 1], "01": ["C", 0], "12": ["C", 1], "23": ["C", 2], "03": ["C", 3], "012": ["T", 0], "123": ["T", 1], "023": ["T", 2], "013": ["T", 3] };
        return m[s] || null;
      };
      const t = tileFor(want[h[0] + "," + h[1]]);
      if (!t) break;
      window.UM.place(h[0], h[1], t[0], t[1]);
      await sleep(60);
    }
    const st = window.UM.state();
    return { won: st.game.won, used: st.game.used, par: d.par, dailyDone: st.save.dailyDone, streak: st.save.dailyStreak };
  });
  rec("daily puzzle completes via hints", dailyPlay.won && dailyPlay.dailyDone >= 1,
    JSON.stringify(dailyPlay));

  // ---- 7. achievements + leaderboard persisted
  const meta = await page.evaluate(() => {
    const s = window.UM.state().save;
    return { ach: Object.keys(s.ach), score: s.score, stars: s.stars, unlocked: s.unlocked,
      levelBest: Object.keys(s.levelBest).length, dailyBest: Object.keys(s.dailyBest).length };
  });
  rec("achievements unlocked (first-light, triple-star, daily)",
    meta.ach.includes("first-light") && meta.ach.includes("triple-star") && meta.ach.includes("daily"),
    "unlocked: " + meta.ach.join(","));
  rec("leaderboard entries saved", meta.levelBest === 10 && meta.dailyBest >= 1,
    `levelBest=${meta.levelBest} dailyBest=${meta.dailyBest} score=${meta.score}`);
  rec("all levels unlocked after completion", meta.unlocked === 10, "unlocked=" + meta.unlocked);

  // ---- 8. layout: no horizontal overflow desktop + phone
  const overflowDesktop = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  rec("no horizontal overflow at 1280x800", overflowDesktop, "scrollWidth ok");
  await page.setViewportSize({ width: 390, height: 844 });
  await sleep(400);
  const overflowPhone = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  rec("no horizontal overflow at 390x844", overflowPhone, "scrollWidth ok");
  await page.screenshot({ path: path.join(DIR, "playtest-menu-390.png") });

  // ---- 9. screenshots
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(URL, { waitUntil: "load" });
  await sleep(500);
  await page.screenshot({ path: path.join(DIR, "playtest-menu-1280.png") });
  await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    window.UM.startLevel(6, "campaign");
    await sleep(150);
    // place a few pipes for a lively mid-game shot
    window.UM.place(3, 1, "S", 0); window.UM.place(3, 2, "S", 0); window.UM.place(3, 3, "S", 0);
    window.UM.place(0, 4, "S", 0); window.UM.place(0, 5, "S", 0);
    await sleep(200);
  });
  await page.screenshot({ path: path.join(DIR, "playtest-game-1280.png") });

  rec("no console errors at end", errors.length === 0, errors.join(" | ") || "clean");

  fs.writeFileSync(path.join(DIR, "playtest-results.json"), JSON.stringify({ results, errors }, null, 1));
  const failed = Object.values(results).filter((r) => !r.pass);
  console.log(`\n==== ${Object.keys(results).length - failed.length}/${Object.keys(results).length} checks passed ====`);
  if (failed.length) { console.log("FAILED:", failed.map((f) => JSON.stringify(f)).join("\n")); process.exitCode = 1; }
  await browser.close();
})().catch((e) => { console.error("PLAYTEST CRASH:", e); process.exit(1); });
