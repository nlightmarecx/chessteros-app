import { useCallback, useEffect, useState } from 'react';
import { Board } from '../components/Board';
import { Controls } from '../components/Controls';
import { Dialog } from '../components/Dialog';
import { SideBanner } from '../components/GameBits';
import { TestPanel, type StepState } from '../components/TestPanel';
import { pieceImg } from '../assets/pieces';
import {
  TEST_PUZZLES,
  finishTest,
  loadPlacement,
  nextTestLevel,
  savePlacement,
  struggled,
  testOver,
  type Answer,
  type Experience,
} from '../game/placement';
import { usePuzzleTest } from '../game/usePuzzleTest';
import { useLang } from '../i18n/lang';
import { BEST_MOVE, EXPERIENCE, TEST, puzzleNumber } from '../i18n/strings';
import { LEVELS } from '../modes/levels';
import { LessonsScreen } from './LessonsScreen';

/** The first thing a new player sees: they say how well they know chess, then learn the moves or take a test. */
export function PlacementScreen({ onDone }: { onDone: () => void }) {
  const [experience, setExperience] = useState<Experience | undefined>(() => {
    const p = loadPlacement();
    return p.experience ?? (p.answers.length ? 'knows' : undefined); // a test begun before this question existed
  });
  const choose = (e: Experience) => {
    savePlacement({ experience: e, lesson: 0, done: false });
    setExperience(e);
  };
  if (!experience) return <ExperienceChoice onChoose={choose} />;
  if (experience === 'new') return <LessonsScreen onDone={onDone} />;
  return <LevelTest experience={experience} onDone={onDone} onLearn={() => choose('new')} />;
}

const CHOICES = [
  { id: 'new', piece: 'p', label: EXPERIENCE.new, more: EXPERIENCE.newMore },
  { id: 'knows', piece: 'n', label: EXPERIENCE.knows, more: EXPERIENCE.knowsMore },
  { id: 'plays', piece: 'q', label: EXPERIENCE.plays, more: EXPERIENCE.playsMore },
] as const;

function ExperienceChoice({ onChoose }: { onChoose: (e: Experience) => void }) {
  const lang = useLang();
  return (
    <main className="choice">
      <h1>{EXPERIENCE.title[lang]}</h1>
      <div className="choice-cards">
        {CHOICES.map((c) => (
          <button key={c.id} className="choice-card" onClick={() => onChoose(c.id)}>
            <img src={pieceImg('w', c.piece)} alt="" draggable={false} />
            <b>{c.label[lang]}</b>
            <span>{c.more[lang]}</span>
          </button>
        ))}
      </div>
    </main>
  );
}

function LevelTest({ experience, onDone, onLearn }: { experience: Experience; onDone: () => void; onLearn: () => void }) {
  const lang = useLang();
  const [answers, setAnswers] = useState<Answer[]>(() => loadPlacement().answers);
  const [result, setResult] = useState<{ elo: number; level: number } | null>(null);

  const test = usePuzzleTest((won, puzzle, level) => {
    const list = [...answers, { id: puzzle.id, rating: puzzle.rating, won, level }];
    setAnswers(list);
    savePlacement({ answers: list });
    return () => next(list);
  });
  const { load, game, puzzle, status, step, solver } = test;

  const next = useCallback(
    (list: Answer[]) => {
      if (testOver(list)) setResult(finishTest(list, experience));
      else void load(nextTestLevel(list, experience), list.map((a) => a.id));
    },
    [load, experience],
  );

  // start, or continue after a reload
  useEffect(() => {
    next(loadPlacement().answers);
  }, [next]);

  const over = testOver(answers);
  const answered = status === 'right' || status === 'wrong';
  const n = answered || over ? answers.length : answers.length + 1; // the puzzle on the board
  const steps = Array.from({ length: Math.max(n, TEST_PUZZLES) }, (_, i): StepState => {
    const a = answers[i];
    return a ? (a.won ? 'won' : 'missed') : i === answers.length ? 'now' : 'next';
  });

  let says: string = step > 0 ? TEST.keepGoing[lang] : TEST.find[lang];
  if (over) says = TEST.finished[lang];
  else if (status === 'right') says = TEST.right[lang];
  else if (status === 'wrong') says = TEST.wrong[lang];
  else if (status === 'loading') says = answers.length ? TEST.loading[lang] : TEST.welcome[lang];
  else if (test.level != null && LEVELS[test.level].angle === 'mateIn1') says = TEST.mateIn1[lang];

  const hard = struggled(answers);

  return (
    <>
      <TestPanel title={TEST.title[lang]} progress={puzzleNumber(Math.max(1, n))[lang]} says={says} steps={steps} note={`${TEST.progress[lang]}. ${TEST.about[lang]}`} />

      <main className="board-col">
        <Board
          key={puzzle?.id}
          fen={game.fen}
          orientation={solver}
          movable={game.isLive && status === 'solving' ? [solver] : []}
          legalTargets={game.legalTargets}
          onMove={test.handleMove}
          lastMove={game.lastMove}
          inCheck={game.inCheck}
          mark={test.mark}
        />
        {puzzle && status !== 'loading' && <SideBanner key={puzzle.id} color={solver} />}
      </main>

      <Controls
        side={{ color: solver, top: BEST_MOVE[lang] }}
        onDraw={() => {}}
        onResign={() => {}}
        onPrev={() => game.setView(game.view - 1)}
        onNext={() => game.setView(game.view + 1)}
        onHint={() => {}}
        onNextAction={test.skip}
        nextLabel={TEST.skip[lang]}
        canDraw={false}
        canResign={false}
        canPrev={game.view > 0}
        canNext={game.view < game.moves.length}
        canHint={false}
      />

      {result && (
        <Dialog
          title={TEST.finished[lang]}
          actions={[...(hard ? [{ label: TEST.learn[lang], onClick: onLearn }] : []), { label: TEST.start[lang], primary: true, onClick: onDone }]}
        >
          <div className="levelup">
            {hard && <p className="test-dialog-text">{TEST.hard[lang]}</p>}
            <p>{TEST.startAt[lang]}</p>
            <div className="levelup-badge">{result.level}</div>
            <p>
              <b>{LEVELS[result.level].title[lang]}</b> · Elo {result.elo}
            </p>
          </div>
        </Dialog>
      )}
    </>
  );
}
