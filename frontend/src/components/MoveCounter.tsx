import type { GameStatus } from "../types/game";
import { moveTension } from "../utils/messages";
import { RollingNumber } from "./RollingNumber";

interface MoveCounterProps {
  used: number;
  limit: number;
  status: GameStatus;
}

export function MoveCounter({ used, limit, status }: MoveCounterProps) {
  const remaining = Math.max(0, limit - used);
  const solved = status === "won" || status === "solved_by_computer";
  const tone = solved ? "solved" : moveTension(used, limit);

  return (
    <div className={`counter counter-${tone}`}>
      <div className="counter-row">
        <span className="counter-score">
          <RollingNumber value={remaining} />
        </span>
        <span className="counter-caption">
          <strong>{remaining === 1 ? "move left" : "moves left"}</strong>
          <span>
            <RollingNumber value={used} /> of {limit} used
          </span>
        </span>
      </div>
      <div
        className="counter-track"
        role="progressbar"
        aria-label="Moves left"
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={remaining}
        aria-valuetext={`${remaining} of ${limit} moves left`}
      >
        <div
          className="counter-fill"
          style={{ transform: `scaleX(${limit > 0 ? remaining / limit : 1})` }}
        />
      </div>
    </div>
  );
}
