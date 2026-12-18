import { useCallback, useEffect, useRef, useState } from 'react';
import { Chess, type Color } from 'chess.js';
import { Board } from '../components/Board';
import { Controls } from '../components/Controls';
import { Dialog } from '../components/Dialog';
import { LeftColumn } from '../components/LeftColumn';
import type { MascotMood } from '../components/Mascot';
import { MoveList, SideBanner, SideChip, XpToast } from '../components/GameBits';
import { PlayerHud } from '../components/PlayerHud';
import { PanelTabs, usePanelTab } from '../components/PuzzlePath';
import { useChessGame, type GameResult } from '../game/useChessGame';
import { useMoveSounds } from '../game/hooks';
import { play } from '../game/sound';
import { askEngine } from '../engine/client';
import { evaluate } from '../engine/engine';
import { loadRating } from '../game/rating';
import { duelsLeft, recordDuel, RATED_DUELS_PER_DAY, useProgress, type Gain } from '../game/progress';
import { GOAL, LEVELS, loadPath } from '../modes/levels';
import { getMyHouse } from '../modes/houses';
import { SIDE_NAME } from '../assets/pieces';

/**
 * Duel: the player doesn't move pieces. Their character bot plays, at a strength set by how
 * well they've trained it on puzzles (the puzzle rating = the bot's Power), and they watch.
 * For now the rival is a random bot of similar Power; later it will be another player's bot.
 */

/** How the engine plays at a given Power: search depth and noise (centipawns). */
function style(power: number) {
  if (power < 700) return { depth: 1, noise: 220 };
  if (power < 900) return { depth: 1, noise: 90 };
  if (power < 1100) return { depth: 2, noise: 140 };
  if (power < 1300) return { depth: 2, noise: 70 };
  if (power < 1500) return { depth: 2, noise: 25 };
  if (power < 1800) return { depth: 3, noise: 40 };
  return { depth: 3, noise: 0 };
}

const RIVAL_NAMES = ['Tamar', 'Davit', 'Medea', 'Amirani', 'Nino', 'Erekle', 'Ketevan', 'Giorgi'];
const MAX_PLIES = 160; // a watched game shouldn't run forever: after this the position is judged
const STEP_MS = 750;

/** Theme groups shown as the bot's skills, from the puzzle path's levels. */
const SKILLS: { name: string; noun: string; angles: string[] }[] = [
  { name: 'Checkmates', noun: 'checkmate', angles: ['mateIn1', 'mateIn2', 'mateIn3', 'backRankMate'] },
  { name: 'Tactics', noun: 'tactics', angles: ['fork', 'pin', 'skewer', 'discoveredAttack', 'deflection'] },
  { name: 'Material', noun: 'winning-material', angles: ['hangingPiece', 'sacrifice'] },
  { name: 'Endgames', noun: 'endgame', angles: ['endgame', 'mix'] },
];

function skillLevels() {
  const path = loadPath();
  return SKILLS.map((s) => {
    const idx = LEVELS.map((l, i) => (s.angles.includes(l.angle) ? i : -1)).filter((i) => i >= 0);
    const solved = idx.reduce((a, i) => a + path.solved[i], 0);
    const max = idx.length * GOAL;
    // the weakest unfinished level in this group is what to train next
    const train = idx.find((i) => path.solved[i] < GOAL && i <= path.unlocked);
    return { ...s, solved, max, train };
  });
}

interface Match {
  you: Color;
  yourPower: number;
  rival: { name: string; power: number };
  rated: boolean;
}

type Phase = 'ready' | 'playing' | 'over';

