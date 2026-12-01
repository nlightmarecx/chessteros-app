import { useState } from 'react';
import { HOUSES } from '../modes/houses';
import { pieceImg } from '../assets/pieces';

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
        <h1>House Cup</h1>
        <p>Every puzzle you solve and every game you win earns points for your house.</p>
      </header>
      <div className="banners">
        {HOUSES.map((h) => {
          const rank = ranked.indexOf(h) + 1;
          const isMine = mine === h.id;
          return (
            <section key={h.id} className={`house${isMine ? ' house-mine' : ''}`} style={{ ['--banner' as string]: h.banner, ['--ink' as string]: h.text }}>
              <div className="banner">
                <span className="banner-rod" aria-hidden />
                <span className="house-rank">#{rank}</span>
                <h2 className="house-name">{h.name}</h2>
                <span className="house-motto">{h.motto}</span>
                <span className="house-watermark" aria-hidden>
                  {h.name.toUpperCase()}
                </span>
                <div className="house-points">
                  <b>{h.points.toLocaleString('en-US')}</b>
                  <span>Points</span>
                </div>
              </div>
              <img className="house-avatar" src={pieceImg('b', h.piece)} alt={`${h.name} avatar`} draggable={false} />
              <button className={isMine ? 'wood-btn' : 'wood-btn wood-btn-primary'} onClick={() => join(h.id)} disabled={isMine}>
                {isMine ? 'Your house' : 'Join'}
              </button>
            </section>
          );
        })}
      </div>
      <p className="directory-note">Points are placeholders. House avatars are stand-ins until the bust artwork is ready.</p>
    </main>
  );
}
