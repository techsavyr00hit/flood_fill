import { describe, expect, it } from "vitest";
import {
  applyMove,
  bestMoveAhead,
  boardFromCells,
  captureGains,
  copyState,
  greedyMoves,
  initialState,
  isSolved,
  makeBoard,
  undoMove,
} from "../engine/engine";
import {
  createSession,
  describeSession,
  hintFor,
  playMove,
  redoLast,
  restart,
  solveGreedily,
  SPARE_MOVES,
  undoLast,
} from "../engine/localGame";
import * as game from "../services/game";

const small = boardFromCells(3, 4, [
  0, 0, 1,
  2, 1, 1,
  2, 3, 0,
]);
const newSmall = () => createSession("12-7", small);
const area = (flooded: Uint8Array) =>
  [...flooded.keys()].filter((id) => flooded[id]);

describe("makeBoard", () => {
  it("fills the board with every colour and repeats for the same seed", () => {
    for (const [n, colours] of [[12, 7], [12, 8], [16, 8]]) {
      const board = makeBoard(n, colours, 42);
      expect(board.cells).toHaveLength(n * n);
      expect([...new Set(board.cells)].sort()).toEqual(
        Array.from({ length: colours }, (_, i) => i)
      );
      expect(makeBoard(n, colours, 42).cells).toEqual(board.cells);
      expect(makeBoard(n, colours, 43).cells).not.toEqual(board.cells);
    }
  });

  it("copies neighbours when clustered", () => {
    const board = makeBoard(12, 8, 1, 1);
    expect(new Set(board.cells).size).toBe(1);
  });
});

describe("flood fill", () => {
  it("starts with the top-left tile and what it touches in its colour", () => {
    expect(area(initialState(small).flooded)).toEqual([0, 1]);
  });

  it("adds touching tiles of the colour, but not diagonal or far ones", () => {
    const state = initialState(small);
    expect(applyMove(small, state, 1).sort()).toEqual([2, 4, 5]);
    expect(state.count).toBe(5);
    // Tile 8 is colour 0 and touches tile 5, so it joins now.
    expect(applyMove(small, state, 0)).toEqual([8]);
  });

  it("is put back exactly by undoMove", () => {
    const state = initialState(small);
    const before = copyState(state);
    undoMove(state, applyMove(small, state, 1));
    expect(state).toEqual(before);
  });

  it("reports the gain of each colour as a move would", () => {
    const board = makeBoard(16, 8, 7);
    const state = initialState(board);
    for (const move of greedyMoves(board, state).slice(0, 6)) {
      const gains = captureGains(board, state);
      gains.forEach((gain, colour) => {
        const work = copyState(state);
        expect(applyMove(board, work, colour)).toHaveLength(gain);
      });
      applyMove(board, state, move);
    }
  });
});

describe("greedyMoves", () => {
  it("takes the biggest capture, lowest number first, and finishes", () => {
    expect(greedyMoves(small, initialState(small))).toEqual([1, 2, 0, 3]);
    for (const seed of [1, 2, 3]) {
      const board = makeBoard(16, 8, seed);
      const state = initialState(board);
      for (const move of greedyMoves(board, state)) {
        const gains = captureGains(board, state);
        expect(gains[move]).toBe(Math.max(...gains));
        applyMove(board, state, move);
      }
      expect(isSolved(board, state)).toBe(true);
    }
  });
});

describe("the move limit", () => {
  it("is the greedy solution plus 3", () => {
    expect(SPARE_MOVES).toBe(3);
    expect(newSmall().limit).toBe(4 + 3);
    const board = makeBoard(12, 7, 9);
    expect(createSession("12-7", board).limit).toBe(
      greedyMoves(board, initialState(board)).length + 3
    );
  });
});

