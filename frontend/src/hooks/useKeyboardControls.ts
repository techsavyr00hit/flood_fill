import { useEffect } from "react";

interface KeyboardControlOptions {
  enabled: boolean;
  colours: number;
  onPickColour: (colour: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  onNewGame: () => void;
  onHint: () => void;
  onHelp: () => void;
  onFocusBoard: () => void;
}

export function useKeyboardControls({
  enabled,
  colours,
  onPickColour,
  onUndo,
  onRedo,
  onNewGame,
  onHint,
  onHelp,
  onFocusBoard,
}: KeyboardControlOptions): void {
  useEffect(() => {
    if (!enabled) return;

    const findAction = (event: KeyboardEvent): (() => void) | null => {
      const key = event.key.toLowerCase();

      if (event.altKey) return null;
      if (event.ctrlKey || event.metaKey) {
        if (key === "z") return event.shiftKey ? onRedo : onUndo;
        if (key === "y") return onRedo;
        return null;
      }

      if (key === "u") return onUndo;
      // Holding a key repeats undo and redo, but nothing else.
      if (event.repeat) return null;
      if (key === "n") return onNewGame;
      if (key === "h") return onHint;
      if (key === "?") return onHelp;

      const number = Number(key);
      if (Number.isInteger(number) && number >= 1 && number <= colours) {
        return () => onPickColour(number - 1);
      }
      // The board handles its own arrow keys, and the level list needs them.
      // From anywhere else, an arrow key goes to the board.
      const onBoardOrList = (event.target as HTMLElement).closest?.(
        '[role="grid"], select'
      );
      if (key.startsWith("arrow") && !onBoardOrList) return onFocusBoard;
      return null;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      const action = findAction(event);
      if (!action) return;
      event.preventDefault();
      action();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    colours,
    enabled,
    onFocusBoard,
    onHelp,
    onHint,
    onNewGame,
    onPickColour,
    onRedo,
    onUndo,
  ]);
}
