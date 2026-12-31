import { useEffect, useRef, type RefObject } from "react";
import { createPortal } from "react-dom";
import { CONFETTI, RINGS } from "../animations/timings";
import { JEWELS } from "../utils/colours";

interface ConfettiProps {
  /** How many of the tile colours this board uses. */
  colours: number;
  /** The burst comes out of the middle of this element. */
  originRef: RefObject<HTMLElement | null>;
}

const PIECES = 130;
const TRIANGLES = 36;
const GRAVITY = 1500; // px per second squared
const DRAG = 1.6; // share of speed lost per second
const TRIANGLE_DRAG = 3;
/** The three print colours of the page. */
const INKS = ["#22E6F2", "#FF2E92", "#FFE600"];

/**
 * The end of a win: dashed rings, triangles and paper, all from the middle of
 * the board. Mount it to fire, unmount it to stop.
 */
export function Confetti({ colours, originRef }: ConfettiProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const origin = originRef.current?.getBoundingClientRect();
    if (!canvas || !ctx || !origin) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    // Sharper than 2x costs a phone a lot and shows nothing on moving paper.
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * scale;
    canvas.height = height * scale;

    const palette = JEWELS.slice(0, colours).map((jewel) => jewel.base);
    const reach = Math.min(origin.width, 560);
    const middleX = origin.left + origin.width / 2;
    const middleY = origin.top + origin.height / 2;

    const pieces = Array.from({ length: PIECES }, (_, i) => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3;
      const speed = reach * (1 + Math.random() * 1.7);
      return {
        x: middleX,
        y: middleY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 7 + Math.random() * 7,
        turn: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 14,
        flip: Math.random() * Math.PI,
        colour: palette[i % palette.length],
      };
    });

    // Triangles fly out evenly all round, ahead of the paper and gone sooner.
    const triangles = Array.from({ length: TRIANGLES }, (_, i) => {
      const angle = ((i + Math.random()) / TRIANGLES) * Math.PI * 2;
      const speed = reach * (1.1 + Math.random() * 1.3);
      return {
        x: middleX,
        y: middleY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 5 + Math.random() * 5,
        turn: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 5,
        life: CONFETTI.triangles * (0.7 + Math.random() * 0.3),
        colour: INKS[i % INKS.length],
      };
    });

    let frame = 0;
    let last = performance.now();
    const start = last;

    const draw = (now: number) => {
      const age = now - start;
      // A long gap (a hidden tab, say) must not fling pieces across the page.
      const dt = Math.min(Math.max(now - last, 0), 40) / 1000;
      last = now;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (age >= CONFETTI.life) return;

      // Rings slow down as they grow, and are gone just past the board's edge.
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      for (let i = 0; i < RINGS.count; i += 1) {
        const share = (age - i * RINGS.step) / RINGS.life;
        if (share <= 0 || share >= 1) continue;
        ctx.globalAlpha = Math.min(1, (1 - share) * 2);
        ctx.strokeStyle = INKS[i % INKS.length];
        ctx.beginPath();
        ctx.arc(
          middleX,
          middleY,
          reach * 0.72 * (1 - (1 - share) ** 3),
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }
      ctx.setLineDash([]);

      ctx.globalAlpha = Math.min(1, (CONFETTI.life - age) / CONFETTI.fade);
      for (const piece of pieces) {
        piece.vx -= piece.vx * DRAG * dt;
        piece.vy += (GRAVITY - piece.vy * DRAG) * dt;
        piece.x += piece.vx * dt;
        piece.y += piece.vy * dt;
        piece.turn += piece.spin * dt;
        piece.flip += 9 * dt;

        const cos = Math.cos(piece.turn) * scale;
        const sin = Math.sin(piece.turn) * scale;
        ctx.setTransform(cos, sin, -sin, cos, piece.x * scale, piece.y * scale);
        ctx.fillStyle = piece.colour;
        // Squashing the height looks like paper tumbling.
        const tall = piece.size * 0.7 * Math.abs(Math.cos(piece.flip));
        ctx.fillRect(-piece.size / 2, -tall / 2, piece.size, tall);
      }

      for (const triangle of triangles) {
        if (age >= triangle.life) continue;
        triangle.vx -= triangle.vx * TRIANGLE_DRAG * dt;
        triangle.vy -= triangle.vy * TRIANGLE_DRAG * dt;
        triangle.x += triangle.vx * dt;
        triangle.y += triangle.vy * dt;
        triangle.turn += triangle.spin * dt;

        const cos = Math.cos(triangle.turn) * scale;
        const sin = Math.sin(triangle.turn) * scale;
        ctx.setTransform(
          cos,
          sin,
          -sin,
          cos,
          triangle.x * scale,
          triangle.y * scale
        );
        ctx.globalAlpha = 1 - age / triangle.life;
        ctx.fillStyle = triangle.colour;
        ctx.beginPath();
        ctx.moveTo(0, -triangle.size);
        ctx.lineTo(triangle.size * 0.87, triangle.size / 2);
        ctx.lineTo(-triangle.size * 0.87, triangle.size / 2);
        ctx.fill();
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [colours, originRef]);

  // Outside the board, so the board's edges and layers cannot cut it off.
  return createPortal(
    <canvas ref={canvasRef} className="confetti" aria-hidden="true" />,
    document.body
  );
}
