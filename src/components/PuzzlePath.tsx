import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { GOAL, LEVELS, type PathProgress } from '../modes/levels';
import mapImg from '../assets/game/puzzle-map.webp';
import { pieceImg } from '../assets/pieces';
import { useHero } from '../hero/hero';
import { HeroPanel } from '../hero/HeroPanel';
import { useLang, useT, type Text } from '../i18n/lang';
import { Hearts } from './PlayerHud';

// The map is one tall painting (Kakheti at the bottom, then Tbilisi, Svaneti and snowy Kazbegi at the top).
// ROAD traces the centre of its painted road, bottom to top, as [x%, y%] of the image; levels are spread
// evenly along it, so they always sit on the road whatever the number of levels.
const MAP_ASPECT = 925 / 5034;
const ROAD: [number, number][] = [[51.88,96.25],[37.7,94.82],[34.77,92.43],[49.21,90.88],[64.09,89.45],[65.3,86.95],[50.45,85.52],[35.82,84.09],[37.36,81.7],[52.17,80.27],[66.5,78.72],[62.86,76.22],[47.63,74.79],[33.82,73.24],[39.24,70.74],[53.02,69.31],[65.52,67.28],[65.63,64.54],[51.07,63.11],[35.79,61.68],[37.12,59.3],[51.66,57.87],[66.27,56.32],[63.14,53.81],[47.77,52.38],[34.37,50.95],[37.83,48.45],[52.34,46.9],[64.25,44.87],[55.21,42.37],[41.09,40.7],[30.12,38.56],[33.09,35.7],[46.6,33.91],[60.8,32.36],[71.44,30.1],[64.69,27.35],[50.94,25.69],[39.92,23.54],[47.98,21.04],[61.95,19.37],[72.35,16.98],[70.05,14.12],[56.6,12.34],[42.15,10.67],[32.07,8.4],[39.13,5.78],[53.06,3.87]];

function roadPositions(n: number): [number, number][] {
  const len = [0];
  for (let i = 1; i < ROAD.length; i++) {
    // y is scaled by the aspect so distances are measured in real proportions
    len.push(len[i - 1] + Math.hypot(ROAD[i][0] - ROAD[i - 1][0], (ROAD[i][1] - ROAD[i - 1][1]) / MAP_ASPECT));
  }
  const total = len[len.length - 1];
  return Array.from({ length: n }, (_, k) => {
    const t = n === 1 ? 0 : (total * k) / (n - 1);
    let i = 1;
    while (i < len.length - 1 && len[i] < t) i++;
    const f = (t - len[i - 1]) / (len[i] - len[i - 1] || 1);
    return [ROAD[i - 1][0] + (ROAD[i][0] - ROAD[i - 1][0]) * f, ROAD[i - 1][1] + (ROAD[i][1] - ROAD[i - 1][1]) * f];
  });
}

