import { describe, expect, it } from "vitest";
import { CAPTURE } from "../animations/timings";
import { COLOUR_NOTES } from "../audio/sound";
import type { BoardVisualEffects, GameStateReply } from "../types/game";
import {
  computeRippleDistances,
  findPreviewCells,
  outlineClasses,
  tileAnimation,
  traceDfsTendril,
} from "../utils/boardEffects";
import { colourName, JEWELS } from "../utils/colours";
import { nextCursor } from "../utils/cursor";
import { moveTension, pickPrompt, resultTitle } from "../utils/messages";
import { addMoves, bestMove } from "../utils/moveLog";
import { remainingTiles } from "../utils/remaining";

const sampleState: GameStateReply = {
  gameId: "test-1",
  preset: "12-easy",
  n: 3,
  colours: 4,
  board: [
    0, 1, 1,
    2, 0, 1,
    2, 2, 3,
  ],
  flooded: [0],
  current: 0,
  movesUsed: 0,
  limit: 8,
  status: "playing",
  canUndo: false,
  canRedo: false,
};

describe("boardEffects", () => {
  it("computes BFS ripple distances ring by ring from previous frontier", () => {
    const floodedAfter = new Set([0, 1, 2, 5]);
    const dist = computeRippleDistances(3, floodedAfter, [1, 2, 5]);
    expect(dist.get(1)).toBe(0);
    expect(dist.get(2)).toBe(1);
    expect(dist.get(5)).toBe(2);
  });

  it("finds connected preview cells for a target colour", () => {
    const cells = findPreviewCells(sampleState, 1);
    expect(cells).toEqual([1, 2, 5]);
  });

  it("returns empty preview for current colour or finished game", () => {
    expect(findPreviewCells(sampleState, 0)).toEqual([]);
    expect(
      findPreviewCells({ ...sampleState, status: "won" }, 1)
    ).toEqual([]);
  });

  it("traces DFS tendril order for hint highlighting", () => {
    const order = traceDfsTendril(sampleState, 2);
    expect(Array.from(order.keys())).toEqual([3, 6, 7]);
  });
});

describe("tileAnimation", () => {
  const freshBoard: BoardVisualEffects = {
    turn: 1,
    cascade: true,
    rippleDistances: new Map(),
    removed: new Map(),
    quick: false,
    recolourFrom: null,
    tendrilOrder: new Map(),
  };

  it("shows a hint over the entrance animation of a fresh board", () => {
    const hinted = { ...freshBoard, tendrilOrder: new Map([[4, 2]]) };
    expect(tileAnimation(4, 3, hinted).className).toBe("tile-dfs-tendril");
    expect(tileAnimation(5, 3, hinted).className).toBe("tile-cascade");
  });

  it("shows a hint over tiles that were just undone", () => {
    const hinted = {
      ...freshBoard,
      cascade: false,
      removed: new Map([[4, 0], [5, 1]]),
      tendrilOrder: new Map([[4, 0]]),
    };
    expect(tileAnimation(4, 3, hinted).className).toBe("tile-dfs-tendril");
    expect(tileAnimation(5, 3, hinted).className).toBe("tile-undo");
  });
});

describe("messages", () => {
  it("names only the colours the board has", () => {
    expect(pickPrompt(4)).toContain("1–4");
    expect(pickPrompt(6)).toContain("1–6");
    expect(pickPrompt(8)).toContain("1–8");
  });

  it("names the end of the game", () => {
    expect(resultTitle("won")).toBe("Board Flooded");
    expect(resultTitle("lost")).toBe("Out of Moves");
  });
});

describe("a capture", () => {
  it("spreads outward by distance from the area", () => {
    const rippleDistances = computeRippleDistances(
      3,
      new Set([0, 1, 2, 5]),
      [1, 2, 5]
    );
    const effects: BoardVisualEffects = {
      turn: 1,
      cascade: false,
      rippleDistances,
      removed: new Map(),
      quick: false,
      recolourFrom: 0,
      tendrilOrder: new Map(),
    };
    const delay = (index: number) => tileAnimation(index, 3, effects).delayMs;
    expect(delay(2) - delay(1)).toBe(CAPTURE.step);
    expect(delay(5) - delay(2)).toBe(CAPTURE.step);
    expect(tileAnimation(0, 3, effects).className).toBe("");
  });
});

