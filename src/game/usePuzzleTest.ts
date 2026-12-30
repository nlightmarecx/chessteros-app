import { useCallback, useEffect, useRef, useState } from 'react';
import { Chess, type Color } from 'chess.js';
import { LEVELS } from '../modes/levels';
import { fetchPuzzle, uciToMove, type LoadedPuzzle } from '../modes/lichess';
import { useMoveSounds } from './hooks';
import { play } from './sound';
import { useChessGame, type MoveInput } from './useChessGame';

export type TestStatus = 'loading' | 'intro' | 'solving' | 'right' | 'wrong';

const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');
const NEXT_AFTER_MS = 1800;

/**
 * One puzzle after another with a single try each, for the starting test and the jump test.
 * `onAnswer` is told right or wrong at once; the function it returns runs after a short pause
 * and should load the next puzzle or end the test.
 */
export function usePuzzleTest(onAnswer: (won: boolean, puzzle: LoadedPuzzle, level: number) => () => void) {
  const game = useChessGame({ timeMs: null });
  const [current, setCurrent] = useState<{ puzzle: LoadedPuzzle; level: number } | null>(null);
  const [status, setStatus] = useState<TestStatus>('loading');
  const [mark, setMark] = useState<{ square: string; kind: 'ok' | 'bad' } | null>(null);
  const busy = useRef(true);
  const timers = useRef<number[]>([]);
  const loadId = useRef(0); // ignores a slower, older fetch

  useMoveSounds(game.moves);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  useEffect(
    () => () => {
      loadId.current++;
      timers.current.forEach(clearTimeout);
    },
    [],
  );

  const { reset, move } = game;
  /** Fetches a puzzle of this path level that isn't in `seen`, and puts it on the board. */
  const load = useCallback(
    async (level: number, seen: string[]): Promise<LoadedPuzzle | null> => {
      const id = ++loadId.current;
      busy.current = true;
      setStatus('loading');
      setMark(null);
      let puzzle = await fetchPuzzle(LEVELS[level]);
      for (let i = 0; i < 4 && seen.includes(puzzle.id); i++) puzzle = await fetchPuzzle(LEVELS[level]);
      if (id !== loadId.current) return null;
      setCurrent({ puzzle, level });
      reset(puzzle.startFen);
      const ready = () => {
        setStatus('solving');
        busy.current = false;
      };
      if (!puzzle.lastMove) {
        ready();
        return puzzle;
      }
      setStatus('intro');
      later(() => {
        move(uciToMove(puzzle.lastMove!));
        ready();
      }, 800);
      return puzzle;
    },
    [reset, move],
  );

  const puzzle = current?.puzzle ?? null;
  const step = game.moves.length - (puzzle?.lastMove ? 1 : 0); // index into puzzle.solution
  const firstTurn = puzzle ? new Chess(puzzle.startFen).turn() : 'w';
  const solver: Color = puzzle?.lastMove ? other(firstTurn) : firstTurn;

  const answer = (won: boolean) => {
    if (!current) return;
    busy.current = true;
    setStatus(won ? 'right' : 'wrong');
    if (won) later(() => play('end'), 250);
    later(onAnswer(won, current.puzzle, current.level), NEXT_AFTER_MS);
  };

  const handleMove = (input: MoveInput) => {
    if (busy.current || !puzzle || status !== 'solving') return;
    const uci = input.from + input.to + (input.promotion ?? '');
    const m = game.move(input);
    if (!m) return play('error');
    const mates = m.san.includes('#');
    const good = mates || uci === puzzle.solution[step];
    setMark({ square: m.to, kind: good ? 'ok' : 'bad' });
    if (!good) return answer(false);
    if (mates || step + 1 >= puzzle.solution.length) return answer(true);
    busy.current = true;
    later(() => {
      setMark(null);
      move(uciToMove(puzzle.solution[step + 1]));
      busy.current = false;
    }, 450);
  };

  /** Too hard: counts as missed. */
  const skip = () => {
    if (!busy.current && status === 'solving') answer(false);
  };

  return { game, puzzle, level: current?.level ?? null, status, mark, step, solver, load, handleMove, skip };
}

export type PuzzleTest = ReturnType<typeof usePuzzleTest>;
