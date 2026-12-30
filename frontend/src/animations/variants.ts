import type { Transition, Variants } from "motion/react";
import { DIALOG, FLOAT, NUMBER, TINT, UI } from "./timings";

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

const springIn: Transition = {
  type: "spring",
  visualDuration: DIALOG.spring,
  bounce: DIALOG.bounce,
  opacity: { duration: DIALOG.fadeIn },
};
const fadeOut: Transition = { duration: DIALOG.fadeOut };

export const statusBannerVariants: Variants = {
  initial: { opacity: 0, y: -4 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: UI.normal / 1000, ease: EASE_OUT_EXPO },
  },
};

/** Backdrops of dialogs and of the result card. */
export const scrimVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: DIALOG.fadeIn } },
  exit: { opacity: 0, transition: fadeOut },
};

/** Dialogs and cards spring in. Leaving, they only fade with their backdrop. */
export const cardVariants: Variants = {
  hidden: { opacity: 0, scale: 0.86, y: 24 },
  visible: { opacity: 1, scale: 1, y: 0, transition: springIn },
  exit: { opacity: 0, transition: fadeOut },
};

export const helpVariants: Variants = {
  hidden: { opacity: 0, y: -8 },
  visible: { opacity: 1, y: 0, transition: springIn },
};

const tintFade: Transition = { duration: TINT.fade / 1000, ease: "linear" };

export const tintVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: tintFade },
  exit: { opacity: 0, transition: tintFade },
};

/** A digit rolls up when the number grows and down when it shrinks. */
export const digitVariants: Variants = {
  enter: (direction: number) => ({ y: `${direction * 90}%`, opacity: 0 }),
  rest: {
    y: "0%",
    opacity: 1,
    transition: {
      type: "spring",
      visualDuration: NUMBER.roll,
      bounce: NUMBER.bounce,
    },
  },
  leave: (direction: number) => ({
    y: `${direction * -90}%`,
    opacity: 0,
    transition: { duration: NUMBER.roll * 0.6 },
  }),
};

export const captureLabelVariants: Variants = {
  hidden: { opacity: 0, y: 10, scale: 0.7 },
  float: (big: boolean) => ({
    opacity: [0, 1, 1, 0],
    y: [10, -6, -16, -34],
    scale: [0.7, big ? 1.15 : 1.05, 1, 1],
    transition: {
      duration: (big ? FLOAT.big : FLOAT.small) / 1000,
      times: [0, 0.18, 0.65, 1],
      ease: "easeOut",
    },
  }),
};
