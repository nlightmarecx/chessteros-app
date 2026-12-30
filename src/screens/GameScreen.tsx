import { useEffect, useState } from 'react';
import { Chess, type Color } from 'chess.js';
import { Board } from '../components/Board';
import { Controls } from '../components/Controls';
import { Dialog } from '../components/Dialog';
import { LeftColumn } from '../components/LeftColumn';
import { useChessGame, type GameResult, type MoveInput } from '../game/useChessGame';
import { useMoveSounds, useNote } from '../game/hooks';
import { play } from '../game/sound';
import { askEngine } from '../engine/client';
import { evaluate } from '../engine/engine';
import { SIDE_NAME as SIDES } from '../assets/pieces';

/** 'bot' isn't in the menu right now, but stays available (e.g. for a "play vs computer" Duel option). */
export type PlayMode = 'duel' | 'bot';

const SIDE_NAME = { w: SIDES.w.en, b: SIDES.b.en };
const FIVE_MINUTES = 5 * 60 * 1000;
const HUMAN: Color = 'w'; // in bot mode the player is White
const BOT: Color = 'b';
const BOT_DEPTH = 2;

const REASON_TEXT: Record<GameResult['reason'], string> = {
  checkmate: 'by checkmate',
  stalemate: 'Stalemate',
  repetition: 'Threefold repetition',
  insufficient: 'Insufficient material',
  'fifty-move': '50-move rule',
  agreement: 'Draw agreed',
  resignation: 'by resignation',
  timeout: 'on time',
};

function resultTitle(r: GameResult) {
  return r.winner ? `${SIDE_NAME[r.winner]} wins!` : 'Draw';
}
function resultDetail(r: GameResult) {
  if (r.winner) return `${SIDE_NAME[r.winner]} won ${REASON_TEXT[r.reason]}.`;
  return r.reason === 'timeout' ? 'Time ran out, but there was not enough material to mate.' : `${REASON_TEXT[r.reason]}.`;
}

type DialogKind = 'draw' | 'resign' | 'new-game' | null;

