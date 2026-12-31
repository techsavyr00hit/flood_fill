import { describe, expect, it } from "vitest";
import { WAVE } from "../animations/timings";
import {
  describeCapture,
  lastRing,
  reverseRings,
} from "../utils/boardEffects";
import {
  waveCurves,
  waveDelayMs,
  waveStartsMs,
  waveTotalMs,
} from "../utils/wave";

describe("waveDelayMs", () => {
  it("is (row + column) * 35ms", () => {
    expect(waveDelayMs(0, 0)).toBe(0);
    expect(waveDelayMs(0, 1)).toBe(35);
    expect(waveDelayMs(2, 3)).toBe(175);
    expect(waveDelayMs(15, 15)).toBe(1050);
  });

  it("is the same for every tile on a diagonal", () => {
    const diagonal = [0, 1, 2, 3, 4].map((row) => waveDelayMs(row, 4 - row));
    expect(new Set(diagonal).size).toBe(1);
  });

  it("starts at the top left and ends at the bottom right", () => {
    const n = 12;
    const delays = Array.from({ length: n * n }, (_, i) =>
      waveDelayMs(Math.floor(i / n), i % n)
    );
    expect(Math.min(...delays)).toBe(delays[0]);
    expect(Math.max(...delays)).toBe(delays[n * n - 1]);
  });
});

describe("the three waves", () => {
  it("set off in order, each before the last one has crossed", () => {
    for (const n of [12, 16]) {
      const [lift, shine, ripple] = waveStartsMs(n);
      const crossing = waveDelayMs(n - 1, n - 1);
      expect(lift).toBe(0);
      expect(shine).toBeGreaterThan(lift);
      expect(ripple).toBeGreaterThan(shine);
      expect(shine).toBeLessThan(crossing);
    }
  });

  it("lift fully once, then softly, and end at rest", () => {
    for (const n of [12, 16]) {
      const { lift, light } = waveCurves(n, false);
      const ripple = waveStartsMs(n)[2];
      const highest = (from: number, to: number) =>
        Math.max(
          ...lift.points
            .filter(([ms]) => ms >= from && ms < to)
            .map(([, value]) => value)
        );
      expect(highest(0, ripple)).toBe(1);
      expect(highest(ripple, Infinity)).toBe(WAVE.softLift);

      for (const { points } of [lift, light]) {
        const times = points.map(([ms]) => ms);
        expect(times).toEqual([...times].sort((a, b) => a - b));
        expect(points[0][1]).toBe(0);
        expect(points[points.length - 1][1]).toBe(0);
      }
    }
  });

  it("keep the card back until the last tile has settled", () => {
    const lastTileLifts = waveStartsMs(16)[2] + waveDelayMs(15, 15);
    expect(waveTotalMs(16, false)).toBeGreaterThan(lastTileLifts + WAVE.rise);
  });

  it("are a single shorter wave when the computer solved it", () => {
    expect(waveTotalMs(12, true)).toBeLessThan(waveTotalMs(12, false));
    expect(waveTotalMs(12, true)).toBeGreaterThan(waveDelayMs(11, 11));
  });
});

describe("reverseRings", () => {
  it("makes the farthest tiles go first", () => {
    const rings = new Map([[1, 0], [2, 1], [3, 2]]);
    expect(lastRing(rings)).toBe(2);
    expect(reverseRings(rings)).toEqual(new Map([[1, 2], [2, 1], [3, 0]]));
    expect(lastRing(new Map())).toBe(0);
  });
});

describe("describeCapture", () => {
  it("calls 15% of the board or more a big capture", () => {
    const tiles = (count: number) => Array.from({ length: count }, (_, i) => i);
    expect(describeCapture(10, tiles(14))?.big).toBe(false);
    expect(describeCapture(10, tiles(15))?.big).toBe(true);
    expect(describeCapture(10, [])).toBeNull();
  });

  it("points at the middle of the captured tiles, off the edges", () => {
    expect(describeCapture(3, [4])).toMatchObject({ count: 1, x: 0.5, y: 0.5 });
    expect(describeCapture(12, [0])?.x).toBeGreaterThan(0.2);
  });
});
