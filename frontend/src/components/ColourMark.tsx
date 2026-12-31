interface ColourMarkProps {
  colour: number;
}

/** One solid shape per colour, each with room for its number in the middle. */
const SHAPES = [
  "M12 1.5a10.5 10.5 0 1 1 0 21 10.5 10.5 0 0 1 0-21z",
  "M4 2.5h16A1.5 1.5 0 0 1 21.5 4v16a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 20V4A1.5 1.5 0 0 1 4 2.5z",
  "M12 .8 23.8 22.5H.2z",
  "M12 0 24 12 12 24 0 12z",
  "M7 1h10v6h6v10h-6v6H7v-6H1V7h6z",
  "M12 23.2.2 1.5h23.6z",
  "M6.5 5h11a7 7 0 0 1 0 14h-11a7 7 0 0 1 0-14z",
  "M12 -0.4L15.2 4.2L20.8 3.2L19.8 8.8L24.4 12L19.8 15.2L20.8 20.8L15.2 19.8L12 24.4L8.8 19.8L3.2 20.8L4.2 15.2L-0.4 12L4.2 8.8L3.2 3.2L8.8 4.2z",
];

const DIGIT_BASELINE = [16.6, 16.6, 19.6, 16.6, 16.6, 13.4, 16.6, 16.6];

export function ColourMark({ colour }: ColourMarkProps) {
  return (
    <svg className="mark" viewBox="0 0 24 24" aria-hidden="true">
      <path d={SHAPES[colour]} />
      <text x="12" y={DIGIT_BASELINE[colour]} textAnchor="middle">
        {colour + 1}
      </text>
    </svg>
  );
}
