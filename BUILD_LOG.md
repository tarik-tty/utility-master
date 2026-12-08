# Utility Master — Build Log

**Hackathon:** Cloud9 × JetBrains "Sky's The Limit" Hackathon
**Category:** Category 3 — Event Mini Game
**Build date:** Dec 8, 2026 (hackathon window Dec 1, 2026 – Jan 12, 2027)
**Deadline:** January 12, 2027, 11:00 AM PT · Judging Jan 27–Feb 3, 2027 · Winners ~Feb 8, 2027
**Repo:** https://github.com/tarik-tty/utility-master (public, main)
**Local dir:** `~/workspace/hackathons/cloud9/`

## What it is

**Utility Master** — a tactical utility-placement puzzle, a mini game you could play at a Cloud9 booth or event.

You're the utilities engineer for a Cloud9 esports event. The arena opens in minutes: lay power ⚡, water 💧 and data 📡 lines across the grid so every stage, booth and screen lights up before the doors open — without crossing lines or blowing the tile budget.

- 10 hand-designed levels (5×5 → 8×8), 3 stars per level (≤ par → 3★, ≤ par + 2 → 2★, else 1★)
- 9 achievements, local leaderboard (localStorage), daily seeded puzzle (same puzzle for everyone, per date)
- Hint button (runs the built-in solver), win modal, level select with per-level stars
- Grid placement loop: click an empty cell to place a pipe (1 budget), click a placed pipe to rotate it, right-click or Eraser to remove it (refund), R rotates
- Tiles: Straight / Corner / T-junction, 4 rotations each. Adjacent tiles connect only if both have openings facing each other; a building lights up only when an adjacent pipe faces it and that pipe's line touches the matching source; a line touching two different sources shorts out (red, powers nothing)
- Score: 500 + (budget − used) × 50 + max(0, 300 − seconds). Budgets = par + 4
- Single self-contained `index.html` (vanilla JS + canvas, no build step, no external assets, fully offline)
- Original names and artwork; not affiliated with Cloud9 or Riot Games

## Rules verified (Devpost listing, read Dec 8, 2026)

- Category 3 (Event Mini Game) fits: a mini game playable at a Cloud9 booth/event, built with at least one JetBrains tool. Short sessions, simple controls, score end-screen, local leaderboard for booth records.
- Submission: public repo + open-source license (MIT), working demo link, text description (features + JetBrains tools used), methodology write-up, demo video ≤ 3 min public on YouTube, category choice.
- Bonus: Best AI-Powered Workflow Story ($1,000) — short case study / methodology write-up via URL. See `METHODOLOGY.md`.
- Prizes: Category 3 winner $6,000 + $100 Cloud9 card + 1-year JetBrains All Products Pack + GRID Premium + GDC 2027 ticket + trip; runner-up $2,000 + card + 1-year pack. Winner also gets a GDC 2027 ticket + flight/hotel (needs a US visa; cash is kept if travel is forfeited).
- Eligibility: Nigeria is **not** excluded (excluded: Brazil, Quebec, Russia, Crimea, Cuba, Iran, North Korea, sanctioned countries).
- Judging: Technological Implementation (JetBrains use), Design, Potential Impact, Quality of Idea, Presentation.
- Registration gives 1 All Products Pack code + 1 AI Ultimate code by email within 5 business days — registration is a Devpost account action, flagged to the parent.
- Built during the hackathon window. Entry fee $0. AI-assisted building is explicitly encouraged.
- The listing encourages committing `.idea` / `.junie` / `.air` as supporting evidence of JetBrains tool use.

## JetBrains tool used

**IntelliJ IDEA Community Edition 2025.2.5** (build IC-252.28238.7, productCode IC — free, no card, no trial).

