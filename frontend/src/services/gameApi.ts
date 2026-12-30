import type {
  GameStateReply,
  HintReply,
  MoveReply,
  ServerPreset,
  SolveReply,
} from "../types/game";

const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function isUnknownGameError(err: unknown): boolean {
  return (
    err instanceof ApiError &&
    err.status === 404 &&
    err.message === "Unknown gameId"
  );
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      "Unable to reach the game server. Make sure the Python backend is running on port 5000."
    );
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status >= 502 && response.status <= 504) {
      throw new Error(
        "Game server is unavailable. Start the Python backend on port 5000 and retry."
      );
    }
    const errorPayload = data as { error?: string } | null;
    const message =
      errorPayload && typeof errorPayload.error === "string"
        ? errorPayload.error
        : `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }

  if (!data || typeof data !== "object") {
    throw new Error("Received an invalid response from the game server.");
  }

  return data as T;
}

export function newGame(options: {
  preset?: ServerPreset;
  seed?: number;
} = {}): Promise<GameStateReply> {
  const payload: { preset: ServerPreset; seed?: number } = {
    preset: options.preset ?? "12-easy",
  };
  if (options.seed !== undefined) {
    payload.seed = options.seed;
  }
  return postJson<GameStateReply>("/new", payload);
}

export function sendMove(gameId: string, colour: number): Promise<MoveReply> {
  return postJson<MoveReply>("/move", { gameId, colour });
}

export function undo(gameId: string): Promise<GameStateReply> {
  return postJson<GameStateReply>("/undo", { gameId });
}

export function redo(gameId: string): Promise<GameStateReply> {
  return postJson<GameStateReply>("/redo", { gameId });
}

export function reset(gameId: string): Promise<GameStateReply> {
  return postJson<GameStateReply>("/reset", { gameId });
}

export function getHint(gameId: string): Promise<HintReply> {
  return postJson<HintReply>("/hint", { gameId });
}

export function solve(gameId: string, measure = false): Promise<SolveReply> {
  return postJson<SolveReply>("/solve", { gameId, measure });
}
