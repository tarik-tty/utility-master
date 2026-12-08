# Methodology — Utility Master

**Category 3 (Event Mini Game), Cloud9 × JetBrains "Sky's The Limit" Hackathon 2026.**

## The problem

A Cloud9 event booth needs a game that a stranger can walk up to, understand in ten seconds, finish in one to three minutes, and immediately want to beat — while a queue watches. That means: simple controls (one input: place a tile), a readable goal (light every building), a visible score (stars + points), and a reason to replay (par, daily puzzle, booth record).

## The approach

**Utility Master** is a tactical placement puzzle: connect power, water and data from sources to buildings on a grid, spending as few pipe tiles as possible.

1. **Design the puzzle first, in data.** Every level is a small grid of characters (`.` empty, `#` rock, `P`/`W`/`D` sources, `p`/`w`/`d`/`A`/`B` buildings). The connection model is opening-based: a pipe tile has openings (N/E/S/W); two adjacent tiles connect only if both have openings facing each other; a building lights up only when an adjacent pipe faces it and that pipe's line touches the matching source. A line touching two different sources shorts out. That single rule creates all the tactics: routing, sharing lines with T-junctions, and keeping utilities apart.
2. **Prove solvability, don't assume it.** A solver (`solver.py`, Dijkstra per utility with 0-cost reuse of same-utility cells) verifies every level and computes its par. Three early layouts failed the solver and were redesigned — the solver, not optimism, is why all 10 levels are solvable. The same solver is ported to JavaScript inside the game, where it powers the Hint button and the daily puzzle generator.
3. **Single-file, zero-dependency, offline.** One `index.html` (vanilla JS + canvas, no build step, no external assets) so the game runs on any booth laptop with no install. All art is drawn in code — original names and artwork, no Riot or Cloud9 assets.
4. **Verify by playing, headlessly.** `playtest.js` drives the real game in headless Chromium: it auto-solves all 10 levels through the game's own checker (all at par, 3 stars), checks budget enforcement, hint, the daily generator over 90 days, achievements, leaderboard persistence, and layout at desktop and phone sizes. Result: **16/16 checks passed, zero console errors.**

## How AI accelerated the build (Best AI-Powered Workflow Story)

The user (Tarik) chose the concept — a utility-placement puzzle for the Cloud9 booth — and directed the build; **Muse, an AI coding agent, did the implementation and verification**, working inside **IntelliJ IDEA Community Edition**.

What AI actually accelerated:

- **Level design loop (hours → minutes).** The human set the puzzle idea; the AI wrote the solver, generated candidate layouts, and iterated them against the solver until all 10 were provably solvable with a smooth par curve (3 → 23). Three layouts that "looked fine" failed the solver and were redesigned before any player touched them.
- **Bug-catching by automated play, not by hand.** The headless playtest caught a real bug the human eye missed: an East/West direction swap in the Hint feature's geometry code. The first playtest run failed 7 of 16 checks and pointed straight at the cause; the fix was one character (`<` → `>`), and the re-run passed 16/16. Without the automated loop, that bug would have shipped in the Hint button.
- **Cross-validation between two solvers.** The Python design-time solver and the JavaScript in-game solver were checked against each other on all 10 levels. They disagreed once — Level 9: Python said par 24, JavaScript said 23. The game itself arbitrated: it won the level with 23 tiles, so par is 23. Two independent implementations agreeing (after one correction) is stronger evidence than either alone.
- **JetBrains tooling in the loop.** The project lives in IntelliJ IDEA Community Edition (`.idea/` committed as evidence). The IDE's code inspection ran over `index.html`; its findings were fixed before the final verification run.

What AI did **not** do: choose the game, set the rules, or judge whether it is fun. Those calls stayed with the human, who reviewed the game and the screenshots. The AI's job was to make the human's idea provably correct and shippable fast.

## JetBrains tools used

| Tool | What it did |
|---|---|
| IntelliJ IDEA Community Edition 2025.2.5 (free) | Project IDE: created and edited the game, ran code inspection over `index.html`, project configuration (`.idea/`) committed as evidence |
| Muse (AI coding agent) | Implemented the game, solver, playtest and docs under the user's direction |

No paid JetBrains product was used and no payment details were entered anywhere.
