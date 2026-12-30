import { spring } from "motion/react";

/**
 * Every animation time in the app, in milliseconds. main.tsx hands them to the
 * stylesheet through applyTimings(), so CSS and TypeScript never disagree.
 */

/** Small feedback on controls: hover, press, tooltips. */
export const UI = { fast: 90, normal: 180, slow: 320, tooltipDelay: 350 };

/** What replaces any movement when the player prefers reduced motion. */
export const REDUCED_FADE = 240;

/** New board: tiles drop in, diagonal by diagonal. */
export const DROP = { step: 20 };

/** A click: light spreads over the board from the tile. */
export const LIGHT = { ripple: 720 };

/**
 * A move. The new colour runs through the player's area, `sweep` per diagonal,
 * and from `start` on into the captured tiles, `step` per ring.
 */
export const CAPTURE = {
  sweep: 6,
  start: 50,
  step: 28,
  pop: 440,
  recolour: 220,
};
/** Undo and redo. */
export const REWIND = { step: 11, pop: 200 };

/** The "+12" label, and the extra glow of a big capture. */
export const FLOAT = { small: 900, big: 1250, glow: 800 };

/**
 * Winning wave. Heights and lights are shares of a full lift (scale 1.18) and
 * of plain white.
 */
export const WAVE = {
  /** Wait between one diagonal and the next. */
  step: 35,
  /** Going up. The springs bring the tile back down. */
  rise: 130,
  settle: { visualDuration: 0.3, bounce: 0.45 },
  softSettle: { visualDuration: 0.32, bounce: 0.25 },
  softLift: 0.4,
  /** One flash of light over a tile. */
  shine: 420,
  liftLight: 0.5,
  shineLight: 0.7,
  softLight: 0.25,
  /** A following wave sets off when the one before is this far across. */
  overlap: 0.65,
  /** Longest wait for the last capture to finish before the wave starts. */
  maxLead: 700,
  /** Ignore input for this long, so the winning tap cannot skip the wave. */
  skipGrace: 250,
};

/** After the waves: rings, triangles and confetti, all from the middle. */
export const CONFETTI = {
  beforeCard: 950,
  life: 1800,
  fade: 500,
  triangles: 1100,
};
export const RINGS = { count: 4, step: 130, life: 1000 };

/**
 * The halftone dots taking on the colour of the player's area: a crossfade, and
 * a wave of `rings` that each light up for `pulse`, all within `wave`. `cut` is
 * how fast a wave goes when a newer one replaces it.
 */
export const TINT = { fade: 600, wave: 700, pulse: 320, rings: 8, cut: 80 };

/** The misprint jump of the title. */
export const GLITCH = { title: 480 };
export const LOSS = { glitch: 340, dim: 500, beforeCard: 1000 };

export const HINT = { breath: 1700 };
export const UNDO_NUDGE = { breath: 1500 };
export const SOLVER = { step: 340, thinking: 1200 };

export const NUMBER = { roll: 0.32, bounce: 0.2 };
export const DIALOG = { spring: 0.34, bounce: 0.28, fadeIn: 0.16, fadeOut: 0.14 };

interface CssSpring {
  ms: number;
  easing: string;
}

/** Turns one of motion's springs into a duration and a CSS linear() easing. */
function cssSpring(visualDuration: number, bounce: number): CssSpring {
  const text = String(spring({ keyframes: [0, 1], visualDuration, bounce }));
  const split = text.indexOf(" ");
  return { ms: parseFloat(text), easing: text.slice(split + 1) };
}

const DROP_SPRING = cssSpring(0.26, 0.3);

/** Copies the timings into CSS variables. Call once, before the first render. */
export function applyTimings(): void {
  const root = document.documentElement.style;
  const ms = (name: string, value: number) =>
    root.setProperty(name, `${value}ms`);
  // Browsers without linear() get a plain curve that overshoots once.
  const hasLinear = CSS.supports("animation-timing-function", "linear(0, 1)");
  const springVar = (name: string, { ms: time, easing }: CssSpring) =>
    root.setProperty(
      name,
      `${time}ms ${hasLinear ? easing : "cubic-bezier(0.34, 1.4, 0.64, 1)"}`
    );

  ms("--fast", UI.fast);
  ms("--normal", UI.normal);
  ms("--slow", UI.slow);
  ms("--tooltip-delay", UI.tooltipDelay);
  ms("--reduced-fade", REDUCED_FADE);
  ms("--capture-pop", CAPTURE.pop);
  ms("--recolour", CAPTURE.recolour);
  ms("--rewind-pop", REWIND.pop);
  ms("--capture-glow", FLOAT.glow);
  ms("--title-glitch", GLITCH.title);
  ms("--loss-glitch", LOSS.glitch);
  ms("--loss-dim", LOSS.dim);
  ms("--hint-breath", HINT.breath);
  ms("--undo-breath", UNDO_NUDGE.breath);
  ms("--light-ripple", LIGHT.ripple);
  ms("--dot-pulse", TINT.pulse);
  ms("--dot-cut", TINT.cut);
  ms("--dot-step", (TINT.wave - TINT.pulse) / (TINT.rings - 1));
  root.setProperty("--dot-rings", String(TINT.rings));
  ms("--solver-thinking", SOLVER.thinking);
  springVar("--spring-drop", DROP_SPRING);
}
