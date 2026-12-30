import type { Color } from 'chess.js';

/** Arrows and circles the player draws with the right mouse button, with lichess's colours. */
export type Brush = 'green' | 'red' | 'blue' | 'yellow';

export interface Shape {
  from: string;
  /** missing = a circle around `from` */
  to?: string;
  brush: Brush;
}

const COLORS: Record<Brush, string> = { green: '#15781b', red: '#882020', blue: '#003088', yellow: '#e68f00' };
const BRUSHES = Object.keys(COLORS) as Brush[];
const FILES = 'abcdefgh';
const LINE = 10 / 64;

/** Right button: green. With Shift or Ctrl: red. With Alt: blue. With both: yellow. */
export function brushFor(e: { button: number; shiftKey: boolean; ctrlKey: boolean; altKey: boolean; metaKey: boolean }): Brush {
  const a = e.button === 2 && (e.shiftKey || e.ctrlKey);
  const b = e.altKey || e.metaKey;
  return a ? (b ? 'yellow' : 'red') : b ? 'blue' : 'green';
}

/** Drawing the same shape again removes it; in another colour it is repainted. */
export function toggleShape(shapes: Shape[], s: Shape): Shape[] {
  const same = shapes.find((x) => x.from === s.from && x.to === s.to);
  const rest = shapes.filter((x) => x !== same);
  return same?.brush === s.brush ? rest : [...rest, s];
}

/** The centre of a square, in squares from the top left of the board. */
function centre(sq: string, orientation: Color): [number, number] {
  const x = FILES.indexOf(sq[0]);
  const y = Number(sq[1]) - 1;
  return orientation === 'w' ? [x + 0.5, 7.5 - y] : [7.5 - x, y + 0.5];
}

/** The square an arrow should point at: the one nearest the cursor that a queen or knight on `from` could reach. */
export function snapTarget(from: string, x: number, y: number, orientation: Color): string {
  const [fx, fy] = centre(from, orientation);
  let best = from;
  let bestDist = Math.hypot(x - fx, y - fy);
  for (const file of FILES) {
    for (let rank = 1; rank <= 8; rank++) {
      const [tx, ty] = centre(`${file}${rank}`, orientation);
      const dx = Math.abs(tx - fx);
      const dy = Math.abs(ty - fy);
      if (dx !== 0 && dy !== 0 && dx !== dy && dx * dy !== 2) continue;
      const d = Math.hypot(x - tx, y - ty);
      if (d < bestDist) {
        best = `${file}${rank}`;
        bestDist = d;
      }
    }
  }
  return best;
}

export function BoardDrawings({ shapes, orientation }: { shapes: Shape[]; orientation: Color }) {
  if (!shapes.length) return null;
  return (
    <svg className="drawings" viewBox="0 0 8 8" aria-hidden="true">
      <defs>
        {BRUSHES.map((b) => (
          <marker key={b} id={`arrow-${b}`} orient="auto" markerWidth="4" markerHeight="4" refX="2.05" refY="2">
            <path d="M0,0 V4 L3,2 Z" fill={COLORS[b]} />
          </marker>
        ))}
      </defs>
      {shapes.map((s) => {
        const [x, y] = centre(s.from, orientation);
        const key = `${s.from}${s.to ?? ''}`;
        if (!s.to) return <circle key={key} cx={x} cy={y} r={0.5 - 2 / 64} fill="none" stroke={COLORS[s.brush]} strokeWidth={4 / 64} />;
        const [tx, ty] = centre(s.to, orientation);
        // stop a little before the centre, and earlier when several arrows meet there
        const gap = shapes.filter((o) => o.to === s.to).length > 1 ? 20 / 64 : 10 / 64;
        const len = Math.hypot(tx - x, ty - y);
        return (
          <line
            key={key}
            x1={x}
            y1={y}
            x2={tx - ((tx - x) / len) * gap}
            y2={ty - ((ty - y) / len) * gap}
            stroke={COLORS[s.brush]}
            strokeWidth={LINE}
            strokeLinecap="round"
            markerEnd={`url(#arrow-${s.brush})`}
          />
        );
      })}
    </svg>
  );
}