- Downloaded from JetBrains (ideaIC-2025.2.5.tar.gz, SHA256 verified `995c334cc3e143f13467abafef07a1ccf7d06275512bb6f4c91123948786ab7c`), installed locally in `tools/` (gitignored — ~3 GB of IDE downloads are not part of the submission).
- The project was opened in the IDE, `index.html` was opened and analysed in the editor, and the IDE's code inspection was run over the project (headless `idea.sh inspect` with a profile enabling the HTML/JS inspections).
- Inspection result: **zero HTML/JS code problems in `index.html`**. One real finding in the docs: the README linked to a `LICENSE` file that did not exist yet — the MIT `LICENSE` was created to fix it. The remaining 75 GUI-analysis items are LanguageTool spelling/grammar suggestions on prose and identifiers; two visible help-text instances of "pipe line" were corrected to "pipeline" (the IDE's own quick-fix suggestion).
- The `.idea/` folder is committed as supporting evidence (cloud9.iml, modules.xml, misc.xml, .gitignore). The IDE auto-detected the `tools/` IDE installs as modules; those entries were removed from `modules.xml`, and the regenerable 1.5 MB `libraries/` folder was excluded via `.idea/.gitignore`.
- First-run notes: the GUI launch under Xvfb first hung on a HiDPI initialisation race (SEVERE `JreHiDpiUtil`); fixed with `JAVA_TOOL_OPTIONS=-Dsun.java2d.uiScale=1.0` + Xvfb `-dpi 96`. The first-run wizard (Community Edition terms → data sharing → trust project) was completed via the virtual display; data sharing was set to "Don't Send".

## Files

| File | What |
|---|---|
| `index.html` (48 KB) | The whole game — single self-contained file |
| `README.md` | Setup, how to play, rules, JetBrains tool, AI workflow pointer |
| `METHODOLOGY.md` | Methodology write-up + AI workflow story (for the $1,000 bonus) |
| `LICENSE` | MIT |
| `BUILD_LOG.md` | This file |
| `.idea/` | IntelliJ IDEA project files (evidence of JetBrains tool use) |
| `.gitignore` | Excludes `tools/`, Playwright artefacts |
| `screenshots/1-menu.png`, `2-game.png`, `3-level-complete.png` | README screenshots (visually checked) |
| `solver.py` (local only) | Python level solver / verifier (Dijkstra per utility) |
| `solver-results.json` (local only) | Solver results per level |
| `playtest.js` (local only) | Headless Playwright playtest (16 checks) |
| `screenshot.js` (local only) | Clean README screenshot script |

## Level pars (verified by solver + game)

| Level | Name | Par | Buildings |
|---|---|---|---|
| 1 | First Light | 3 | 1 |
| 2 | Two Booths | 5 | 2 |
| 3 | Water Works | 6 | 2 |
| 4 | Cross Traffic | 8 | 2 |
| 5 | Triple Threat | 8 | 3 |
| 6 | The Wall | 11 | 3 |
| 7 | Double Booked | 11 | 4 |
| 8 | Full House | 18 | 4 |
| 9 | Main Stage | 23 | 5 |
| 10 | Grand Final | 21 | 6 |

Level 9 par was corrected 24 → 23 after the JS solver found a 1-tile-shorter solution and the game confirmed the win with 23 tiles (the Python solver said 24; the game arbitrated).

## Verification (headless, Playwright + bundled Chromium)

**16/16 checks passed** (Dec 8, 2026, `playtest.js`; re-run after the final text fix, still 16/16):

- Menu renders; no console errors
- JS solver matches Python par on all 10 levels
- All 10 levels auto-solved by the real game checker at par (3 stars each) — L1 3/3, L2 5/5, L3 6/6, L4 8/8, L5 8/8, L6 11/11, L7 11/11, L8 18/18, L9 23/23, L10 21/21
- Place / rotate / remove work; budget enforced (7 placed on L1, 8th rejected)
- Hint returns a valid cell
- Daily generator verified over 90 days (all solvable, par 6–16, deterministic); daily puzzle completes via hints
- 8 achievements unlocked in test (first-light, triple-star, no-waste, speedster, perfectionist, all-powered, master, daily); streak3 needs a 3-day daily streak so it was not unlocked in testing
- Leaderboard saved (levelBest=10, score 15500); all levels unlocked after completion
- No horizontal overflow at 1280×800 or 390×844

Playwright setup: bundled Chromium at `~/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`, playwright-core at `~/workspace/crazygames/tidekeeper/playtest/pw/node_modules/playwright-core`.

## Bugs found and fixed

1. East/West swap in `dirTo` (`if(from[1]<to[1]) return 1` → `if(from[1]>to[1]) return 1`) — in the game's `giveHint()` and both copies in `playtest.js`. First playtest run failed 7/16 because of it.
2. Win panel rendered below the fold → changed to a fixed overlay modal.
3. Level 9 par wrong (24 → 23) — JS solver found a shorter solution; game confirmed.
4. L6/L7/L8/L10 initial layouts were unsolvable (L6 had no buildings; L7 water unreachable; L8 data unreachable; L10 too congested) → redesigned and re-verified with the solver.
5. README linked to a missing `LICENSE` (found by IntelliJ inspection) → MIT LICENSE created.
6. "pipe line" in two visible help strings → "pipeline" (IntelliJ LanguageTool suggestion).

## Still needed for submission (parent to do)

1. **Register on Devpost** for the Cloud9 × JetBrains "Sky's The Limit" hackathon (Devpost account action) — this triggers the free All Products Pack + AI Ultimate codes by email within 5 business days.
2. **Demo video ≤ 3 minutes** — record the game being played (menu → place pipes → level complete → stars), public on YouTube.
3. **Submit on Devpost** — Category 3 (Event Mini Game), before **January 12, 2027, 11:00 AM PT**. Submit: public repo link, demo video, text description (features + JetBrains tools used), methodology write-up (`METHODOLOGY.md`), category choice.
4. Optional: build in public on X; the AI workflow story (`METHODOLOGY.md`) is the entry for the $1,000 Best AI-Powered Workflow Story bonus.

## Prizes (Category 3 — Event Mini Game)

Winner $6,000 + $100 Cloud9 card + 1-year JetBrains All Products Pack + GRID Premium + GDC 2027 ticket + trip; runner-up $2,000 + card + 1-year pack. Seven cash winners total across the hackathon, including the $1,000 AI workflow bonus. Total pool $25,000.
