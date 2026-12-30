import { useCallback, useEffect, useRef, useState } from "react";
import {
  CAPTURE,
  CONFETTI,
  LOSS,
  REDUCED_FADE,
  WAVE,
} from "../animations/timings";
import { sound } from "../audio/sound";
import type { GameStateReply } from "../types/game";
import { waveTotalMs } from "../utils/wave";

/** What plays between the last move and the result card. */
export type OutcomeStage = "idle" | "lead" | "wave" | "confetti" | "loss";

export interface ConfettiBurst {
  id: number;
  colours: number;
}

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const MODIFIERS = new Set(["Shift", "Control", "Alt", "Meta", "CapsLock"]);

export function useOutcome() {
  const [stage, setStage] = useState<OutcomeStage>("idle");
  const [confetti, setConfetti] = useState<ConfettiBurst | null>(null);
  /** Goes up with every win, once the waves start. */
  const [wins, setWins] = useState(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current = [];
  }, []);

  /** Stops everything, confetti included. */
  const cancelOutcome = useCallback(() => {
    clearTimers();
    sound.stopWin();
    setStage("idle");
    setConfetti(null);
  }, [clearTimers]);

  /** `rings` is how far the last capture still has to spread. */
  const playOutcome = useCallback(
    (state: GameStateReply, rings: number) => {
      cancelOutcome();
      if (state.status === "playing") return;

      const reduced = prefersReducedMotion();
      const at = (ms: number, run: () => void) =>
        timersRef.current.push(window.setTimeout(run, ms));

      if (state.status === "lost") {
        setStage("loss");
        sound.loss();
        at(reduced ? REDUCED_FADE : LOSS.beforeCard, () => setStage("idle"));
        return;
      }

      const gentle = state.status === "solved_by_computer";
      const lead = reduced
        ? 0
        : Math.min(
            WAVE.maxLead,
            CAPTURE.start + rings * CAPTURE.step + CAPTURE.pop
          );
      const waveEnd =
        lead + (reduced ? REDUCED_FADE : waveTotalMs(state.n, gentle));

      setStage("lead");
      at(lead, () => {
        setStage("wave");
        if (!gentle) setWins((count) => count + 1);
        sound.win(state.n, gentle);
      });
      if (gentle || reduced) {
        at(waveEnd, () => setStage("idle"));
        return;
      }
      at(waveEnd, () => {
        setStage("confetti");
        setConfetti({ id: Date.now(), colours: state.colours });
      });
      at(waveEnd + CONFETTI.beforeCard, () => setStage("idle"));
    },
    [cancelOutcome]
  );

  useEffect(() => clearTimers, [clearTimers]);

  const locked = stage === "lead" || stage === "wave" || stage === "confetti";

  // While the win plays, the first click or key goes to skipping it and to
  // nothing else. Capturing on window gets there before every other handler.
  useEffect(() => {
    if (!locked) return;
    const startedAt = performance.now();

    const skip = () => {
      if (performance.now() - startedAt < WAVE.skipGrace) return;
      clearTimers();
      sound.stopWin();
      setStage("idle");
    };
    const onClick = (event: MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      skip();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (MODIFIERS.has(event.key)) return;
      event.stopPropagation();
      // Leave browser shortcuts such as Ctrl+R working.
      if (!event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
      }
      if (!event.repeat) skip();
    };

    window.addEventListener("click", onClick, true);
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [clearTimers, locked]);

  return { stage, locked, confetti, wins, playOutcome, cancelOutcome };
}
