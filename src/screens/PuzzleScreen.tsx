import { useCallback, useEffect, useRef, useState } from 'react';
import { Chess, type Color } from 'chess.js';
import { Board } from '../components/Board';
import { Controls } from '../components/Controls';
import { useChessGame, type MoveInput } from '../game/useChessGame';
import { useMoveSounds, useNote, useSpokenLine } from '../game/hooks';
import { play } from '../game/sound';
import { applyResult, loadRating, type RatingState } from '../game/rating';
import { fetchPuzzle, uciToMove, type LoadedPuzzle } from '../modes/lichess';
import { BEST_MOVE, FIRST_LESSON, JUMP, jumpTitle } from '../i18n/strings';
import { useLang, useT } from '../i18n/lang';
import { LEVELS, loadPath, recordSolve, type PathProgress } from '../modes/levels';
import { PuzzlePath } from '../components/PuzzlePath';
import { kaSide, SIDE_NAME } from '../assets/pieces';
import { Dialog } from '../components/Dialog';
import { JumpScreen } from './JumpScreen';
import { MoveList, SideBanner, XpToast } from '../components/GameBits';
import { getProgress, loseHeart, nextReward, recordPuzzleSolved, rewardFor, type Gain } from '../game/progress';

// Puzzles the player missed, kept for practice when they run out of hearts.
const MISSED_KEY = 'chessteros.missed';
function loadMissed(): LoadedPuzzle[] {
  try {
    return JSON.parse(localStorage.getItem(MISSED_KEY) ?? '[]') as LoadedPuzzle[];
  } catch {
    return [];
  }
}
function saveMissed(list: LoadedPuzzle[]) {
  try {
    localStorage.setItem(MISSED_KEY, JSON.stringify(list.slice(-20)));
  } catch {
    /* ignore */
  }
}

type Status = 'loading' | 'intro' | 'solving' | 'wrong' | 'solved';

const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');

/** The first lesson is greeted once per page load. */
let greeted = false;

