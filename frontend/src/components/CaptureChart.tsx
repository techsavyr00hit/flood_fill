import { useState, type PointerEvent } from "react";
import { bestMove } from "../utils/moveLog";

interface CaptureChartProps {
  /** Tiles captured by each move, in order. */
  counts: number[];
}

/** A small line chart of tiles captured per move. Point at it to read a move. */
export function CaptureChart({ counts }: CaptureChartProps) {
  const [pointed, setPointed] = useState<number | null>(null);
  const best = bestMove(counts);
  if (!best) return null;

  // Shares of the plot, in percent. The lines keep their width because the
  // SVG stretches without scaling its strokes.
  const last = counts.length - 1;
  const x = (i: number) => (last === 0 ? 50 : (i / last) * 100);
  const y = (count: number) => 100 - (count / Math.max(best.count, 1)) * 100;

  const shown = pointed ?? best.index;
  const reading = `+${counts[shown]} on move ${shown + 1}`;

  const handlePointer = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const share = (event.clientX - box.left) / box.width;
    setPointed(Math.min(last, Math.max(0, Math.round(share * last))));
  };

  return (
    <figure className="chart">
      <figcaption>
        <span className="label">Tiles per move</span>
        <span>{pointed === null ? `Best: ${reading}` : reading}</span>
      </figcaption>
      <div
        className="chart-plot"
        role="img"
        aria-label={`Tiles captured per move, ${counts.length} moves. Best: ${best.count} on move ${best.index + 1}.`}
        onPointerMove={handlePointer}
        onPointerDown={handlePointer}
        onPointerLeave={() => setPointed(null)}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          {pointed !== null && (
            <path className="chart-cross" d={`M${x(shown)} 0V100`} />
          )}
          <polyline points={counts.map((c, i) => `${x(i)},${y(c)}`).join(" ")} />
        </svg>
        <span
          className="chart-dot"
          style={{ left: `${x(shown)}%`, top: `${y(counts[shown])}%` }}
        />
      </div>
      <div className="chart-ends" aria-hidden="true">
        <span>1</span>
        {last > 0 && <span>{last + 1}</span>}
      </div>
    </figure>
  );
}
