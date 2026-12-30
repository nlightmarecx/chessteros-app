import type { CSSProperties, ReactNode } from 'react';
import valley from '../assets/houses/podium/valley.webp';
import { NameEdit } from '../components/PlayerHud';
import { EloBox } from '../components/PuzzlePath';
import { play } from '../game/sound';
import { levelFromXp, useProgress } from '../game/progress';
import { HeroFigure } from './HeroFigure';
import {
  BEARDS,
  FACES,
  GENDERS,
  HAIRS,
  HAIR_COLORS,
  HAIR_COLOR_NAMES,
  HEIGHTS,
  RACES,
  SKINS,
  coinsFromXp,
  randomHero,
  setHero,
  useHero,
  type Hero,
} from './hero';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="hero-row" role="group" aria-label={label}>
      <span className="hero-row-label">{label}</span>
      {children}
    </div>
  );
}

/** ‹ value ›, going round at the ends. */
function Arrows({ label, names, value, onChange, wrap = true }: { label: string; names: string[]; value: number; onChange: (i: number) => void; wrap?: boolean }) {
  const n = names.length;
  return (
    <Row label={label}>
      <div className="hero-arrows">
        <button onClick={() => onChange((value - 1 + n) % n)} disabled={!wrap && value === 0} aria-label={`${label}: previous`}>
          ‹
        </button>
        <b aria-live="polite">{names[value]}</b>
        <button onClick={() => onChange((value + 1) % n)} disabled={!wrap && value === n - 1} aria-label={`${label}: next`}>
          ›
        </button>
      </div>
    </Row>
  );
}

function Swatches({ label, colors, names, value, onChange }: { label: string; colors: string[]; names?: string[]; value: number; onChange: (i: number) => void }) {
  return (
    <Row label={label}>
      <div className="hero-swatches">
        {colors.map((c, i) => (
          <button key={c} className={i === value ? 'swatch swatch-on' : 'swatch'} style={{ '--c': c } as CSSProperties} aria-pressed={i === value} aria-label={`${label}: ${names?.[i] ?? i + 1}`} onClick={() => onChange(i)} />
        ))}
      </div>
    </Row>
  );
}

/** The Your Hero tab: who the player is (name, Elo, level, XP, coins) and the hero they build. */
export function HeroPanel({ rating, delta }: { rating: number | string; delta?: number | null }) {
  const { hero } = useHero();
  const p = useProgress();
  const { level, into, need } = levelFromXp(p.xp);
  const coins = coinsFromXp(p.xp);
  const change = (c: Partial<Hero>) => {
    play('select');
    setHero(c);
  };

  return (
    <div className="hero-panel">
      <header className="hero-stats">
        <NameEdit />
        <div className="hero-numbers">
          <EloBox rating={rating} delta={delta} />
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
          <div className="hero-coins" aria-label={`${coins} coins`} title="You earn 1 coin for every 10 XP">
            <i className="coin" aria-hidden />
            <b>{coins.toLocaleString('en-US')}</b>
          </div>
        </div>
      </header>

      <div className="hero-build" style={{ backgroundImage: `url(${valley})` }}>
        <div className="hero-options">
          <Row label="Gender">
            <div className="hero-choice">
              {GENDERS.map((g) => (
                <button key={g.id} className={hero.gender === g.id ? 'choice-on' : ''} aria-pressed={hero.gender === g.id} onClick={() => change({ gender: g.id })}>
                  {g.name}
                </button>
              ))}
            </div>
          </Row>
          <Row label="Race">
            <div className="hero-choice">
              {RACES.map((r) => (
                <button key={r.id} className={hero.race === r.id ? 'choice-on' : ''} aria-pressed={hero.race === r.id} onClick={() => change({ race: r.id })}>
                  {r.name}
                </button>
              ))}
            </div>
          </Row>
          <Swatches label="Skin" colors={SKINS[hero.race]} value={hero.skin} onChange={(skin) => change({ skin })} />
          <Arrows label="Face" names={FACES} value={hero.face} onChange={(face) => change({ face })} />
          <Arrows label="Hair" names={HAIRS} value={hero.hair} onChange={(hair) => change({ hair })} />
          {hero.gender === 'man' && <Arrows label="Beard" names={BEARDS} value={hero.beard} onChange={(beard) => change({ beard })} />}
          <Swatches label="Hair color" colors={HAIR_COLORS} names={HAIR_COLOR_NAMES} value={hero.hairColor} onChange={(hairColor) => change({ hairColor })} />
          <Arrows label="Height" names={HEIGHTS.map((h) => h.name)} value={hero.height} onChange={(height) => change({ height })} wrap={false} />
          <Row label="Clothes">
            <span className="hero-clothes">
              Stone age hide <small>New clothes for coins: coming soon</small>
            </span>
          </Row>
          <button
            className="wood-btn hero-random"
            onClick={() => {
              play('select');
              randomHero();
            }}
          >
            🎲 Surprise me
          </button>
        </div>
        <div className="hero-stage">
          <HeroFigure hero={hero} className="hero-figure" />
        </div>
      </div>
    </div>
  );
}
