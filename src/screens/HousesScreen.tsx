import { useState } from 'react';
import { HOUSES, getMyHouse, setMyHouse, type House } from '../modes/houses';
import { SORT_QUESTIONS, sortIntoHouse } from '../modes/sorting';
import { thisMonth, useProgress } from '../game/progress';
import valley from '../assets/houses/podium/valley.webp';
import pedTop from '../assets/houses/podium/ped-top.webp';
import pedMid from '../assets/houses/podium/ped-mid.webp';
import pedBase from '../assets/houses/podium/ped-base.webp';

const MONTH = new Date().toLocaleString('en-US', { month: 'long' });

/** Five hanging house banners with their figure and this month's points (the House Cup). */
export function HousesScreen() {
  const [mine, setMine] = useState<House | null>(() => getMyHouse());
  const progress = useProgress();
  const myPoints = progress.housePoints[thisMonth()] ?? 0;

  if (!mine) return <SortingCeremony onSorted={(h) => setMine(h)} />;

  const points = (h: House) => h.points + (h.id === mine.id ? myPoints : 0);
  const ranked = [...HOUSES].sort((a, b) => points(b) - points(a));
  // podium order, left to right: 4th, 2nd, 1st, 3rd, 5th
  const slots = [3, 1, 0, 2, 4].map((r) => ranked[r]).filter(Boolean);
  const TILES = [4, 3, 2, 1, 0]; // extra column blocks per rank: the winner stands highest

  return (
    <main className="houses podium" style={{ backgroundImage: `url(${valley})` }}>
      <header className="podium-head">
        <h1 className="sr-only">House Cup</h1>
        <p>
          <b>{MONTH} House Cup.</b> Every puzzle and every Duel earns points for your house. You: <b>+{myPoints.toLocaleString('en-US')}</b> for{' '}
          {mine.name}
        </p>
      </header>
      <div className="podium-row">
        {slots.map((h) => {
          const rank = ranked.indexOf(h) + 1;
          const isMine = mine.id === h.id;
          return (
            <section
              key={h.id}
              className={`podium-slot podium-rank-${rank}${isMine ? ' podium-mine' : ''}`}
              style={{ ['--ink' as string]: h.text, ['--cloth' as string]: h.cloth }}
            >
              <img className="podium-figure" src={h.avatar} alt={h.figure} title={h.figure} draggable={false} />
              <div className="pedestal" aria-hidden="true">
                <img className="ped-top" src={pedTop} alt="" draggable={false} />
                <div className="ped-mid" style={{ height: `calc(${TILES[rank - 1]} * var(--tile))`, backgroundImage: `url(${pedMid})` }} />
                <img className="ped-base" src={pedBase} alt="" draggable={false} />
              </div>
              <div className="plaque">
                <span className="plaque-rank">{rank === 1 ? '🏆' : `#${rank}`}</span>
                <h2 className="plaque-name">{h.name}</h2>
                <span className="plaque-points">
                  <b>{points(h).toLocaleString('en-US')}</b> pts
                </span>
                {isMine && <span className="podium-you">★ Your house</span>}
              </div>
            </section>
          );
        })}
      </div>
      <p className="directory-note podium-note">Other houses' points are placeholders until there's a backend.</p>
    </main>
  );
}

/** First visit: a few questions, then the house is chosen for you, for good. */
function SortingCeremony({ onSorted }: { onSorted: (h: House) => void }) {
  const [step, setStep] = useState(-1); // -1 = intro, 0..n-1 = questions
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<House | null>(null);

  const answer = (a: number) => {
    const next = [...answers, a];
    setAnswers(next);
    if (next.length < SORT_QUESTIONS.length) setStep(step + 1);
    else {
      const h = sortIntoHouse(next);
      setMyHouse(h.id);
      setResult(h);
    }
  };

  if (result)
    return (
      <main className="houses sorting sorting-bg" style={{ backgroundImage: `url(${valley})` }}>
        <div className="sorting-reveal" style={{ ['--ink' as string]: result.text }}>
          <img className="sorting-figure" src={result.avatar} alt={result.figure} draggable={false} />
          <div className="sorting-card">
            <p className="sorting-kicker">Welcome to</p>
            <h1 className="sorting-house">House {result.name}</h1>
            <p className="sorting-motto">“{result.motto}”</p>
            <p>
              Named after {result.figure}. Every puzzle you solve and every Duel your Hero plays now earns points for {result.name}. This is
              your house for good.
            </p>
            <button className="wood-btn wood-btn-primary" onClick={() => onSorted(result)}>
              See the House Cup
            </button>
          </div>
        </div>
      </main>
    );

  if (step < 0)
    return (
      <main className="houses sorting sorting-bg" style={{ backgroundImage: `url(${valley})` }}>
        <div className="sorting-figures" aria-hidden="true">
          {HOUSES.map((h) => (
            <img key={h.id} src={h.avatar} alt="" draggable={false} />
          ))}
        </div>
        <div className="sorting-card">
          <h1 className="sorting-house">The Sorting</h1>
          <p>Five great Georgians lead the five houses. Answer {SORT_QUESTIONS.length} quick questions and find out which house is yours.</p>
          <p className="sorting-warn">Choose honestly: your house is for life, and you can never switch.</p>
          <button className="wood-btn wood-btn-primary" onClick={() => setStep(0)}>
            Begin
          </button>
        </div>
      </main>
    );

  const q = SORT_QUESTIONS[step];
  return (
    <main className="houses sorting sorting-bg" style={{ backgroundImage: `url(${valley})` }}>
      <div className="sorting-card sorting-q">
        <p className="sorting-kicker">
          Question {step + 1} of {SORT_QUESTIONS.length}
        </p>
        <h1 className="sorting-question">{q.q}</h1>
        <div className="sorting-answers">
          {q.answers.map((a, i) => (
            <button key={a.text} className="sorting-answer" onClick={() => answer(i)}>
              {a.text}
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}
