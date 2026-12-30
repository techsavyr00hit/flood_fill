import { waveDelayMs } from "../utils/wave";

/**
 * Every sound in the game, made on the spot with the Web Audio API. Nothing
 * here runs until unlock() is called from a click or key press, because
 * browsers keep audio silent before that.
 */

/** One note per colour. All from one scale, so any run of moves is in tune. */
export const COLOUR_NOTES = [
  523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51,
];

/** The same scale going up, for the winning chimes. */
const CHIME_NOTES = [
  523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98,
];

/** Glass rings at uneven multiples of its note, the high ones fading first. */
const GLASS: [ratio: number, level: number, life: number][] = [
  [1, 1, 1],
  [2.76, 0.28, 0.5],
  [5.4, 0.1, 0.25],
];

/** Notes added under and over the first as a capture gets bigger. */
const CHORD = [1, 0.5, 1.5, 2];

const VOLUME = 0.5;
const PITCH_WOBBLE_CENTS = 14;
/** A sound that had to wait longer than this for the browser is dropped. */
const MAX_WAIT_MS = 400;

/** How many notes a capture plays: 1, up to 4 for 15% of the board or more. */
export function captureVoices(count: number, n: number): number {
  const fullness = Math.min(1, count / (n * n * 0.15));
  return 1 + Math.round(fullness * (CHORD.length - 1));
}

/** Rising chimes, each on the moment the first wave reaches its diagonal. */
export function winChimes(
  n: number,
  gentle: boolean
): { atMs: number; note: number }[] {
  const notes = gentle ? CHIME_NOTES.slice(0, 5) : CHIME_NOTES;
  const lastDiagonal = 2 * (n - 1);
  return notes.map((note, i) => ({
    atMs: waveDelayMs(Math.round((i / (notes.length - 1)) * lastDiagonal), 0),
    note,
  }));
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let winBus: GainNode | null = null;
let muted = false;

interface Tone {
  /** Seconds from now. */
  at?: number;
  gain: number;
  decay: number;
}

/** Runs `play` now, or as soon as the browser lets the audio start. */
function whenReady(play: (ctx: AudioContext, out: GainNode) => void): void {
  if (muted || !ctx || !master) return;
  const audio = ctx;
  const out = master;
  if (audio.state === "running") {
    play(audio, out);
    return;
  }
  const askedAt = performance.now();
  audio
    .resume()
    .then(() => {
      if (!muted && performance.now() - askedAt < MAX_WAIT_MS) play(audio, out);
    })
    .catch(() => {
      // Still blocked. The next click or key press tries again.
    });
}

function tone(
  audio: AudioContext,
  out: AudioNode,
  type: OscillatorType,
  from: number,
  to: number,
  { at = 0, gain, decay }: Tone
): void {
  const start = audio.currentTime + at;
  const end = start + decay;
  const osc = audio.createOscillator();
  const level = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, end);
  level.gain.setValueAtTime(0.0001, start);
  level.gain.linearRampToValueAtTime(gain, start + 0.006);
  level.gain.exponentialRampToValueAtTime(0.0001, end);
  osc.connect(level).connect(out);
  osc.start(start);
  osc.stop(end + 0.02);
}

function glass(
  audio: AudioContext,
  out: AudioNode,
  note: number,
  { at, gain, decay }: Tone
): void {
  for (const [ratio, level, life] of GLASS) {
    tone(audio, out, "sine", note * ratio, note * ratio, {
      at,
      gain: gain * level,
      decay: decay * life,
    });
  }
}

const wobble = () =>
  2 ** (((Math.random() * 2 - 1) * PITCH_WOBBLE_CENTS) / 1200);

export const sound = {
  /** Call from a click or key press. Also wakes audio a phone has paused. */
  unlock(): void {
    if (muted) return;
    if (!ctx) {
      if (typeof AudioContext === "undefined") return;
      ctx = new AudioContext();
      // Keeps a big chord from ever clipping.
      const limiter = ctx.createDynamicsCompressor();
      master = ctx.createGain();
      master.gain.value = VOLUME;
      master.connect(limiter).connect(ctx.destination);
    }
    if (ctx.state !== "running") void ctx.resume().catch(() => {});
  },

  setMuted(next: boolean): void {
    muted = next;
    if (ctx && master) {
      master.gain.setTargetAtTime(next ? 0 : VOLUME, ctx.currentTime, 0.01);
    }
  },

  /** A colour was played and captured `count` tiles on an n by n board. */
  capture(colour: number, count: number, n: number): void {
    whenReady((audio, out) => {
      const note = (COLOUR_NOTES[colour] ?? COLOUR_NOTES[0]) * wobble();
      const voices = captureVoices(count, n);
      CHORD.slice(0, voices).forEach((ratio, i) =>
        glass(audio, out, note * ratio, {
          at: i * 0.028,
          gain: i === 0 ? 0.22 : 0.13,
          decay: 0.7 + voices * 0.18,
        })
      );
    });
  },

  /** Two dull taps: that colour changes nothing. */
  invalid(): void {
    whenReady((audio, out) => {
      tone(audio, out, "triangle", 190, 150, { gain: 0.16, decay: 0.1 });
      tone(audio, out, "triangle", 160, 125, { at: 0.1, gain: 0.14, decay: 0.12 });
    });
  },

  undo(): void {
    whenReady((audio, out) => {
      glass(audio, out, 659.25, { gain: 0.09, decay: 0.22 });
      glass(audio, out, 440, { at: 0.07, gain: 0.09, decay: 0.32 });
    });
  },

  redo(): void {
    whenReady((audio, out) => {
      glass(audio, out, 440, { gain: 0.09, decay: 0.22 });
      glass(audio, out, 659.25, { at: 0.07, gain: 0.09, decay: 0.32 });
    });
  },

  hint(): void {
    whenReady((audio, out) => {
      glass(audio, out, 1318.51, { gain: 0.06, decay: 0.5 });
      glass(audio, out, 1760, { at: 0.12, gain: 0.05, decay: 0.7 });
    });
  },

  press(): void {
    whenReady((audio, out) =>
      tone(audio, out, "sine", 720, 420, { gain: 0.07, decay: 0.05 })
    );
  },

  loss(): void {
    whenReady((audio, out) =>
      [392, 349.23, 293.66].forEach((note, i) =>
        tone(audio, out, "triangle", note, note, {
          at: 0.15 + i * 0.2,
          gain: 0.12,
          decay: 0.6,
        })
      )
    );
  },

  win(n: number, gentle: boolean): void {
    sound.stopWin();
    whenReady((audio, out) => {
      const bus = audio.createGain();
      bus.connect(out);
      winBus = bus;
      for (const { atMs, note } of winChimes(n, gentle)) {
        glass(audio, bus, note, {
          at: atMs / 1000,
          gain: gentle ? 0.08 : 0.15,
          decay: gentle ? 0.8 : 1.2,
        });
      }
    });
  },

  /** Lets go of chimes that are still to come, for a skipped win. */
  stopWin(): void {
    if (!winBus || !ctx) return;
    winBus.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
    winBus = null;
  },
};
