import type { Color, PieceSymbol } from 'chess.js';

// "w" pieces are the blue set, "b" pieces the green set.
const files = import.meta.glob('./game/pieces/*.webp', { eager: true, import: 'default' }) as Record<string, string>;

export function pieceImg(color: Color, type: PieceSymbol): string {
  return files[`./game/pieces/${color}${type}.webp`];
}

export const SIDE_NAME: Record<Color, string> = { w: 'Blue', b: 'Green' };
