import { useCallback, useEffect, useRef, useState } from 'react';
import { Chess, type Color } from 'chess.js';
import { Board } from '../components/Board';
import { Controls } from '../components/Controls';
import { LeftColumn } from '../components/LeftColumn';
import type { MascotMood } from '../components/Mascot';
import { useChessGame, type MoveInput } from '../game/useChessGame';
import { useMoveSounds, useNote } from '../game/hooks';
import { play } from '../game/sound';
import { applyResult, loadRating, type RatingState } from '../game/rating';
import { fetchPuzzle, uciToMove, type LoadedPuzzle } from '../modes/lichess';
import { FIRST_LESSON } from '../i18n/strings';
import { useLang } from '../i18n/lang';
import { LEVELS, loadPath, recordSolve, type PathProgress } from '../modes/levels';
import { PuzzlePath } from '../components/PuzzlePath';
import { SIDE_NAME } from '../assets/pieces';

type Status = 'loading' | 'intro' | 'solving' | 'wrong' | 'solved';

const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');

/** Shota greets the first lesson once per page load. */
let greeted = false;

export function PuzzleScreen() {
  const game = useChessGame({ timeMs: null });
  const lang = useLang();
  const [greet] = useState(() => !greeted);
  const [loads, setLoads] = useState(0); // puzzles loaded since the screen opened
  const [puzzle, setPuzzle] = useState<LoadedPuzzle | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [failed, setFailed] = useState(false); // already counted as a loss for rating
  const [rating, setRating] = useState<RatingState>(loadRating);
  const [delta, setDelta] = useState<number | null>(null);
  const [path, setPath] = useState<PathProgress>(loadPath);
  const [level, setLevel] = useState(() => loadPath().unlocked);
  const [hint, setHint] = useState<{ from: string; to?: string } | null>(null);
  const { note, say } = useNote();
  const busy = useRef(false);
  const timers = useRef<number[]>([]);
  const loadId = useRef(0); // ignores a slower, older fetch

  useMoveSounds(game.moves);
  useEffect(() => setHint(null), [game.liveFen]);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const { reset, move } = game;
  const load = useCallback(async () => {
    timers.current.forEach(clearTimeout);
    busy.current = true;
    setStatus('loading');
    setDelta(null);
    const id = ++loadId.current;
    const p = await fetchPuzzle(LEVELS[level]);
    if (id !== loadId.current) return;
    setPuzzle(p);
    setLoads((n) => n + 1);
    greeted = true;
    setFailed(false);
    reset(p.startFen);
    if (p.lastMove) {
      setStatus('intro');
      later(() => {
        move(uciToMove(p.lastMove!));
        setStatus('solving');
        busy.current = false;
      }, 800);
    } else {
      setStatus('solving');
      busy.current = false;
    }
  }, [reset, move, level]);

  // start on a puzzle as soon as the screen opens
  useEffect(() => {
    void load();
  }, [load]);

  const rate = (won: boolean) => {
    if (!puzzle) return;
    const { next, delta: d } = applyResult(rating, puzzle.rating, won);
    setRating(next);
    setDelta(d);
  };

  const offset = puzzle?.lastMove ? 1 : 0;
  const step = game.moves.length - offset; // index into puzzle.solution
  const solver: Color = puzzle
    ? puzzle.lastMove
      ? other(new Chess(puzzle.startFen).turn())
      : new Chess(puzzle.startFen).turn()
    : 'w';

  const handleMove = (input: MoveInput) => {
    if (busy.current || !puzzle || status !== 'solving') return;
    const expected = puzzle.solution[step];
    const uci = input.from + input.to + (input.promotion ?? '');
    const m = game.move(input);
    if (!m) return play('error');
    const mates = m.san.includes('#');
    if (uci === expected || mates) {
      if (mates || step + 1 >= puzzle.solution.length) {
        setStatus('solved');
        if (!failed) {
          rate(true);
          const { next, completed } = recordSolve(path, level);
          setPath(next);
          if (completed) {
            say(level + 1 < LEVELS.length ? `Level ${level} complete! Level ${level + 1} unlocked.` : "You finished the whole path!", 4000);
            if (level + 1 < LEVELS.length) later(() => setLevel(level + 1), 2500);
          }
        }
        later(() => play('end'), 250);
        return;
      }
      busy.current = true;
      later(() => {
        move(uciToMove(puzzle.solution[step + 1]));
        busy.current = false;
      }, 450);
    } else {
      if (!failed) {
        setFailed(true);
        rate(false);
      }
      setStatus('wrong');
      busy.current = true;
      later(() => {
        game.undoLast();
        setStatus('solving');
        busy.current = false;
      }, 900);
    }
  };

  const onHint = () => {
    const exp = puzzle?.solution[step];
    if (!exp) return;
    setHint({ from: exp.slice(0, 2) });
    say('Try moving this piece.', 2000);
  };

  const showSolution = () => {
    if (!puzzle || status !== 'solving') return;
    if (!failed) {
      setFailed(true);
      rate(false);
    }
    busy.current = true;
    puzzle.solution.slice(step).forEach((uci, i) => later(() => move(uciToMove(uci)), 500 * (i + 1)));
    later(() => {
      setStatus('solved');
      busy.current = false;
    }, 500 * (puzzle.solution.length - step) + 100);
  };

  // ---- mascot ---------------------------------------------------------------
  let says: string;
  let mood: MascotMood = 'happy';
  const signed = (d: number) => (d >= 0 ? `+${d}` : `${d}`);
  if (note) says = note;
  else if (status === 'loading') {
    says = 'Fetching a puzzle from Lichess…';
    mood = 'thinking';
  } else if (status === 'intro') says = `Watch ${SIDE_NAME[other(solver)]}'s move…`;
  else if (status === 'wrong') {
    says = `Not quite. Try again!${delta != null ? ` (${signed(delta)})` : ''}`;
    mood = 'serious';
  } else if (status === 'solved') {
    says = failed
      ? `That's the solution.${delta != null ? ` Rating ${signed(delta)}` : ''}`
      : `Brilliant! Solved. Rating ${signed(delta ?? 0)}`;
  } else if (!game.isLive) says = `Reviewing move ${game.view} of ${game.moves.length}`;
  else if (step > 0) says = 'Good! Keep going.';
  else says = `Find the best move for ${SIDE_NAME[solver]}!`;
  // the very first puzzle of the first lesson (mate in 1): Shota's welcome, spoken
  let voice: string | undefined;
  if (greet && loads === 1 && level === 0 && !failed && status === 'solving' && step === 0 && !note) {
    says = FIRST_LESSON[lang];
    voice = 'lesson-1';
  }

  const turn = game.turn;
  const live = status === 'intro' || status === 'solving' || status === 'wrong';

  return (
    <>
      <PuzzlePath progress={path} current={level} onSelect={setLevel} />
      <LeftColumn
        top={{
          color: other(solver),
          name: puzzle?.source === 'lichess' ? 'Lichess puzzle' : 'Puzzle',
          text: puzzle ? String(puzzle.rating) : '----',
          toMove: live && turn === other(solver),
        }}
        bottom={{
          color: solver,
          name: 'Your rating',
          text: String(rating.rating),
          toMove: live && turn === solver,
        }}
        mood={mood}
        says={says}
        voice={voice}
      />

      <main className="board-col">
        <Board
          fen={game.fen}
          orientation={solver}
          movable={game.isLive && status === 'solving' ? [solver] : []}
          legalTargets={game.legalTargets}
          onMove={handleMove}
          lastMove={game.lastMove}
          inCheck={game.inCheck}
          hint={hint}
        />
      </main>

      <Controls
        onDraw={() => {}}
        onResign={showSolution}
        resignLabel="Show solution"
        onPrev={() => game.setView(game.view - 1)}
        onNext={() => game.setView(game.view + 1)}
        onHint={onHint}
        onNextAction={() => void load()}
        nextLabel="Next Puzzle"
        canDraw={false}
        canResign={status === 'solving'}
        canPrev={game.view > 0}
        canNext={game.view < game.moves.length}
        canHint={status === 'solving' && game.isLive}
      />
    </>
  );
}
