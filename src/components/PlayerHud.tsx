import { useEffect, useState } from 'react';
import { MAX_HEARTS, levelFromXp, nextHeartIn, useProgress } from '../game/progress';

const mmss = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Ticks once a second while a heart is refilling, so the countdown moves. */
function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

export function Hearts({ compact = false }: { compact?: boolean }) {
  const p = useProgress();
  const refilling = p.hearts < MAX_HEARTS;
  const now = useNow(refilling);
  const wait = nextHeartIn(p, now);
  return (
    <div className={`hearts${compact ? ' hearts-compact' : ''}`} aria-label={`${p.hearts} of ${MAX_HEARTS} hearts`}>
      {Array.from({ length: MAX_HEARTS }, (_, i) => (
        <span key={i} className={`heart${i < p.hearts ? ' heart-full' : ''}`} aria-hidden>
          ♥
        </span>
      ))}
      {wait != null && <span className="heart-timer">+1 in {mmss(wait)}</span>}
    </div>
  );
}

/** The player's one big number: level badge + XP bar, with hearts underneath. */
export function PlayerHud({ showHearts = true }: { showHearts?: boolean }) {
  const p = useProgress();
  const { level, into, need } = levelFromXp(p.xp);
  return (
    <div className="hud">
      <div className="hud-row">
        <div className="hud-level" aria-label={`Level ${level}`}>
          <span className="hud-level-word">LVL</span>
          <b>{level}</b>
        </div>
        <div className="hud-xp">
          <div className="hud-xp-bar">
            <i style={{ width: `${(100 * into) / need}%` }} />
          </div>
          <span className="hud-xp-text">
            {into.toLocaleString('en-US')} / {need.toLocaleString('en-US')} XP
          </span>
        </div>
      </div>
      {showHearts && <Hearts />}
    </div>
  );
}
