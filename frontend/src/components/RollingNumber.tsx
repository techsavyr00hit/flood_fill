import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { digitVariants } from "../animations/variants";

interface RollingNumberProps {
  value: number;
}

/** A number whose digits roll when it changes. Unchanged digits stay still. */
export function RollingNumber({ value }: RollingNumberProps) {
  const [shown, setShown] = useState({ value, direction: 1 });
  if (shown.value !== value) {
    setShown({ value, direction: value > shown.value ? 1 : -1 });
  }

  const digits = String(value).split("");
  return (
    <span className="roll" data-value={value}>
      <span className="sr-only">{value}</span>
      {digits.map((digit, i) => (
        // Keyed from the right, so units stay units when 10 becomes 9.
        <span key={digits.length - i} className="roll-digit" aria-hidden="true">
          <AnimatePresence initial={false} custom={shown.direction}>
            <motion.span
              key={digit}
              custom={shown.direction}
              variants={digitVariants}
              initial="enter"
              animate="rest"
              exit="leave"
            >
              {digit}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}
