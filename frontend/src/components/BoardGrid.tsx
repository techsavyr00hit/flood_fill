import {
  useMemo,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from "react";
import { CAPTURE } from "../animations/timings";
import type { BoardVisualEffects, GameStateReply } from "../types/game";
import { findPreviewCells, outlineClasses, tileAnimation } from "../utils/boardEffects";
import { nextCursor } from "../utils/cursor";
import { waveCss } from "../utils/wave";
import { CaptureBadge } from "./CaptureBadge";
import { GameCell } from "./GameCell";

interface BoardGridProps {
  boardRef: RefObject<HTMLDivElement | null>;
  gameState: GameStateReply;
  effects: BoardVisualEffects;
  colourBlind: boolean;
  wavePlaying: boolean;
  covered: boolean;
  /** Whether a click would play a move right now. */
  playable: boolean;
  onPickColour: (colour: number, index: number) => void;
}

export function BoardGrid({
  boardRef,
  gameState,
  effects,
  colourBlind,
  wavePlaying,
  covered,
  playable,
  onPickColour,
}: BoardGridProps) {
  const { n, board, flooded, current, status } = gameState;
  const floodedSet = useMemo(() => new Set(flooded), [flooded]);

  // One tab stop for the whole board: only the cursor tile is tabbable, and
  // focusing any tile (by arrow key or click) makes it the cursor.
  const [cursor, setCursor] = useState(0);

  // The tile under the pointer or cursor, and what playing it would capture.
  const [pointed, setPointed] = useState<number | null>(null);
  const target =
    playable && pointed !== null && !floodedSet.has(pointed)
      ? board[pointed]
      : null;
  const previewCells = useMemo(
    () => new Set(findPreviewCells(gameState, target)),
    [gameState, target]
  );
  const gain = target !== null && target !== current ? previewCells.size : null;

  const handleKeyDown = (event: ReactKeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const next = nextCursor(cursor, n, event.key);
    if (next === null) return;
    event.preventDefault();
    boardRef.current?.querySelectorAll<HTMLElement>(".cell")[next]?.focus();
  };

  const renderCell = (index: number, row: number, col: number) => {
    const inRegion = floodedSet.has(index);
    const animation = tileAnimation(index, n, effects);
    const recolours =
      inRegion && !animation.className && effects.recolourFrom !== null;
    // The new colour runs through the area from the corner. Undo and redo
    // change it everywhere at once.
    const sweepMs = effects.quick ? 0 : (row + col) * CAPTURE.sweep;
    return (
      <GameCell
        key={index}
        index={index}
        row={row}
        col={col}
        colour={inRegion ? current : board[index]}
        inRegion={inRegion}
        outline={inRegion ? outlineClasses(n, floodedSet, row, col) : ""}
        isPreview={previewCells.has(index)}
        isCursor={index === cursor}
        gain={index === pointed ? gain : null}
        showMark={colourBlind}
        animationClass={recolours ? "tile-recolour" : animation.className}
        animationDelayMs={recolours ? sweepMs : animation.delayMs}
        onCellFocus={setCursor}
        onCellPoint={setPointed}
        onCellClick={onPickColour}
      />
    );
  };

  const classes = ["board"];
  if (status === "lost") classes.push("board-lost");
  if (wavePlaying) classes.push("board-wave");

  const copy = effects.turn % 2 === 0 ? "even" : "odd";
  const style = {
    "--from": `var(--c${effects.recolourFrom ?? current})`,
    // A browser only restarts an animation when its name changes, so these
    // have two identical copies and every action switches to the other one.
    "--recolour-name": `recolour-${copy}`,
    "--drop-name": `tile-drop-${copy}`,
    "--fade-name": `tile-fade-${copy}`,
  } as CSSProperties;

  return (
    <>
      <div
        ref={boardRef}
        className={classes.join(" ")}
        role="grid"
        aria-label={`Flood Fill board, ${n} by ${n}`}
        data-size={n}
        inert={covered}
        style={style}
        onKeyDown={handleKeyDown}
        onMouseLeave={() => setPointed(null)}
        onBlur={() => setPointed(null)}
      >
        {wavePlaying && (
          <style>{waveCss(n, status === "solved_by_computer")}</style>
        )}
        {Array.from({ length: n }, (_, row) => (
          <div
            key={row}
            className="board-row"
            role="row"
            style={{ "--row": row } as CSSProperties}
          >
            {Array.from({ length: n }, (_, col) =>
              renderCell(row * n + col, row, col)
            )}
          </div>
        ))}
      </div>
      {pointed !== null && gain !== null && (
        <CaptureBadge n={n} index={pointed} count={gain} />
      )}
    </>
  );
}
