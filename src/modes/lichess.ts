import { Chess } from 'chess.js';
import { PUZZLES } from './puzzles';

/** A puzzle ready to play, whatever its source. */
export interface LoadedPuzzle {
  id: string;
  source: 'lichess' | 'local';
  rating: number;
  themes: string[];
  /** position shown first (before the opponent's last move, when we have it) */
  startFen: string;
  /** opponent's move to animate before the solver plays; null for local puzzles */
  lastMove: string | null;
  /** solver move, reply, solver move, … in UCI */
  solution: string[];
  url?: string;
}

interface LichessPuzzleResponse {
  game: { id: string; pgn: string };
  puzzle: {
    id: string;
    rating: number;
    solution: string[];
    themes: string[];
    fen?: string;
    lastMove?: string;
    initialPly: number;
  };
}

const uciToMove = (uci: string) => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });

function fromLichess(data: LichessPuzzleResponse): LoadedPuzzle {
  const { puzzle, game } = data;
  // Replay the game to just before the opponent's last move so we can animate it.
  const chess = new Chess();
  chess.loadPgn(game.pgn);
  const last = chess.undo();
  if (!last) throw new Error('puzzle has no moves');
  return {
    id: puzzle.id,
    source: 'lichess',
    rating: puzzle.rating,
    themes: puzzle.themes,
    startFen: chess.fen(),
    lastMove: last.from + last.to + (last.promotion ?? ''),
    solution: puzzle.solution,
    url: `https://lichess.org/training/${puzzle.id}`,
  };
}

let localIndex = 0;
function localPuzzle(): LoadedPuzzle {
  const p = PUZZLES[localIndex++ % PUZZLES.length];
  return {
    id: p.id,
    source: 'local',
    rating: p.rating,
    themes: ['mate'],
    startFen: p.fen,
    lastMove: null,
    solution: p.solution,
  };
}

/**
 * Fetches a random puzzle from the public Lichess API (no account needed).
 * `angle` = Lichess theme (mateIn1, fork, …), `difficulty` = easiest … hardest.
 * Falls back to the built-in puzzles when offline or rate-limited (HTTP 429).
 */
export async function fetchPuzzle(opts: { angle?: string; difficulty?: string } = {}): Promise<LoadedPuzzle> {
  try {
    const qs = new URLSearchParams();
    if (opts.angle) qs.set('angle', opts.angle);
    if (opts.difficulty) qs.set('difficulty', opts.difficulty);
    const res = await fetch(`https://lichess.org/api/puzzle/next?${qs}`, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`Lichess ${res.status}`);
    const puzzle = fromLichess(await res.json());
    // sanity-check: the solution must be legal from the puzzle position
    const c = new Chess(puzzle.startFen);
    c.move(uciToMove(puzzle.lastMove!));
    for (const m of puzzle.solution) c.move(uciToMove(m));
    return puzzle;
  } catch (e) {
    console.warn('Lichess puzzle unavailable, using a built-in one', e);
    return localPuzzle();
  }
}

export { uciToMove };
