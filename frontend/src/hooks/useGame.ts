import { useCallback, useEffect, useRef, useState } from "react";
import { SOLVER } from "../animations/timings";
import { sound } from "../audio/sound";
import { isLocalGame } from "../engine/localGame";
import * as gameService from "../services/game";
import { isUnknownGameError } from "../services/gameApi";
import type {
  BoardVisualEffects,
  Capture,
  GameStateReply,
  MessageTone,
  PlayedColour,
  PresetKey,
} from "../types/game";
import {
  computeRippleDistances,
  describeCapture,
  lastRing,
  reverseRings,
  traceDfsTendril,
} from "../utils/boardEffects";
import { colourName } from "../utils/colours";
import { pickPrompt } from "../utils/messages";
import { addMoves, type LoggedMove } from "../utils/moveLog";
import { useOutcome } from "./useOutcome";

const EMPTY_EFFECTS: BoardVisualEffects = {
  turn: 0,
  cascade: false,
  rippleDistances: new Map(),
  removed: new Map(),
  quick: false,
  recolourFrom: null,
  tendrilOrder: new Map(),
};

/** What an action did to the board, so the right effect can play. */
interface Change {
  added?: number[];
  removed?: number[];
  cascade?: boolean;
  quick?: boolean;
  message?: string;
}

