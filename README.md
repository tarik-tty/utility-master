# Utility Master ⚡

**A tactical utility-placement puzzle — a Category 3 Event Mini Game for the Cloud9 × JetBrains "Sky's The Limit" Hackathon 2026.**

You're the utilities engineer for a Cloud9 esports event. The arena opens in minutes: lay power, water and data lines across the grid so every stage, booth and screen lights up before the doors open — without crossing lines or blowing the tile budget.

![Menu](screenshots/1-menu.png)

## Play it

**No install, no build, no server.** Open `index.html` in any modern browser (or serve the folder with any static server). Works offline, on desktop and phone.

- **Live demo:** open `index.html` — that's the whole game.
- **How to play:** pick a pipe from the palette (Straight, Corner, T-Junction), tap a grid cell to lay it. Tap a placed pipe to rotate it, right-click (or Eraser) to remove it and get the tile back. A building lights up when a pipe line connects it to the matching source — power ⚡, water 💧 or data 📡. Lines of different utilities can't share a pipe: a line touching two different sources shorts out (red) and powers nothing.
- **Win:** light every building. **3 stars** for finishing within par tiles, **2 stars** within par + 2, **1 star** for finishing at all. Faster finishes score more points.

![Gameplay](screenshots/2-game.png)

## Features

- **10 hand-designed levels** (5×5 → 8×8), each verified solvable by an automated solver (`solver.py`) — par and budget are computed, not guessed.
- **3 utilities** (power / water / data) plus multi-need buildings (VIP Lounge needs power + water, Main Stage needs power + data).
- **Tile budget + par scoring** — the tactical pressure is spending as few tiles as possible.
- **Hint button** — runs the built-in solver and highlights the next tile to place.
- **Daily puzzle** — a fresh, seeded puzzle every day, the same for everyone, with its own leaderboard and a 3-day streak.
- **9 achievements, local leaderboard, booth record** on the menu (all saved on-device in `localStorage`).
- **Booth-ready:** single self-contained HTML file, vanilla JS + canvas, zero dependencies, zero external assets, runs offline on any laptop. A full level takes 1–3 minutes; the win screen is a modal with stars, points and a Next Level button.

![Level complete](screenshots/3-level-complete.png)

## How it was built

- **JetBrains tool used:** IntelliJ IDEA Community Edition — the project was created and edited in the IDE, and its code inspection was run over `index.html` (see `BUILD_LOG.md`). The `.idea/` folder is committed as supporting evidence, as the hackathon encourages.
- **AI-assisted workflow:** the game was built by Muse (an AI coding agent) with the user directing the concept, rules and review — see [METHODOLOGY.md](METHODOLOGY.md) for the full write-up, including the AI workflow story for the Best AI-Powered Workflow Story bonus prize.
- **Verification:** every level is auto-solved by the game's own checker in a headless browser playtest (`playtest.js`): **16/16 checks passed** — all 10 levels solvable at par (3 stars), budget enforced, hint works, daily generator verified over 90 days (solvable, deterministic, par 6–16), no console errors, no overflow at 1280×800 or 390×844. Full results in `BUILD_LOG.md` and `playtest-results.json`.

## Project layout

| File | What |
|---|---|
| `index.html` | The whole game — single self-contained file |
| `solver.py` | Level solver/verifier (Python) — proves every level solvable, computes par |
| `playtest.js` | Headless Playwright verification (16 checks) |
| `screenshot.js` | Clean README screenshot script |
| `screenshots/` | README screenshots |
| `METHODOLOGY.md` | Approach + AI workflow story |
| `BUILD_LOG.md` | Build log: design, rules confirmed, verification results |
| `LICENSE` | MIT |

## Rules confirmed (Devpost listing, Dec 8, 2026)

- Category 3 (Event Mini Game): a mini game playable at a Cloud9 booth or event, built with at least one JetBrains tool. Fits: short sessions, simple controls, score end-screen, local leaderboard for booth records.
- Submission: public repo + open-source license, working demo link, text description, methodology write-up, demo video ≤ 3 min on YouTube, category choice.
- Bonus: Best AI-Powered Workflow Story ($1,000) — see [METHODOLOGY.md](METHODOLOGY.md).
- Nigeria is eligible (not on the excluded list). Deadline: January 12, 2027, 11:00 AM PT.

## License

MIT — see [LICENSE](LICENSE).
