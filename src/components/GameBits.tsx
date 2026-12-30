import { useState } from 'react';
import type { Color, Move } from 'chess.js';
import { pieceImg, SIDE_NAME } from '../assets/pieces';
import { getProgress, type Gain } from '../game/progress';
import { coinsFromXp } from '../hero/hero';

/** "You play White": slides over the board when a puzzle or game starts, then fades. */
export function SideBanner({ color, text }: { color: Color; text?: string }) {
  return (
    <div className={`side-banner side-banner-${color}`} role="status">
      <img src={pieceImg(color, 'k')} alt="" draggable={false} />
      <span>{text ?? `You play ${SIDE_NAME[color]}`}</span>
    </div>
  );
}

/** The opponent's plate in puzzles: just their colour, big and clear. */
export function SideChip({ color, label }: { color: Color; label?: string }) {
  return (
    <div className={`side-chip side-chip-${color}`}>
      <img src={pieceImg(color, 'k')} alt="" draggable={false} />
      <span>{label ?? SIDE_NAME[color]}</span>
    </div>
  );
}

/** What to do in a puzzle, in the player's colour: "Find the best move for White". */
export function TaskBox({ color, note }: { color: Color; note?: string }) {
  return (
    <div className={`task-box task-box-${color}`}>
      <img src={pieceImg(color, 'k')} alt="" draggable={false} />
      <span>
        Find the best move
        <b>for {SIDE_NAME[color]}</b>
        {note && <small>{note}</small>}
      </span>
    </div>
  );
}

/** The same, as a small card for the right panel. */
export function SideCard({ color, top }: { color: Color; top: string }) {
  return (
    <div className={`side-card side-card-${color}`}>
      <img src={pieceImg(color, 'k')} alt="" draggable={false} />
      <span>{top}</span>
      <b>{SIDE_NAME[color]}</b>
    </div>
  );
}

/** The game's moves in normal notation: 1. e4 e5 2. Nf3 … */
export function MoveList({ moves, startsWithBlack = false, view }: { moves: Move[]; startsWithBlack?: boolean; view?: number }) {
  const rows: { n: number; w?: Move; b?: Move; wi: number; bi: number }[] = [];
  const offset = startsWithBlack ? 1 : 0;
  for (let i = 0; i < moves.length + offset; i += 2) {
    const wi = i - offset;
    rows.push({ n: rows.length + 1, w: moves[wi], b: moves[wi + 1], wi, bi: wi + 1 });
  }
  if (!moves.length) return <p className="moves-empty">No moves yet.</p>;
  const cell = (m: Move | undefined, i: number) => (
    <span className={`move${view != null && view === i + 1 ? ' move-current' : ''}`}>{m ? m.san : i < 0 ? '…' : ''}</span>
  );
  return (
    <ol className="moves">
      {rows.map((r) => (
        <li key={r.n}>
          <span className="move-n">{r.n}.</span>
          {cell(r.w, r.wi)}
          {cell(r.b, r.bi)}
        </li>
      ))}
    </ol>
  );
}

/** "+125 XP" with the bonuses that made it up, floating over the board. */
export function XpToast({ gain }: { gain: Gain }) {
  const [coins] = useState(() => coinsFromXp(getProgress().xp) - coinsFromXp(getProgress().xp - gain.xp));
  return (
    <div className="xp-toast" role="status">
      <b>+{gain.xp} XP</b>
      {coins > 0 && (
        <span className="xp-toast-coins">
          <i className="coin" aria-hidden /> +{coins} coins
        </span>
      )}
      {gain.lines.map((l) => (
        <span key={l}>{l}</span>
      ))}
      {gain.heartWon && <span className="xp-toast-heart">♥ Heart won back!</span>}
    </div>
  );
}