export function GameScreen({ mode }: { mode: PlayMode }) {
  const game = useChessGame({ timeMs: FIVE_MINUTES });
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [overDismissed, setOverDismissed] = useState(false);
  const [hint, setHint] = useState<{ from: string; to?: string } | null>(null);
  const [thinking, setThinking] = useState(false);
  const { note, say } = useNote();

  useMoveSounds(game.moves);
  useEffect(() => {
    if (game.result) {
      play('end');
      setOverDismissed(false);
    }
  }, [game.result]);
  useEffect(() => setHint(null), [game.liveFen]);

  // ---- bot ------------------------------------------------------------------
  const { move: gameMove, liveFen, turn, result } = game;
  useEffect(() => {
    if (mode !== 'bot' || result || turn !== BOT) return;
    let cancelled = false;
    setThinking(true);
    const started = performance.now();
    askEngine(liveFen, BOT_DEPTH, 40).then((r) => {
      const wait = Math.max(0, 600 - (performance.now() - started));
      window.setTimeout(() => {
        if (cancelled) return;
        setThinking(false);
        if (r.move) gameMove(r.move);
      }, wait);
    });
    return () => {
      cancelled = true;
      setThinking(false);
    };
  }, [mode, liveFen, turn, result, gameMove]);

  const handleMove = (input: MoveInput) => {
    if (!game.move(input)) play('error');
  };

  const movable: Color[] =
    !game.isLive || game.result ? [] : mode === 'duel' ? ['w', 'b'] : thinking ? [] : [HUMAN];
  const inProgress = game.moves.length > 0 && !game.result;

  // ---- controls -------------------------------------------------------------
  const onDraw = () => {
    if (mode === 'bot') {
      const pos = new Chess(game.liveFen);
      const e = evaluate(pos);
      const botScore = pos.turn() === BOT ? e : -e;
      if (botScore < -150) game.agreeDraw();
      else say('The bot declines your draw offer.');
      return;
    }
    setDialog('draw');
  };

  const onHint = async () => {
    say('Let me look…', 1500);
    const r = await askEngine(game.liveFen, BOT_DEPTH);
    if (r.move) setHint({ from: r.move.from, to: r.move.to });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') game.setView(game.view - 1);
      if (e.key === 'ArrowRight') game.setView(game.view + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game]);

  // ---- mascot ---------------------------------------------------------------
  let says: string;
  let mood: string = 'happy';
  if (note) says = note;
  else if (game.result) {
    says = game.result.winner ? resultTitle(game.result) : resultDetail(game.result);
    mood = 'serious';
  } else if (!game.isLive) says = `Reviewing move ${game.view} of ${game.moves.length}`;
  else if (thinking) {
    says = 'Hmm… let me think.';
    mood = 'thinking';
  } else if (game.inCheck) {
    says = `Check! ${SIDE_NAME[game.turn]} must respond.`;
    mood = 'serious';
  } else if (game.moves.length === 0) says = mode === 'bot' ? 'You play White. Your move!' : 'White moves first. Good luck!';
  else says = mode === 'bot' ? 'Your move!' : `${SIDE_NAME[game.turn]} to move.`;

  const plate = (c: Color) => ({
    color: c,
    name: mode === 'bot' ? (c === HUMAN ? 'You' : 'Bot') : SIDE_NAME[c],
    ms: game.remaining[c],
    toMove: !game.result && game.turn === c,
    ticking: game.clockRunning,
  });

  return (
    <>
      <div className="spacer" />
      <LeftColumn top={plate('b')} bottom={plate('w')} mood={mood} says={says} />

      <main className="board-col">
        <Board
          fen={game.fen}
          orientation="w"
          movable={movable}
          legalTargets={game.legalTargets}
          onMove={handleMove}
          lastMove={game.lastMove}
          inCheck={game.inCheck}
          hint={hint}
        />
      </main>

      <Controls
        onDraw={onDraw}
        onResign={() => setDialog('resign')}
        onPrev={() => game.setView(game.view - 1)}
        onNext={() => game.setView(game.view + 1)}
        onHint={onHint}
        onNextAction={() => (inProgress ? setDialog('new-game') : game.reset())}
        nextLabel="New Game"
        canDraw={inProgress && !thinking}
        canResign={inProgress}
        canPrev={game.view > 0}
        canNext={game.view < game.moves.length}
        canHint={!game.result && game.isLive && !thinking && movable.length > 0}
      />

      {dialog === 'draw' && (
        <Dialog
          title="Draw offered"
          actions={[
            { label: 'Accept', primary: true, onClick: () => (game.agreeDraw(), setDialog(null)) },
            { label: 'Decline', onClick: () => (setDialog(null), say('Draw declined. Play on!')) },
          ]}
        >
          {SIDE_NAME[game.turn]} offers a draw. {SIDE_NAME[game.turn === 'w' ? 'b' : 'w']}, do you accept?
        </Dialog>
      )}
      {dialog === 'resign' && (
        <Dialog
          title="Resign?"
          actions={[
            {
              label: 'Resign',
              primary: true,
              onClick: () => (game.resign(mode === 'bot' ? HUMAN : game.turn), setDialog(null)),
            },
            { label: 'Keep playing', onClick: () => setDialog(null) },
          ]}
        >
          {mode === 'bot' ? 'Give the game to the bot?' : `${SIDE_NAME[game.turn]} will lose this game.`}
        </Dialog>
      )}
      {dialog === 'new-game' && (
        <Dialog
          title="Start a new game?"
          actions={[
            { label: 'New game', primary: true, onClick: () => (game.reset(), setDialog(null)) },
            { label: 'Cancel', onClick: () => setDialog(null) },
          ]}
        >
          The current game will be abandoned.
        </Dialog>
      )}
      {game.result && !overDismissed && !dialog && (
        <Dialog
          title={resultTitle(game.result)}
          actions={[
            { label: 'New game', primary: true, onClick: () => game.reset() },
            { label: 'Review', onClick: () => setOverDismissed(true) },
          ]}
        >
          {resultDetail(game.result)}
        </Dialog>
      )}
    </>
  );
}