describe("JEWELS", () => {
  it("keeps the order of the colour ids", () => {
    expect(JEWELS.map((jewel) => jewel.name)).toEqual([
      "gold",
      "electric blue",
      "emerald",
      "ruby",
      "amethyst",
      "orange",
      "chrome silver",
      "obsidian",
    ]);
    // Every colour has a note of its own.
    expect(new Set(COLOUR_NOTES).size).toBe(JEWELS.length);
    expect(colourName(9)).toBe("colour 10");
  });
});

describe("the move log", () => {
  const [a, b, c] = [1, 2, 3].map((colour) => ({ colour, count: colour * 2 }));

  it("adds a move at the end", () => {
    expect(addMoves([a], 1, [b])).toEqual([a, b]);
  });

  it("drops undone moves once another move is played", () => {
    expect(addMoves([a, b], 1, [c])).toEqual([a, c]);
  });

  it("finds the first biggest capture", () => {
    expect(bestMove([2, 7, 3, 7])).toEqual({ index: 1, count: 7 });
    expect(bestMove([])).toBeNull();
  });
});

describe("remainingTiles", () => {
  const board = [0, 1, 1, 0, 2, 1, 1, 2, 0];
  const left = (flooded: number[]) =>
    remainingTiles({ board, flooded, colours: 4 }).map((entry) => entry.left);

  it("counts every colour without the captured tiles", () => {
    expect(left([0])).toEqual([2, 4, 2, 0]);
    expect(left([0, 1, 2, 5])).toEqual([2, 1, 2, 0]);
    expect(left([0, 1, 2, 3, 4, 5, 6, 7, 8])).toEqual([0, 0, 0, 0]);
  });

  it("measures the bars against the full board, so they only shrink", () => {
    const share = (flooded: number[]) =>
      remainingTiles({ board, flooded, colours: 4 })[1].share;
    expect(share([0])).toBe(1);
    expect(share([0, 1, 2, 5])).toBe(0.25);
  });
});

describe("outlineClasses", () => {
  // The top row and the left column of a 3 by 3 board.
  const area = new Set([0, 1, 2, 3, 6]);

  it("draws the open sides", () => {
    expect(outlineClasses(3, area, 0, 1)).toBe("edge-top edge-bottom");
  });

  it("fills the corner where the outline turns inwards", () => {
    expect(outlineClasses(3, area, 0, 0)).toBe("edge-top edge-left nook-br");
  });
});

describe("moveTension", () => {
  it("moves from calm to low to critical as moves run out", () => {
    expect(moveTension(0, 13)).toBe("calm");
    expect(moveTension(8, 13)).toBe("low");
    expect(moveTension(11, 13)).toBe("critical");
    expect(moveTension(13, 13)).toBe("critical");
  });

  it("stays calm before a board has loaded", () => {
    expect(moveTension(0, 0)).toBe("calm");
  });
});

describe("nextCursor", () => {
  it("moves one tile and stops at the edges", () => {
    expect(nextCursor(4, 3, "ArrowUp")).toBe(1);
    expect(nextCursor(4, 3, "ArrowRight")).toBe(5);
    expect(nextCursor(5, 3, "ArrowRight")).toBe(5);
    expect(nextCursor(0, 3, "ArrowLeft")).toBe(0);
    expect(nextCursor(7, 3, "ArrowDown")).toBe(7);
  });

  it("jumps along the row and ignores other keys", () => {
    expect(nextCursor(4, 3, "Home")).toBe(3);
    expect(nextCursor(4, 3, "End")).toBe(5);
    expect(nextCursor(4, 3, "a")).toBeNull();
  });
});
