import { memo, type CSSProperties } from "react";
import { colourName } from "../utils/colours";
import { waveDelayMs } from "../utils/wave";
import { ColourMark } from "./ColourMark";

interface GameCellProps {
  index: number;
  row: number;
  col: number;
  colour: number;
  inRegion: boolean;
  /** Classes that draw this tile's part of the area's outline. */
  outline: string;
  isPreview: boolean;
  isCursor: boolean;
  /** Tiles this one would capture, while the player points at it. */
  gain: number | null;
  showMark: boolean;
  animationClass: string;
  animationDelayMs: number;
  onCellFocus: (index: number) => void;
  onCellPoint: (index: number) => void;
  onCellClick: (colour: number, index: number) => void;
}

export const GameCell = memo(function GameCell({
  index,
  row,
  col,
  colour,
  inRegion,
  outline,
  isPreview,
  isCursor,
  gain,
  showMark,
  animationClass,
  animationDelayMs,
  onCellFocus,
  onCellPoint,
  onCellClick,
}: GameCellProps) {
  const classes = ["cell", `c-${colour}`];
  if (inRegion) classes.push("flooded", outline);
  if (isPreview) classes.push("preview-capture");
  if (animationClass) classes.push(animationClass);

  const note = inRegion
    ? ", your area"
    : gain !== null
      ? `, captures ${gain} ${gain === 1 ? "tile" : "tiles"}`
      : "";

  return (
    <div
      className={classes.join(" ")}
      role="gridcell"
      tabIndex={isCursor ? 0 : -1}
      aria-label={`Row ${row + 1}, column ${col + 1}, ${colourName(colour)}, ${colour + 1}${note}`}
      style={
        {
          "--delay": `${animationDelayMs}ms`,
          "--wave-delay": `${waveDelayMs(row, col)}ms`,
        } as CSSProperties
      }
      onMouseEnter={() => onCellPoint(index)}
      onFocus={() => {
        onCellFocus(index);
        onCellPoint(index);
      }}
      onClick={() => onCellClick(colour, index)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (!e.repeat) onCellClick(colour, index);
        }
      }}
    >
      {showMark && <ColourMark colour={colour} />}
    </div>
  );
});
