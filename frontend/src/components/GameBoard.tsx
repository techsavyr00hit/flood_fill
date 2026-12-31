import { useEffect, useRef, type CSSProperties } from "react";
import {
  AnimatePresence,
  motion,
  useAnimate,
  useReducedMotion,
} from "motion/react";
import { scrimVariants } from "../animations/variants";
import { UI } from "../animations/timings";
import type { ConfettiBurst } from "../hooks/useOutcome";
import type {
  BoardVisualEffects,
  Capture,
  GameStateReply,
  PlayedColour,
} from "../types/game";
import type { LoggedMove } from "../utils/moveLog";
import { BoardGrid } from "./BoardGrid";
import { CaptureLabel } from "./CaptureLabel";
import { Confetti } from "./Confetti";
import { RemainingTiles } from "./RemainingTiles";
import { ResultCard } from "./ResultCard";

interface GameBoardProps {
  gameState: GameStateReply | null;
  busy: boolean;
  effects: BoardVisualEffects;
  invalidMoveCount: number;
  colourBlind: boolean;
  capture: Capture | null;
  pick: PlayedColour | null;
  playable: boolean;
  wavePlaying: boolean;
  confetti: ConfettiBurst | null;
  resultOpen: boolean;
  moveLog: LoggedMove[];
  onPickColour: (colour: number, index: number) => void;
  onUndo: () => void;
  onRetrySameSeed: () => void;
  onNewBoard: () => void;
  onCloseResult: () => void;
}

export function GameBoard({
  gameState,
  busy,
  effects,
  invalidMoveCount,
  colourBlind,
  capture,
  pick,
  playable,
  wavePlaying,
  confetti,
  resultOpen,
  moveLog,
  onPickColour,
  onUndo,
  onRetrySameSeed,
  onNewBoard,
  onCloseResult,
}: GameBoardProps) {
  const [boardRef, animate] = useAnimate<HTMLDivElement>();
  const reduceMotion = useReducedMotion();
  const resultRef = useRef<HTMLDivElement>(null);

  // Started directly rather than through an `animate` prop, so it runs once per
  // invalid move and is not replayed when a new board mounts.
  useEffect(() => {
    if (invalidMoveCount === 0 || reduceMotion || !boardRef.current) return;
    const shake = animate(
      boardRef.current,
      { x: [0, -5, 5, -3, 3, 0] },
      { duration: UI.slow / 1000 }
    );
    return () => shake.complete();
  }, [animate, boardRef, invalidMoveCount, reduceMotion]);

  // The result covers the board, so bring focus along. It goes to the card, not
  // a button, so a player still tapping Enter does not trigger anything.
  useEffect(() => {
    if (!resultOpen) return;
    const active = document.activeElement;
    if (active === document.body || boardRef.current?.contains(active)) {
      resultRef.current?.focus({ preventScroll: true });
    }
  }, [boardRef, resultOpen]);

  const boardStyle = {
    "--n": gameState?.n ?? 12,
    "--current": gameState ? `var(--c${gameState.current})` : "transparent",
  } as CSSProperties;

  return (
    <section className="board-stage" aria-label="Game board" style={boardStyle}>
      {gameState && (
        <RemainingTiles gameState={gameState} showMarks={colourBlind} />
      )}

      <div className="board-frame">
        <div key={gameState?.gameId ?? "board-init"} className="board-field">
          {gameState ? (
            <BoardGrid
              boardRef={boardRef}
              gameState={gameState}
              effects={effects}
              colourBlind={colourBlind}
              wavePlaying={wavePlaying}
              covered={resultOpen}
              playable={playable}
              onPickColour={onPickColour}
            />
          ) : (
            <div className="board-empty">
              <p>
                {busy
                  ? "Connecting to the game server..."
                  : "No active board. Ensure the Python backend is running on port 5000."}
              </p>
              {!busy && (
                <button
                  type="button"
                  className="btn btn-strong"
                  onClick={onNewBoard}
                >
                  Retry connection
                </button>
              )}
            </div>
          )}

          {gameState && pick && (
            <span className="board-fx" aria-hidden="true">
              <span
                key={pick.id}
                className="light-ripple"
                style={{
                  left: `${(((pick.index % gameState.n) + 0.5) / gameState.n) * 100}%`,
                  top: `${((Math.floor(pick.index / gameState.n) + 0.5) / gameState.n) * 100}%`,
                }}
              />
            </span>
          )}

          {capture && <CaptureLabel key={capture.id} capture={capture} />}

          <AnimatePresence>
            {gameState && resultOpen && (
              <motion.div
                className="result-overlay"
                variants={scrimVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <ResultCard
                  cardRef={resultRef}
                  gameState={gameState}
                  captures={moveLog
                    .slice(0, gameState.movesUsed)
                    .map((move) => move.count)}
                  onUndo={onUndo}
                  onRetrySameSeed={onRetrySameSeed}
                  onNewBoard={onNewBoard}
                  onClose={onCloseResult}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {confetti && (
        <Confetti
          key={confetti.id}
          colours={confetti.colours}
          originRef={boardRef}
        />
      )}
    </section>
  );
}