function PuzzleGame({ onJump }: { onJump: (level: number) => void }) {
  const game = useChessGame({ timeMs: null });
  const lang = useLang();
  const t = useT();
  const [greet] = useState(() => !greeted);
  const [loads, setLoads] = useState(0); // puzzles loaded since the screen opened
  const [puzzle, setPuzzle] = useState<LoadedPuzzle | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [failed, setFailed] = useState(false); // already counted as a loss for rating
  const [rating, setRating] = useState<RatingState>(loadRating);
  const [delta, setDelta] = useState<number | null>(null);
  const [mark, setMark] = useState<{ square: string; kind: 'ok' | 'bad' } | null>(null);
  const [path, setPath] = useState<PathProgress>(loadPath);
  const [level, setLevel] = useState(() => loadPath().unlocked);
  const [hint, setHint] = useState<{ from: string; to?: string } | null>(null);
  /** no hearts left: puzzles are practice (no rating, half XP, a solve wins a heart back) */
  const [practice, setPractice] = useState(false);
  const [gain, setGain] = useState<Gain | null>(null);
  const [levelUp, setLevelUp] = useState<number | null>(null);
  const [banner, setBanner] = useState(0); // bumps to replay the "You play …" banner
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
    setMark(null);
    timers.current.forEach(clearTimeout);
    busy.current = true;
    setStatus('loading');
    setDelta(null);
    setGain(null);
    const id = ++loadId.current;
    const out = getProgress().hearts <= 0;
    setPractice(out);
    const missed = out ? loadMissed() : [];
    const p = missed.length ? missed[Math.floor(Math.random() * missed.length)] : await fetchPuzzle(LEVELS[level]);
    if (id !== loadId.current) return;
    setPuzzle(p);
    setLoads((n) => n + 1);
    greeted = true;
    setFailed(false);
    reset(p.startFen);
    setBanner((b) => b + 1);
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
    if (!puzzle || practice) return;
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
    setMark(null);
    const expected = puzzle.solution[step];
    const uci = input.from + input.to + (input.promotion ?? '');
    const m = game.move(input);
    if (!m) return play('error');
    const mates = m.san.includes('#');
    if (uci === expected || mates) {
      setMark({ square: m.to, kind: 'ok' });
      if (mates || step + 1 >= puzzle.solution.length) {
        setStatus('solved');
        let levelDone = false;
        if (!failed) {
          rate(true);
          if (!practice) {
            const { next, completed } = recordSolve(path, level);
            setPath(next);
            levelDone = completed;
            if (completed) {
              say(level + 1 < LEVELS.length
                  ? t(`Level ${level} complete! Level ${level + 1} unlocked.`, `მე-${level} დონე დასრულდა! მე-${level + 1} დონე გაიხსნა.`)
                  : t('You finished the whole path!', 'მთელი გზა გაიარე!'), 4000);
              if (level + 1 < LEVELS.length) later(() => setLevel(level + 1), 2500);
            }
          } else {
            saveMissed(loadMissed().filter((x) => x.id !== puzzle.id));
          }
        }
        const g = recordPuzzleSolved({ firstTry: !failed, puzzleRating: puzzle.rating, playerRating: rating.rating, levelDone, practice });
        setGain(g);
        if (g.levelAfter > g.levelBefore) later(() => setLevelUp(g.levelAfter), 1200);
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
        if (!practice) {
          loseHeart();
          saveMissed([...loadMissed().filter((x) => x.id !== puzzle.id), puzzle]);
        }
      }
      setStatus('wrong');
      setMark({ square: m.to, kind: 'bad' });
      busy.current = true;
      later(() => {
        setMark(null);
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
    say(t('Try moving this piece.', 'სცადე ამ ფიგურით სვლა.'), 2000);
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

  // ---- the message line in the panel header ----------------------------------
  let says: string;
  const signed = (d: number) => (d >= 0 ? `+${d}` : `${d}`);
  if (note) says = note;
  else if (status === 'loading') says = t('Fetching a puzzle from Lichess…', 'ამოცანა მოდის Lichess-დან…');
  else if (status === 'intro') says = t(`Watch ${SIDE_NAME[other(solver)].en}'s move…`, `უყურე ${kaSide(other(solver), 'ის')} სვლას…`);
  else if (status === 'wrong') {
    const h = getProgress().hearts;
    says = practice
      ? t('Not quite. Try again!', 'მთლად ასე არა. სცადე თავიდან!')
      : t('Not quite, that cost a heart. Try again!', 'მთლად ასე არა, ერთი გული დაკარგე. სცადე თავიდან!') +
        (h === 0 ? t(' No hearts left: next up are practice puzzles.', ' გულები აღარ გაქვს: შემდეგ სავარჯიშო ამოცანებია.') : '');
  } else if (status === 'solved') {
    const power = delta != null ? ` Elo ${rating.rating} (${signed(delta)}).` : '';
    const rated = puzzle ? t(` Puzzle rated ${puzzle.rating}.`, ` ამოცანის რეიტინგი: ${puzzle.rating}.`) : '';
    says = failed
      ? t("That's the solution.", 'აი, პასუხი.') + rated + power
      : practice
        ? t('Solved! You won a heart back.', 'ამოხსენი! ერთი გული დაიბრუნე.') + rated
        : t('Brilliant! Solved.', 'ბრწყინვალეა! ამოხსენი.') + rated + power;
  } else if (!game.isLive) says = t(`Reviewing move ${game.view} of ${game.moves.length}`, `ათვალიერებ სვლას: ${game.view} / ${game.moves.length}`);
  else if (step > 0) says = t('Good! Keep going.', 'კარგია! განაგრძე.');
  else says = practice
      ? t(`Practice: find the best move for ${SIDE_NAME[solver].en}. Solve it to win a heart back.`, `ვარჯიში: იპოვე საუკეთესო სვლა ${kaSide(solver, 'ისთვის')}. ამოხსენი და გულს დაიბრუნებ.`)
      : t(`Find the best move for ${SIDE_NAME[solver].en}!`, `იპოვე საუკეთესო სვლა ${kaSide(solver, 'ისთვის')}!`);
  // the very first puzzle of the first lesson (mate in 1): a welcome, spoken
  let voice: string | undefined;
  if (greet && loads === 1 && level === 0 && !failed && status === 'solving' && step === 0 && !note) {
    says = FIRST_LESSON[lang];
    voice = 'lesson-1';
  }
  useSpokenLine(voice, says);

  return (
    <>
      <PuzzlePath
        progress={path}
        current={level}
        onSelect={setLevel}
        onJump={onJump}
        rating={rating.rating}
        delta={delta}
        says={says}
        moves={<MoveList moves={game.moves} startsWithBlack={puzzle ? new Chess(puzzle.startFen).turn() === 'b' : false} view={game.view} />}
      />
      <main className="board-col">
        <Board
          key={loads}
          fen={game.fen}
          orientation={solver}
          movable={game.isLive && status === 'solving' ? [solver] : []}
          premovable={game.isLive && (status === 'intro' || status === 'solving') ? solver : null}
          legalTargets={game.legalTargets}
          onMove={handleMove}
          lastMove={game.lastMove}
          inCheck={game.inCheck}
          hint={hint}
          mark={mark}
        />
        {puzzle && banner > 0 && status !== 'loading' && <SideBanner key={banner} color={solver} />}
        {gain && status === 'solved' && <XpToast key={puzzle?.id} gain={gain} />}
      </main>

      <Controls
        side={{ color: solver, top: BEST_MOVE[lang] }}
        onDraw={() => {}}
        onResign={showSolution}
        resignLabel={t('Show solution', 'პასუხის ჩვენება')}
        onPrev={() => game.setView(game.view - 1)}
        onNext={() => game.setView(game.view + 1)}
        onHint={onHint}
        onNextAction={() => void load()}
        nextLabel={t('Next Puzzle', 'შემდეგი ამოცანა')}
        canDraw={false}
        canResign={status === 'solving'}
        canPrev={game.view > 0}
        canNext={game.view < game.moves.length}
        canHint={status === 'solving' && game.isLive}
      />

      {levelUp != null && (
        <Dialog title={t(`Level ${levelUp}!`, `დონე ${levelUp}!`)} actions={[{ label: t('Keep going', 'განაგრძე'), primary: true, onClick: () => setLevelUp(null) }]}>
          <LevelUpBody level={levelUp} />
        </Dialog>
      )}
    </>
  );
}

function LevelUpBody({ level }: { level: number }) {
  const lang = useLang();
  const t = useT();
  const r = rewardFor(level);
  const next = nextReward(level);
  return (
    <div className="levelup">
      <div className="levelup-badge">{level}</div>
      {r ? (
        <p>
          {t('Unlocked:', 'გაიხსნა:')} <b>{r.title[lang]}</b>. {r.detail[lang]}
          <span className="levelup-soon">{t('coming soon', 'მალე')}</span>
        </p>
      ) : (
        <p>{t('Your Hero gets stronger with every puzzle you solve.', 'ყოველი ამოხსნილი ამოცანა შენს გმირს აძლიერებს.')}</p>
      )}
      {next && (
        <p className="levelup-next">
          {t(`Next at level ${next.level}:`, `შემდეგი, მე-${next.level} დონეზე:`)} {next.title[lang]}
        </p>
      )}
    </div>
  );
}

/** The puzzle path, and the test that opens when a locked level is tapped. */
export function PuzzleScreen() {
  const lang = useLang();
  const [asked, setAsked] = useState<number | null>(null); // locked level that was tapped
  const [jump, setJump] = useState<number | null>(null); // level the running test is for
  if (jump != null) return <JumpScreen to={jump} onDone={() => setJump(null)} />;
  return (
    <>
      <PuzzleGame onJump={setAsked} />
      {asked != null && (
        <Dialog
          title={jumpTitle(asked)[lang]}
          actions={[
            { label: JUMP.cancel[lang], onClick: () => setAsked(null) },
            {
              label: JUMP.start[lang],
              primary: true,
              onClick: () => {
                setJump(asked);
                setAsked(null);
              },
            },
          ]}
        >
          <p className="test-dialog-text">
            <b>{LEVELS[asked].title[lang]}</b>
            <br />
            {JUMP.rules[lang]}
          </p>
        </Dialog>
      )}
    </>
  );
}
