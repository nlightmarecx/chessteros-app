import { useEffect, useMemo, useRef } from 'react';
import { GOAL, LEVELS, type PathProgress } from '../modes/levels';

const ROW = 13; // vertical distance between nodes, in --u
const xOf = (i: number) => 50 + 28 * Math.sin(i * 1.1); // winding road, % of column width

// Decorations for the map background (trees, rocks, volcanoes, ice), placed by a seeded generator so
// they never move between renders, and kept clear of the road.
function makeDecor(n: number) {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const total = n * ROW + 8;
  const road = Array.from({ length: n }, (_, i) => ({ x: xOf(i), y: (n - 1 - i) * ROW + ROW / 2 + 4 }));
  const items: { icon: string; x: number; y: number; size: number }[] = [];
  const icons = ['🌲', '🌲', '🌳', '🌲', '🪨', '🍄', '🌿'];
  for (let k = 0; k < 90; k++) {
    const x = 4 + rnd() * 92;
    const y = 2 + rnd() * (total - 4);
    const nearRoad = road.some((r) => Math.abs(r.x - x) < 22 && Math.abs(r.y - y) < ROW * 0.85);
    if (nearRoad) continue;
    const zone = y / total; // 0 = top (hard), 1 = bottom (easy)
    const icon = zone < 0.28 && x < 30 ? '🌋' : zone < 0.5 && x > 72 ? '🧊' : icons[Math.floor(rnd() * icons.length)];
    items.push({ icon, x, y, size: icon === '🌋' || icon === '🧊' ? 5.5 : 2.6 + rnd() * 1.8 });
  }
  return items;
}

/** Duolingo-style road: level 0 at the bottom, harder levels further up. */
export function PuzzlePath({
  progress,
  current,
  onSelect,
}: {
  progress: PathProgress;
  current: number;
  onSelect: (level: number) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const n = LEVELS.length;
  const decor = useMemo(() => makeDecor(LEVELS.length), []);
  const yOf = (i: number) => (n - 1 - i) * ROW + ROW / 2 + 4; // in --u from the top

  // keep the current level in view
  useEffect(() => {
    const box = scroller.current;
    const node = box?.querySelector<HTMLElement>('.path-node-current');
    if (!box || !node) return;
    const id = requestAnimationFrame(() => {
      box.scrollTo({ top: node.offsetTop - box.clientHeight / 2, behavior: 'smooth' });
    });
    return () => cancelAnimationFrame(id);
  }, [current]);

  const level = LEVELS[current];
  return (
    <aside className="path-col" aria-label="Puzzle path">
      <header className="path-head">
        <span className="path-level">Level {current}</span>
        <span className="path-title">{level.title}</span>
        <span className="path-progress">
          {Math.min(progress.solved[current], GOAL)}/{GOAL} solved
        </span>
      </header>
      <div className="path-scroll" ref={scroller}>
        <div className="path-track" style={{ height: `calc(${n * ROW + 8} * var(--u))` }}>
          {decor.map((d, i) => (
            <span key={i} className="map-decor" style={{ left: `${d.x}%`, top: `calc(${d.y} * var(--u))`, fontSize: `calc(${d.size} * var(--u))` }} aria-hidden>
              {d.icon}
            </span>
          ))}
          <svg className="path-road" viewBox={`0 0 100 ${n * ROW + 8}`} preserveAspectRatio="none" aria-hidden>
            <polyline
              points={LEVELS.map((_, i) => `${xOf(i)},${yOf(i)}`).join(' ')}
              fill="none"
              stroke="#e9cf9a"
              strokeWidth="5"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            <polyline
              points={LEVELS.map((_, i) => `${xOf(i)},${yOf(i)}`).join(' ')}
              fill="none"
              stroke="#8a5a2b"
              strokeWidth="2"
              strokeDasharray="2 6"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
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
                style={{ left: `${xOf(i)}%`, top: `calc(${yOf(i)} * var(--u))` }}
                disabled={locked}
                onClick={() => onSelect(i)}
                title={`Level ${i}: ${lv.title}${locked ? ' (locked)' : ''}`}
                aria-label={`Level ${i}: ${lv.title}${locked ? ', locked' : done ? ', completed' : ''}`}
              >
                <span className="path-node-board" aria-hidden />
                <span className="path-node-num">{locked ? '🔒' : done ? '★' : i}</span>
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
