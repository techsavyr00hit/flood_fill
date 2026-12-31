import type { RefObject } from "react";
import { motion } from "motion/react";
import { cardVariants } from "../animations/variants";
import type { GameStateReply } from "../types/game";
import { resultTitle } from "../utils/messages";
import { CaptureChart } from "./CaptureChart";
import { ComicText } from "./ComicText";

interface ResultCardProps {
  cardRef: RefObject<HTMLDivElement | null>;
  gameState: GameStateReply;
  /** Tiles captured by each move. */
  captures: number[];
  onUndo: () => void;
  onRetrySameSeed: () => void;
  onNewBoard: () => void;
  onClose: () => void;
}

/** What the game shows over the board once it is over. */
export function ResultCard({
  cardRef,
  gameState,
  captures,
  onUndo,
  onRetrySameSeed,
  onNewBoard,
  onClose,
}: ResultCardProps) {
  const { status, movesUsed, limit } = gameState;
  const lost = status === "lost";

  return (
    <motion.div
      ref={cardRef}
      className={`result-card result-${status}`}
      role="group"
      aria-label="Result"
      tabIndex={-1}
      variants={cardVariants}
    >
      <h2>
        <ComicText text={resultTitle(status)} />
      </h2>
      <p className="result-moves">
        <strong>{movesUsed}</strong> of {limit} moves used
      </p>
      {lost ? (
        <p>Undo still works, so you can step back and try another route.</p>
      ) : (
        <CaptureChart counts={captures} />
      )}
      <div className="result-actions">
        {lost && (
          <>
            <button className="btn btn-strong" type="button" onClick={onUndo}>
              Undo last move
            </button>
            <button className="btn" type="button" onClick={onRetrySameSeed}>
              Try again
            </button>
          </>
        )}
        <button
          className={`btn ${lost ? "" : "btn-strong"}`}
          type="button"
          onClick={onNewBoard}
        >
          {lost ? "New board" : "Play again"}
        </button>
        <button className="btn" type="button" onClick={onClose}>
          View board
        </button>
      </div>
    </motion.div>
  );
}
