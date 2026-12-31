import type { RefObject } from "react";
import { ChevronDown } from "lucide-react";
import { motion } from "motion/react";
import { helpVariants } from "../animations/variants";
import { JEWELS } from "../utils/colours";

interface HowToPlayProps {
  open: boolean;
  /** Colours on this board, so the keys listed are the ones that work. */
  colours: number;
  cardRef: RefObject<HTMLElement | null>;
  onToggle: () => void;
}

export function HowToPlay({ open, colours, cardRef, onToggle }: HowToPlayProps) {
  return (
    <section ref={cardRef} className="help" aria-label="How to play">
      <h2>
        <button
          className="help-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="help-body"
          onClick={onToggle}
        >
          How to play
          <ChevronDown aria-hidden="true" />
        </button>
      </h2>
      <div id="help-body" hidden={!open}>
        {open && (
          <motion.div
            className="help-body"
            variants={helpVariants}
            initial="hidden"
            animate="visible"
          >
            <section>
              <h3 className="label">Goal</h3>
              <p>
                Turn the whole board one colour before your moves run out. Your
                area starts at the <strong>top-left tile</strong>. Click any
                tile to fill your area with its colour; touching tiles of that
                colour join you.
              </p>
            </section>
            <section>
              <h3 className="label">Controls</h3>
              <ul className="help-keys">
                <li>
                  <kbd>1</kbd>–<kbd>{colours}</kbd> play a colour
                </li>
                <li>
                  <kbd>Arrows</kbd> <kbd>Enter</kbd> pick a tile
                </li>
                <li>
                  <kbd>U</kbd> undo
                </li>
                <li>
                  <kbd>Ctrl+Y</kbd> redo
                </li>
                <li>
                  <kbd>H</kbd> hint
                </li>
                <li>
                  <kbd>N</kbd> new game
                </li>
                <li>
                  <kbd>?</kbd> this help
                </li>
              </ul>
              <p>
                {JEWELS.slice(0, colours)
                  .map(({ name }, i) => `${i + 1} ${name}`)
                  .join(", ")}
                .
              </p>
            </section>
            <section>
              <h3 className="label">Tips</h3>
              <p>
                A small capture now can open a much bigger one next. The move
                limit is the game&apos;s own solver result plus a few spare
                moves.
              </p>
              <p className="help-credit">
                Inspired by Flood from Simon Tatham&apos;s Portable Puzzle
                Collection.
              </p>
            </section>
          </motion.div>
        )}
      </div>
    </section>
  );
}
