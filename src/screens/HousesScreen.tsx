import { useState } from 'react';
import { HOUSES } from '../modes/houses';

const KEY = 'chessteros.house';

/** Five hanging house banners with their avatar and points (like the house cup). */
export function HousesScreen() {
  const [mine, setMine] = useState<string | null>(() => {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  });
  const join = (id: string) => {
    setMine(id);
    try {
      localStorage.setItem(KEY, id);
    } catch {
      /* ignore */
    }
  };
  const ranked = [...HOUSES].sort((a, b) => b.points - a.points);

  return (
    <main className="houses">
      <header className="houses-head">
        <h1 className="sr-only">House Cup</h1>
        <p>Every puzzle you solve and every game you win earns points for your house.</p>
      </header>
      <div className="banners">
        {HOUSES.map((h) => {
          const rank = ranked.indexOf(h) + 1;
          const isMine = mine === h.id;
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
                  <b>{h.points.toLocaleString('en-US')}</b>
                  <span>Points</span>
                </div>
              </div>
              </div>
              <button className={isMine ? 'wood-btn' : 'wood-btn wood-btn-primary'} onClick={() => join(h.id)} disabled={isMine}>
                {isMine ? 'Your house' : 'Join'}
              </button>
            </section>
          );
        })}
      </div>
      <p className="directory-note">Points are placeholders until there's a backend.</p>
    </main>
  );
}
