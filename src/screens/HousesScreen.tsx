import { useState } from 'react';
import { HOUSES, getMyHouse, setMyHouse, type House } from '../modes/houses';
import { SORT_QUESTIONS, sortIntoHouse } from '../modes/sorting';
import { thisMonth, useProgress } from '../game/progress';
import valley from '../assets/houses/podium/valley.webp';

const MONTH = new Date().toLocaleString('en-US', { month: 'long' });

/** Five hanging house banners with their figure and this month's points (the House Cup). */
export function HousesScreen() {
  const [mine, setMine] = useState<House | null>(() => getMyHouse());
  const progress = useProgress();
  const myPoints = progress.housePoints[thisMonth()] ?? 0;

  if (!mine) return <SortingCeremony onSorted={(h) => setMine(h)} />;

  const points = (h: House) => h.points + (h.id === mine.id ? myPoints : 0);
  const ranked = [...HOUSES].sort((a, b) => points(b) - points(a));
  const leader = ranked[0];

  return (
    <main className="houses cup" style={{ backgroundImage: `url(${valley})` }}>
      <header className="cup-head">
        <h1 className="sr-only">House Cup</h1>
        <p>
          <b>{MONTH} House Cup.</b> Every puzzle and every Duel earns points for your house. You: <b>+{myPoints.toLocaleString('en-US')}</b> for{' '}
          {mine.name}
        </p>
      </header>
      <div className="cup-row">
        {HOUSES.map((h) => {
          const rank = ranked.indexOf(h) + 1;
          const isMine = mine.id === h.id;
          const isLeader = h.id === leader.id;
          return (
            <section
              key={h.id}
              className={`cup-house${isLeader ? ' cup-leader' : ''}${isMine ? ' cup-mine' : ''}`}
              style={{ ['--ink' as string]: h.text }}
            >
              <div className="cup-banner">
                <img className="cup-banner-art" src={h.banner} alt="" draggable={false} />
                <div className="cup-text">
                  {isLeader ? <span className="cup-lead-tag">Leader</span> : <span className="cup-rank">#{rank}</span>}
                  <h2 className="cup-name">{h.name}</h2>
                  <span className="cup-points">
                    <b>{points(h).toLocaleString('en-US')}</b>
                    <small>points</small>
                  </span>
                  {isMine && <span className="cup-you">★ Your house</span>}
                </div>
              </div>
              <div className="cup-figure-wrap">
                {isLeader && <Crown />}
                <img className="cup-figure" src={h.avatar} alt={h.figure} title={h.figure} draggable={false} />
              </div>
            </section>
          );
        })}
      </div>
      <p className="directory-note cup-note">Other houses' points are placeholders until there's a backend.</p>
    </main>
  );
}

/** A small gold crown that floats over the leading house's figure. */
function Crown() {
  return (
    <svg className="cup-crown" viewBox="0 0 64 48" aria-label="Leading house" role="img">
      <defs>
        <linearGradient id="crown-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff1a8" />
          <stop offset="0.5" stopColor="#f2c23e" />
          <stop offset="1" stopColor="#b07a12" />
        </linearGradient>
      </defs>
      <path
        d="M6 40 L2 12 L18 24 L32 4 L46 24 L62 12 L58 40 Z"
        fill="url(#crown-gold)"
        stroke="#7a4f08"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <rect x="6" y="38" width="52" height="8" rx="2" fill="url(#crown-gold)" stroke="#7a4f08" strokeWidth="2.5" />
      <circle cx="32" cy="4.5" r="3.5" fill="#d8323c" stroke="#7a4f08" strokeWidth="1.5" />
      <circle cx="2.5" cy="12" r="2.8" fill="#3a8ee0" stroke="#7a4f08" strokeWidth="1.5" />
      <circle cx="61.5" cy="12" r="2.8" fill="#3a8ee0" stroke="#7a4f08" strokeWidth="1.5" />
      <circle cx="32" cy="30" r="3.6" fill="#2fa55a" stroke="#7a4f08" strokeWidth="1.5" />
    </svg>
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
