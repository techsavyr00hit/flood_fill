import { motion } from "motion/react";
import { captureLabelVariants } from "../animations/variants";
import type { Capture } from "../types/game";

interface CaptureLabelProps {
  capture: Capture;
}

/** "+12" floating up from the captured tiles, with praise for a big one. */
export function CaptureLabel({ capture }: CaptureLabelProps) {
  const { count, big, x, y } = capture;
  return (
    <>
      {big && <span className="capture-glow" aria-hidden="true" />}
      <span
        className="capture-spot"
        style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
        aria-hidden="true"
      >
        <motion.span
          className={`capture-label ${big ? "is-big" : ""}`}
          custom={big}
          variants={captureLabelVariants}
          initial="hidden"
          animate="float"
        >
          {big && <strong>Brilliant!</strong>}
          <span>+{count}</span>
        </motion.span>
      </span>
    </>
  );
}
