import type { Color } from 'chess.js';
import { Clock } from './Clock';
import { Mascot, type MascotMood } from './Mascot';
import { SoundToggle } from './SoundToggle';

export interface PlateProps {
  color: Color | null;
  name: string;
  /** clock time in ms (null shows --:--) */
  ms?: number | null;
  /** shown in the digit box instead of a time, e.g. a rating */
  text?: string;
  rating?: number | null;
  toMove: boolean;
  ticking?: boolean;
}

function Plate({ p, position }: { p: PlateProps; position: 'top' | 'bottom' }) {
  const caption = (
    <div className={`plate-caption${p.toMove ? ' plate-to-move' : ''}`}>
      {p.color && <span className={`side-dot side-${p.color}${p.toMove ? " side-dot-turn" : ""}`} title={p.toMove ? "to move" : undefined} />}
      <span className="plate-name">{p.name}</span>
      {p.rating != null && <span className="plate-rating">{p.rating}</span>}
    </div>
  );
  return (
    <div className={`plate plate-${position}`}>
      {position === 'bottom' && caption}
      <Clock ms={p.ms ?? null} text={p.text} active={p.toMove && (p.ticking ?? true)} label={p.name} />
      {position === 'top' && caption}
    </div>
  );
}

/** Mascot between two mirrored player plates (clock + name/rating + turn marker). */
export function LeftColumn({
  top,
  bottom,
  mood,
  says,
  voice,
}: {
  top: PlateProps;
  bottom: PlateProps;
  mood: MascotMood;
  says: string;
  /** key of a recorded line in game/voice.ts, spoken when this message shows */
  voice?: string;
}) {
  return (
    <section className="left-col">
      <div className="sound-corner">
        <SoundToggle />
      </div>
      <Mascot mood={mood} says={says} voice={voice} />
      <Plate p={top} position="top" />
      <Plate p={bottom} position="bottom" />
    </section>
  );
}
