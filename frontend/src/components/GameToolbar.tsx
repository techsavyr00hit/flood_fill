import {
  Lightbulb,
  Play,
  Redo2,
  RotateCcw,
  SkipForward,
  Undo2,
} from "lucide-react";
import type { GameStatus } from "../types/game";
import { IconButton } from "./IconButton";

interface GameToolbarProps {
  isSolving: boolean;
  isPlayingBack: boolean;
  locked: boolean;
  canUndo: boolean;
  canRedo: boolean;
  status: GameStatus;
  onReset: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onHint: () => void;
  onSolve: () => void;
  onSkipPlayback: () => void;
}

export function GameToolbar({
  isSolving,
  isPlayingBack,
  locked,
  canUndo,
  canRedo,
  status,
  onReset,
  onUndo,
  onRedo,
  onHint,
  onSolve,
  onSkipPlayback,
}: GameToolbarProps) {
  const solved = status === "won" || status === "solved_by_computer";
  const solveDisabled = isSolving || (solved && !isPlayingBack);

  return (
    <div className="toolbar" role="group" aria-label="Game controls">
      <IconButton
        icon={<Undo2 />}
        label="Undo"
        caption="Undo"
        shortcut="U"
        disabled={locked || !canUndo}
        suggested={status === "lost" && canUndo && !locked}
        ownSound
        onClick={onUndo}
      />
      <IconButton
        icon={<Redo2 />}
        label="Redo"
        caption="Redo"
        shortcut="Ctrl+Y"
        disabled={locked || !canRedo}
        ownSound
        onClick={onRedo}
      />
      <IconButton
        icon={<Lightbulb />}
        label="Hint"
        caption="Hint"
        shortcut="H"
        disabled={locked || status !== "playing"}
        ownSound
        onClick={onHint}
      />
      <IconButton
        icon={<RotateCcw />}
        label="Reset this board"
        caption="Reset"
        disabled={locked}
        onClick={onReset}
      />
      <IconButton
        icon={isPlayingBack ? <SkipForward /> : <Play />}
        label={isPlayingBack ? "Skip to end" : "Solve"}
        caption={isPlayingBack ? "Skip" : isSolving ? "Solving" : "Solve"}
        busy={isSolving}
        disabled={solveDisabled}
        onClick={isPlayingBack ? onSkipPlayback : onSolve}
      />
    </div>
  );
}
