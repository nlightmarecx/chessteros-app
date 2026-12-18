import type { Color, PieceSymbol } from 'chess.js';

// Classic Staunton pieces (cburnett set, see ./pieces-classic/README.md):
// "w" = white, "b" = black, the same look players know from lichess and chess.com.
const files = import.meta.glob('./pieces-classic/*.svg', { eager: true, import: 'default' }) as Record<string, string>;

export function pieceImg(color: Color, type: PieceSymbol): string {
  return files[`./pieces-classic/${color}${type}.svg`];
}

export const SIDE_NAME: Record<Color, string> = { w: 'White', b: 'Black' };
