import { spring } from "motion/react";
import { WAVE } from "../animations/timings";

/** How long a tile waits for the winning wave, which starts at the top left. */
export function waveDelayMs(row: number, col: number): number {
  return (row + col) * WAVE.step;
}

/** When each of the three waves sets off on an n by n board. */
export function waveStartsMs(n: number): [number, number, number] {
  const gap = Math.round(waveDelayMs(n - 1, n - 1) * WAVE.overlap);
  return [0, gap, gap * 2];
}

/** A point on a curve: at `ms`, the effect is at `value` of its full size. */
type Point = [ms: number, value: number];

export interface WaveCurve {
  ms: number;
  points: Point[];
}

/** A quick rise to `height`, then a spring back to rest. */
function lift(
  start: number,
  height: number,
  settle: { visualDuration: number; bounce: number }
): Point[] {
  const back = spring({ keyframes: [height, 0], ...settle });
  const points: Point[] = [
    [start, 0],
    [start + WAVE.rise * 0.5, height * 0.75],
    [start + WAVE.rise, height],
  ];
  const sampleMs = 32;
  for (let t = sampleMs; ; t += sampleMs) {
    const { value, done } = back.next(t);
    points.push([start + WAVE.rise + t, done ? 0 : value]);
    if (done) return points;
  }
}

/** Light passing over a tile: up to `strength` and away again. */
function flash(start: number, strength: number, peakAt: number): Point[] {
  return [
    [start, 0],
    [start + WAVE.shine * peakAt, strength],
    [start + WAVE.shine, 0],
  ];
}

const toCurve = (points: Point[]): WaveCurve => ({
  ms: points[points.length - 1][0],
  points,
});

/**
 * Everything one tile does, as two curves: how far it is lifted and how bright
 * it is. Putting all three waves in one curve keeps a 16 x 16 board at two
 * animations per tile, where one per effect would need seven.
 */
export function waveCurves(
  n: number,
  gentle: boolean
): { lift: WaveCurve; light: WaveCurve } {
  if (gentle) {
    return {
      lift: toCurve(lift(0, WAVE.softLift, WAVE.softSettle)),
      light: toCurve(flash(0, WAVE.softLight, 0.3)),
    };
  }
  const [strong, shine, ripple] = waveStartsMs(n);
  return {
    lift: toCurve([
      ...lift(strong, 1, WAVE.settle),
      ...lift(ripple, WAVE.softLift, WAVE.softSettle),
    ]),
    light: toCurve([
      ...flash(strong, WAVE.liftLight, 0.3),
      ...flash(shine, WAVE.shineLight, 0.5),
      ...flash(ripple, WAVE.softLight, 0.3),
    ]),
  };
}

/** From the first tile lifting until the last one has settled. */
export function waveTotalMs(n: number, gentle: boolean): number {
  const curves = waveCurves(n, gentle);
  return waveDelayMs(n - 1, n - 1) + Math.max(curves.lift.ms, curves.light.ms);
}

/** A curve as part of a CSS `animation`: duration, easing, count, direction. */
function toCssAnimation({ ms, points }: WaveCurve): string {
  // Browsers without linear() get one plain lift there and back.
  if (!CSS.supports("animation-timing-function", "linear(0, 1)")) {
    return `${WAVE.rise * 2}ms ease-out 2 alternate`;
  }
  const stops = points.map(
    ([at, value]) => `${+value.toFixed(3)} ${+((at / ms) * 100).toFixed(2)}%`
  );
  return `${ms}ms linear(${stops.join(", ")}) 1 normal`;
}

/**
 * The style rules that run the wave. They are real rules, not CSS variables,
 * because a browser reads a rule once but a variable again for every tile, and
 * these curves are long. Their keyframes are in globals.css.
 */
export function waveCss(n: number, gentle: boolean): string {
  const curves = waveCurves(n, gentle);
  const rule = (target: string, keyframes: string, curve: WaveCurve) =>
    `.board-wave ${target} { animation: ${keyframes} ${toCssAnimation(curve)}; animation-delay: var(--wave-delay); }`;
  return [
    rule(".cell", "wave-lift", curves.lift),
    rule(".cell::before", "wave-light", curves.light),
  ].join("\n");
}
