import type { Color, PieceSymbol } from 'chess.js';
import type { Text } from '../i18n/lang';

// Classic Staunton pieces (cburnett set, see ./pieces-classic/README.md):
// "w" = white, "b" = black, the same look players know from lichess and chess.com.
const files = import.meta.glob('./pieces-classic/*.svg', { eager: true, import: 'default' }) as Record<string, string>;

export function pieceImg(color: Color, type: PieceSymbol): string {
  return files[`./pieces-classic/${color}${type}.svg`];
}

export const SIDE_NAME: Record<Color, Text> = { w: { en: 'White', ka: 'თეთრები' }, b: { en: 'Black', ka: 'შავები' } };
/** Georgian puts the ending on the word: თეთრების (White's), თეთრებით (with White), თეთრებისთვის (for White). */
export const kaSide = (c: Color, ending: 'ის' | 'ით' | 'ისთვის') => (c === 'w' ? 'თეთრებ' : 'შავებ') + ending;