export function useGame() {
  const [preset, setPreset] = useState<PresetKey>("12-easy");
  const [gameState, setGameState] = useState<GameStateReply | null>(null);
  const [currentSeed, setCurrentSeed] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [isSolving, setIsSolving] = useState(false);
  const [isPlayingBack, setIsPlayingBack] = useState(false);
  const [sessionLost, setSessionLost] = useState(false);
  const [message, setMessage] = useState("Setting up your board...");
  const [messageTone, setMessageTone] = useState<MessageTone>("neutral");
  const [effects, setEffects] = useState<BoardVisualEffects>(EMPTY_EFFECTS);
  const [invalidMoveCount, setInvalidMoveCount] = useState(0);
  const [capture, setCapture] = useState<Capture | null>(null);
  const [pick, setPick] = useState<PlayedColour | null>(null);
  // Undone moves stay in the log; `movesUsed` says how many of them count.
  const [moveLog, setMoveLog] = useState<LoggedMove[]>([]);
  const { stage, locked, confetti, wins, playOutcome, cancelOutcome } =
    useOutcome();

  // Mirrors of the state above, so the action callbacks can read the latest
  // values while keeping a stable identity for the memoised tiles.
  const gameRef = useRef<GameStateReply | null>(null);
  const busyRef = useRef(false);

  const playbackTimerRef = useRef<number | null>(null);
  const finishPlaybackRef = useRef<(() => void) | null>(null);
  const effectIdRef = useRef(0);
  const pickIdRef = useRef(0);

  const showGame = useCallback((next: GameStateReply) => {
    gameRef.current = next;
    setGameState(next);
  }, []);

  const markBusy = useCallback((next: boolean) => {
    busyRef.current = next;
    setBusy(next);
  }, []);

  const showMessage = useCallback((text: string, tone: MessageTone) => {
    setMessage(text);
    setMessageTone(tone);
  }, []);

  const reportError = useCallback(
    (err: unknown, fallback: string) => {
      if (isUnknownGameError(err)) {
        setSessionLost(true);
        showMessage(
          "This game is no longer on the server. Start a new game to keep playing.",
          "error"
        );
        return;
      }
      showMessage(err instanceof Error ? err.message : fallback, "error");
    },
    [showMessage]
  );

  const stopPlayback = useCallback(() => {
    if (playbackTimerRef.current !== null) {
      window.clearInterval(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
    finishPlaybackRef.current = null;
    setIsPlayingBack(false);
  }, []);

  useEffect(() => {
    return () => stopPlayback();
  }, [stopPlayback]);

  /** Stops every running effect, so the next one starts on a still board. */
  const cancelEffects = useCallback(() => {
    cancelOutcome();
    setEffects(EMPTY_EFFECTS);
    setCapture(null);
    setPick(null);
  }, [cancelOutcome]);

  const applyReply = useCallback(
    (reply: GameStateReply, change: Change = {}) => {
      const { added = [], removed = [], cascade = false, quick = false } = change;
      const before = gameRef.current;
      const moved = added.length > 0 || removed.length > 0 || change.quick;
      const rippleDistances = computeRippleDistances(
        reply.n,
        new Set(reply.flooded),
        added
      );

      effectIdRef.current += 1;
      const turn = effectIdRef.current;

      showGame(reply);
      setEffects({
        turn,
        cascade,
        quick,
        rippleDistances,
        removed: reverseRings(
          computeRippleDistances(
            reply.n,
            new Set([...reply.flooded, ...removed]),
            removed
          )
        ),
        recolourFrom: moved && before ? before.current : null,
        tendrilOrder: new Map(),
      });

      // The wave rewards a winning move, so the label stays out of its way.
      const captured =
        !quick && reply.status !== "won" ? describeCapture(reply.n, added) : null;
      setCapture(captured && { ...captured, id: turn });
      playOutcome(reply, lastRing(rippleDistances));

      if (reply.status === "won") {
        showMessage(
          `You won in ${reply.movesUsed} / ${reply.limit} moves!`,
          "win"
        );
      } else if (reply.status === "solved_by_computer") {
        showMessage(`Solved by computer in ${reply.movesUsed} moves.`, "win");
      } else if (reply.status === "lost") {
        showMessage(
          `Out of moves (${reply.movesUsed} / ${reply.limit}). Undo still works if you want to try another route.`,
          "loss"
        );
      } else {
        showMessage(change.message ?? pickPrompt(reply.colours), "neutral");
      }
    },
    [playOutcome, showGame, showMessage]
  );

  const startNewGame = useCallback(
    async (chosenPreset: PresetKey, chosenSeed?: number) => {
      if (busyRef.current) return;
      const seed = chosenSeed ?? Math.floor(Math.random() * 1000000);
      setPreset(chosenPreset);
      markBusy(true);
      cancelEffects();
      try {
        const reply = await gameService.newGame(chosenPreset, seed);
        setCurrentSeed(seed);
        setSessionLost(false);
        setMoveLog([]);
        applyReply(reply, { cascade: true });
      } catch (err) {
        // The old board is still showing, so keep the level selector in step.
        if (gameRef.current) setPreset(gameRef.current.preset);
        reportError(err, "Failed to start game");
      } finally {
        markBusy(false);
      }
    },
    [applyReply, cancelEffects, markBusy, reportError]
  );

  useEffect(() => {
    void startNewGame("12-easy");
  }, [startNewGame]);

  const retrySameSeed = useCallback(() => {
    const game = gameRef.current;
    if (!game || currentSeed === null) return;
    void startNewGame(game.preset, currentSeed);
  }, [currentSeed, startNewGame]);

  /** `from` is the tile that was clicked; number keys start at the corner. */
  const pickColour = useCallback(
    async (colour: number, from = 0) => {
      const game = gameRef.current;
      if (!game || busyRef.current || game.status !== "playing") return;
      if (colour < 0 || colour >= game.colours) return;

      if (colour === game.current) {
        navigator.vibrate?.([15, 45, 15]);
        sound.invalid();
        setInvalidMoveCount((count) => count + 1);
        showMessage(
          "That is already your colour, so no move was used. Pick another one.",
          "error"
        );
        return;
      }

      markBusy(true);
      pickIdRef.current += 1;
      setPick({ id: pickIdRef.current, index: from });
      try {
        const reply = await gameService.sendMove(game.gameId, colour);
        const added = reply.added ?? [];
        navigator.vibrate?.(added.length > 0 ? 12 : [15, 45, 15]);
        sound.capture(colour, added.length, reply.n);
        setMoveLog((log) =>
          addMoves(log, game.movesUsed, [{ colour, count: added.length }])
        );
        applyReply(reply, { added });
      } catch (err) {
        reportError(err, "Move failed");
      } finally {
        markBusy(false);
      }
    },
    [applyReply, markBusy, reportError, showMessage]
  );

  const handleUndo = useCallback(async () => {
    const game = gameRef.current;
    if (!game || busyRef.current || !game.canUndo) return;
    markBusy(true);
    cancelEffects();
    try {
      const reply = await gameService.undo(game.gameId);
      sound.undo();
      const nextFlooded = new Set(reply.flooded);
      const removed = game.flooded.filter((id) => !nextFlooded.has(id));
      applyReply(reply, {
        removed,
        quick: true,
        message: "Undid last move.",
      });
    } catch (err) {
      reportError(err, "Undo failed");
    } finally {
      markBusy(false);
    }
  }, [applyReply, cancelEffects, markBusy, reportError]);

  const handleRedo = useCallback(async () => {
    const game = gameRef.current;
    if (!game || busyRef.current || !game.canRedo) return;
    markBusy(true);
    cancelEffects();
    try {
      const reply = await gameService.redo(game.gameId);
      sound.redo();
      const prevFlooded = new Set(game.flooded);
      const added = reply.flooded.filter((id) => !prevFlooded.has(id));
      applyReply(reply, { added, quick: true, message: "Redid move." });
    } catch (err) {
      reportError(err, "Redo failed");
    } finally {
      markBusy(false);
    }
  }, [applyReply, cancelEffects, markBusy, reportError]);

  const handleReset = useCallback(async () => {
    const game = gameRef.current;
    if (!game || busyRef.current) return;
    markBusy(true);
    cancelEffects();
    try {
      const reply = await gameService.reset(game.gameId);
      setMoveLog([]);
      applyReply(reply, {
        cascade: true,
        message: "Board reset to starting position.",
      });
    } catch (err) {
      reportError(err, "Reset failed");
    } finally {
      markBusy(false);
    }
  }, [applyReply, cancelEffects, markBusy, reportError]);

  const handleHint = useCallback(async () => {
    const game = gameRef.current;
    if (!game || busyRef.current || game.status !== "playing") return;
    markBusy(true);
    try {
      const res = await gameService.getHint(game.gameId);
      if (res.colour === null || res.colour === undefined) {
        showMessage("Board is already solved.", "hint");
      } else {
        const tendrilOrder = traceDfsTendril(game, res.colour);
        sound.hint();
        setEffects((prev) => ({ ...prev, tendrilOrder }));
        const tag = res.movesAhead
          ? `best looking ${res.movesAhead} moves ahead`
          : res.optimal
            ? "optimal"
            : "best within node limit";
        showMessage(`Hint: try ${res.colour + 1}, ${colourName(res.colour)} (${tag}).`, "hint");
      }
    } catch (err) {
      reportError(err, "Hint failed");
    } finally {
      markBusy(false);
    }
  }, [markBusy, reportError, showMessage]);

  const handleSolve = useCallback(async () => {
    const game = gameRef.current;
    if (!game || busyRef.current) return;
    markBusy(true);
    cancelEffects();
    setIsSolving(true);
    showMessage(
      isLocalGame(game.gameId)
        ? "Solving..."
        : "Solving... hard boards can take up to 30 seconds.",
      "hint"
    );

    try {
      const res = await gameService.solve(game.gameId);
      const steps = res.steps ?? [];
      setMoveLog((log) =>
        addMoves(
          log,
          game.movesUsed,
          steps.map((step) => ({ colour: step.colour, count: step.added.length }))
        )
      );

      // The server has already applied every step, so finishing (naturally or
      // through "Skip to end") always means showing the state it returned.
      const finish = () => {
        stopPlayback();
        applyReply(res.state);
        const note = res.greedy
          ? "Solved by always taking the biggest capture"
          : res.optimal
            ? "Optimal"
            : "Best found, not proven optimal";
        showMessage(
          `${note} (${res.moves.length} ${res.moves.length === 1 ? "move" : "moves"}).`,
          res.optimal ? "win" : "hint"
        );
        markBusy(false);
      };

      if (steps.length === 0) {
        finish();
        return;
      }

      let stepIdx = 0;
      const flooded = new Set(game.flooded);
      finishPlaybackRef.current = finish;
      setIsPlayingBack(true);
      showMessage("Playing the solution...", "hint");

      playbackTimerRef.current = window.setInterval(() => {
        if (stepIdx >= steps.length) {
          finish();
          return;
        }

        const step = steps[stepIdx];
        const recolourFrom = gameRef.current?.current ?? null;
        stepIdx += 1;
        for (const id of step.added) flooded.add(id);
        sound.capture(step.colour, step.added.length, game.n);

        showGame({
          ...game,
          flooded: Array.from(flooded),
          current: step.colour,
          movesUsed: game.movesUsed + stepIdx,
          status: "playing",
        });
        effectIdRef.current += 1;
        setEffects({
          ...EMPTY_EFFECTS,
          turn: effectIdRef.current,
          rippleDistances: computeRippleDistances(game.n, flooded, step.added),
          recolourFrom,
        });
      }, SOLVER.step);
    } catch (err) {
      reportError(err, "Solve failed");
      markBusy(false);
    } finally {
      setIsSolving(false);
    }
  }, [
    applyReply,
    cancelEffects,
    markBusy,
    reportError,
    showGame,
    showMessage,
    stopPlayback,
  ]);

  const skipPlayback = useCallback(() => {
    finishPlaybackRef.current?.();
  }, []);

  // The winning wave takes over the tiles. If they kept the class of the last
  // capture, that effect would play again once the wave lets go of them.
  const solved =
    gameState?.status === "won" || gameState?.status === "solved_by_computer";
  const visibleEffects = solved && stage !== "lead" ? EMPTY_EFFECTS : effects;

  return {
    preset,
    gameState,
    busy,
    isSolving,
    isPlayingBack,
    sessionLost,
    message,
    messageTone,
    effects: visibleEffects,
    invalidMoveCount,
    capture,
    pick,
    moveLog,
    wins,
    outcomeStage: stage,
    winPlaying: locked,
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
  };
}
