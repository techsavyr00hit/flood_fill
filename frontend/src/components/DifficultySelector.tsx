import type { PresetKey } from "../types/game";
import { PRESETS } from "../utils/presets";

interface DifficultySelectorProps {
  value: PresetKey;
  disabled: boolean;
  onChange: (preset: PresetKey) => void;
}

export function DifficultySelector({
  value,
  disabled,
  onChange,
}: DifficultySelectorProps) {
  return (
    <>
      <label htmlFor="preset" className="sr-only">
        Level
      </label>
      <select
        id="preset"
        className="select"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as PresetKey)}
        onKeyDown={(e) => {
          // Number keys play colours. Without this, typing "1" would jump to
          // another "12 × 12" option and start a new game.
          if (/^[0-9]$/.test(e.key)) e.preventDefault();
        }}
      >
        {Object.entries(PRESETS).map(([key, { label }]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
    </>
  );
}
