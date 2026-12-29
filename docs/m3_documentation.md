# M3 Documentation: Bounds, Search Structures, and Branch and Bound Solver

This document covers the M3 codebase (`flood/bnb.py` and `tests/test_bnb.py`). Since we keep the Python files free of comments and docstrings, this guide explains what each function and class does, why each pruning and bounding rule is safe, and how M4 should call into M3.

---

## 1. Bounds and Greedy Upper Bound (`flood/bnb.py`)

### `greedy(board, state) -> list[int]`
*(Concept: `BB-UPPER`)*
Builds a complete solution quickly to give the solver its initial upper bound `U`.
- **How it works:** Works on a `copy_state(state)` so the caller's `state` is untouched. While the board is not solved, it calls `legal_moves(board, work)` to get the one-move `gain` for every colour, picks the colour with the largest gain (ties broken by lowest colour ID), applies it, and records it.
- **Why M4 also uses it:** When starting a new game, M4 calls `greedy` once to set the move limit (`len(greedy) + extra_moves` from `PRESETS`).
- **Complexity:** $O(N \cdot M)$ time and $O(N + M)$ space, where $M$ is the number of greedy moves.

### `cell_distances(board, state) -> list[int]`
Computes, for every cell on the board, the minimum number of colour changes needed to absorb that cell starting from the current flooded region.
- **How it works:** Runs a 0-1 BFS using a `collections.deque`.
  - Every cell already in `state.flooded` starts at distance `0` in the deque.
  - When stepping from cell `u` to neighbour `v`:
    - If `u` is unflooded and `board.cells[v] == board.cells[u]`, the step stays inside the same colour component and costs `0` (pushed to the front with `appendleft`).
    - Otherwise, the step costs `1` (pushed to the back with `append`). Note that any step out of the flooded region also costs `1`, even if the unflooded neighbour happens to have the same colour ID as `board.cells[u]`, because `board.cells` still holds the original colour of flooded cells rather than the region's current colour.
- **Complexity:** $O(N)$ time and $O(N)$ space.

### `lower_bound(board, state) -> int`
*(Concept: `BB-BOUND`)*
Estimates the fewest moves still required to solve the board without ever overestimating the true minimum.
- **How it works:** Returns `0` immediately if `is_solved(board, state)` is `True`. Otherwise, it runs `cell_distances(board, state)` and finds `farthest[k]`, the largest distance among unflooded cells of each remaining colour `k`. It sorts those positive distances in descending order as $f_1 \ge f_2 \ge \dots \ge f_m$ and returns $\max_{1 \le i \le m} (f_i - 1 + i)$.
- **Why it never overestimates:** Each move lowers any remaining cell's distance by at most `1`. After $f_i - 1$ moves, at least $i$ distinct colours still have unflooded cells left, and each of those $i$ colours needs its own move to be cleared.
- **Complexity:** $O(N + c \log c)$ time and $O(N + c)$ space.

---

## 2. Search State, Trails, and Limits

### `state_key(state) -> bytes`
Converts `state.flooded` into an immutable `bytes` object (`bytes(state.flooded)`, one byte per cell) so a flooded region can be used as a dictionary key in the dominance (`seen`) table.
- **Complexity:** $O(N)$ time and $O(N)$ space.

### `Node(state, g, trail)`
Represents one live node waiting in the Branch and Bound priority queue.
- Uses `__slots__ = ("state", "g", "trail")` to keep per-node memory overhead small.
- `state`: Independent `State` copy for this node.
- `g`: Number of moves taken from the root to reach this node.
- `trail`: Linked-tuple path history from the root.
- Stored in the min-heap as `(g + lb, counter, node)`. The monotonic `counter` (`itertools.count(1)`) breaks ties so Python never tries to compare two `Node` instances directly.

### `extend_trail(trail, moves)`
Appends a list of moves onto a parent's trail by chaining `(trail, colour)` pairs. Sibling and child nodes share their ancestor history without copying the full move list at every node.
- **Complexity:** $O(c)$ time and $O(c)$ space per child.

