import { useCallback, useEffect, useRef, useState } from 'react';
import { Chess, type Color } from 'chess.js';
import mapImg from '../assets/game/puzzle-map.webp';
import { Board } from '../components/Board';
import { Controls } from '../components/Controls';
import { Dialog } from '../components/Dialog';
import { SideBanner, TaskBox } from '../components/GameBits';
import { LeftColumn } from '../components/LeftColumn';
import { PlayerBox } from '../components/PlayerHud';
import { useMoveSounds } from '../game/hooks';
import {
  TEST_PUZZLES,
  finishPlacement,
  loadPlacement,
  nextTestLevel,
  saveAnswers,
  testLength,
  testOver,
  type Answer,
} from '../game/placement';
import { play } from '../game/sound';
import { useChessGame, type MoveInput } from '../game/useChessGame';
import { useLang } from '../i18n/lang';
import { TEST, testCount } from '../i18n/strings';
import { LEVELS } from '../modes/levels';
import { fetchPuzzle, uciToMove, type LoadedPuzzle } from '../modes/lichess';

type Status = 'loading' | 'intro' | 'solving' | 'right' | 'wrong';

const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');
const NEXT_AFTER_MS = 1800;

/** The first thing a new player sees: a few puzzles that find their starting level (see game/placement.ts). */
export function PlacementScreen({ onDone }: { onDone: () => void }) {
  const game = useChessGame({ timeMs: null });
  const lang = useLang();
  const [answers, setAnswers] = useState<Answer[]>(() => loadPlacement().answers);
  const [current, setCurrent] = useState<{ puzzle: LoadedPuzzle; level: number } | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [mark, setMark] = useState<{ square: string; kind: 'ok' | 'bad' } | null>(null);
  const [result, setResult] = useState<{ elo: number; level: number } | null>(null);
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
  const load = useCallback(
    async (soFar: Answer[]) => {
      const id = ++loadId.current;
      busy.current = true;
      setStatus('loading');
      setMark(null);
      const level = nextTestLevel(soFar);
      const seen = new Set(soFar.map((a) => a.id));
      let puzzle = await fetchPuzzle(LEVELS[level]);
      for (let i = 0; i < 4 && seen.has(puzzle.id); i++) puzzle = await fetchPuzzle(LEVELS[level]);
      if (id !== loadId.current) return;
      setCurrent({ puzzle, level });
      reset(puzzle.startFen);
      const ready = () => {
        setStatus('solving');
        busy.current = false;
      };
      if (!puzzle.lastMove) return ready();
      setStatus('intro');
      later(() => {
        move(uciToMove(puzzle.lastMove!));
        ready();
      }, 800);
    },
    [reset, move],
  );

  const next = useCallback(
    (list: Answer[]) => {
      if (testOver(list)) setResult(finishPlacement(list));
      else void load(list);
    },
    [load],
  );

  // start, or continue after a reload
  useEffect(() => {
    next(loadPlacement().answers);
  }, [next]);

  const puzzle = current?.puzzle;
  const step = game.moves.length - (puzzle?.lastMove ? 1 : 0); // index into puzzle.solution
  const firstTurn = puzzle ? new Chess(puzzle.startFen).turn() : 'w';
  const solver: Color = puzzle?.lastMove ? other(firstTurn) : firstTurn;

  /** One try per puzzle: right or wrong, the test moves on. */
  const answer = (won: boolean) => {
    if (!current) return;
    busy.current = true;
    const list = [...answers, { id: current.puzzle.id, rating: current.puzzle.rating, won, level: current.level }];
    setAnswers(list);
    saveAnswers(list);
    setStatus(won ? 'right' : 'wrong');
    if (won) later(() => play('end'), 250);
    later(() => next(list), NEXT_AFTER_MS);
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

  const over = testOver(answers);
  const answered = status === 'right' || status === 'wrong';
  const n = answered || over ? answers.length : answers.length + 1; // the puzzle on the board
  const total = Math.max(n, testLength(answers));

  let says: string = step > 0 ? TEST.keepGoing[lang] : TEST.find[lang];
  if (over) says = TEST.finished[lang];
  else if (status === 'right') says = TEST.right[lang];
  else if (status === 'wrong') says = TEST.wrong[lang];
  else if (answers.length === 0 && step <= 0) says = TEST.welcome[lang];
  else if (status === 'loading') says = TEST.loading[lang];

  return (
    <>
      <aside className="path-col" aria-label={TEST.title[lang]}>
        <header className="path-head">
          <span className="path-title">{TEST.title[lang]}</span>
          <span className="path-progress">{n > TEST_PUZZLES ? TEST.bonus[lang] : testCount(n, TEST_PUZZLES)[lang]}</span>
        </header>
        <div className="test-body" style={{ backgroundImage: `url(${mapImg})` }}>
          <ol className="test-steps">
            {Array.from({ length: total }, (_, i) => {
              const a = answers[i];
              const cls = a ? (a.won ? ' test-step-won' : ' test-step-missed') : i === answers.length ? ' test-step-now' : '';
              return (
                <li key={i} className={`test-step${cls}`} aria-current={!a && i === answers.length ? 'step' : undefined}>
                  {a ? a.won ? '★' : '•' : i + 1}
                </li>
              );
            })}
          </ol>
          <p className="test-about">{TEST.about[lang]}</p>
        </div>
      </aside>
      <LeftColumn top={<PlayerBox rating="?" showHearts={false} />} bottom={<TaskBox color={solver} />} mood="happy" says={says} />

      <main className="board-col">
        <Board
          fen={game.fen}
          orientation={solver}
          movable={game.isLive && status === 'solving' ? [solver] : []}
          legalTargets={game.legalTargets}
          onMove={handleMove}
          lastMove={game.lastMove}
          inCheck={game.inCheck}
          hint={null}
          mark={mark}
        />
        {puzzle && status !== 'loading' && <SideBanner key={puzzle.id} color={solver} />}
      </main>

      <Controls
        onDraw={() => {}}
        onResign={() => {}}
        onPrev={() => game.setView(game.view - 1)}
        onNext={() => game.setView(game.view + 1)}
        onHint={() => {}}
        onNextAction={() => {
          if (!busy.current && status === 'solving') answer(false);
        }}
        nextLabel={TEST.skip[lang]}
        canDraw={false}
        canResign={false}
        canPrev={game.view > 0}
        canNext={game.view < game.moves.length}
        canHint={false}
      />

      {result && (
        <Dialog title={TEST.finished[lang]} actions={[{ label: TEST.start[lang], primary: true, onClick: onDone }]}>
          <div className="levelup">
            <p>{TEST.startAt[lang]}</p>
            <div className="levelup-badge">{result.level}</div>
            <p>
              <b>{LEVELS[result.level].title}</b> · Elo {result.elo}
            </p>
          </div>
        </Dialog>
      )}
    </>
  );
}