describe("a local game", () => {
  it("answers in the shape of the server", () => {
    expect(describeSession(newSmall())).toEqual({
      gameId: expect.stringMatching(/^local-/),
      preset: "12-7",
      n: 3,
      colours: 4,
      board: [...small.cells],
      flooded: [0, 1],
      current: 0,
      movesUsed: 0,
      limit: 7,
      status: "playing",
      canUndo: false,
      canRedo: false,
    });
  });

  it("undoes, redoes and restarts", () => {
    const session = newSmall();
    const start = describeSession(session);
    const one = playMove(session, 1);
    const { added, ...afterOne } = one;
    expect(added).toHaveLength(3);
    const { added: _, ...afterTwo } = playMove(session, 2);

    expect(undoLast(session)).toEqual({ ...afterOne, canRedo: true });
    expect(undoLast(session)).toEqual({ ...start, canRedo: true });
    expect(undoLast(session)).toEqual({ ...start, canRedo: true });
    expect(redoLast(session)).toEqual({ ...afterOne, canRedo: true });
    expect(redoLast(session)).toEqual(afterTwo);

    undoLast(session);
    expect(playMove(session, 3).canRedo).toBe(false);
    expect(restart(session)).toEqual(start);
  });

  it("refuses the current colour, unknown colours and finished games", () => {
    const session = newSmall();
    expect(() => playMove(session, 0)).toThrow("Cannot pick the current colour");
    expect(() => playMove(session, 4)).toThrow("Invalid colour");
    expect(session.history).toHaveLength(0);
    for (const colour of [1, 0, 2, 3]) playMove(session, colour);
    expect(() => playMove(session, 0)).toThrow("already finished");
  });

  it("is won when the board is one colour, even on the last move", () => {
    const session = newSmall();
    session.limit = 4;
    for (const colour of [1, 0, 2]) {
      expect(playMove(session, colour).status).toBe("playing");
    }
    expect(playMove(session, 3)).toMatchObject({ status: "won", movesUsed: 4 });
  });

  it("is lost when the moves run out, and undo brings it back", () => {
    const session = newSmall();
    for (let i = 0; i < session.limit - 1; i += 1) {
      expect(playMove(session, i % 2 ? 0 : 1).status).toBe("playing");
    }
    expect(playMove(session, 1)).toMatchObject({
      status: "lost",
      movesUsed: session.limit,
    });
    expect(undoLast(session).status).toBe("playing");
  });

  it("solves from where the player is, as the computer", () => {
    const session = newSmall();
    playMove(session, 2);
    const { moves, steps, optimal, state } = solveGreedily(session);
    expect(optimal).toBe(false);
    expect(steps.map((step) => step.colour)).toEqual(moves);
    expect(state).toMatchObject({
      status: "solved_by_computer",
      movesUsed: 1 + moves.length,
    });
    expect(state.flooded).toHaveLength(9);
  });
});

describe("the hint", () => {
  it("prefers a small capture that opens a bigger one", () => {
    // Colour 1 captures two tiles; colour 2 only one, but opens six more.
    const board = boardFromCells(4, 4, [
      0, 1, 1, 0,
      2, 0, 0, 2,
      3, 3, 3, 0,
      3, 3, 3, 0,
    ]);
    const state = initialState(board);
    expect(captureGains(board, state)).toEqual([0, 2, 1, 0]);
    expect(bestMoveAhead(board, state, 1)).toBe(1);
    expect(bestMoveAhead(board, state, 2)).toBe(2);
  });

  it("captures at least as much in 3 moves as greedy does", () => {
    for (const seed of [4, 5, 6]) {
      const board = makeBoard(12, 8, seed);
      const state = initialState(board);
      const greedy = copyState(state);
      for (const move of greedyMoves(board, state).slice(0, 3)) {
        applyMove(board, greedy, move);
      }
      // Follow the hint, looking as far ahead as is left of the three moves.
      for (const depth of [3, 2, 1]) {
        applyMove(board, state, bestMoveAhead(board, state, depth)!);
      }
      expect(state.count).toBeGreaterThanOrEqual(greedy.count);
    }
  });

  it("finishes at once when it can, and has nothing to say afterwards", () => {
    const session = newSmall();
    for (const colour of [1, 0, 2]) playMove(session, colour);
    expect(hintFor(session)).toMatchObject({ colour: 3, optimal: false });
    playMove(session, 3);
    expect(hintFor(session).colour).toBeNull();
  });
});

describe("services/game", () => {
  it("runs the 7 and 8 colour boards without the server", async () => {
    for (const [preset, n, colours] of [
      ["12-7", 12, 7],
      ["12-8", 12, 8],
      ["16-8", 16, 8],
    ] as const) {
      const state = await game.newGame(preset, 5);
      expect(state).toMatchObject({ preset, n, colours, status: "playing" });
      const again = await game.newGame(preset, 5);
      expect(again.board).toEqual(state.board);
      // The first game is gone, as an old one is after a server restart.
      await expect(game.undo(state.gameId)).rejects.toThrow("Unknown gameId");
    }
  });
});
