import type { PresetKey } from "../types/game";

/** Every board in the level list, in the order it is listed. */
export const PRESETS: Record<PresetKey, { label: string; difficulty: string }> =
  {
    "12-easy": { label: "12 × 12 Easy", difficulty: "Easy" },
    "12-hard": { label: "12 × 12 Hard", difficulty: "Hard" },
    "16-easy": { label: "16 × 16 Easy", difficulty: "Easy" },
    "16-hard": { label: "16 × 16 Hard", difficulty: "Hard" },
  };
