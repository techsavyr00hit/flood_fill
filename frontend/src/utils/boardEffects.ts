import { CAPTURE, DROP, REWIND } from "../animations/timings";
import type {
  BoardVisualEffects,
  Capture,
  GameStateReply,
} from "../types/game";

/** A capture of this share of the board earns "Brilliant!". */
const BIG_CAPTURE_SHARE = 0.15;

export function tileAnimation(
  index: number,
  n: number,
  effects: BoardVisualEffects
): { className: string; delayMs: number } {
  const diagonal = Math.floor(index / n) + (index % n);

  // The hint comes first: cascade and undo effects stay set after they finish
  // playing, so they would otherwise hide a hint requested afterwards.
  if (effects.tendrilOrder.has(index)) {
    return { className: "tile-dfs-tendril", delayMs: 0 };
  }
  if (effects.cascade) {
    return { className: "tile-cascade", delayMs: diagonal * DROP.step };
  }
  const ripple = effects.rippleDistances.get(index);
  if (ripple !== undefined) {
    return {
      className: "tile-absorb",
      delayMs: effects.quick
        ? ripple * REWIND.step
        : CAPTURE.start + ripple * CAPTURE.step,
    };
  }
  const order = effects.removed.get(index);
  if (order !== undefined) {
    return { className: "tile-undo", delayMs: order * REWIND.step };
  }
  return { className: "", delayMs: 0 };
}

/** The farthest distance in a set of rings, or 0 if there are none. */
export function lastRing(distances: Map<number, number>): number {
  return Math.max(0, ...distances.values());
}

/** Turns "near tiles first" into "far tiles first", for undo. */
export function reverseRings(
  distances: Map<number, number>
): Map<number, number> {
  const last = lastRing(distances);
  return new Map(
    Array.from(distances, ([index, distance]) => [index, last - distance])
  );
}

/** Size and middle of a capture, or null if nothing was captured. */
export function describeCapture(
  n: number,
  added: number[]
): Omit<Capture, "id"> | null {
  if (added.length === 0) return null;
  // Kept off the edges, where the label would be cut off.
  const middle = (positions: number[]) => {
    const sum = positions.reduce((total, position) => total + position, 0);
    return Math.min(0.78, Math.max(0.22, (sum / positions.length + 0.5) / n));
  };
  return {
    count: added.length,
    big: added.length >= n * n * BIG_CAPTURE_SHARE,
    x: middle(added.map((index) => index % n)),
    y: middle(added.map((index) => Math.floor(index / n))),
  };
}

export function computeRippleDistances(
  n: number,
  floodedSet: Set<number>,
  added: number[]
): Map<number, number> {
  const addedSet = new Set(added);
  const dist = new Map<number, number>();
  const queue: number[] = [];

  for (const idx of added) {
    const r = Math.floor(idx / n);
    const c = idx % n;
    const touchesOld =
      (r > 0 && floodedSet.has(idx - n) && !addedSet.has(idx - n)) ||
      (r + 1 < n && floodedSet.has(idx + n) && !addedSet.has(idx + n)) ||
      (c > 0 && floodedSet.has(idx - 1) && !addedSet.has(idx - 1)) ||
      (c + 1 < n && floodedSet.has(idx + 1) && !addedSet.has(idx + 1));
    if (touchesOld) {
      dist.set(idx, 0);
      queue.push(idx);
    }
  }

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head];
    head += 1;
    const d = dist.get(cur) ?? 0;
    const r = Math.floor(cur / n);
    const c = cur % n;
    const neighbours: number[] = [];
    if (r > 0) neighbours.push(cur - n);
    if (r + 1 < n) neighbours.push(cur + n);
    if (c > 0) neighbours.push(cur - 1);
    if (c + 1 < n) neighbours.push(cur + 1);
    for (const nb of neighbours) {
      if (addedSet.has(nb) && !dist.has(nb)) {
        dist.set(nb, d + 1);
        queue.push(nb);
      }
    }
  }

  return dist;
}

