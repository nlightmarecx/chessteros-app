import { useEffect, useRef, useState } from 'react';
import { CLASSES, MENU, type ModeId, type PadDef } from '../modes/modes';
import { SoundToggle } from './SoundToggle';

// both images stay mounted so switching is instant (no load flicker)
const PadArt = ({ pad }: { pad: PadDef }) => (
  <>
    <img className="pad-art" src={pad.art} alt="" draggable={false} />
    <img className="pad-art-on" src={pad.artOn} alt="" draggable={false} />
  </>
);

export function SideMenu({ mode, onSelect }: { mode: ModeId; onSelect: (m: ModeId) => void }) {
  const [open, setOpen] = useState(false); // the Classes list next to the menu
  const nav = useRef<HTMLElement>(null);
  const inClass = CLASSES.some((c) => c.mode === mode);

  // a tap anywhere else, or Escape, closes the Classes list
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !nav.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('pointerdown', away);
    window.addEventListener('keydown', esc);
    return () => {
      window.removeEventListener('pointerdown', away);
      window.removeEventListener('keydown', esc);
    };
  }, [open]);

  const pick = (m: ModeId) => {
    setOpen(false);
    onSelect(m);
  };

  return (
    <nav className="side-menu" aria-label="Main menu" ref={nav}>
      <div className="side-plank">
        {MENU.map((m) => {
          const on = m.classes ? open || inClass : !open && m.id === mode;
          return (
            <button
              key={m.id}
              className={`pad${on ? ' pad-on' : ''}`}
              onClick={() => (m.classes ? setOpen(!open) : pick(m.id))}
              aria-label={m.label}
              {...(m.classes ? { 'aria-expanded': open, 'aria-controls': 'class-list' } : { 'aria-pressed': on })}
            >
              <PadArt pad={m} />
            </button>
          );
        })}
        <div className="menu-sound">
          <SoundToggle />
        </div>
      </div>
      {open && (
        <div className="class-list" id="class-list">
          <h2>Classes</h2>
          {CLASSES.map((c) => (
            <button
              key={c.id}
              className={`class-pad${c.mode === mode ? ' pad-on' : ''}`}
              disabled={!c.mode}
              onClick={() => c.mode && pick(c.mode)}
              aria-label={c.mode ? c.label : `${c.label}, coming soon`}
            >
              <PadArt pad={c} />
              {!c.mode && <span className="class-soon">Coming soon</span>}
            </button>
          ))}
        </div>
      )}
    </nav>
  );
}
