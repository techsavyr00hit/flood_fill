interface CaptureBadgeProps {
  n: number;
  /** The tile the player points at. */
  index: number;
  count: number;
}

/** "+5" beside the tile under the pointer or cursor. */
export function CaptureBadge({ n, index, count }: CaptureBadgeProps) {
  const row = Math.floor(index / n);
  const col = index % n;
  const below = row === 0;
  // Kept off the sides, where it would hang over the frame.
  const x = Math.min(0.94, Math.max(0.06, (col + 0.5) / n));
  return (
    <span
      className={`capture-badge ${below ? "is-below" : ""}`}
      style={{ left: `${x * 100}%`, top: `${((row + (below ? 1 : 0)) / n) * 100}%` }}
      aria-hidden="true"
    >
      +{count}
    </span>
  );
}
