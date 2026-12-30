import { useT } from '../i18n/lang';
import type { ReactNode } from 'react';
import type { Color } from 'chess.js';
import { Clock } from './Clock';
import { TalkingHero } from './TalkingHero';

export interface PlateProps {
  color: Color | null;
  name: string;
  /** clock time in ms (null shows --:--) */
  ms?: number | null;
  /** shown in the digit box instead of a time, e.g. a rating */
  text?: string;
  /** shown instead of the digit box entirely (e.g. the player's level and hearts) */
  body?: ReactNode;
  rating?: number | null;
  toMove: boolean;
  ticking?: boolean;
  /** this plate is the player's own side: a thick ring in their piece colour */
  you?: boolean;
}

function Plate({ p, position }: { p: PlateProps; position: 'top' | 'bottom' }) {
  const t = useT();
  const caption = (
    <div className={`plate-caption${p.toMove ? ' plate-to-move' : ''}${p.you ? ` plate-you plate-you-${p.color}` : ''}`}>
      {p.color && <span className={`side-dot side-${p.color}${p.toMove ? ' side-dot-turn' : ''}`} title={p.toMove ? t('to move', 'მისი სვლაა') : undefined} />}
      <span className="plate-name">{p.name}</span>
      {p.rating != null && <span className="plate-rating">{p.rating}</span>}
    </div>
  );
  return (
    <div className={`plate plate-${position}`}>
      {position === 'bottom' && caption}
      {p.body ?? <Clock ms={p.ms ?? null} text={p.text} active={p.toMove && (p.ticking ?? true)} label={p.name} />}
      {position === 'top' && caption}
    </div>
  );
}

const isPlate = (x: unknown): x is PlateProps => typeof x === 'object' && x != null && 'toMove' in x;

/** The player's hero between two mirrored player plates, or any custom boxes (clock + name/rating + turn marker). */
export function LeftColumn({
  top,
  bottom,
  says,
}: {
  top: PlateProps | ReactNode;
  bottom: PlateProps | ReactNode;
  /** kept for callers that still pass it; the hero has one pose */
  mood?: string;
  says: string;
}) {
  return (
    <section className="left-col">
      {isPlate(top) ? <Plate p={top} position="top" /> : top}
      <TalkingHero says={says} />
      {isPlate(bottom) ? <Plate p={bottom} position="bottom" /> : bottom}
    </section>
  );
}
