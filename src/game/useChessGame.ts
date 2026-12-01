import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Color, type Move, type Square } from 'chess.js';

export type ResultReason =
  | 'checkmate'
  | 'stalemate'
  | 'repetition'
  | 'insufficient'
  | 'fifty-move'
  | 'agreement'
  | 'resignation'
  | 'timeout';

export interface GameResult {
  winner: Color | null; // null = draw
  reason: ResultReason;
}

export interface MoveInput {
  from: string;
  to: string;
  promotion?: string;
}

interface Options {
  fen?: string;
  /** Time per side in ms; null = untimed. */
  timeMs?: number | null;
}

interface Clock {
  w: number;
  b: number;
  /** performance.now() when the side to move started thinking; null = paused */
  since: number | null;
}

function onlyMinorOrLess(chess: Chess, color: Color) {
  const pieces = chess
    .board()
    .flat()
    .filter((p) => p && p.color === color && p.type !== 'k');
  return pieces.length === 0 || (pieces.length === 1 && (pieces[0]!.type === 'n' || pieces[0]!.type === 'b'));
}

function detectResult(chess: Chess): GameResult | null {
  if (chess.isCheckmate()) return { winner: chess.turn() === 'w' ? 'b' : 'w', reason: 'checkmate' };
  if (chess.isStalemate()) return { winner: null, reason: 'stalemate' };
  if (chess.isInsufficientMaterial()) return { winner: null, reason: 'insufficient' };
  if (chess.isThreefoldRepetition()) return { winner: null, reason: 'repetition' };
  if (chess.isDrawByFiftyMoves()) return { winner: null, reason: 'fifty-move' };
  return null;
}

/**
 * All the rules + bookkeeping for one game: legal moves (chess.js), both clocks,
 * draw/resign/timeout results and a "view" cursor for stepping back through history.
 */
export function useChessGame({ fen, timeMs = 5 * 60 * 1000 }: Options = {}) {
  const chessRef = useRef<Chess>(new Chess(fen));
  const [startFen, setStartFen] = useState(() => chessRef.current.fen());
  const [moves, setMoves] = useState<Move[]>([]);
  const [view, setView] = useState(0); // number of moves applied in the displayed position
  const [result, setResult] = useState<GameResult | null>(null);
  const [clock, setClock] = useState<Clock>(() => ({ w: timeMs ?? 0, b: timeMs ?? 0, since: null }));
  const [now, setNow] = useState(() => performance.now());

  const chess = chessRef.current;
  // callbacks read these refs so a callback captured before reset() still acts on the current game
  const resultRef = useRef(result);
  resultRef.current = result;
  const turn = chess.turn();
  const isLive = view === moves.length;

  // Re-render ~10x a second while a clock is running.
  useEffect(() => {
    if (timeMs == null || clock.since == null || result) return;
    const id = setInterval(() => setNow(performance.now()), 100);
    return () => clearInterval(id);
  }, [timeMs, clock.since, result]);

  const remaining = useMemo(() => {
    const r = { w: clock.w, b: clock.b };
    if (clock.since != null && !result) r[turn] = Math.max(0, r[turn] - (now - clock.since));
    return r;
  }, [clock, now, turn, result]);

  // Flag fall.
  useEffect(() => {
    if (timeMs == null || result || clock.since == null) return;
    if (remaining[turn] <= 0) {
      const opponent: Color = turn === 'w' ? 'b' : 'w';
      setResult({ winner: onlyMinorOrLess(chess, opponent) ? null : opponent, reason: 'timeout' });
      setClock((c) => ({ ...c, [turn]: 0, since: null }));
    }
  }, [remaining, turn, timeMs, result, clock.since, chess]);

  const fens = useMemo(() => {
    const c = new Chess(startFen);
    const list = [c.fen()];
    for (const m of moves) {
      c.move(m);
      list.push(c.fen());
    }
    return list;
  }, [startFen, moves]);

  const move = useCallback(
    (input: MoveInput): Move | null => {
      const chess = chessRef.current;
      if (resultRef.current) return null;
      let m: Move;
      try {
        m = chess.move(input);
      } catch {
        return null;
      }
      const t = performance.now();
      setClock((c) => {
        if (timeMs == null) return c;
        const mover = m.color;
        const spent = c.since == null ? 0 : t - c.since;
        // the first move of the game doesn't start white's clock; black's starts after it
        return { ...c, [mover]: Math.max(0, c[mover] - spent), since: t };
      });
      setNow(t);
      setMoves((prev) => [...prev, m]);
      setView((v) => v + 1);
      const r = detectResult(chess);
      if (r) setResult(r);
      return m;
    },
    [timeMs],
  );

  const endGame = useCallback(
    (r: GameResult) => {
      const chess = chessRef.current;
      if (resultRef.current) return;
      setResult(r);
      setClock((c) => {
        if (c.since == null) return c;
        const t = performance.now();
        return { ...c, [chess.turn()]: Math.max(0, c[chess.turn()] - (t - c.since)), since: null };
      });
    },
    [],
  );

  const resign = useCallback(
    (side: Color) => endGame({ winner: side === 'w' ? 'b' : 'w', reason: 'resignation' }),
    [endGame],
  );
  const agreeDraw = useCallback(() => endGame({ winner: null, reason: 'agreement' }), [endGame]);

  const reset = useCallback(
    (newFen?: string) => {
      chessRef.current = new Chess(newFen);
      setStartFen(chessRef.current.fen());
      setMoves([]);
      setView(0);
      setResult(null);
      setClock({ w: timeMs ?? 0, b: timeMs ?? 0, since: null });
    },
    [timeMs],
  );

  const undoLast = useCallback(
    (count = 1) => {
      const chess = chessRef.current;
      for (let i = 0; i < count && chess.history().length; i++) chess.undo();
      setMoves((prev) => prev.slice(0, Math.max(0, prev.length - count)));
      setView((v) => Math.max(0, Math.min(v, chess.history().length)));
      setResult(null);
    },
    [],
  );

  const legalTargets = useCallback(
    (from: string): Move[] => (isLive && !result ? chess.moves({ square: from as Square, verbose: true }) : []),
    [chess, isLive, result],
  );

  const viewedFen = fens[view] ?? fens[fens.length - 1];
  const viewed = useMemo(() => new Chess(viewedFen), [viewedFen]);
  const lastMove = view > 0 ? moves[view - 1] : null;

  return {
    fen: viewedFen,
    liveFen: chess.fen(),
    turn,
    moves,
    history: moves.map((m) => m.san),
    view,
    setView: (v: number) => setView(Math.max(0, Math.min(moves.length, v))),
    isLive,
    lastMove,
    inCheck: viewed.inCheck(),
    viewedTurn: viewed.turn(),
    result,
    timed: timeMs != null,
    remaining,
    clockRunning: clock.since != null && !result,
    move,
    resign,
    agreeDraw,
    endGame,
    reset,
    undoLast,
    legalTargets,
    pieceAt: (sq: string) => viewed.get(sq as Square),
  };
}

export type ChessGame = ReturnType<typeof useChessGame>;
