/** Where a key moves the board cursor, or null if it is not a cursor key. */
export function nextCursor(
  index: number,
  n: number,
  key: string
): number | null {
  const row = Math.floor(index / n);
  const col = index % n;
  switch (key) {
    case "ArrowUp":
      return row > 0 ? index - n : index;
    case "ArrowDown":
      return row + 1 < n ? index + n : index;
    case "ArrowLeft":
      return col > 0 ? index - 1 : index;
    case "ArrowRight":
      return col + 1 < n ? index + 1 : index;
    case "Home":
      return row * n;
    case "End":
      return row * n + n - 1;
    default:
      return null;
  }
}
