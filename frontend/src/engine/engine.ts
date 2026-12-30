/**
 * The rules of the game, ported from flood/engine.py and greedy() in app.py.
 * Tiles are numbered row by row from the top left. A State is the player's
 * area; the board itself never changes.
 */

export interface Board {
  n: number;
  colours: number;
  cells: readonly number[];
  neighbours: readonly (readonly number[])[];
}

export interface State {
  flooded: Uint8Array;
  count: number;
}

function buildNeighbours(n: number): number[][] {
  return Array.from({ length: n * n }, (_, id) => {
    const row = Math.floor(id / n);
    const col = id % n;
    const near: number[] = [];
    if (row > 0) near.push(id - n);
    if (row < n - 1) near.push(id + n);
    if (col > 0) near.push(id - 1);
    if (col < n - 1) near.push(id + 1);
    return near;
  });
}

export function boardFromCells(
  n: number,
  colours: number,
  cells: readonly number[]
): Board {
  return { n, colours, cells, neighbours: buildNeighbours(n) };
}

/** Numbers from 0 up to 1 that are always the same for the same seed. */
function seededRandom(seed: number): () => number {
  // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * `cluster` is the chance that a tile copies the one to its left or above
 * instead of taking a random colour.
 */
export function makeBoard(
  n: number,
  colours: number,
  seed: number,
  cluster = 0
): Board {
  const random = seededRandom(seed);
  const below = (limit: number) => Math.floor(random() * limit);
  const cells: number[] = [];
  for (let row = 0; row < n; row += 1) {
    for (let col = 0; col < n; col += 1) {
      const options: number[] = [];
      if (col > 0) options.push(cells[cells.length - 1]);
      if (row > 0) options.push(cells[(row - 1) * n + col]);
      const copies = options.length > 0 && cluster > 0 && random() < cluster;
      cells.push(copies ? options[below(options.length)] : below(colours));
    }
  }
  return boardFromCells(n, colours, cells);
}

/** The top-left tile and everything of its colour that it touches. */
export function initialState(board: Board): State {
  const flooded = new Uint8Array(board.n * board.n);
  flooded[0] = 1;
  const state = { flooded, count: 1 };
  applyMove(board, state, board.cells[0]);
  return state;
}

export function copyState(state: State): State {
  return { flooded: state.flooded.slice(), count: state.count };
}

/** Changes `state` and returns the tiles that joined, nearest first. */
export function applyMove(board: Board, state: State, colour: number): number[] {
  const { flooded } = state;
  const queue: number[] = [];
  flooded.forEach((inside, id) => {
    if (inside) queue.push(id);
  });
  const added: number[] = [];
  for (let head = 0; head < queue.length; head += 1) {
    for (const next of board.neighbours[queue[head]]) {
      if (!flooded[next] && board.cells[next] === colour) {
        flooded[next] = 1;
        added.push(next);
        queue.push(next);
      }
    }
  }
  state.count += added.length;
  return added;
}

export function undoMove(state: State, added: readonly number[]): void {
  for (const id of added) state.flooded[id] = 0;
  state.count -= added.length;
}

/** How many tiles each colour would capture right now. */
export function captureGains(board: Board, state: State): number[] {
  const gains = new Array<number>(board.colours).fill(0);
  const seen = state.flooded.slice();
  const queue: number[] = [];
  state.flooded.forEach((inside, id) => {
    if (inside) queue.push(id);
  });
  // Each captured patch is followed to its end from the tile that touches the
  // area, so tiles further along must share the colour they were reached by.
  const areaSize = queue.length;
  for (let head = 0; head < queue.length; head += 1) {
    const id = queue[head];
    for (const next of board.neighbours[id]) {
      const colour = board.cells[next];
      if (seen[next] || (head >= areaSize && colour !== board.cells[id])) {
        continue;
      }
      seen[next] = 1;
      gains[colour] += 1;
      queue.push(next);
    }
  }
  return gains;
}

export function isSolved(board: Board, state: State): boolean {
  return state.count === board.n * board.n;
}

/**
 * Always takes the colour that captures the most, the lowest number on a tie,
 * until the board is one colour. Quick, but often not the shortest way.
 */
export function greedyMoves(board: Board, state: State): number[] {
  const work = copyState(state);
  const moves: number[] = [];
  while (!isSolved(board, work)) {
    const gains = captureGains(board, work);
    const best = gains.indexOf(Math.max(...gains));
    applyMove(board, work, best);
    moves.push(best);
  }
  return moves;
}

/**
 * The first move of whichever `depth` moves capture the most tiles together.
 * Finishing the board early beats everything; on a tie the bigger first
 * capture wins, then the lower number. Null once the board is solved.
 */
export function bestMoveAhead(
  board: Board,
  state: State,
  depth: number
): number | null {
  const work = copyState(state);
  const total = board.n * board.n;

  const reach = (left: number): number => {
    // One more tile for every move to spare, so sooner is better.
    if (isSolved(board, work)) return total + left;
    if (left === 0) return work.count;
    const gains = captureGains(board, work);
    if (left === 1) return work.count + Math.max(...gains);
    let best = work.count;
    gains.forEach((gain, colour) => {
      if (gain === 0) return;
      const added = applyMove(board, work, colour);
      best = Math.max(best, reach(left - 1));
      undoMove(work, added);
    });
    return best;
  };

  let choice: number | null = null;
  let bestReach = -1;
  let bestGain = 0;
  captureGains(board, work).forEach((gain, colour) => {
    if (gain === 0) return;
    const added = applyMove(board, work, colour);
    const reached = reach(depth - 1);
    undoMove(work, added);
    if (reached > bestReach || (reached === bestReach && gain > bestGain)) {
      choice = colour;
      bestReach = reached;
      bestGain = gain;
    }
  });
  return choice;
}
