import { Plus } from "lucide-react";
import type { PresetKey } from "../types/game";
import { DifficultySelector } from "./DifficultySelector";

interface LevelBarProps {
  preset: PresetKey;
  locked: boolean;
  onPresetChange: (preset: PresetKey) => void;
  onNewGame: () => void;
}

export function LevelBar({
  preset,
  locked,
  onPresetChange,
  onNewGame,
}: LevelBarProps) {
  return (
    <div className="level-bar">
      <DifficultySelector
        value={preset}
        disabled={locked}
        onChange={onPresetChange}
      />
      <button
        className="btn btn-primary btn-new"
        type="button"
        aria-disabled={locked}
        aria-keyshortcuts="N"
        data-tip="New game (N)"
        data-tip-align="end"
        onClick={onNewGame}
      >
        <Plus />
        <span>New game</span>
      </button>
    </div>
  );
}
