import { useEffect, useRef } from "react";
import { colourName } from "../utils/colours";
import type { LoggedMove } from "../utils/moveLog";

interface MoveLogProps {
  moves: LoggedMove[];
  /** How many of them are on the board. The rest were undone, or are the part
      of a solution still to come, and show as outlines. */
  used: number;
}

/** A timeline with one diamond per move, in that move's colour. */
export function MoveLog({ moves, used }: MoveLogProps) {
  const listRef = useRef<HTMLOListElement>(null);

  // Keeps the latest move in view. Only the list scrolls, never the page.
  useEffect(() => {
    const list = listRef.current;
    const latest = list?.children[Math.max(0, used - 1)];
    if (!list || !(latest instanceof HTMLElement)) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({
      left: latest.offsetLeft - list.clientWidth / 2,
      behavior: calm ? "auto" : "smooth",
    });
  }, [moves, used]);

  return (
    <section className="move-log" aria-labelledby="move-log-label">
      <h2 id="move-log-label" className="label">
        Move log
      </h2>
      {moves.length === 0 ? (
        <p>No moves yet</p>
      ) : (
        <ol ref={listRef} tabIndex={0} aria-labelledby="move-log-label">
          {moves.map(({ colour, count }, i) => {
            const text = `Move ${i + 1}: ${colourName(colour)}, ${count} ${count === 1 ? "tile" : "tiles"}`;
            const ahead = i >= used;
            return (
              <li
                key={i}
                className={`c-${colour} ${ahead ? "is-ahead" : ""}`}
                title={text}
              >
                <span className="sr-only">
                  {text}
                  {ahead && ", not on the board"}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
