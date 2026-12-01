import { useCallback, useEffect, useRef, useState } from 'react';
import { Chess, type Color } from 'chess.js';
import { Board } from '../components/Board';
import { Clock } from '../components/Clock';
import { Controls } from '../components/Controls';
import { Dialog } from '../components/Dialog';
import { Mascot, type MascotMood } from '../components/Mascot';
import { SoundToggle } from '../components/SoundToggle';
import { useChessGame, type GameResult, type MoveInput } from '../game/useChessGame';
import { play } from '../game/sound';
import { askEngine } from '../engine/client';
import { evaluate } from '../engine/engine';
import { PUZZLES } from '../modes/puzzles';
import { SIDE_NAME } from '../assets/pieces';

export type PlayMode = 'duel' | 'bot' | 'puzzles';

const FIVE_MINUTES = 5 * 60 * 1000;
const HUMAN: Color = 'w'; // in bot mode the player is Blue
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
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const puzzle = PUZZLES[puzzleIdx % PUZZLES.length];
  const game = useChessGame({
    fen: mode === 'puzzles' ? puzzle.fen : undefined,
    timeMs: mode === 'puzzles' ? null : FIVE_MINUTES,
  });

  const [dialog, setDialog] = useState<DialogKind>(null);
  const [overDismissed, setOverDismissed] = useState(false);
  const [hint, setHint] = useState<{ from: string; to?: string } | null>(null);
  const [thinking, setThinking] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [puzzleState, setPuzzleState] = useState<'solving' | 'solved' | 'wrong'>('solving');
  const noteTimer = useRef<number | undefined>(undefined);
  const busy = useRef(false); // blocks input during scripted puzzle replies / undo

  const say = useCallback((text: string, ms = 2500) => {
    setNote(text);
    window.clearTimeout(noteTimer.current);
    noteTimer.current = window.setTimeout(() => setNote(null), ms);
  }, []);

  // ---- sounds for every move & game end -----------------------------------
  const lastCount = useRef(0);
  useEffect(() => {
    const n = game.moves.length;
    if (n > lastCount.current) {
      const m = game.moves[n - 1];
      play(m.san.includes('+') || m.san.includes('#') ? 'check' : m.captured ? 'capture' : 'move');
    }
    lastCount.current = n;
  }, [game.moves]);
  useEffect(() => {
    if (game.result) {
      play('end');
      setOverDismissed(false);
    }
  }, [game.result]);

  // clear hints when the position changes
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

  // ---- puzzles ----------------------------------------------------------------
  const loadPuzzle = useCallback(
    (idx: number) => {
      const p = PUZZLES[idx % PUZZLES.length];
      setPuzzleIdx(idx);
      setPuzzleState('solving');
      game.reset(p.fen);
    },
    [game],
  );

  const handlePuzzleMove = (input: MoveInput) => {
    const step = game.moves.length;
    const expected = puzzle.solution[step];
    const uci = input.from + input.to + (input.promotion ?? '');
    const m = game.move(input);
    if (!m) return;
    const mates = m.san.includes('#');
    if (uci === expected || mates) {
      if (mates || step + 1 >= puzzle.solution.length) {
        setPuzzleState('solved');
        return;
      }
      const reply = puzzle.solution[step + 1];
      busy.current = true;
      window.setTimeout(() => {
        game.move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] });
        busy.current = false;
      }, 450);
    } else {
      setPuzzleState('wrong');
      busy.current = true;
      window.setTimeout(() => {
        game.undoLast();
        setPuzzleState('solving');
        busy.current = false;
      }, 900);
    }
  };

  // ---- input ----------------------------------------------------------------
  const handleMove = (input: MoveInput) => {
    if (busy.current) return;
    if (mode === 'puzzles') return handlePuzzleMove(input);
    if (!game.move(input)) play('error');
  };

  const puzzleSide = new Chess(puzzle.fen).turn();
  const movable: Color[] = !game.isLive || game.result
    ? []
    : mode === 'duel'
      ? ['w', 'b']
      : mode === 'bot'
        ? thinking ? [] : [HUMAN]
        : puzzleState === 'solving' ? [puzzleSide] : [];

  const orientation: Color = mode === 'puzzles' ? puzzleSide : 'w';
  const inProgress = game.moves.length > 0 && !game.result;

  // ---- controls -------------------------------------------------------------
  const onDraw = () => {
    if (mode === 'bot') {
      const pos = new Chess(game.liveFen);
      const e = evaluate(pos);
      const botScore = pos.turn() === BOT ? e : -e;
      if (botScore < -150) {
        game.agreeDraw();
      } else {
        say('The bot declines your draw offer.');
      }
      return;
    }
    setDialog('draw');
  };

  const onHint = async () => {
    if (mode === 'puzzles') {
      const exp = puzzle.solution[game.moves.length];
      if (exp) setHint({ from: exp.slice(0, 2) });
      return;
    }
    say('Let me look…', 1500);
    const r = await askEngine(game.liveFen, BOT_DEPTH);
    if (r.move) setHint({ from: r.move.from, to: r.move.to });
  };

  const onNextAction = () => {
    if (mode === 'puzzles') return loadPuzzle(puzzleIdx + 1);
    if (inProgress) setDialog('new-game');
    else game.reset();
  };

  // keyboard: ← → step through history
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') game.setView(game.view - 1);
      if (e.key === 'ArrowRight') game.setView(game.view + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game]);

  // ---- mascot ---------------------------------------------------------------
  let says = '';
  let mood: MascotMood = 'happy';
  if (note) says = note;
  else if (game.result && mode !== 'puzzles') {
    says = `${resultTitle(game.result)} ${game.result.winner ? '' : resultDetail(game.result)}`.trim();
    mood = 'serious';
  } else if (!game.isLive) says = `Reviewing move ${game.view} of ${game.moves.length}`;
  else if (thinking) {
    says = 'Hmm… let me think.';
    mood = 'thinking';
  } else if (mode === 'puzzles') {
    says =
      puzzleState === 'solved'
        ? 'Brilliant! Puzzle solved.'
        : puzzleState === 'wrong'
          ? 'Not quite. Try again!'
          : `${puzzle.title}: find the best move for ${SIDE_NAME[puzzleSide]}!`;
    mood = puzzleState === 'wrong' ? 'serious' : 'happy';
  } else if (game.inCheck) {
    says = `Check! ${SIDE_NAME[game.turn]} must respond.`;
    mood = 'serious';
  } else if (game.moves.length === 0) says = mode === 'bot' ? 'You play Blue. Your move!' : 'Blue moves first. Good luck!';
  else says = mode === 'bot' ? 'Your move!' : `${SIDE_NAME[game.turn]} to move.`;
  if (note && thinking) mood = 'thinking';

  const topSide: Color = orientation === 'w' ? 'b' : 'w';
  const bottomSide: Color = orientation;
  const clockMs = (c: Color) => (game.timed ? game.remaining[c] : null);

  return (
    <>
      <section className="left-col">
        <div className="left-top">
          <SoundToggle />
          <Clock ms={clockMs(topSide)} active={game.clockRunning && game.turn === topSide} label={SIDE_NAME[topSide]} />
        </div>
        <Mascot mood={mood} says={says} />
        <div className="left-bottom">
          <Clock
            ms={clockMs(bottomSide)}
            active={game.clockRunning && game.turn === bottomSide}
            label={SIDE_NAME[bottomSide]}
          />
        </div>
      </section>

      <main className="board-col">
        <Board
          fen={game.fen}
          orientation={orientation}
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
        onNextAction={onNextAction}
        nextLabel={mode === 'puzzles' ? 'Next Puzzle' : 'New Game'}
        canDraw={mode !== 'puzzles' && inProgress && !thinking}
        canResign={mode !== 'puzzles' && inProgress}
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
      {game.result && mode !== 'puzzles' && !overDismissed && !dialog && (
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
