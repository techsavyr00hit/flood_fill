import { describe, expect, it } from "vitest";
import { captureVoices, sound, winChimes } from "../audio/sound";
import { waveDelayMs } from "../utils/wave";

describe("captureVoices", () => {
  it("plays more notes for bigger captures, up to 15% of the board", () => {
    expect(captureVoices(0, 12)).toBe(1);
    expect(captureVoices(1, 12)).toBe(1);
    expect(captureVoices(11, 12)).toBeGreaterThan(1);
    expect(captureVoices(22, 12)).toBe(4);
    expect(captureVoices(144, 12)).toBe(4);
  });
});

describe("winChimes", () => {
  it("rise from the first tile of the first wave to the last", () => {
    for (const n of [12, 16]) {
      const chimes = winChimes(n, false);
      expect(chimes[0].atMs).toBe(0);
      expect(chimes[chimes.length - 1].atMs).toBe(waveDelayMs(n - 1, n - 1));
      for (let i = 1; i < chimes.length; i += 1) {
        expect(chimes[i].atMs).toBeGreaterThan(chimes[i - 1].atMs);
        expect(chimes[i].note).toBeGreaterThan(chimes[i - 1].note);
      }
    }
  });

  it("are fewer when the computer solved the board", () => {
    expect(winChimes(12, true).length).toBeLessThan(winChimes(12, false).length);
  });
});

describe("sound", () => {
  it("does nothing before the first click or key press", () => {
    expect(() => {
      sound.capture(0, 5, 12);
      sound.win(12, false);
      sound.stopWin();
      sound.setMuted(true);
    }).not.toThrow();
  });
});
