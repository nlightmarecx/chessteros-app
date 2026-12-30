import { useLang, useT, type Text } from '../i18n/lang';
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
function Arrows({ label, names, value, onChange, wrap = true }: { label: string; names: Text[]; value: number; onChange: (i: number) => void; wrap?: boolean }) {
  const lang = useLang();
  const t = useT();
  const n = names.length;
  return (
    <Row label={label}>
      <div className="hero-arrows">
        <button onClick={() => onChange((value - 1 + n) % n)} disabled={!wrap && value === 0} aria-label={`${label}: ${t('previous', 'წინა')}`}>
          ‹
        </button>
        <b aria-live="polite">{names[value][lang]}</b>
        <button onClick={() => onChange((value + 1) % n)} disabled={!wrap && value === n - 1} aria-label={`${label}: ${t('next', 'შემდეგი')}`}>
          ›
        </button>
      </div>
    </Row>
  );
}

function Swatches({ label, colors, names, value, onChange }: { label: string; colors: string[]; names?: Text[]; value: number; onChange: (i: number) => void }) {
  const lang = useLang();
  return (
    <Row label={label}>
      <div className="hero-swatches">
        {colors.map((c, i) => (
          <button key={c} className={i === value ? 'swatch swatch-on' : 'swatch'} style={{ '--c': c } as CSSProperties} aria-pressed={i === value} aria-label={`${label}: ${names?.[i]?.[lang] ?? i + 1}`} onClick={() => onChange(i)} />
        ))}
      </div>
    </Row>
  );
}

/** The Your Hero tab: who the player is (name, Elo, level, XP, coins) and the hero they build. */
export function HeroPanel({ rating, delta }: { rating: number | string; delta?: number | null }) {
  const lang = useLang();
  const t = useT();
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
          <div className="hero-coins" aria-label={`${coins} ${t('coins', 'მონეტა')}`} title={t('You earn 1 coin for every 10 XP', 'ყოველ 10 XP-ზე 1 მონეტას იღებ')}>
            <i className="coin" aria-hidden />
            <b>{coins.toLocaleString('en-US')}</b>
          </div>
        </div>
      </header>

      <div className="hero-build" style={{ backgroundImage: `url(${valley})` }}>
        <div className="hero-options">
          <Row label={t('Gender', 'სქესი')}>
            <div className="hero-choice">
              {GENDERS.map((g) => (
                <button key={g.id} className={hero.gender === g.id ? 'choice-on' : ''} aria-pressed={hero.gender === g.id} onClick={() => change({ gender: g.id })}>
                  {g.name[lang]}
                </button>
              ))}
            </div>
          </Row>
          <Row label={t('Race', 'რასა')}>
            <div className="hero-choice">
              {RACES.map((r) => (
                <button key={r.id} className={hero.race === r.id ? 'choice-on' : ''} aria-pressed={hero.race === r.id} onClick={() => change({ race: r.id })}>
                  {r.name[lang]}
                </button>
              ))}
            </div>
          </Row>
          <Swatches label={t('Skin', 'კანი')} colors={SKINS[hero.race]} value={hero.skin} onChange={(skin) => change({ skin })} />
          <Arrows label={t('Face', 'სახე')} names={FACES} value={hero.face} onChange={(face) => change({ face })} />
          <Arrows label={t('Hair', 'თმა')} names={HAIRS} value={hero.hair} onChange={(hair) => change({ hair })} />
          {hero.gender === 'man' && <Arrows label={t('Beard', 'წვერი')} names={BEARDS} value={hero.beard} onChange={(beard) => change({ beard })} />}
          <Swatches label={t('Hair color', 'თმის ფერი')} colors={HAIR_COLORS} names={HAIR_COLOR_NAMES} value={hero.hairColor} onChange={(hairColor) => change({ hairColor })} />
          <Arrows label={t('Height', 'სიმაღლე')} names={HEIGHTS.map((h) => h.name)} value={hero.height} onChange={(height) => change({ height })} wrap={false} />
          <Row label={t('Clothes', 'ტანსაცმელი')}>
            <span className="hero-clothes">
              {t('Stone age hide', 'ქვის ხანის ტყავი')} <small>{t('New clothes for coins: coming soon', 'ახალი სამოსი: მალე')}</small>
            </span>
          </Row>
          <button
            className="wood-btn hero-random"
            onClick={() => {
              play('select');
              randomHero();
            }}
          >
            🎲 {t('Surprise me', 'გამაოცე')}
          </button>
        </div>
        <div className="hero-stage">
          <HeroFigure hero={hero} className="hero-figure" />
        </div>
      </div>
    </div>
  );
}
