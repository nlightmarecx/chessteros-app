import { useT } from '../i18n/lang';
import { useEffect, useRef, useState, type FormEvent } from 'react';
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
  const t = useT();
  const p = useProgress();
  const refilling = p.hearts < MAX_HEARTS;
  const now = useNow(refilling);
  const wait = nextHeartIn(p, now);
  return (
    <div className={`hearts${compact ? ' hearts-compact' : ''}`} aria-label={t(`${p.hearts} of ${MAX_HEARTS} hearts`, `${p.hearts} გული ${MAX_HEARTS}-დან`)}>
      {Array.from({ length: MAX_HEARTS }, (_, i) => (
        <span key={i} className={`heart${i < p.hearts ? ' heart-full' : ''}`} aria-hidden>
          ♥
        </span>
      ))}
      {wait != null && <span className="heart-timer">{t(`+1 in ${mmss(wait)}`, `+1: ${mmss(wait)}`)}</span>}
    </div>
  );
}

/** The player's one big number: level badge + XP bar, with hearts underneath. */
export function PlayerHud({ showHearts = true }: { showHearts?: boolean }) {
  const t = useT();
  const p = useProgress();
  const { level, into, need } = levelFromXp(p.xp);
  return (
    <div className="hud">
      <div className="hud-row">
        <div className="hud-level" aria-label={`${t('Level', 'დონე')} ${level}`}>
          <span className="hud-level-word">{t('LVL', 'დონე')}</span>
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

const NAME_KEY = 'chessteros.username';
const loadName = () => {
  try {
    return localStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
};

/** The player's name with a pencil to change it. Saved on this device. */
export function NameEdit() {
  const t = useT();
  const [name, setName] = useState(loadName);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const start = () => {
    setDraft(name);
    setEditing(true);
  };
  useEffect(() => {
    if (editing) input.current?.select();
  }, [editing]);
  const save = (e: FormEvent) => {
    e.preventDefault();
    const v = draft.trim().slice(0, 18);
    setName(v);
    setEditing(false);
    try {
      localStorage.setItem(NAME_KEY, v);
    } catch {
      /* ignore */
    }
  };
  if (editing)
    return (
      <form className="pbox-name" onSubmit={save}>
        <input
          ref={input}
          className="pbox-input"
          value={draft}
          maxLength={18}
          placeholder={t('Username', 'სახელი')}
          aria-label={t('Your name', 'შენი სახელი')}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && setEditing(false)}
        />
        <button type="submit" className="pbox-icon pbox-save" aria-label={t('Save name', 'სახელის შენახვა')} title={t('Save', 'შენახვა')}>
          ✓
        </button>
      </form>
    );
  return (
    <div className="pbox-name">
      <span className={name ? 'pbox-name-text' : 'pbox-name-text pbox-name-empty'}>{name || t('Username', 'სახელი')}</span>
      <button type="button" className="pbox-icon" onClick={start} aria-label={t('Edit name', 'სახელის შეცვლა')} title={t('Edit name', 'სახელის შეცვლა')}>
        ✎
      </button>
    </div>
  );
}

/** The player's own box: name, Elo (the main number), level + XP, hearts. */
export function PlayerBox({ rating, delta, showHearts = true }: { rating: number | string; delta?: number | null; showHearts?: boolean }) {
  const t = useT();
  const p = useProgress();
  const { level, into, need } = levelFromXp(p.xp);
  return (
    <div className="hud pbox">
      <NameEdit />
      <div className="pbox-main">
        <div className="pbox-elo" aria-label={`Elo ${rating}`}>
          <span>Elo</span>
          <b>{rating}</b>
          {delta != null && delta !== 0 && <i className={delta > 0 ? 'pbox-up' : 'pbox-down'}>{delta > 0 ? `+${delta}` : delta}</i>}
        </div>
        <div className="hud-level" aria-label={`${t('Level', 'დონე')} ${level}`}>
          <span className="hud-level-word">{t('LVL', 'დონე')}</span>
          <b>{level}</b>
        </div>
        {showHearts && <Hearts />}
      </div>
      <div className="pbox-xp">
        <div className="hud-xp-bar">
          <i style={{ width: `${(100 * into) / need}%` }} />
        </div>
        <span className="hud-xp-text">
          {into.toLocaleString('en-US')} / {need.toLocaleString('en-US')} XP
        </span>
      </div>
    </div>
  );
}
