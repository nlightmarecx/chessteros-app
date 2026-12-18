import { MODES, type ModeId } from '../modes/modes';
import { SoundToggle } from './SoundToggle';

export function SideMenu({ mode, onSelect }: { mode: ModeId; onSelect: (m: ModeId) => void }) {
  return (
    <nav className="side-menu" aria-label="Game modes">
      {MODES.map((m) => {
        const on = m.id === mode;
        return (
          <button
            key={m.id}
            className={`pad${on ? ' pad-on' : ''}`}
            onClick={() => onSelect(m.id)}
            aria-pressed={on}
            aria-label={m.label}
          >
            {/* both images stay mounted so switching is instant (no load flicker) */}
            <img className="pad-art" src={m.art} alt="" draggable={false} />
            <img className="pad-art-on" src={m.artOn} alt="" draggable={false} />
          </button>
        );
      })}
      <div className="menu-sound">
        <SoundToggle />
      </div>
    </nav>
  );
}