/** Duolingo-style road: level 0 at the bottom, harder levels further up. */
export function PuzzlePath({
  progress,
  current,
  onSelect,
  onJump,
  moves,
  rating,
  delta,
  says,
}: {
  progress: PathProgress;
  current: number;
  onSelect: (level: number) => void;
  /** a locked level was tapped: offer the test that opens it */
  onJump: (level: number) => void;
  /** the Moves tab's content (the move list of the current puzzle) */
  moves: ReactNode;
  rating: number;
  /** Elo won or lost on the puzzle just finished */
  delta: number | null;
  /** what's going on in the puzzle, under the level's name */
  says: string;
}) {
  const lang = useLang();
  const t = useT();
  const scroller = useRef<HTMLDivElement>(null);
  const [tab, setTab] = usePanelTab('puzzles', 'map');
  const { built } = useHero();
  const n = LEVELS.length;
  const spots = useMemo(() => roadPositions(n), [n]);

  // keep the current level in view
  useEffect(() => {
    const box = scroller.current;
    const node = box?.querySelector<HTMLElement>('.path-node-current');
    if (!box || !node) return;
    const id = requestAnimationFrame(() => {
      box.scrollTo({ top: node.offsetTop - box.clientHeight / 2, behavior: 'smooth' });
    });
    return () => cancelAnimationFrame(id);
  }, [current, tab]);

  const level = LEVELS[current];
  return (
    <aside className="path-col" aria-label={t('Puzzle path', 'ამოცანების გზა')}>
      <PanelTabs tab={tab} onTab={setTab} tabs={PUZZLE_TABS} dot={built ? undefined : 'hero'} />
      {tab !== 'hero' && (
        <header className="path-head">
          <div className="path-head-row">
            <EloBox rating={rating} delta={delta} />
            <div className="path-head-level">
              <span className="path-level">{t('Level', 'დონე')} {current}</span>
              <span className="path-title">{level.title[lang]}</span>
              <span className="path-progress">
                {t(`${Math.min(progress.solved[current], GOAL)}/${GOAL} solved`, `ამოხსნილია ${Math.min(progress.solved[current], GOAL)}/${GOAL}`)}
              </span>
            </div>
            <Hearts />
          </div>
          <p className="path-says" role="status">
            {says}
          </p>
        </header>
      )}
      {tab === 'hero' && <HeroPanel rating={rating} delta={delta} />}
      {tab === 'moves' && <div className="moves-scroll">{moves}</div>}
      <div className="path-scroll" ref={scroller} hidden={tab !== 'map'}>
        <div className="path-track" style={{ backgroundImage: `url(${mapImg})`, aspectRatio: `${MAP_ASPECT}` }}>
          {LEVELS.map((lv, i) => {
            const done = progress.solved[i] >= GOAL;
            const locked = i > progress.unlocked;
            const cls = ['path-node', done ? 'path-node-done' : '', locked ? 'path-node-locked' : '', i === current ? 'path-node-current' : '']
              .filter(Boolean)
              .join(' ');
            return (
              <button
                key={i}
                className={cls}
                style={{ left: `${spots[i][0]}%`, top: `${spots[i][1]}%` }}
                onClick={() => (locked ? onJump(i) : onSelect(i))}
                title={`${t('Level', 'დონე')} ${i}: ${lv.title[lang]}${locked ? t(' (locked, tap to jump here)', ' (ჩაკეტილია, დააჭირე და გადმოხტი)') : ''}`}
                aria-label={`${t('Level', 'დონე')} ${i}: ${lv.title[lang]}${locked ? t(', locked, jump here with a test', ', ჩაკეტილია, გადმოხტი ტესტით') : done ? t(', completed', ', დასრულებულია') : ''}`}
              >
                <span className="path-node-board" aria-hidden />
                {locked && (
                  <span className="path-node-lock" aria-hidden>
                    🔒
                  </span>
                )}
                <span className={`path-node-label path-node-label-${spots[i][0] > 50 ? 'l' : 'r'}`} aria-hidden>
                  {lv.title[lang]}
                </span>
                <span className="path-node-num">{i}</span>
                {done && (
                  <span className="path-node-tick" aria-hidden>
                    ✓
                  </span>
                )}
                {i === current && <img className="path-node-pawn" src={pieceImg('w', 'p')} alt="" draggable={false} />}
                {!locked && !done && progress.solved[i] > 0 && (
                  <span className="path-node-count">
                    {progress.solved[i]}/{GOAL}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}

/** The number that matters most, with what the last puzzle changed. */
export function EloBox({ rating, delta }: { rating: number | string; delta?: number | null }) {
  return (
    <div className="pbox-elo" aria-label={`Elo ${rating}`}>
      <span>Elo</span>
      <b>{rating}</b>
      {delta != null && delta !== 0 && <i className={delta > 0 ? 'pbox-up' : 'pbox-down'}>{delta > 0 ? `+${delta}` : delta}</i>}
    </div>
  );
}

export type PanelTab = 'map' | 'hero' | 'moves';
type TabDef = [PanelTab, Text];
const PUZZLE_TABS: TabDef[] = [
  ['map', { en: 'Progress', ka: 'პროგრესი' }],
  ['hero', { en: 'Your Hero', ka: 'შენი გმირი' }],
  ['moves', { en: 'Notation', ka: 'ნოტაცია' }],
];

/** Remembers the open tab per mode. */
export function usePanelTab(mode: string, initial: PanelTab) {
  const key = `chessteros.panel.${mode}`;
  const [tab, setTab] = useState<PanelTab>(() => {
    try {
      const v = localStorage.getItem(key);
      if (v === 'map' || v === 'hero' || v === 'moves') return v;
    } catch {
      /* ignore */
    }
    return initial;
  });
  const choose = (t: PanelTab) => {
    setTab(t);
    try {
      localStorage.setItem(key, t);
    } catch {
      /* ignore */
    }
  };
  return [tab, choose] as const;
}

/** `dot` marks a tab the player hasn't used yet. */
export function PanelTabs({ tab, onTab, tabs, dot }: { tab: PanelTab; onTab: (t: PanelTab) => void; tabs: TabDef[]; dot?: PanelTab }) {
  const lang = useLang();
  const t = useT();
  return (
    <div className="panel-tabs" role="tablist">
      {tabs.map(([id, label]) => (
        <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'panel-tab panel-tab-on' : 'panel-tab'} onClick={() => onTab(id)}>
          {label[lang]}
          {dot === id && tab !== id && <i className="panel-tab-dot" aria-label={t('new', 'ახალი')} />}
        </button>
      ))}
    </div>
  );
}
