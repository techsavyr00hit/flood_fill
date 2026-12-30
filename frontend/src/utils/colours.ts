export interface Jewel {
  name: string;
  /** The tile, the player's area, confetti and the move log. */
  base: string;
  /** Readable on the base colour. */
  text: string;
  /** A light border, for a tile too dark to stand out from the board. */
  border?: string;
  /** For the dots behind the game, where the base would vanish on the page. */
  onDark?: string;
  onLight?: string;
}

/**
 * Every tile colour in the game, indexed by the server's colour id. Tiles are
 * flat, so the shades are spread out to stay apart for colour-blind players too.
 */
export const JEWELS: readonly Jewel[] = [
  {
    name: "gold",
    base: "#FFDA0A",
    text: "#2C1D00",
  },
  {
    name: "electric blue",
    base: "#2459F2",
    text: "#FFFFFF",
  },
  {
    name: "emerald",
    base: "#2DBE68",
    text: "#04241C",
  },
  {
    name: "ruby",
    base: "#C81648",
    text: "#FFFFFF",
  },
  {
    name: "amethyst",
    base: "#BC82EE",
    text: "#1E0833",
  },
  {
    name: "orange",
    base: "#FF8019",
    text: "#2B1200",
  },
  {
    name: "chrome silver",
    base: "#ECEBE8",
    text: "#1A1A1A",
    onLight: "#8E8C86",
  },
  {
    name: "obsidian",
    base: "#34305C",
    text: "#FFFFFF",
    border: "rgba(222, 226, 255, 0.6)",
    onDark: "#A09AF0",
  },
];

export function colourName(colour: number): string {
  return JEWELS[colour]?.name ?? `colour ${colour + 1}`;
}

/** Copies the colours into CSS variables. Call once, before the first render. */
export function applyColours(): void {
  const root = document.documentElement.style;
  JEWELS.forEach(({ base, text, border, onDark, onLight }, i) => {
    root.setProperty(`--c${i}`, base);
    root.setProperty(`--ink${i}`, text);
    if (border) root.setProperty(`--rim${i}`, border);
    root.setProperty(`--dot-dark${i}`, onDark ?? base);
    root.setProperty(`--dot-light${i}`, onLight ?? base);
    // Around a symbol: the opposite of its own colour.
    root.setProperty(`--line${i}`, text === "#FFFFFF" ? "#07070C" : "#FFFFFF");
  });
}
