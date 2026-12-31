import type { CSSProperties } from "react";
import type { GameStateReply } from "../types/game";
import { colourName } from "../utils/colours";
import { remainingTiles } from "../utils/remaining";
import { ColourMark } from "./ColourMark";

interface RemainingTilesProps {
  gameState: GameStateReply;
  showMarks: boolean;
}

/**
 * How many tiles of each colour are left to capture. One list, drawn two ways
 * by the stylesheet: a panel with a bar per colour beside the board on wide
 * screens, one stacked bar above it on the others.
 */
export function RemainingTiles({ gameState, showMarks }: RemainingTilesProps) {
  const colours = remainingTiles(gameState);
  const anyCleared = colours.some(({ left }) => left === 0);

  return (
    <section
      className={`remaining ${showMarks ? "has-marks" : ""}`}
      aria-labelledby="remaining-label"
    >
      <h2 id="remaining-label" className="label">
        Remaining
      </h2>
      <ul style={{ "--captured": gameState.flooded.length } as CSSProperties}>
        {colours.map(({ colour, left, share }) => (
          <li
            key={colour}
            className={`c-${colour} ${left === 0 ? "is-cleared" : ""}`}
            title={`${colourName(colour)}: ${left === 0 ? "cleared" : left}`}
            style={{ "--left": left, "--share": share } as CSSProperties}
          >
            <span className="sr-only">{colourName(colour)}: </span>
            <span className="remaining-chip">
              {showMarks && <ColourMark colour={colour} />}
            </span>
            <span className="remaining-bar" />
            <span className="remaining-count">
              {left === 0 ? "cleared" : left}
            </span>
          </li>
        ))}
      </ul>
      {anyCleared && (
        <span className="remaining-note" aria-hidden="true">
          cleared
        </span>
      )}
    </section>
  );
}
