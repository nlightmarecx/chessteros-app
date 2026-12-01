// Verifies every puzzle's solution is legal and ends in checkmate.
import { Chess } from 'chess.js';
import { PUZZLES } from '../src/modes/puzzles.ts';
import { findBestMove } from '../src/engine/engine.ts';

let bad = 0;
for (const p of PUZZLES) {
  const c = new Chess(p.fen);
  try {
    for (const uci of p.solution) c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    if (!c.isCheckmate()) throw new Error('does not end in mate');
    console.log('ok  ', p.id);
  } catch (e) {
    bad++;
    console.log('FAIL', p.id, (e as Error).message);
  }
}
// engine smoke test
const t = Date.now();
const r = findBestMove('r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 1', 2);
console.log('engine', r.move, `${Date.now() - t}ms`);
process.exit(bad ? 1 : 0);
