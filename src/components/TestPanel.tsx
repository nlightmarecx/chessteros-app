import type { CSSProperties, ReactNode } from 'react';
import mapImg from '../assets/game/puzzle-map.webp';

export type StepState = 'won' | 'missed' | 'now' | 'next';

/** The left panel of the starting test, the piece lessons and the jump test: what to do, and how far along. */
export function TestPanel({
  title,
  progress,
  says,
  steps,
  columns = 5,
  children,
  note,
}: {
  title: string;
  progress: string;
  /** the instruction or reaction, big */
  says: string;
  steps: StepState[];
  columns?: number;
  /** shown above the instruction, e.g. the piece of the lesson */
  children?: ReactNode;
  /** small print at the foot */
  note?: string;
}) {
  return (
    <aside className="path-col" aria-label={title}>
      <header className="path-head">
        <span className="path-title">{title}</span>
        <span className="path-progress">{progress}</span>
      </header>
      <div className="test-body" style={{ backgroundImage: `url(${mapImg})` }}>
        <ol className={columns > 5 ? 'test-steps test-steps-many' : 'test-steps'} style={{ '--columns': columns } as CSSProperties}>
          {steps.map((s, i) => (
            <li key={i} className={`test-step test-step-${s}`} aria-current={s === 'now' ? 'step' : undefined}>
              {s === 'won' ? '★' : s === 'missed' ? '✕' : i + 1}
            </li>
          ))}
        </ol>
        <div className="test-card">
          {children}
          <p className="test-says" role="status">
            {says}
          </p>
        </div>
        {note && <p className="test-about">{note}</p>}
      </div>
    </aside>
  );
}