export function DuelScreen({ onTrain }: { onTrain: () => void }) {
  const game = useChessGame({ timeMs: null });
  const progress = useProgress();
  const house = getMyHouse();
  const [tab, setTab] = usePanelTab('duel', 'map');
  const [phase, setPhase] = useState<Phase>('ready');
  const [match, setMatch] = useState<Match | null>(null);
  const [fast, setFast] = useState(false);
  const [paused, setPaused] = useState(false);
  const [gain, setGain] = useState<Gain | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [banner, setBanner] = useState(0);
  const power = loadRating().rating;
  const left = duelsLeft(progress);
  const skills = skillLevels();
  const recorded = useRef(false);

  useMoveSounds(fast ? [] : game.moves);

  const findMatch = useCallback(() => {
    if (phase === 'playing') return;
    const you: Color = Math.random() < 0.5 ? 'w' : 'b';
    const rivalPower = Math.max(400, Math.round(power + (Math.random() * 300 - 150)));
    setMatch({
      you,
      yourPower: power,
      rival: { name: RIVAL_NAMES[Math.floor(Math.random() * RIVAL_NAMES.length)], power: rivalPower },
      rated: duelsLeft(progress) > 0,
    });
    game.reset();
    setGain(null);
    setFast(false);
    setPaused(false);
    setShowResult(false);
    recorded.current = false;
    setBanner((b) => b + 1);
    setPhase('playing');
  }, [phase, power, progress, game]);

  // ---- the two bots play ----------------------------------------------------
  const { move, liveFen, turn, result, moves, resign, agreeDraw } = game;
  useEffect(() => {
    if (phase !== 'playing' || !match || result || paused) return;
    if (moves.length >= MAX_PLIES) {
      // judge the position: a clear material edge wins, otherwise a draw
      const e = evaluate(new Chess(liveFen));
      const forMover = e;
      if (Math.abs(forMover) < 300) agreeDraw();
      else resign(forMover > 0 ? (turn === 'w' ? 'b' : 'w') : turn);
      return;
    }
    let cancelled = false;
    const p = turn === match.you ? match.yourPower : match.rival.power;
    const { depth, noise } = style(p);
    const started = performance.now();
    askEngine(liveFen, depth, noise).then((r) => {
      const wait = fast ? 0 : Math.max(0, (moves.length < 2 ? 1400 : STEP_MS) - (performance.now() - started));
      window.setTimeout(() => {
        if (cancelled) return;
        if (r.move) move(r.move);
      }, wait);
    });
    return () => {
      cancelled = true;
    };
  }, [phase, match, result, paused, moves.length, liveFen, turn, fast, move, resign, agreeDraw]);

  // ---- result ---------------------------------------------------------------
  useEffect(() => {
    if (!result || !match || recorded.current) return;
    recorded.current = true;
    setPhase('over');
    play('end');
    const outcome = result.winner == null ? 'draw' : result.winner === match.you ? 'win' : 'loss';
    if (match.rated) setGain(recordDuel(outcome));
    window.setTimeout(() => setShowResult(true), 900);
  }, [result, match]);

  // ---- mascot ---------------------------------------------------------------
  let says: string;
  let mood: MascotMood = 'happy';
  if (phase === 'ready')
    says =
      left > 0
        ? `Your bot is ready, Elo ${power}. Press Find match and watch it play!`
        : `No rated Duels left today. You can still watch practice matches, or train on puzzles.`;
  else if (phase === 'playing' && match) {
    says = paused ? 'Paused. Press Resume to keep watching.' : game.inCheck ? 'Check!' : `${turn === match.you ? 'Your bot' : match.rival.name} is thinking…`;
    mood = turn === match.you ? 'thinking' : 'serious';
  } else says = resultLine(result, match);

  const plates = match ?? { you: 'w' as Color, rival: { name: 'Rival bot', power: 0 }, yourPower: power, rated: true };
  const other: Color = plates.you === 'w' ? 'b' : 'w';
  const tipSkill = skills.filter((s) => s.train != null).sort((a, b) => a.solved / a.max - b.solved / b.max)[0];

  return (
    <>
      <aside className="path-col bot-col" aria-label="Your bot">
        <PanelTabs tab={tab} onTab={setTab} labels={{ map: 'Your bot', moves: 'Notation' }} />
        {tab === 'map' ? (
          <div className="bot-card">
            <div className="bot-portrait" style={house ? { ['--house' as string]: house.text } : undefined}>
              {house ? <img src={house.avatar} alt={house.figure} draggable={false} /> : <span className="bot-portrait-empty">?</span>}
            </div>
            <h2 className="bot-name">{house ? `${house.name}'s champion` : 'Your bot'}</h2>
            <div className="bot-power">
              <span>Elo</span>
              <b>{power}</b>
            </div>
            <p className="bot-hint">Solve puzzles to make your bot stronger.</p>
            <ul className="bot-skills">
              {skills.map((s) => (
                <li key={s.name}>
                  <span>{s.name}</span>
                  <div className="bot-skill-bar">
                    <i style={{ width: `${(100 * s.solved) / s.max}%` }} />
                  </div>
                </li>
              ))}
            </ul>
            <p className="bot-duels">
              Rated Duels today: <b>{left}</b> of {RATED_DUELS_PER_DAY} left
            </p>
            <button className="wood-btn" onClick={onTrain}>
              Train on puzzles
            </button>
          </div>
        ) : (
          <div className="moves-scroll">
            <MoveList moves={game.moves} view={game.view} />
          </div>
        )}
      </aside>

      <LeftColumn
        top={{
          color: other,
          name: match ? `${match.rival.name}'s bot` : 'Rival bot',
          body: <SideChip color={other} label={match ? `${SIDE_NAME[other]} · ${match.rival.power}` : SIDE_NAME[other]} />,
          toMove: phase === 'playing' && turn === other,
          ticking: false,
        }}
        bottom={{
          color: plates.you,
          name: `Your bot · ${SIDE_NAME[plates.you]}`,
          body: <PlayerHud showHearts={false} />,
          toMove: phase === 'playing' && turn === plates.you,
          you: true,
        }}
        mood={mood}
        says={says}
      />

      <main className="board-col">
        <Board
          fen={game.fen}
          orientation={plates.you}
          movable={[]}
          legalTargets={game.legalTargets}
          onMove={() => {}}
          lastMove={game.lastMove}
          inCheck={game.inCheck}
        />
        {match && banner > 0 && <SideBanner key={banner} color={match.you} text={`Your bot plays ${SIDE_NAME[match.you]}`} />}
        {gain && phase === 'over' && <XpToast gain={gain} />}
        {phase === 'playing' && (
          <div className="duel-btns">
            <button className="wood-btn" onClick={() => setPaused((v) => !v)} disabled={fast} aria-pressed={paused}>
              {paused ? '▶ Resume' : '❚❚ Pause'}
            </button>
            <button
              className="wood-btn"
              onClick={() => {
                setPaused(false);
                setFast(true);
              }}
              disabled={fast}
            >
              {fast ? 'Skipping…' : 'Skip to the end'}
            </button>
          </div>
        )}
      </main>

      <Controls
        onDraw={() => {}}
        onResign={() => {}}
        onPrev={() => game.setView(game.view - 1)}
        onNext={() => game.setView(game.view + 1)}
        onHint={() => {}}
        onNextAction={findMatch}
        nextLabel={phase === 'playing' ? 'Playing…' : left > 0 ? 'Find match' : 'Practice match'}
        canDraw={false}
        canResign={false}
        canPrev={game.view > 0}
        canNext={game.view < game.moves.length}
        canHint={false}
      />

      {showResult && match && result && (
        <Dialog
          title={result.winner == null ? 'Draw' : result.winner === match.you ? 'Your bot won!' : 'Your bot lost'}
          actions={[
            ...(result.winner !== match.you && tipSkill ? [{ label: 'Train on puzzles', primary: true, onClick: onTrain }] : []),
            { label: left > 0 ? 'Next match' : 'Practice match', primary: result.winner === match.you || !tipSkill, onClick: findMatch },
            { label: 'Review', onClick: () => setShowResult(false) },
          ]}
        >
          <p>{resultLine(result, match)}</p>
          {gain ? <p className="duel-xp">+{gain.xp} XP for you and your house</p> : <p className="duel-xp">Practice match: no XP.</p>}
          {result.winner !== match.you && tipSkill && (
            <p className="duel-tip">
              Tip: your bot's weakest skill is <b>{tipSkill.name}</b>. Solve {tipSkill.noun} puzzles to make it stronger.
            </p>
          )}
        </Dialog>
      )}
    </>
  );
}

function resultLine(r: GameResult | null, m: Match | null) {
  if (!r || !m) return '';
  const how: Record<GameResult['reason'], string> = {
    checkmate: 'by checkmate',
    stalemate: 'by stalemate',
    repetition: 'by repetition',
    insufficient: 'with too few pieces left',
    'fifty-move': 'by the 50-move rule',
    agreement: 'on points (the game ran long and was even)',
    resignation: 'on points (the game ran long)',
    timeout: 'on time',
  };
  if (r.winner == null) return `Draw ${how[r.reason]}.`;
  return r.winner === m.you ? `Your bot beat ${m.rival.name} ${how[r.reason]}!` : `${m.rival.name} won ${how[r.reason]}.`;
}
