import { useEffect, useRef, useState } from 'react';
import { pieceImg } from '../assets/pieces';
import { Board } from '../components/Board';
import { Controls } from '../components/Controls';
import { Dialog } from '../components/Dialog';
import { TestPanel } from '../components/TestPanel';
import { LESSONS, lessonMoves, playLesson } from '../game/lessons';
import { finishLessons, loadPlacement, savePlacement } from '../game/placement';
import { play } from '../game/sound';
import type { MoveInput } from '../game/useChessGame';
import { useLang } from '../i18n/lang';
import { LEARN, TEST, lessonCount } from '../i18n/strings';

const NEXT_AFTER_MS = 1500;
const start = (n: number) => ({ fen: LESSONS[n].fen, stars: LESSONS[n].stars });

/** For someone who has never played: how each piece moves, then capturing, check and checkmate. */
export function LessonsScreen({ onDone }: { onDone: () => void }) {
  const lang = useLang();
  const [n, setN] = useState(() => Math.min(loadPlacement().lesson ?? 0, LESSONS.length - 1));
  const [board, setBoard] = useState(() => start(n));
  const [last, setLast] = useState<{ from: string; to: string } | null>(null);
  const [mark, setMark] = useState<{ square: string; kind: 'ok' | 'bad' } | null>(null);
  const [status, setStatus] = useState<'playing' | 'good' | 'again'>('playing');
  const [finished, setFinished] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const lesson = LESSONS[n];
  const open = status === 'playing';

  const next = () => {
    clearTimeout(timer.current);
    if (n + 1 >= LESSONS.length) {
      finishLessons();
      setFinished(true);
      return;
    }
    savePlacement({ lesson: n + 1 });
    setN(n + 1);
    setBoard(start(n + 1));
    setLast(null);
    setMark(null);
    setStatus('playing');
  };

  const onMove = (input: MoveInput) => {
    if (!open || finished) return;
    const before = board;
    const r = playLesson(lesson, board.fen, board.stars, input);
    setBoard({ fen: r.fen, stars: r.stars });
    setLast(input);
    setMark(r.ok ? (r.hit || r.done ? { square: input.to, kind: 'ok' } : null) : { square: input.to, kind: 'bad' });
    if (r.done) {
      setStatus('good');
      play('end');
      timer.current = window.setTimeout(next, NEXT_AFTER_MS);
    } else if (!r.ok) {
      setStatus('again');
      play('error');
      timer.current = window.setTimeout(() => {
        setBoard(before);
        setLast(null);
        setMark(null);
        setStatus('playing');
      }, NEXT_AFTER_MS);
    } else play('move');
  };

  return (
    <>
      <TestPanel
        title={LEARN.title[lang]}
        progress={lessonCount(n + 1, LESSONS.length)[lang]}
        says={status === 'good' ? LEARN.good[lang] : status === 'again' ? LEARN.again[lang] : lesson.task[lang]}
        steps={LESSONS.map((_, i) => (i < n || finished || (i === n && status === 'good') ? 'won' : i === n ? 'now' : 'next'))}
        columns={LESSONS.length}
        note={LEARN.how[lang]}
      >
        <div className="lesson-piece">
          <img src={pieceImg('w', lesson.piece)} alt="" draggable={false} />
          <b>{lesson.title[lang]}</b>
        </div>
        <p className="lesson-text">{lesson.text[lang]}</p>
      </TestPanel>

      <main className="board-col">
        <Board
          key={n}
          fen={board.fen}
          orientation="w"
          movable={open && !finished ? ['w'] : []}
          legalTargets={(from) => (open ? lessonMoves(lesson, board.fen, from) : [])}
          onMove={onMove}
          lastMove={last}
          inCheck={status === 'good' && lesson.goal != null}
          mark={mark}
          stars={board.stars}
        />
      </main>

      <Controls
        onDraw={() => {}}
        onResign={() => {}}
        onPrev={() => {}}
        onNext={() => {}}
        onHint={() => {}}
        onNextAction={() => !finished && next()}
        nextLabel={LEARN.skip[lang]}
        canDraw={false}
        canResign={false}
        canPrev={false}
        canNext={false}
        canHint={false}
      />

      {finished && (
        <Dialog title={LEARN.finished[lang]} actions={[{ label: TEST.start[lang], primary: true, onClick: onDone }]}>
          <p className="test-dialog-text">{LEARN.first[lang]}</p>
        </Dialog>
      )}
    </>
  );
}
