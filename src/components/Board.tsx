import { useMemo, useRef, useState } from 'react';
import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import { pieceImg } from '../assets/pieces';
import type { MoveInput } from '../game/useChessGame';
import { play } from '../game/sound';

const FILES = 'abcdefgh';

interface Props {
  fen: string;
  orientation: Color;
  /** which colours the local player may move (empty = board locked) */
  movable: Color[];
  legalTargets: (from: string) => Move[];
  onMove: (m: MoveInput) => void;
  lastMove?: { from: string; to: string } | null;
  inCheck?: boolean;
  hint?: { from: string; to?: string } | null;
  /** a ✓ or ✗ badge on a square's corner, e.g. after a right or wrong puzzle move */
  mark?: { square: string; kind: 'ok' | 'bad' } | null;
  /** squares with a star to collect (the piece lessons) */
  stars?: string[];
}

interface Drag {
  from: string;
  x: number;
  y: number;
  active: boolean;
}

export function Board({ fen, orientation, movable, legalTargets, onMove, lastMove, inCheck, hint, mark, stars }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [promotion, setPromotion] = useState<{ from: string; to: string; color: Color } | null>(null);

  const position = useMemo(() => new Chess(fen, { skipValidation: true }), [fen]) /* a lesson board may have no kings */;
  const turn = position.turn();
  const canMove = movable.includes(turn);

  // drop selection whenever the position changes
  const [seenFen, setSeenFen] = useState(fen);
  if (seenFen !== fen) {
    setSeenFen(fen);
    setSelected(null);
    setPromotion(null);
  }

  const targets = useMemo(() => (selected ? legalTargets(selected) : []), [selected, legalTargets]);
  const targetSet = useMemo(() => new Map<string, Move>(targets.map((m) => [m.to, m])), [targets]);

  const kingSquare = useMemo(() => {
    if (!inCheck) return null;
    for (const row of position.board()) for (const p of row) if (p && p.type === 'k' && p.color === turn) return p.square;
    return null;
  }, [position, inCheck, turn]);

  const squareAt = (clientX: number, clientY: number): string | null => {
    const el = ref.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const fx = Math.floor(((clientX - r.left) / r.width) * 8);
    const fy = Math.floor(((clientY - r.top) / r.height) * 8);
    if (fx < 0 || fx > 7 || fy < 0 || fy > 7) return null;
    return orientation === 'w' ? `${FILES[fx]}${8 - fy}` : `${FILES[7 - fx]}${fy + 1}`;
  };

  const tryMove = (from: string, to: string) => {
    const m = legalTargets(from).find((x) => x.to === to);
    if (!m) return false;
    if (m.promotion) {
      setPromotion({ from, to, color: m.color });
    } else {
      onMove({ from, to });
      setSelected(null);
    }
    return true;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (promotion) return;
    const sq = squareAt(e.clientX, e.clientY);
    if (!sq) return;
    if (selected && targetSet.has(sq)) {
      tryMove(selected, sq);
      return;
    }
    const piece = position.get(sq as Square);
    if (piece && piece.color === turn && canMove) {
      setSelected(sq);
      play('select');
      setDrag({ from: sq, x: e.clientX, y: e.clientY, active: false });
      ref.current?.setPointerCapture(e.pointerId);
    } else {
      setSelected(null);
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const moved = Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4;
    setDrag({ ...drag, x: e.clientX, y: e.clientY, active: drag.active || moved });
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!drag) return;
    const sq = squareAt(e.clientX, e.clientY);
    if (drag.active && sq && sq !== drag.from) {
      if (!tryMove(drag.from, sq)) play('error');
    }
    setDrag(null);
  };

  const rect = ref.current?.getBoundingClientRect();
  const squares = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const sq = orientation === 'w' ? `${FILES[col]}${8 - row}` : `${FILES[7 - col]}${row + 1}`;
      const piece = position.get(sq as Square);
      const target = targetSet.get(sq);
      const classes = ['sq', (row + col) % 2 === 0 ? 'sq-light' : 'sq-dark'];
      if (lastMove && (lastMove.from === sq || lastMove.to === sq)) classes.push('sq-last');
      if (selected === sq) classes.push('sq-selected');
      if (kingSquare === sq) classes.push('sq-check');
      if (hint && (hint.from === sq || hint.to === sq)) classes.push('sq-hint');
      const dragging = drag?.active && drag.from === sq;
      squares.push(
        <div key={sq} className={classes.join(' ')} style={{ gridRow: row + 1, gridColumn: col + 1 }} data-square={sq}>
          {col === 0 && <span className="coord coord-rank">{sq[1]}</span>}
          {row === 7 && <span className="coord coord-file">{sq[0]}</span>}
          {piece && (
            <img
              className={`piece${dragging ? ' piece-ghost' : ''}`}
              src={pieceImg(piece.color, piece.type)}
              alt={`${piece.color === 'w' ? 'white' : 'black'} ${piece.type}`}
              draggable={false}
            />
          )}
          {stars?.includes(sq) && (
            <span className="sq-star" aria-label="star">
              ★
            </span>
          )}
          {target && <span className={target.captured ? 'dot dot-capture' : 'dot'} />}
          {mark?.square === sq && (
            <span key={`${mark.kind}${fen}`} className={`sq-mark sq-mark-${mark.kind}`} aria-label={mark.kind === 'ok' ? 'right move' : 'wrong move'}>
              {mark.kind === 'ok' ? '✓' : '✕'}
            </span>
          )}
        </div>,
      );
    }
  }

  const dragPiece = drag?.active ? position.get(drag.from as Square) : null;

  return (
    <div className="board-frame">
      <div className="board">
        <div
          ref={ref}
          className={`squares${canMove ? ' can-move' : ''}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => setDrag(null)}
        >
          {squares}
          {dragPiece && rect && (
            <img
              className="piece piece-drag"
              src={pieceImg(dragPiece.color, dragPiece.type)}
              alt=""
              style={{
                width: rect.width / 8,
                height: rect.height / 8,
                left: drag!.x - rect.left - rect.width / 16,
                top: drag!.y - rect.top - rect.height / 16,
              }}
            />
          )}
          {promotion && (
            <div className="promotion" onPointerDown={(e) => e.stopPropagation()}>
              {(['q', 'r', 'b', 'n'] as PieceSymbol[]).map((p) => (
                <button
                  key={p}
                  onClick={() => {
                    onMove({ from: promotion.from, to: promotion.to, promotion: p });
                    setPromotion(null);
                    setSelected(null);
                  }}
                >
                  <img src={pieceImg(promotion.color, p)} alt={p} />
                </button>
              ))}
              <button className="promotion-cancel" onClick={() => setPromotion(null)}>
                ✕
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
