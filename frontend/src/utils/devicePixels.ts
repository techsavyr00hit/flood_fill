/**
 * Keeps --px at the size of one pixel of the screen, which is less than a CSS
 * pixel on a scaled display or a zoomed page. The board is measured in these,
 * so every tile and every gap comes out the same. Call once, at the start.
 */
export function trackDevicePixels(): void {
  const ratio = window.devicePixelRatio || 1;
  // A hair more than exact: browsers cut lengths down to 1/64 of a pixel, so one
  // that lands just below a whole pixel would lose a row somewhere.
  const px = 1 / ratio + 0.00001;
  document.documentElement.style.setProperty("--px", `${px.toFixed(6)}px`);
  window
    .matchMedia(`(resolution: ${ratio}dppx)`)
    .addEventListener("change", trackDevicePixels, { once: true });
}
