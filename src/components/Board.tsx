import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import { pieceImg } from '../assets/pieces';
import type { MoveInput } from '../game/useChessGame';
import { isPromotion, premoveTargets } from '../game/premove';
import { play } from '../game/sound';
import { BoardDrawings, brushFor, snapTarget, toggleShape, type Shape } from './BoardDrawings';

const FILES = 'abcdefgh';

interface Props {
  fen: string;
  orientation: Color;
  /** which colours the local player may move (empty = board locked) */
  movable: Color[];
  /** the colour the player may pre-move while they can't move yet; the move is played as soon as they can */
  premovable?: Color | null;
  legalTargets: (from: string) => Move[];
  onMove: (m: MoveInput, premoved?: boolean) => void;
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

interface Selection {
  sq: string;
  /** picked up before it was the player's turn */
  early: boolean;
}

export function Board({ fen, orientation, movable, premovable = null, legalTargets, onMove, lastMove, inCheck, hint, mark, stars }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [promotion, setPromotion] = useState<{ from: string; to: string; color: Color } | null>(null);

  const position = useMemo(() => new Chess(fen, { skipValidation: true }), [fen]) /* a lesson board may have no kings */;
  const turn = position.turn();
  const canMove = movable.includes(turn);
  const early = canMove ? null : premovable;
  const [premove, setPremove] = useState<{ from: string; to: string } | null>(null);
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [drawing, setDrawing] = useState<Shape | null>(null);

  // drop the selection whenever the position changes, unless the player picked the piece up early
  // (waiting for the opponent) and it is still there
  const [seenFen, setSeenFen] = useState(fen);
  if (seenFen !== fen) {
    setSeenFen(fen);
    setPromotion(null);
    const kept = selection?.early && position.get(selection.sq as Square)?.color === (canMove ? turn : early);
    if (!kept) {
      setSelection(null);
      setDrag(null);
    }
  }
  const selected = selection?.sq ?? null;

  /** square -> is it a capture */
  const targetSet = useMemo(() => {
    if (!selected) return new Map<string, boolean>();
    if (early) return new Map(premoveTargets(position, selected).map((to) => [to, !!position.get(to as Square)]));
    return new Map(legalTargets(selected).map((m) => [m.to, !!m.captured]));
  }, [selected, early, position, legalTargets]);

  // play the pre-move once it's the player's turn; an illegal one is just dropped, like on lichess
  useEffect(() => {
    if (!premove || early) return;
    setPremove(null);
    if (!canMove) return;
    const m = legalTargets(premove.from).find((x) => x.to === premove.to && x.color === turn);
    if (m) onMove({ ...premove, ...(isPromotion(position, premove.from, premove.to) && { promotion: 'q' }) }, true);
  }, [premove, early, canMove, turn, position, legalTargets, onMove]);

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

  /** the arrow or circle being drawn, with its end under the cursor */
  const drawTo = (s: Shape, e: React.PointerEvent): Shape => {
    const r = ref.current!.getBoundingClientRect();
    if (squareAt(e.clientX, e.clientY) === s.from) return { from: s.from, brush: s.brush };
    const to = snapTarget(s.from, ((e.clientX - r.left) / r.width) * 8, ((e.clientY - r.top) / r.height) * 8, orientation);
    return { from: s.from, brush: s.brush, ...(to !== s.from && { to }) };
  };

  const tryMove = (from: string, to: string) => {
    if (early) {
      if (!premoveTargets(position, from).includes(to)) return false;
      setPremove({ from, to });
      setSelection(null);
      play('select');
      return true;
    }
    const m = legalTargets(from).find((x) => x.to === to);
    if (!m) return false;
    if (m.promotion) {
      setPromotion({ from, to, color: m.color });
    } else {
      onMove({ from, to });
      setSelection(null);
    }
    return true;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (promotion) return;
    const sq = squareAt(e.clientX, e.clientY);
    if (!sq) return;
    setPremove(null);
    if (e.button === 2 || (e.button === 0 && (e.shiftKey || e.ctrlKey))) {
      setSelection(null);
      setDrawing({ from: sq, brush: brushFor(e) });
      ref.current?.setPointerCapture(e.pointerId);
      return;
    }
    if (e.button !== 0) return;
    if (shapes.length) setShapes([]);
    if (selected && targetSet.has(sq)) {
      tryMove(selected, sq);
      return;
    }
    const piece = position.get(sq as Square);
    if (piece && piece.color === (canMove ? turn : early)) {
      setSelection({ sq, early: !canMove });
      play('select');
      setDrag({ from: sq, x: e.clientX, y: e.clientY, active: false });
      ref.current?.setPointerCapture(e.pointerId);
    } else {
      setSelection(null);
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (drawing) return setDrawing(drawTo(drawing, e));
    if (!drag) return;
    const moved = Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4;
    setDrag({ ...drag, x: e.clientX, y: e.clientY, active: drag.active || moved });
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (drawing) {
      setShapes(toggleShape(shapes, drawTo(drawing, e)));
      setDrawing(null);
      return;
    }
    if (!drag) return;
    const sq = squareAt(e.clientX, e.clientY);
    if (drag.active && sq && sq !== drag.from) {
      if (!tryMove(drag.from, sq) && canMove) play('error');
    }
    setDrag(null);
  };

  const rect = ref.current?.getBoundingClientRect();
  const squares = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const sq = orientation === 'w' ? `${FILES[col]}${8 - row}` : `${FILES[7 - col]}${row + 1}`;
      const piece = position.get(sq as Square);
      const capture = targetSet.get(sq);
      const classes = ['sq', (row + col) % 2 === 0 ? 'sq-light' : 'sq-dark'];
      if (lastMove && (lastMove.from === sq || lastMove.to === sq)) classes.push('sq-last');
      if (selected === sq) classes.push('sq-selected');
      if (premove && (premove.from === sq || premove.to === sq)) classes.push('sq-premove');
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
          {capture !== undefined && <span className={capture ? 'dot dot-capture' : 'dot'} />}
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
          className={`squares${canMove || early ? ' can-move' : ''}${early ? ' premoving' : ''}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            setDrag(null);
            setDrawing(null);
          }}
          onContextMenu={(e) => {
            // the right button draws; pressed while dragging a piece, it puts the piece back
            e.preventDefault();
            if (drag) {
              setDrag(null);
              setSelection(null);
            }
          }}
        >
          {squares}
          <BoardDrawings shapes={drawing ? [...shapes.filter((s) => s.from !== drawing.from || s.to !== drawing.to), drawing] : shapes} orientation={orientation} />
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
                    setSelection(null);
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
