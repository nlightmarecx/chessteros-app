import type { PieceSymbol } from 'chess.js';

// Five houses players join and earn points for. Points are placeholders until there's a backend.
// `piece` is a stand-in avatar until the house bust artwork (samurai, pharaoh, spartan, viking, king) exists.

export interface House {
  id: string;
  name: string;
  motto: string;
  banner: string;
  text: string;
  piece: PieceSymbol;
  points: number;
}

export const HOUSES: House[] = [
  { id: 'kyoto', name: 'Kyoto', motto: 'Patience is a blade', banner: '#f4f1ea', text: '#c0392b', piece: 'n', points: 17350 },
  { id: 'memphis', name: 'Memphis', motto: 'Built to last', banner: '#d63a32', text: '#fff3d6', piece: 'b', points: 16820 },
  { id: 'athens', name: 'Athens', motto: 'Wisdom wins wars', banner: '#3b8fd9', text: '#13294b', piece: 'r', points: 15990 },
  { id: 'oslo', name: 'Oslo', motto: 'Brave the cold', banner: '#24399c', text: '#ffffff', piece: 'q', points: 15410 },
  { id: 'lyon', name: 'Lyon', motto: 'Crown the bold', banner: '#3fae5a', text: '#0f2e17', piece: 'k', points: 14780 },
];
