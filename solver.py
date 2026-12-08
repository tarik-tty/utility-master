#!/usr/bin/env python3
"""Utility Master — level solver / verifier.

Model (matches the JS runtime checker):
- Grid cells: '.' empty, '#' rock, 'P'/'W'/'D' sources,
  'p'/'w'/'d' single-need buildings, 'A' power+water, 'B' power+data,
  'C' water+data.
- A pipe tile sits on an empty cell and has openings (N/E/S/W).
  Two adjacent tiles connect iff both have openings facing each other.
  A pipe connects to a source/building iff it has an opening facing it.
- A connected pipe component carries the utilities of the sources it
  touches; if it touches 2+ different utilities it is conflicted.
- A building is lit for utility U iff an adjacent pipe has an opening
  facing it and that pipe's component carries U.

Solver: for each utility, route shortest paths (Dijkstra, cost 0 to reuse
a cell already used by the SAME utility, 1 for a new empty cell) from a
source to every building needing that utility. Cells used by OTHER
utilities are blocked. Reports solvable?, par (total distinct pipe
cells), budget, and per-cell degree (4 = needs a cross tile -> invalid).
"""
import heapq, itertools, json, sys

UTILS = {"P": "power", "W": "water", "D": "data"}
NEED = {"p": {"P"}, "w": {"W"}, "d": {"D"},
        "A": {"P", "W"}, "B": {"P", "D"}, "C": {"W", "D"}}
DIRS = [(-1, 0), (1, 0), (0, -1), (0, 1)]  # N S W E

LEVELS = {
 1: ("First Light", [
    "P...p",
    ".....",
    ".....",
    ".....",
    ".....",
 ]),
 2: ("Two Booths", [
    "...p.",
    ".....",
    "P....",
    ".....",
    "...p.",
 ]),
 3: ("Water Works", [
    "P...p.",
    "......",
    "......",
    "......",
    "......",
    ".w...W",
 ]),
 4: ("Cross Traffic", [
    "..P...",
    "....#.",
    "..#..p",
    "w..#..",
    "......",
    "...W..",
 ]),
 5: ("Triple Threat", [
    "P....W",
    "......",
    "..p.w.",
    "......",
    "...d..",
    "D.....",
 ]),
 6: ("The Wall", [
    "...P...",
    "....#.p",
    "....#..",
    "D.....d",
    "....#..",
    "....#.w",
    "...W...",
 ]),
 7: ("Double Booked", [
    "...p..w",
    ".......",
    ".......",
    "P.....W",
    ".......",
    ".......",
    "...p..w",
 ]),
 8: ("Full House", [
    "P.....D",
    ".......",
    ".......",
    ".w.p.d.",
    ".......",
    "....A..",
    "......W",
 ]),
 9: ("Main Stage", [
    "....P...",
    "......#.",
    "..p...d.",
    "......w.",
    "...##...",
    ".A...p..",
    "........",
    "W......D",
 ]),
 10: ("Grand Final", [
    "P...p...",
    "........",
    "........",
    "w......d",
    "....B...",
    ".w......",
    ".....p..",
    "W......D",
 ]),
}

def parse(rows):
    H, W = len(rows), len(rows[0])
    sources = {u: [] for u in "PWD"}
    buildings = []  # (r, c, set(utils))
    blocked = set()
    for r, row in enumerate(rows):
        for c, ch in enumerate(row):
            if ch == "#":
                blocked.add((r, c))
            elif ch in "PWD":
                sources[ch].append((r, c))
                blocked.add((r, c))
            elif ch in NEED:
                buildings.append((r, c, NEED[ch]))
                blocked.add((r, c))
    return H, W, sources, buildings, blocked

def neighbors(cell, H, W):
    r, c = cell
    for dr, dc in DIRS:
        nr, nc = r + dr, c + dc
        if 0 <= nr < H and 0 <= nc < W:
            yield (nr, nc)

