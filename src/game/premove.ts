import type { Chess, Color, Square } from 'chess.js';

const FILES = 'abcdefgh';

/**
 * Squares a piece could pre-move to, like on lichess: only how the piece moves counts, not what
 * stands in the way, because the board will have changed by the time the move is played.
 */
export function premoveTargets(position: Chess, from: string): string[] {
  const piece = position.get(from as Square);
  if (!piece) return [];
  const x = FILES.indexOf(from[0]);
  const y = Number(from[1]) - 1;
  const out: string[] = [];
  for (let tx = 0; tx < 8; tx++) {
    for (let ty = 0; ty < 8; ty++) {
      const dx = Math.abs(tx - x);
      const dy = Math.abs(ty - y);
      if (dx + dy === 0) continue;
      if (reaches(position, piece.type, piece.color, { x, y, tx, ty, dx, dy })) out.push(`${FILES[tx]}${ty + 1}`);
    }
  }
  return out;
}

function reaches(
  position: Chess,
  type: string,
  color: Color,
  { x, y, tx, ty, dx, dy }: { x: number; y: number; tx: number; ty: number; dx: number; dy: number },
): boolean {
  const diagonal = dx === dy;
  const straight = dx === 0 || dy === 0;
  switch (type) {
    case 'n':
      return dx * dy === 2;
    case 'b':
      return diagonal;
    case 'r':
      return straight;
    case 'q':
      return diagonal || straight;
    case 'k': {
      if (dx <= 1 && dy <= 1) return true;
      const home = color === 'w' ? 0 : 7;
      if (x !== 4 || y !== home || ty !== home) return false;
      const rights = position.getCastlingRights(color);
      return (tx === 6 && rights.k) || (tx === 2 && rights.q);
    }
    default: {
      const step = (ty - y) * (color === 'w' ? 1 : -1);
      if (step === 1) return dx <= 1;
      return step === 2 && dx === 0 && y === (color === 'w' ? 1 : 6);
    }
  }
}

/** A pre-moved pawn that reaches the last rank becomes a queen (lichess does the same). */
export function isPromotion(position: Chess, from: string, to: string) {
  return position.get(from as Square)?.type === 'p' && (to[1] === '8' || to[1] === '1');
}
