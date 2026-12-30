import { useCallback, useEffect, useRef, useState } from 'react';
import { Board } from '../components/Board';
import { Controls } from '../components/Controls';
import { Dialog } from '../components/Dialog';
import { SideBanner, XpToast } from '../components/GameBits';
import { TestPanel, type StepState } from '../components/TestPanel';
import { JUMP_PUZZLES, jumpPlan, jumpState } from '../game/jump';
import { recordPuzzleSolved, type Gain } from '../game/progress';
import { applyResult, loadRating, widenRating } from '../game/rating';
import { usePuzzleTest } from '../game/usePuzzleTest';
import { useLang } from '../i18n/lang';
import { BEST_MOVE, JUMP, TEST, jumpHead, jumpPassed, puzzleNumber, solvedOf } from '../i18n/strings';
import { LEVELS, loadPath, unlockUpTo } from '../modes/levels';

/** The test that opens a locked level. Its puzzles count for Elo and XP like any other, but cost no hearts. */
export function JumpScreen({ to, onDone }: { to: number; onDone: () => void }) {
  const lang = useLang();
  const [from] = useState(() => loadPath().unlocked);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [gain, setGain] = useState<Gain | null>(null);
  const [elo, setElo] = useState(() => loadRating().rating);
  const [end, setEnd] = useState<'passed' | 'failed' | 'offline' | null>(null);
  const seen = useRef<string[]>([]);
  const plan = jumpPlan(from, to);

  const test = usePuzzleTest((won, puzzle) => {
    const list = [...answers, won];
    setAnswers(list);
    const before = loadRating();
    setElo(applyResult(before, puzzle.rating, won).next.rating);
    if (won) setGain(recordPuzzleSolved({ firstTry: true, puzzleRating: puzzle.rating, playerRating: before.rating, levelDone: false, practice: false }));
    const state = jumpState(list);
    if (state === 'passed') unlockUpTo(to);
    return () => (state === 'going' ? void ask(list.length) : setEnd(state));
  });
  const { load, game, puzzle, status, step, solver } = test;

  const ask = useCallback(
    async (i: number) => {
      setGain(null);
      const p = await load(jumpPlan(from, to)[i], seen.current);
      if (!p) return;
      seen.current.push(p.id);
      if (p.source === 'local') setEnd('offline'); // the built-in puzzles are too easy to prove anything
    },
    [load, from, to],
  );

  const begin = useCallback(() => {
    widenRating();
    setAnswers([]);
    setEnd(null);
    void ask(0);
  }, [ask]);
  useEffect(begin, [begin]);

  const answered = status === 'right' || status === 'wrong';
  const n = Math.min(JUMP_PUZZLES, answers.length + (answered ? 0 : 1));
  const steps = plan.map((_, i): StepState => (i < answers.length ? (answers[i] ? 'won' : 'missed') : i === answers.length ? 'now' : 'next'));

  let says: string = step > 0 ? TEST.keepGoing[lang] : TEST.find[lang];
  if (status === 'loading') says = TEST.loading[lang];
  else if (status === 'right') says = JUMP.right[lang];
  else if (status === 'wrong') says = JUMP.wrong[lang];

  const solved = solvedOf(answers.filter(Boolean).length, JUMP_PUZZLES)[lang];

  return (
    <>
      <TestPanel title={jumpHead(to)[lang]} progress={`${puzzleNumber(n)[lang]} · Elo ${elo}`} says={says} steps={steps} note={JUMP.rules[lang]} />

      <main className="board-col">
        <Board
          key={puzzle?.id}
          fen={game.fen}
          orientation={solver}
          movable={game.isLive && status === 'solving' && !end ? [solver] : []}
          legalTargets={game.legalTargets}
          onMove={test.handleMove}
          lastMove={game.lastMove}
          inCheck={game.inCheck}
          mark={test.mark}
        />
        {puzzle && status !== 'loading' && <SideBanner key={puzzle.id} color={solver} />}
        {gain && status === 'right' && <XpToast key={`xp${puzzle?.id}`} gain={gain} />}
      </main>

      <Controls
        side={{ color: solver, top: BEST_MOVE[lang] }}
        onDraw={() => {}}
        onResign={onDone}
        resignLabel={JUMP.stop[lang]}
        onPrev={() => game.setView(game.view - 1)}
        onNext={() => game.setView(game.view + 1)}
        onHint={() => {}}
        onNextAction={test.skip}
        nextLabel={TEST.skip[lang]}
        canDraw={false}
        canResign={!answered}
        canPrev={game.view > 0}
        canNext={game.view < game.moves.length}
        canHint={false}
      />

      {end === 'passed' && (
        <Dialog title={jumpPassed(to)[lang]} actions={[{ label: JUMP.go[lang], primary: true, onClick: onDone }]}>
          <div className="levelup">
            <div className="levelup-badge">{to}</div>
            <p>
              <b>{LEVELS[to].title[lang]}</b> · Elo {elo}
            </p>
            <p>{solved}</p>
          </div>
        </Dialog>
      )}
      {(end === 'failed' || end === 'offline') && (
        <Dialog
          title={end === 'failed' ? JUMP.failed[lang] : JUMP.offline[lang]}
          actions={[
            { label: JUMP.back[lang], onClick: onDone },
            { label: JUMP.again[lang], primary: true, onClick: begin },
          ]}
        >
          <p className="test-dialog-text">
            {end === 'failed' && (
              <>
                <b>{solved}</b>
                <br />
              </>
            )}
            {end === 'failed' ? JUMP.failedMore[lang] : JUMP.offlineMore[lang]}
          </p>
        </Dialog>
      )}
    </>
  );
}