def solve_level(rows, verbose=False):
    """Returns dict(solvable, par, budget, paths, max_degree, detail)."""
    H, W, sources, buildings, blocked = parse(rows)
    used_by_util = {u: set() for u in "PWD"}
    all_used = set()
    degree = {}   # cell -> set of incident path directions (as neighbour cells)
    paths = {}

    def dijkstra(util, target, other_blocked):
        """Shortest path from any source of `util` to a cell adjacent to target.
        Cost 0 to enter a cell already used by this utility, 1 for new empty.
        Returns list of cells (path) or None."""
        srcs = sources[util]
        used = used_by_util[util]
        # start cells: empty-or-used cells adjacent to a source
        starts = []
        for s in srcs:
            for nb in neighbors(s, H, W):
                if nb not in blocked and nb not in other_blocked:
                    starts.append(nb)
        # goal: any cell adjacent to target (empty or used), but not the target itself
        goal_cells = set()
        for nb in neighbors(target, H, W):
            if nb not in blocked and nb not in other_blocked:
                goal_cells.add(nb)
        if not goal_cells:
            return None
        # Dijkstra over cells; dist counts NEW cells entered (0 for used cells)
        dist = {}
        prev = {}
        pq = []
        for st in starts:
            cost = 0 if st in used else 1
            if st not in dist or cost < dist[st]:
                dist[st] = cost
                prev[st] = None
                heapq.heappush(pq, (cost, st))
        best = None
        while pq:
            cost, cell = heapq.heappop(pq)
            if cost != dist.get(cell):
                continue
            if cell in goal_cells:
                best = cell
                break
            for nb in neighbors(cell, H, W):
                if nb in blocked or nb in other_blocked:
                    continue
                nc = cost + (0 if nb in used else 1)
                if nb not in dist or nc < dist[nb]:
                    dist[nb] = nc
                    prev[nb] = cell
                    heapq.heappush(pq, (nc, nb))
        if best is None:
            return None
        path = []
        cur = best
        while cur is not None:
            path.append(cur)
            cur = prev[cur]
        path.reverse()
        return path

    # try a few building orderings per utility; keep the best (fewest tiles)
    best_total = None
    best_detail = None
    for util in "PWD":
        needs = [(r, c) for (r, c, us) in buildings if util in us]
        if not needs:
            continue
        other_blocked = set()
        for u2 in "PWD":
            if u2 != util:
                other_blocked |= used_by_util[u2]
        util_paths = []
        ok = True
        # orderings: as listed, reversed, and a couple of rotations
        orderings = [needs, list(reversed(needs))]
        if len(needs) > 2:
            orderings.append([needs[1], needs[0]] + needs[2:])
            orderings.append([needs[-1]] + needs[:-1])
        best_for_util = None
        for order in orderings:
            saved = set(used_by_util[util])
            saved_deg = dict(degree)
            trial_paths = []
            good = True
            for tgt in order:
                p = dijkstra(util, tgt, other_blocked)
                if p is None:
                    good = False
                    break
                trial_paths.append(p)
                for cell in p:
                    used_by_util[util].add(cell)
            if good:
                total_new = len(used_by_util[util])
                if best_for_util is None or total_new < best_for_util[0]:
                    best_for_util = (total_new, trial_paths, set(used_by_util[util]))
                # restore for next ordering trial
                used_by_util[util] = saved
            else:
                used_by_util[util] = saved
        if best_for_util is None:
            return {"solvable": False, "reason": f"no path for utility {util}",
                    "par": None, "budget": None}
        _, util_paths, final_used = best_for_util
        used_by_util[util] = final_used
        paths[util] = util_paths
        all_used |= final_used

    # degree check: union of path edges per cell
    for util, ups in paths.items():
        for p in ups:
            # edges: source->first cell, between consecutive, last cell->building
            for i, cell in enumerate(p):
                nbrs = set()
                if i > 0:
                    nbrs.add(p[i - 1])
                if i < len(p) - 1:
                    nbrs.add(p[i + 1])
                degree.setdefault(cell, set()).update(nbrs)
    max_deg = max((len(v) for v in degree.values()), default=0)
    par = len(all_used)
    return {"solvable": True, "par": par, "budget": par + 4,
            "max_degree": max_deg, "degree_ok": max_deg <= 3,
            "paths": {u: [list(map(list, p)) for p in ps] for u, ps in paths.items()},
            "used_cells": sorted(map(list, all_used))}

def main():
    results = {}
    all_ok = True
    for n in sorted(LEVELS):
        name, rows = LEVELS[n]
        r = solve_level(rows)
        results[n] = {"name": name, "rows": rows, **{k: v for k, v in r.items() if k != "paths"}}
        status = "OK " if r.get("solvable") and r.get("degree_ok") else "FAIL"
        if status == "FAIL":
            all_ok = False
        print(f"L{n:2d} {name:14s} {status} par={r.get('par')} budget={r.get('budget')} "
              f"maxdeg={r.get('max_degree')} {r.get('reason','')}")
        if r.get("solvable") and r.get("paths"):
            for u, ps in r["paths"].items():
                print(f"      {u}: {['->'.join(f'({a},{b})' for a, b in p) for p in ps]}")
    print("ALL SOLVABLE" if all_ok else "SOME LEVELS FAIL — fix layouts")
    with open("/home/hatch/workspace/hackathons/cloud9/solver-results.json", "w") as f:
        json.dump(results, f, indent=1)
    return 0 if all_ok else 1

if __name__ == "__main__":
    sys.exit(main())
