/** Boards the server makes and keeps. */
export type ServerPreset = "12-easy" | "12-hard" | "16-easy" | "16-hard";
/** Boards that run in the browser: size, then number of colours. */
export type LocalPreset = "12-7" | "12-8" | "16-8";
export type PresetKey = ServerPreset | LocalPreset;

export type GameStatus = "playing" | "won" | "lost" | "solved_by_computer";

export type MessageTone = "neutral" | "win" | "loss" | "hint" | "error";

export interface GameStateReply {
  gameId: string;
  preset: PresetKey;
  n: number;
  colours: number;
  board: number[];
  flooded: number[];
  current: number;
  movesUsed: number;
  limit: number;
  status: GameStatus;
  canUndo: boolean;
  canRedo: boolean;
}

export interface MoveReply extends GameStateReply {
  added: number[];
}

export interface HintReply {
  colour: number | null;
  optimal: boolean;
  /** Set when the hint comes from looking this many moves ahead. */
  movesAhead?: number;
}

export interface SolveStep {
  colour: number;
  added: number[];
}

/** The part of a solution the game plays back. */
export interface Solution {
  moves: number[];
  steps: SolveStep[];
  optimal: boolean;
  /** Set when it always took the biggest capture, without searching. */
  greedy?: boolean;
  state: GameStateReply;
}

export interface SolveReply extends Solution {
  status: "solved" | "limit_hit";
  nodes: number;
  generated: number;
  prunedConstraint: number;
  prunedBound: number;
  prunedDominance: number;
  stored: number;
  greedyMoves: number;
  fitsLimit: boolean;
  ms: number;
  peakKB: number | null;
}

export interface BoardVisualEffects {
  /** Goes up with every action. Odd and even restart the tile animations. */
  turn: number;
  /** A fresh board: every tile drops in. */
  cascade: boolean;
  /** Tiles just captured, with their distance from the old area. */
  rippleDistances: Map<number, number>;
  /** Tiles just given back by an undo, in the order they let go. */
  removed: Map<number, number>;
  /** Undo and redo play faster than a move. */
  quick: boolean;
  /** Colour the player's area had before, if it just changed. */
  recolourFrom: number | null;
  tendrilOrder: Map<number, number>;
}

/** The latest colour played, with the tile its light spreads from. */
export interface PlayedColour {
  id: number;
  index: number;
}

/** What the "+12" label needs. x and y are shares of the board, 0 to 1. */
export interface Capture {
  id: number;
  count: number;
  big: boolean;
  x: number;
  y: number;
}
