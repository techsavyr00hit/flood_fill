import { useState } from "react";
import type { CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { TINT } from "../animations/timings";
import { tintVariants } from "../animations/variants";

interface BackdropProps {
  /** Colour of the player's area, or null while no board is loaded. */
  colour: number | null;
}

const RINGS = Array.from({ length: TINT.rings }, (_, i) => i);

/**
 * The page behind the game: a hairline grid, a mark in each corner of the
 * window, and halftone dots in the colour of the player's area, growing out of
 * two corners. A new colour fades in over the old one while a wave of it, made
 * of rings lighting up one after another, runs out from both corners. A fast
 * click starts a fresh wave while the last fades out quickly.
 */
export function Backdrop({ colour }: BackdropProps) {
  // The wave running now and the one it replaced. The first board is no change.
  const [last, setLast] = useState(colour);
  const [waves, setWaves] = useState<{ id: number; colour: number }[]>([]);
  if (last !== colour) {
    setLast(colour);
    if (last !== null && colour !== null) {
      const id = (waves.at(-1)?.id ?? 0) + 1;
      setWaves([...waves.slice(-1), { id, colour }]);
    }
  }

  return (
    <div className="backdrop" aria-hidden="true">
      <AnimatePresence>
        {colour !== null && (
          <motion.div
            key={colour}
            className={`dots c-${colour}`}
            variants={tintVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <div className="dot-corner at-top" />
            <div className="dot-corner at-bottom" />
          </motion.div>
        )}
      </AnimatePresence>
      {waves.map((wave, i) => (
        <div
          key={wave.id}
          className={`dot-wave c-${wave.colour}${i < waves.length - 1 ? " is-cut" : ""}`}
        >
          {["at-top", "at-bottom"].map((corner) => (
            <div key={corner} className={`dot-corner ${corner}`}>
              {RINGS.map((ring) => (
                <div
                  key={ring}
                  className="dot-ring"
                  style={{ "--ring": ring } as CSSProperties}
                />
              ))}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
