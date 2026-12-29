import itertools
import time
from collections import deque
from heapq import heappop, heappush

from flood.backtracking import explore_children, passes_constraint
from flood.engine import apply_move, copy_state, is_solved, legal_moves
from flood.models import SolveResult


def greedy(board, state):
    work = copy_state(state)
    moves = []
    while not is_solved(board, work):
        gain, _ = legal_moves(board, work)
        best_colour = max(range(board.colours), key=lambda k: gain[k])
        apply_move(board, work, best_colour)
        moves.append(best_colour)
    return moves


def cell_distances(board, state):
    n2 = board.n * board.n
    inf = n2 + 1
    dist = [inf] * n2
    flooded = state.flooded
    cells = board.cells
    neighbours = board.neighbours
    dq = deque()
    for i, flag in enumerate(flooded):
        if flag:
            dist[i] = 0
            dq.append(i)
    while dq:
        u = dq.popleft()
        d = dist[u]
        u_flooded = flooded[u]
        u_col = cells[u]
        for v in neighbours[u]:
            cost = 0 if (not u_flooded and cells[v] == u_col) else 1
            nd = d + cost
            if nd < dist[v]:
                dist[v] = nd
                if cost == 0:
                    dq.appendleft(v)
                else:
                    dq.append(v)
    return dist


def lower_bound(board, state):
    if is_solved(board, state):
        return 0
    dist = cell_distances(board, state)
    farthest = [0] * board.colours
    flooded = state.flooded
    cells = board.cells
    for i, flag in enumerate(flooded):
        if not flag:
            col = cells[i]
            if dist[i] > farthest[col]:
                farthest[col] = dist[i]
    active = [f for f in farthest if f > 0]
    if not active:
        return 0
    active.sort(reverse=True)
    return max(f + idx for idx, f in enumerate(active))


def state_key(state):
    return bytes(state.flooded)


class Node:
    __slots__ = ("state", "g", "trail")

    def __init__(self, state, g, trail):
        self.state = state
        self.g = g
        self.trail = trail


def extend_trail(trail, moves):
    for colour in moves:
        trail = (trail, colour)
    return trail


def rebuild_path(trail):
    moves = []
    while trail is not None:
        trail, colour = trail
        moves.append(colour)
    moves.reverse()
    return moves


def limit_reached(nodes, node_limit, start, time_limit_s):
    if nodes >= node_limit:
        return True
    if time_limit_s is not None and time.perf_counter() - start >= time_limit_s:
        return True
    return False


class _SearchStats:
    __slots__ = (
        "nodes",
        "generated",
        "pruned_constraint",
        "pruned_bound",
        "pruned_dominance",
    )

    def __init__(self):
        self.nodes = 0
        self.generated = 0
        self.pruned_constraint = 0
        self.pruned_bound = 0
        self.pruned_dominance = 0


def solve_bnb(board, state, node_limit=20000, time_limit_s=30):
    start = time.perf_counter()
    best = greedy(board, state)
    greedy_len = len(best)
    U = greedy_len
    stats = _SearchStats()
    seen = {}

    def make_result(status, moves, optimal):
        return SolveResult(
            status=status,
            moves=moves,
            optimal=optimal,
            nodes=stats.nodes,
            generated=stats.generated,
            pruned_constraint=stats.pruned_constraint,
            pruned_bound=stats.pruned_bound,
            pruned_dominance=stats.pruned_dominance,
            stored=len(seen),
            greedy_moves=greedy_len,
            ms=(time.perf_counter() - start) * 1000.0,
        )

    if U == 0:
        return make_result("solved", [], True)

    root = Node(copy_state(state), g=0, trail=None)
    seen[state_key(root.state)] = 0
    live = [(lower_bound(board, root.state), 0, root)]
    order = itertools.count(1)
    inf = 10**9

    while live:
        cost, _, node = heappop(live)
        if cost >= U:
            break
        work = node.state
        if node.g > seen[state_key(work)]:
            continue
        if limit_reached(stats.nodes, node_limit, start, time_limit_s):
            return make_result("limit_hit", best, False)
        stats.nodes += 1

        for moves, left in explore_children(board, work):
            stats.generated += 1
            g = node.g + len(moves)
            if is_solved(board, work):
                if g < U:
                    U, best = g, rebuild_path(node.trail) + moves
                continue
            if not passes_constraint(g, left, U):
                stats.pruned_constraint += 1
                continue
            key = state_key(work)
            if g >= seen.get(key, inf):
                stats.pruned_dominance += 1
                continue
            lb = lower_bound(board, work)
            if g + lb >= U:
                stats.pruned_bound += 1
                continue
            seen[key] = g
            child = Node(copy_state(work), g, extend_trail(node.trail, moves))
            heappush(live, (g + lb, next(order), child))

    return make_result("solved", best, True)
