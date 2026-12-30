import type { GameStatus } from "../types/game";

export function pickPrompt(colours: number): string {
  return `Click a tile or press 1–${colours} to grow your area.`;
}

export function resultTitle(status: GameStatus): string {
  switch (status) {
    case "won":
      return "Board Flooded";
    case "solved_by_computer":
      return "Solved by Computer";
    default:
      return "Out of Moves";
  }
}

const STATUS_NAMES: Record<GameStatus, string> = {
  playing: "Playing",
  won: "Won",
  lost: "Lost",
  solved_by_computer: "Solved",
};

export function statusName(status: GameStatus): string {
  return STATUS_NAMES[status];
}

export type MoveTension = "calm" | "low" | "critical";

/** Scales with the limit, so long boards warn early enough to change plan. */
export function moveTension(used: number, limit: number): MoveTension {
  if (limit <= 0) return "calm";
  const remaining = limit - used;
  if (remaining <= Math.ceil(limit * 0.12)) return "critical";
  if (remaining <= Math.ceil(limit * 0.35)) return "low";
  return "calm";
}
