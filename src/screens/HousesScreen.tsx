import { useState } from 'react';
import { HOUSES, getMyHouse, setMyHouse, type House } from '../modes/houses';
import { SORT_QUESTIONS, sortIntoHouse } from '../modes/sorting';
import { thisMonth, useProgress } from '../game/progress';

const MONTH = new Date().toLocaleString('en-US', { month: 'long' });

/** Five hanging house banners with their figure and this month's points (the House Cup). */
export function HousesScreen() {
  const [mine, setMine] = useState<House | null>(() => getMyHouse());
  const progress = useProgress();
  const myPoints = progress.housePoints[thisMonth()] ?? 0;

  if (!mine) return <SortingCeremony onSorted={(h) => setMine(h)} />;

  const points = (h: House) => h.points + (h.id === mine.id ? myPoints : 0);
  const ranked = [...HOUSES].sort((a, b) => points(b) - points(a));

  return (
    <main className="houses">
      <header className="houses-head">
        <h1 className="sr-only">House Cup</h1>
        <p>
          {MONTH} House Cup. Every puzzle and every Duel earns XP for you and points for your house.
        </p>
      </header>
      <div className="banners">
        {HOUSES.map((h) => {
          const rank = ranked.indexOf(h) + 1;
          const isMine = mine.id === h.id;
          return (
            <section key={h.id} className={`house${isMine ? ' house-mine' : ''}`} style={{ ['--ink' as string]: h.text }}>
              <div className="house-pair">
                <img className="house-avatar" src={h.avatar} alt={h.figure} title={h.figure} draggable={false} />
                <div className="banner">
                  <img className="banner-art" src={h.banner} alt="" draggable={false} />
                  <span className="house-rank">#{rank}</span>
                  <div className="banner-title">
                    <h2 className="house-name">{h.name}</h2>
                    <span className="house-motto">{h.motto}</span>
                  </div>
                  <div className="house-points">
                    <b>{points(h).toLocaleString('en-US')}</b>
                    <span>Points</span>
                  </div>
                </div>
              </div>
              {isMine ? (
                <div className="house-you">
                  <b>Your house</b>
                  <span>You: +{myPoints.toLocaleString('en-US')} this month</span>
                </div>
              ) : (
                <div className="house-you house-you-empty" aria-hidden="true" />
              )}
            </section>
          );
        })}
      </div>
      <p className="directory-note">Other houses' points are placeholders until there's a backend.</p>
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
      <main className="houses sorting">
        <div className="sorting-reveal" style={{ ['--ink' as string]: result.text }}>
          <img className="sorting-figure" src={result.avatar} alt={result.figure} draggable={false} />
          <div className="sorting-card">
            <p className="sorting-kicker">Welcome to</p>
            <h1 className="sorting-house">House {result.name}</h1>
            <p className="sorting-motto">“{result.motto}”</p>
            <p>
              Named after {result.figure}. Every puzzle you solve and every Duel your bot plays now earns points for {result.name}. This is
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
      <main className="houses sorting">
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
    <main className="houses sorting">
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