export function findPreviewCells(
  state: GameStateReply | null,
  targetColour: number | null
): number[] {
  if (!state || targetColour === null) return [];
  if (targetColour === state.current || state.status !== "playing") return [];

  const n = state.n;
  const visited = new Set(state.flooded);
  const queue: number[] = [];
  const gained: number[] = [];

  for (const idx of state.flooded) {
    const r = Math.floor(idx / n);
    const c = idx % n;
    const neighbours: number[] = [];
    if (r > 0) neighbours.push(idx - n);
    if (r + 1 < n) neighbours.push(idx + n);
    if (c > 0) neighbours.push(idx - 1);
    if (c + 1 < n) neighbours.push(idx + 1);
    for (const nb of neighbours) {
      if (!visited.has(nb) && state.board[nb] === targetColour) {
        visited.add(nb);
        queue.push(nb);
        gained.push(nb);
      }
    }
  }

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head];
    head += 1;
    const r = Math.floor(cur / n);
    const c = cur % n;
    const neighbours: number[] = [];
    if (r > 0) neighbours.push(cur - n);
    if (r + 1 < n) neighbours.push(cur + n);
    if (c > 0) neighbours.push(cur - 1);
    if (c + 1 < n) neighbours.push(cur + 1);
    for (const nb of neighbours) {
      if (!visited.has(nb) && state.board[nb] === targetColour) {
        visited.add(nb);
        queue.push(nb);
        gained.push(nb);
      }
    }
  }

  return gained;
}

/**
 * Which parts of the area's outline a tile draws: its open sides, and a square
 * in each corner where the outline turns inwards around it.
 */
export function outlineClasses(
  n: number,
  flooded: Set<number>,
  row: number,
  col: number
): string {
  const open = (r: number, c: number) =>
    r < 0 || r >= n || c < 0 || c >= n || !flooded.has(r * n + c);
  const top = open(row - 1, col);
  const right = open(row, col + 1);
  const bottom = open(row + 1, col);
  const left = open(row, col - 1);

  const classes: string[] = [];
  if (top) classes.push("edge-top");
  if (right) classes.push("edge-right");
  if (bottom) classes.push("edge-bottom");
  if (left) classes.push("edge-left");
  if (!top && !left && open(row - 1, col - 1)) classes.push("nook-tl");
  if (!top && !right && open(row - 1, col + 1)) classes.push("nook-tr");
  if (!bottom && !right && open(row + 1, col + 1)) classes.push("nook-br");
  if (!bottom && !left && open(row + 1, col - 1)) classes.push("nook-bl");
  return classes.join(" ");
}

export function traceDfsTendril(
  state: GameStateReply | null,
  targetColour: number | null
): Map<number, number> {
  const order = new Map<number, number>();
  if (
    !state ||
    targetColour === null ||
    targetColour === state.current ||
    state.status !== "playing"
  ) {
    return order;
  }

  const n = state.n;
  const visited = new Set(state.flooded);
  const stack: number[] = [];

  for (const idx of state.flooded) {
    const r = Math.floor(idx / n);
    const c = idx % n;
    const neighbours: number[] = [];
    if (r > 0) neighbours.push(idx - n);
    if (r + 1 < n) neighbours.push(idx + n);
    if (c > 0) neighbours.push(idx - 1);
    if (c + 1 < n) neighbours.push(idx + 1);
    for (const nb of neighbours) {
      if (!visited.has(nb) && state.board[nb] === targetColour) {
        visited.add(nb);
        stack.push(nb);
      }
    }
  }

  let step = 0;
  while (stack.length > 0) {
    const cur = stack.pop()!;
    order.set(cur, step);
    step += 1;
    const r = Math.floor(cur / n);
    const c = cur % n;
    const neighbours: number[] = [];
    if (r > 0) neighbours.push(cur - n);
    if (r + 1 < n) neighbours.push(cur + n);
    if (c > 0) neighbours.push(cur - 1);
    if (c + 1 < n) neighbours.push(cur + 1);
    for (const nb of neighbours) {
      if (!visited.has(nb) && state.board[nb] === targetColour) {
        visited.add(nb);
        stack.push(nb);
      }
    }
  }

  return order;
}
