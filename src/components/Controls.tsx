import type { Color } from 'chess.js';
import hintImg from '../assets/game/hint.webp';
import { SideCard } from './GameBits';
import { useT } from '../i18n/lang';
import { ChevronIcon, DoubleChevronIcon, FlagIcon, HandshakeIcon } from './Icons';

interface Props {
  /** the player's colour, shown where the Draw button would be; `top` is the small line above it */
  side?: { color: Color; top: string };
  onDraw: () => void;
  onResign: () => void;
  resignLabel?: string;
  onPrev: () => void;
  onNext: () => void;
  onHint: () => void;
  onNextAction: () => void;
  nextLabel: string;
  canDraw: boolean;
  canResign: boolean;
  canPrev: boolean;
  canNext: boolean;
  canHint: boolean;
}

export function Controls(p: Props) {
  const t = useT();
  const resign = p.resignLabel ?? t('Resign', 'დანებება');
  return (
    <aside className="controls">
      <div className="control-cell">
        {p.side ? (
          <SideCard color={p.side.color} top={p.side.top} />
        ) : (
          <button className="btn-draw" onClick={p.onDraw} disabled={!p.canDraw} aria-label={t('Offer draw', 'ყაიმის შეთავაზება')}>
            <span className="btn-draw-label">{t('DRAW', 'ყაიმი')}</span>
            <HandshakeIcon className="btn-draw-icon" />
          </button>
        )}
      </div>
      <div className="control-cell">
        <button className="round-btn" onClick={p.onResign} disabled={!p.canResign} aria-label={resign} title={resign}>
          <FlagIcon className="icon-flag" />
        </button>
      </div>
      <div className="control-cell">
        <button className="round-btn" onClick={p.onPrev} disabled={!p.canPrev} aria-label={t('Previous move', 'წინა სვლა')}>
          <ChevronIcon dir="left" />
        </button>
      </div>
      <div className="control-cell">
        <button className="round-btn" onClick={p.onNext} disabled={!p.canNext} aria-label={t('Next move', 'შემდეგი სვლა')}>
          <ChevronIcon dir="right" />
        </button>
      </div>
      <div className="control-cell">
        <button className="hint-btn" onClick={p.onHint} disabled={!p.canHint} aria-label={t('Hint', 'მინიშნება')}>
          <img src={hintImg} alt="" draggable={false} />
        </button>
      </div>
      <div className="control-cell control-next">
        <span className="next-label">{p.nextLabel}</span>
        <button className="round-btn round-btn-green" onClick={p.onNextAction} aria-label={p.nextLabel}>
          <DoubleChevronIcon />
        </button>
      </div>
    </aside>
  );
}
