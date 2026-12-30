/** One entry of the move log. */
export interface LoggedMove {
  colour: number;
  /** Tiles the move captured. */
  count: number;
}

/**
 * Adds moves after the first `used` ones. Undo and redo never change the list,
 * only how much of it counts; playing on from an undone position drops the
 * moves that were undone.
 */
export function addMoves(
  log: LoggedMove[],
  used: number,
  moves: LoggedMove[]
): LoggedMove[] {
  return [...log.slice(0, used), ...moves];
}

/** The most tiles taken in one move, and the first move that took them. */
export function bestMove(
  counts: number[]
): { index: number; count: number } | null {
  if (counts.length === 0) return null;
  const count = Math.max(...counts);
  return { index: counts.indexOf(count), count };
}
