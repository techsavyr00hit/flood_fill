import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { cardVariants, scrimVariants } from "../animations/variants";

interface ModalProps {
  open: boolean;
  title: string;
  className?: string;
  initialFocusRef: RefObject<HTMLElement | null>;
  describedBy?: string;
  onClose: () => void;
  children: ReactNode;
}

/** Moves focus in, keeps Tab inside, closes on Escape, then restores focus. */
export function Modal({
  open,
  title,
  className = "",
  initialFocusRef,
  describedBy,
  onClose,
  children,
}: ModalProps) {
  const titleId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      returnFocusRef.current = document.activeElement as HTMLElement | null;
      initialFocusRef.current?.focus();
      return;
    }
    const opener = returnFocusRef.current;
    returnFocusRef.current = null;
    const active = document.activeElement;
    // Leave focus alone if the player has already moved it somewhere else.
    if (active === document.body || cardRef.current?.contains(active)) {
      if (opener && opener !== document.body) opener.focus();
      else (active as HTMLElement | null)?.blur();
    }
  }, [initialFocusRef, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !cardRef.current) return;

      const buttons = Array.from(cardRef.current.querySelectorAll("button"));
      const position = buttons.indexOf(
        document.activeElement as HTMLButtonElement
      );
      const last = buttons.length - 1;
      if (event.shiftKey ? position <= 0 : position === -1 || position === last) {
        event.preventDefault();
        buttons[event.shiftKey ? last : 0]?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose, open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="scrim"
          variants={scrimVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
        >
          <motion.div
            ref={cardRef}
            className={`modal ${className}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={describedBy}
            variants={cardVariants}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id={titleId}>{title}</h2>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
