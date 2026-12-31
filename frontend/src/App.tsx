import { useCallback, useEffect, useRef, useState } from "react";
import { MotionConfig } from "motion/react";
import { Backdrop } from "./components/Backdrop";
import { BoardFile } from "./components/BoardFile";
import { ConfirmationDialog } from "./components/ConfirmationDialog";
import { GameBoard } from "./components/GameBoard";
import { GameHeader } from "./components/GameHeader";
import { GameStatus } from "./components/GameStatus";
import { GameToolbar } from "./components/GameToolbar";
import { HowToPlay } from "./components/HowToPlay";
import { LevelBar } from "./components/LevelBar";
import { MoveCounter } from "./components/MoveCounter";
import { MoveLog } from "./components/MoveLog";
import { useGame } from "./hooks/useGame";
import { useKeyboardControls } from "./hooks/useKeyboardControls";
import { usePreferences } from "./hooks/usePreferences";
import { useSound } from "./hooks/useSound";
import type { PresetKey } from "./types/game";

type PendingAction = { kind: "reset" } | { kind: "new-game"; preset: PresetKey };

function focusBoardCursor() {
  document
    .querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')
    ?.focus();
}

export function App() {
  const {
    preset,
    gameState,
    busy,
    isSolving,
    isPlayingBack,
    sessionLost,
    message,
    messageTone,
    effects,
    invalidMoveCount,
    capture,
    pick,
    moveLog,
    wins,
    outcomeStage,
    winPlaying,
    confetti,
    startNewGame,
    retrySameSeed,
    pickColour,
    handleUndo,
    handleRedo,
    handleReset,
    handleHint,
    handleSolve,
    skipPlayback,
  } = useGame();
  const {
    theme,
    toggleTheme,
    colourBlind,
    toggleColourBlind,
    soundOn,
    toggleSound,
    helpOpen,
    setHelpOpen,
  } = usePreferences();
  useSound();
  const helpRef = useRef<HTMLElement>(null);

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [resultClosed, setResultClosed] = useState(false);

  const status = gameState?.status ?? "playing";
  const finished = status !== "playing";
  const locked = isSolving || isPlayingBack || winPlaying;
  const inProgress =
    gameState !== null && !finished && !sessionLost && gameState.movesUsed > 0;

  useEffect(() => {
    if (!finished) setResultClosed(false);
  }, [finished]);

  const runAction = (action: PendingAction) => {
    if (action.kind === "reset") {
      void handleReset();
    } else {
      void startNewGame(action.preset);
    }
  };

  const requestAction = (action: PendingAction) => {
    if (locked) return;
    if (inProgress) {
      setPendingAction(action);
    } else {
      runAction(action);
    }
  };

  const cancelPending = useCallback(() => setPendingAction(null), []);
  const showHelp = useCallback(() => {
    setHelpOpen(true);
    // Next frame, once the card has its full height.
    requestAnimationFrame(() => {
      const card = helpRef.current;
      card?.querySelector("button")?.focus({ preventScroll: true });
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      card?.scrollIntoView({
        behavior: calm ? "auto" : "smooth",
        block: "nearest",
      });
    });
  }, [setHelpOpen]);

  const newGameSamePreset = () => requestAction({ kind: "new-game", preset });

  useKeyboardControls({
    enabled: pendingAction === null,
    colours: gameState?.colours ?? 0,
    onPickColour: pickColour,
    onUndo: handleUndo,
    onRedo: handleRedo,
    onNewGame: newGameSamePreset,
    onHint: handleHint,
    onHelp: showHelp,
    onFocusBoard: focusBoardCursor,
  });

  const messageAction = sessionLost
    ? { label: "New game", onClick: newGameSamePreset }
    : finished && resultClosed
      ? {
          label: "Show result",
          onClick: () => setResultClosed(false),
          autoFocus: true,
        }
      : undefined;

  const dialogText =
    pendingAction?.kind === "new-game"
      ? {
          title: "Start a new game?",
          description: "Your current game will be lost.",
          confirmLabel: "New game",
        }
      : {
          title: "Reset this board?",
          description:
            "You will go back to move zero. Your undo and redo history will be cleared.",
          confirmLabel: "Reset",
        };

  return (
    <MotionConfig reducedMotion="user">
      <div className="app">
        <Backdrop colour={gameState?.current ?? null} />
        <div className="shell">
          <GameHeader
            wins={wins}
            theme={theme}
            colourBlind={colourBlind}
            soundOn={soundOn}
            onToggleSound={toggleSound}
            onToggleTheme={toggleTheme}
            onToggleColourBlind={toggleColourBlind}
            onOpenHelp={showHelp}
          />

          <main className="game">
            <BoardFile
              gameState={gameState}
              solving={isSolving || isPlayingBack}
            />

            <div className="meta">
              <MoveCounter
                used={gameState?.movesUsed ?? 0}
                limit={gameState?.limit ?? 0}
                status={status}
              />
              <LevelBar
                preset={preset}
                locked={locked}
                onPresetChange={(next) =>
                  requestAction({ kind: "new-game", preset: next })
                }
                onNewGame={newGameSamePreset}
              />
            </div>

            <GameStatus
              message={message}
              tone={messageTone}
              action={messageAction}
            />

            <GameBoard
              gameState={gameState}
              busy={busy}
              effects={effects}
              invalidMoveCount={invalidMoveCount}
              colourBlind={colourBlind}
              capture={capture}
              pick={pick}
              playable={status === "playing" && !locked}
              wavePlaying={outcomeStage === "wave"}
              confetti={confetti}
              resultOpen={
                finished && !resultClosed && outcomeStage === "idle"
              }
              moveLog={moveLog}
              onPickColour={pickColour}
              onUndo={handleUndo}
              onRetrySameSeed={retrySameSeed}
              onNewBoard={newGameSamePreset}
              onCloseResult={() => setResultClosed(true)}
            />

            <GameToolbar
              isSolving={isSolving}
              isPlayingBack={isPlayingBack}
              locked={locked}
              canUndo={gameState?.canUndo ?? false}
              canRedo={gameState?.canRedo ?? false}
              status={status}
              onReset={() => requestAction({ kind: "reset" })}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onHint={handleHint}
              onSolve={handleSolve}
              onSkipPlayback={skipPlayback}
            />

            <MoveLog moves={moveLog} used={gameState?.movesUsed ?? 0} />

            <HowToPlay
              open={helpOpen}
              colours={gameState?.colours ?? 4}
              cardRef={helpRef}
              onToggle={() => setHelpOpen(!helpOpen)}
            />
          </main>
        </div>

        <ConfirmationDialog
          open={pendingAction !== null}
          title={dialogText.title}
          description={dialogText.description}
          confirmLabel={dialogText.confirmLabel}
          onConfirm={() => {
            setPendingAction(null);
            if (pendingAction) runAction(pendingAction);
          }}
          onCancel={cancelPending}
        />
      </div>
    </MotionConfig>
  );
}
