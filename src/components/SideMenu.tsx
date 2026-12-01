import { MODES, type ModeId } from '../modes/modes';
import { RobotIcon } from './Icons';

export function SideMenu({ mode, onSelect }: { mode: ModeId; onSelect: (m: ModeId) => void }) {
  return (
    <nav className="side-menu" aria-label="Game modes">
      {MODES.map((m) => {
        const on = m.id === mode;
        const src = on ? m.artOn : (m.art ?? m.artOn);
        return (
          <button
            key={m.id}
            className={`pad${on ? ' pad-on' : ''}${!on && m.dimWhenIdle ? ' pad-dim' : ''}`}
            onClick={() => onSelect(m.id)}
            aria-pressed={on}
            aria-label={m.label}
          >
            <img src={src} alt="" draggable={false} />
            {m.art === null && (
              <span className="pad-overlay">
                <span className="pad-label">{m.label}</span>
                <RobotIcon className="pad-icon" />
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
