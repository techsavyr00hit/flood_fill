import time
import unittest
from collections import deque

from flood.bnb import (
    Node,
    cell_distances,
    extend_trail,
    greedy,
    limit_reached,
    lower_bound,
    rebuild_path,
    solve_bnb,
    state_key,
)
from flood.engine import (
    apply_move,
    build_neighbours,
    copy_state,
    initial_state,
    is_solved,
    legal_moves,
    make_board,
)
from flood.models import Board


def brute_force_min_moves(board, state):
    if is_solved(board, state):
        return 0
    seen = {state_key(state)}
    q = deque([(state, 0)])
    while q:
        curr, dist = q.popleft()
        gain, _ = legal_moves(board, curr)
        for col in range(board.colours):
            if gain[col] == 0:
                continue
            nxt = copy_state(curr)
            apply_move(board, nxt, col)
            if is_solved(board, nxt):
                return dist + 1
            key = state_key(nxt)
            if key not in seen:
                seen.add(key)
                q.append((nxt, dist + 1))
    return -1


class TestBnbHelpers(unittest.TestCase):
    def test_greedy_solves_board_and_preserves_state(self):
        board = make_board(5, 4, seed=11, cluster=0.4)
        state = initial_state(board)
        snapshot = copy_state(state)
        moves = greedy(board, state)
        self.assertEqual(bytes(state.flooded), bytes(snapshot.flooded))
        self.assertEqual(state.count, snapshot.count)
        self.assertGreater(len(moves), 0)
        work = copy_state(state)
        for colour in moves:
            apply_move(board, work, colour)
        self.assertTrue(is_solved(board, work))

    def test_greedy_on_solved_board(self):
        board = Board(n=2, colours=2, cells=(0, 0, 0, 0), neighbours=build_neighbours(2))
        state = initial_state(board)
        self.assertEqual(greedy(board, state), [])

    def test_cell_distances_hand_worked_3x3(self):
        cells = (
            0, 1, 1,
            2, 2, 1,
            0, 2, 0,
        )
        board = Board(n=3, colours=3, cells=cells, neighbours=build_neighbours(3))
        state = initial_state(board)
        expected = [
            0, 1, 1,
            1, 1, 1,
            2, 1, 2,
        ]
        self.assertEqual(cell_distances(board, state), expected)

    def test_lower_bound_solved_and_admissible(self):
        solved_board = Board(n=2, colours=2, cells=(1, 1, 1, 1), neighbours=build_neighbours(2))
        self.assertEqual(lower_bound(solved_board, initial_state(solved_board)), 0)

        cells = (
            0, 1, 1,
            2, 2, 1,
            0, 2, 0,
        )
        board = Board(n=3, colours=3, cells=cells, neighbours=build_neighbours(3))
        state = initial_state(board)
        lb = lower_bound(board, state)
        self.assertEqual(lb, 3)

    def test_state_key_and_node_slots(self):
        board = make_board(3, 3, seed=7)
        s1 = initial_state(board)
        s2 = copy_state(s1)
        self.assertEqual(state_key(s1), state_key(s2))
        apply_move(board, s2, (board.cells[0] + 1) % board.colours)
        if s2.count > s1.count:
            self.assertNotEqual(state_key(s1), state_key(s2))
        node = Node(s1, 0, None)
        self.assertIs(node.state, s1)
        self.assertEqual(node.g, 0)
        self.assertIsNone(node.trail)

    def test_trail_extend_and_rebuild(self):
        t1 = extend_trail(None, [1, 2])
        self.assertEqual(rebuild_path(t1), [1, 2])
        t2 = extend_trail(t1, [0])
        t3 = extend_trail(t1, [3, 1])
        self.assertEqual(rebuild_path(t2), [1, 2, 0])
        self.assertEqual(rebuild_path(t3), [1, 2, 3, 1])
        self.assertEqual(rebuild_path(None), [])

    def test_limit_reached(self):
        now = time.perf_counter()
        self.assertTrue(limit_reached(0, 0, now, 30))
        self.assertFalse(limit_reached(5, 100, now, 30))
        self.assertFalse(limit_reached(5, 100, now, None))
        self.assertTrue(limit_reached(1, 100, now - 2.0, 1.0))


class TestSolveBnb(unittest.TestCase):
    def test_solve_already_solved_board(self):
        board = Board(n=2, colours=2, cells=(0, 0, 0, 0), neighbours=build_neighbours(2))
        state = initial_state(board)
        res = solve_bnb(board, state)
        self.assertEqual(res.status, "solved")
        self.assertEqual(res.moves, [])
        self.assertTrue(res.optimal)
        self.assertEqual(res.greedy_moves, 0)
        self.assertEqual(res.nodes, 0)

    def test_solve_preserves_caller_state(self):
        board = make_board(4, 4, seed=23, cluster=0.2)
        state = initial_state(board)
        snapshot = copy_state(state)
        res = solve_bnb(board, state)
        self.assertEqual(bytes(state.flooded), bytes(snapshot.flooded))
        self.assertEqual(state.count, snapshot.count)
        self.assertTrue(res.optimal)
        work = copy_state(state)
        for col in res.moves:
            apply_move(board, work, col)
        self.assertTrue(is_solved(board, work))

    def test_solve_node_limit_zero_returns_greedy(self):
        board = make_board(6, 5, seed=42, cluster=0.0)
        state = initial_state(board)
        g_moves = greedy(board, state)
        lb = lower_bound(board, state)
        res = solve_bnb(board, state, node_limit=0)
        self.assertEqual(res.moves, g_moves)
        self.assertEqual(res.greedy_moves, len(g_moves))
        if lb >= len(g_moves):
            self.assertEqual(res.status, "solved")
            self.assertTrue(res.optimal)
        else:
            self.assertEqual(res.status, "limit_hit")
            self.assertFalse(res.optimal)

    def test_solve_matches_brute_force_small_boards(self):
        cases = [
            (3, 3, 0.0, range(10)),
            (4, 4, 0.2, range(10)),
            (5, 4, 0.4, range(8)),
            (6, 4, 0.55, range(5)),
        ]
        for n, colours, cluster, seeds in cases:
            for seed in seeds:
                board = make_board(n, colours, seed=seed, cluster=cluster)
                state = initial_state(board)
                expected_min = brute_force_min_moves(board, state)
                lb = lower_bound(board, state)
                self.assertLessEqual(lb, expected_min)
                res = solve_bnb(board, state)
                self.assertEqual(res.status, "solved")
                self.assertTrue(res.optimal)
                self.assertEqual(len(res.moves), expected_min)
                self.assertLessEqual(len(res.moves), res.greedy_moves)
                work = copy_state(state)
                for col in res.moves:
                    apply_move(board, work, col)
                self.assertTrue(is_solved(board, work))

    def test_solve_beats_greedy_when_greedy_is_suboptimal(self):
        for seed in range(40):
            board = make_board(5, 4, seed=seed, cluster=0.0)
            state = initial_state(board)
            res = solve_bnb(board, state)
            self.assertTrue(res.optimal)
            if len(res.moves) < res.greedy_moves:
                return
        self.fail("Expected at least one 5x5 board where solve_bnb beats greedy")


if __name__ == "__main__":
    unittest.main()