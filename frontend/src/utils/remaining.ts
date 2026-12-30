import type { GameStateReply } from "../types/game";

export interface Remaining {
  colour: number;
  /** Tiles of this colour the player has not captured yet. */
  left: number;
  /** `left` against the most common colour on the full board, 0 to 1. The
      yardstick never changes during a game, so the bars only shrink. */
  share: number;
}

/** What is left to capture, one entry per colour of the board. */
export function remainingTiles(
  state: Pick<GameStateReply, "board" | "flooded" | "colours">
): Remaining[] {
  const count = (cells: number[]) => {
    const totals = new Array<number>(state.colours).fill(0);
    for (const colour of cells) totals[colour] += 1;
    return totals;
  };
  const captured = new Set(state.flooded);
  const most = Math.max(...count(state.board));
  return count(state.board.filter((_, index) => !captured.has(index))).map(
    (left, colour) => ({ colour, left, share: left / most })
  );
}
