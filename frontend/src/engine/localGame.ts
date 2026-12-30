import { ApiError } from "../services/gameApi";
import type {
  GameStateReply,
  GameStatus,
  HintReply,
  LocalPreset,
  MoveReply,
  PresetKey,
  Solution,
} from "../types/game";
import {
  applyMove,
  bestMoveAhead,
  greedyMoves,
  initialState,
  isSolved,
  makeBoard,
  undoMove,
  type Board,
  type State,
} from "./engine";

/**
 * Games the browser runs by itself, for the boards the server does not have.
 * The functions follow the server's routes in app.py: same checks, same
 * replies.
 */

/** Tiles are fully random, as on the server's Hard boards. */
const LOCAL_PRESETS: Record<LocalPreset, { n: number; colours: number }> = {
  "12-7": { n: 12, colours: 7 },
  "12-8": { n: 12, colours: 8 },
  "16-8": { n: 16, colours: 8 },
};

/** Moves allowed on top of the greedy solution. */
export const SPARE_MOVES = 3;
export const HINT_DEPTH = 3;

const ID_PREFIX = "local-";

interface PlayedMove {
  from: number;
  to: number;
  added: number[];
  byComputer: boolean;
}

export interface Session {
  id: string;
  preset: PresetKey;
  board: Board;
  state: State;
  current: number;
  limit: number;
  history: PlayedMove[];
  redo: PlayedMove[];
}

export function createSession(preset: PresetKey, board: Board): Session {
  const state = initialState(board);
  return {
    id: ID_PREFIX + Math.random().toString(36).slice(2),
    preset,
    board,
    state,
    current: board.cells[0],
    limit: greedyMoves(board, state).length + SPARE_MOVES,
    history: [],
    redo: [],
  };
}

function sessionStatus({ board, state, history, limit }: Session): GameStatus {
  if (isSolved(board, state)) {
    if (history[history.length - 1]?.byComputer) return "solved_by_computer";
    return history.length <= limit ? "won" : "lost";
  }
  return history.length >= limit ? "lost" : "playing";
}

export function describeSession(session: Session): GameStateReply {
  const { board, state, history, redo } = session;
  const flooded: number[] = [];
  state.flooded.forEach((inside, id) => {
    if (inside) flooded.push(id);
  });
  return {
    gameId: session.id,
    preset: session.preset,
    n: board.n,
    colours: board.colours,
    board: [...board.cells],
    flooded,
    current: session.current,
    movesUsed: history.length,
    limit: session.limit,
    status: sessionStatus(session),
    canUndo: history.length > 0,
    canRedo: redo.length > 0,
  };
}

function push(session: Session, to: number, byComputer: boolean): number[] {
  const added = applyMove(session.board, session.state, to);
  session.history.push({ from: session.current, to, added, byComputer });
  session.current = to;
  return added;
}

export function playMove(session: Session, colour: number): MoveReply {
  if (
    !Number.isInteger(colour) ||
    colour < 0 ||
    colour >= session.board.colours
  ) {
    throw new ApiError("Invalid colour", 400);
  }
  if (sessionStatus(session) !== "playing") {
    throw new ApiError("Game is already finished", 400);
  }
  if (colour === session.current) {
    throw new ApiError("Cannot pick the current colour", 400);
  }
  session.redo = [];
  const added = push(session, colour, false);
  return { ...describeSession(session), added };
}

export function undoLast(session: Session): GameStateReply {
  const move = session.history.pop();
  if (move) {
    undoMove(session.state, move.added);
    session.current = move.from;
    session.redo.push(move);
  }
  return describeSession(session);
}

export function redoLast(session: Session): GameStateReply {
  const move = session.redo.pop();
  if (move) push(session, move.to, move.byComputer);
  return describeSession(session);
}

export function restart(session: Session): GameStateReply {
  session.state = initialState(session.board);
  session.current = session.board.cells[0];
  session.history = [];
  session.redo = [];
  return describeSession(session);
}

export function hintFor(session: Session): HintReply {
  return {
    colour: bestMoveAhead(session.board, session.state, HINT_DEPTH),
    optimal: false,
    movesAhead: HINT_DEPTH,
  };
}

export function solveGreedily(session: Session): Solution {
  const moves = greedyMoves(session.board, session.state);
  session.redo = [];
  const steps = moves.map((colour) => ({
    colour,
    added: push(session, colour, true),
  }));
  return {
    moves,
    steps,
    optimal: false,
    greedy: true,
    state: describeSession(session),
  };
}

/* ---------- The game being played ---------- */

let active: Session | null = null;

export function isLocalPreset(preset: PresetKey): preset is LocalPreset {
  return preset in LOCAL_PRESETS;
}

export function isLocalGame(gameId: string): boolean {
  return gameId.startsWith(ID_PREFIX);
}

export function startLocalGame(
  preset: LocalPreset,
  seed: number
): GameStateReply {
  const { n, colours } = LOCAL_PRESETS[preset];
  active = createSession(preset, makeBoard(n, colours, seed));
  return describeSession(active);
}

export function localSession(gameId: string): Session {
  if (active?.id !== gameId) throw new ApiError("Unknown gameId", 404);
  return active;
}