### `rebuild_path(trail) -> list[int]`
Walks backward through the `(parent, colour)` links from a node's trail, collects the colours, and reverses them into a chronological move list.
- **Complexity:** $O(U)$ time and $O(U)$ space.

### `limit_reached(nodes, node_limit, start, time_limit_s) -> bool`
Checks between node expansions whether the search has hit its budget: returns `True` if `nodes >= node_limit`, or if `time_limit_s is not None` and `time.perf_counter() - start >= time_limit_s`.
- **Complexity:** $O(1)$ time and $O(1)$ space.

---

## 3. Main Solver: `solve_bnb`

### `solve_bnb(board, state, node_limit=20000, time_limit_s=30) -> SolveResult`
Combines least-cost Branch and Bound (across nodes) with M2's Backtracking generator (within each node's expansion) to find the minimum move sequence from `state`.

- **Step-by-step flow:**
  1. **Initial upper bound (`BB-UPPER`):** Runs `greedy(board, state)` to get `best` and `U = len(best)`. If `U == 0`, returns `SolveResult` immediately with `status="solved"`, `moves=[]`, and `optimal=True`.
  2. **Root setup (`BB-BOUND`):** Copies `state` into the root `Node`, records `seen[state_key(root.state)] = 0`, and pushes `(lower_bound(board, root.state), 0, root)` onto `live`.
  3. **Least-cost selection (`BB-SELECT`):** Pops the node with the smallest `f = g + lb` from `live`. If `cost >= U`, no queued node can beat `best`, so the loop breaks and returns `optimal=True`.
  4. **Stale-node and limit checks:** Skips the popped node if `seen` already has a strictly smaller `g` for its flooded set. Checks `limit_reached`; if hit, returns `status="limit_hit"`, `best`, and `optimal=False`.
  5. **Child generation via M2:** Iterates `for moves, left in explore_children(board, work):`. Inside this loop, every early rejection uses `continue` (never `break` or `return`) so the generator resumes and runs `backtrack` to undo `work` before the next sibling.
  6. **Solution update (`BB-UPDATE`):** If `is_solved(board, work)` and `g < U`, updates `U` and `best = rebuild_path(node.trail) + moves`.
  7. **Constraint check (`BT-CONSTRAINT`):** Calls `passes_constraint(g, left, U)` before computing `lower_bound`. If false, increments `pruned_constraint` and skips the 0-1 BFS.
  8. **Dominance check (`BB-DOMINATE`):** Looks up `key = state_key(work)` in `seen`. If `g >= seen.get(key, inf)`, increments `pruned_dominance` and skips.
  9. **Lower bound & pruning (`BB-BOUND`, `BB-PRUNE`):** Computes `lb = lower_bound(board, work)`. If `g + lb >= U`, increments `pruned_bound` and skips.
  10. **Queue survivor:** Only children that survive all checks get copied (`copy_state(work)`), recorded in `seen[key] = g`, and pushed onto `live`.

- **How M4 calls M3:**
  - **New game (`/new`):** Calls `greedy(board, state)` once to compute the move limit.
  - **Hint (`/hint`):** Calls `solve_bnb(board, state, node_limit=2000)` and returns the first move (`None` if already solved) plus `optimal`.
  - **Solve game (`/solve`):** Calls `solve_bnb(board, state)` with the default `node_limit=20000` and `time_limit_s=30`.

---

## 4. Running M3 Tests

From the repository root:

```bash
python3 -m unittest discover -s tests -v
```

`tests/test_bnb.py` verifies `greedy`, hand-worked `cell_distances`, `lower_bound` admissibility, `state_key`, `Node`, trail reconstruction, `limit_reached`, `node_limit=0` behavior, state non-mutation, and exact agreement between `solve_bnb` and an independent BFS `brute_force_min_moves` across 3×3 to 6×6 seeded boards.
