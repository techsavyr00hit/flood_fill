import * as local from "../engine/localGame";
import type {
  GameStateReply,
  HintReply,
  MoveReply,
  PresetKey,
  Solution,
} from "../types/game";
import * as gameApi from "./gameApi";

/**
 * One way to play every board. Easy and Hard go to the server; the 7 and 8
 * colour boards run in the browser. Both answer with the same shapes.
 */

export async function newGame(
  preset: PresetKey,
  seed: number
): Promise<GameStateReply> {
  return local.isLocalPreset(preset)
    ? local.startLocalGame(preset, seed)
    : gameApi.newGame({ preset, seed });
}

export async function sendMove(
  gameId: string,
  colour: number
): Promise<MoveReply> {
  return local.isLocalGame(gameId)
    ? local.playMove(local.localSession(gameId), colour)
    : gameApi.sendMove(gameId, colour);
}

export async function undo(gameId: string): Promise<GameStateReply> {
  return local.isLocalGame(gameId)
    ? local.undoLast(local.localSession(gameId))
    : gameApi.undo(gameId);
}

export async function redo(gameId: string): Promise<GameStateReply> {
  return local.isLocalGame(gameId)
    ? local.redoLast(local.localSession(gameId))
    : gameApi.redo(gameId);
}

export async function reset(gameId: string): Promise<GameStateReply> {
  return local.isLocalGame(gameId)
    ? local.restart(local.localSession(gameId))
    : gameApi.reset(gameId);
}

export async function getHint(gameId: string): Promise<HintReply> {
  return local.isLocalGame(gameId)
    ? local.hintFor(local.localSession(gameId))
    : gameApi.getHint(gameId);
}

export async function solve(gameId: string): Promise<Solution> {
  return local.isLocalGame(gameId)
    ? local.solveGreedily(local.localSession(gameId))
    : gameApi.solve(gameId);
}
