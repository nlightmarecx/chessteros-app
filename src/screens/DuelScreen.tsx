import { useCallback, useEffect, useRef, useState } from 'react';
import { Chess, type Color } from 'chess.js';
import { Board } from '../components/Board';
import { Controls } from '../components/Controls';
import { Dialog } from '../components/Dialog';
import { LeftColumn } from '../components/LeftColumn';
import { MoveList, SideBanner, SideChip, XpToast } from '../components/GameBits';
import { PlayerHud } from '../components/PlayerHud';
import { PanelTabs, usePanelTab, type PanelTab } from '../components/PuzzlePath';
import { HeroFigure } from '../hero/HeroFigure';
import { useHero } from '../hero/hero';
import { useChessGame, type GameResult, type MoveInput } from '../game/useChessGame';
import { useMoveSounds } from '../game/hooks';
import { play } from '../game/sound';
import { askEngine } from '../engine/client';
import { evaluate } from '../engine/engine';
import { loadRating } from '../game/rating';
import { duelsLeft, recordChallenge, recordDuel, RATED_DUELS_PER_DAY, useProgress, type Gain } from '../game/progress';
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

const DUEL_TABS: [PanelTab, string][] = [
  ['map', 'Your Hero'],
  ['moves', 'Notation'],
];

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

const PREMOVE_KEY = 'chessteros.duel.premoveSec';
const MAX_PREMOVE_SEC = 10;
const COMMANDS_PER_GAME = 3;
/** Hero plies at which the game stops for a "find the best move" challenge. A game that ends
 *  before the last window (a short game) only gets the first two. */
const CHALLENGE_WINDOWS: [number, number][] = [
  [12, 20],
  [30, 44],
  [56, 76],
];
const rand = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
type EngineMove = { from: string; to: string; promotion?: string };

function loadPremoveSec() {
  try {
    const n = Number(localStorage.getItem(PREMOVE_KEY));
    return localStorage.getItem(PREMOVE_KEY) == null || Number.isNaN(n) ? 3 : Math.max(0, Math.min(MAX_PREMOVE_SEC, n));
  } catch {
    return 3;
  }
}

/** The Hero's chosen move, shown for a few seconds so the player can command a different one. */
interface Plan {
  fen: string;
  move: EngineMove;
  san: string;
  endsAt: number;
  /** ms left, kept while paused */
  remaining: number;
}

interface Challenge {
  fen: string;
  best: EngineMove;
  bestSan: string;
  bestScore: number;
  answered: boolean;
}

export function DuelScreen({ onTrain }: { onTrain: () => void }) {
  const game = useChessGame({ timeMs: null });
  const progress = useProgress();
  const { hero } = useHero();
  const house = getMyHouse();
  const [tab, setTab] = usePanelTab('duel', 'map');
  const [phase, setPhase] = useState<Phase>('ready');
  const [match, setMatch] = useState<Match | null>(null);
  const [matchNo, setMatchNo] = useState(0); // a new match starts with a clean board
  const [fast, setFast] = useState(false);
  const [paused, setPaused] = useState(false);
  const [gain, setGain] = useState<Gain | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [banner, setBanner] = useState(0);
  const [premoveSec, setPremoveSec] = useState(loadPremoveSec);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [commands, setCommands] = useState(COMMANDS_PER_GAME);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [challengeTargets, setChallengeTargets] = useState<number[]>([]);
  const [challengeScore, setChallengeScore] = useState({ asked: 0, right: 0, xp: 0 });
  const [mark, setMark] = useState<{ square: string; kind: 'ok' | 'bad' } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const power = loadRating().rating;
  const left = duelsLeft(progress);
  const skills = skillLevels();
  const recorded = useRef(false);

  useMoveSounds(fast ? [] : game.moves);

  const changePremove = (d: number) => {
    const v = Math.max(0, Math.min(MAX_PREMOVE_SEC, premoveSec + d));
    setPremoveSec(v);
    try {
      localStorage.setItem(PREMOVE_KEY, String(v));
    } catch {
      /* ignore */
    }
  };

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
    setMatchNo((n) => n + 1);
    game.reset();
    setGain(null);
    setFast(false);
    setPaused(false);
    setPlan(null);
    setChallenge(null);
    setMark(null);
    setNote(null);
    setCommands(COMMANDS_PER_GAME);
    setChallengeTargets(CHALLENGE_WINDOWS.map(([a, b]) => rand(a, b)));
    setChallengeScore({ asked: 0, right: 0, xp: 0 });
    setShowResult(false);
    recorded.current = false;
    setBanner((b) => b + 1);
    setPhase('playing');
  }, [phase, power, progress, game]);

  // ---- the two Heroes play ----------------------------------------------------
  const { move, liveFen, turn, result, moves, resign, agreeDraw, undoLast } = game;
  const heroTurn = !!match && turn === match.you;
  const waiting = !!plan || !!challenge;
  useEffect(() => {
    if (phase !== 'playing' || !match || result || paused || waiting) return;
    if (moves.length >= MAX_PLIES) {
      // judge the position: a clear material edge wins, otherwise a draw
      const e = evaluate(new Chess(liveFen));
      if (Math.abs(e) < 300) agreeDraw();
      else resign(e > 0 ? (turn === 'w' ? 'b' : 'w') : turn);
      return;
    }
    let cancelled = false;
    const started = performance.now();
    // a challenge stop: the player finds the move instead of the Hero
    if (heroTurn && !fast && challengeTargets.length > 0 && moves.length >= challengeTargets[0]) {
      askEngine(liveFen, 3, 0).then((r) => {
        if (cancelled || !r.move) return;
        const bestSan = new Chess(liveFen).move(r.move).san;
        setChallengeTargets((t) => t.slice(1));
        setChallengeScore((c) => ({ ...c, asked: c.asked + 1 }));
        setChallenge({ fen: liveFen, best: r.move, bestSan, bestScore: r.score, answered: false });
        setBanner((b) => b + 1);
      });
      return () => {
        cancelled = true;
      };
    }
    const p = heroTurn ? match.yourPower : match.rival.power;
    const { depth, noise } = style(p);
    askEngine(liveFen, depth, noise).then((r) => {
      if (cancelled || !r.move) return;
      const mv = r.move;
      if (heroTurn && !fast && premoveSec > 0) {
        // pre-move: show the plan and give the player time to command another move
        const san = new Chess(liveFen).move(mv).san;
        const ms = premoveSec * 1000;
        setPlan({ fen: liveFen, move: mv, san, endsAt: Date.now() + ms, remaining: ms });
        return;
      }
      const wait = fast ? 0 : Math.max(0, (moves.length < 2 ? 1400 : STEP_MS) - (performance.now() - started));
      window.setTimeout(() => {
        if (!cancelled) move(mv);
      }, wait);
    });
    return () => {
      cancelled = true;
    };
  }, [phase, match, result, paused, waiting, heroTurn, challengeTargets, premoveSec, moves.length, liveFen, turn, fast, move, resign, agreeDraw]);

  // the planned move plays when its countdown runs out (frozen while paused)
  useEffect(() => {
    if (!plan || paused) return;
    const tick = window.setInterval(() => setNow(Date.now()), 100);
    const id = window.setTimeout(() => {
      setPlan(null);
      if (liveFen === plan.fen) move(plan.move);
    }, Math.max(0, plan.endsAt - Date.now()));
    return () => {
      clearTimeout(id);
      clearInterval(tick);
    };
  }, [plan, paused, liveFen, move]);

  const togglePause = () => {
    if (!paused && plan) setPlan({ ...plan, remaining: Math.max(0, plan.endsAt - Date.now()) });
    if (paused && plan) setPlan({ ...plan, endsAt: Date.now() + plan.remaining });
    setPaused(!paused);
  };

  const flash = (text: string, ms = 2600) => {
    setNote(text);
    window.setTimeout(() => setNote((n) => (n === text ? null : n)), ms);
  };

  /** The player moves a piece: a command during a pre-move, or the answer to a challenge. */
  const onPlayerMove = (input: MoveInput, premoved = false) => {
    if (!match || paused) return;
    if (premoved && challenge) return; // a challenge needs a fresh look, so a pre-move never answers it
    if (challenge && !challenge.answered) {
      const ch = challenge;
      const after = new Chess(ch.fen);
      let played;
      try {
        played = after.move(input);
      } catch {
        played = null;
      }
      if (!played) return play('error');
      setChallenge({ ...ch, answered: true });
      move(input);
      const same = played.from === ch.best.from && played.to === ch.best.to;
      const judge = same ? Promise.resolve(ch.bestScore) : askEngine(after.fen(), 2, 0).then((r) => -r.score);
      judge.then((score) => {
        const ok = same || score >= ch.bestScore - 60;
        setMark({ square: played.to, kind: ok ? 'ok' : 'bad' });
        if (ok) {
          const xp = match.rated ? recordChallenge().xp : 0;
          setChallengeScore((c) => ({ ...c, right: c.right + 1, xp: c.xp + xp }));
          flash(xp ? `Great move! +${xp} XP` : 'Great move!');
          window.setTimeout(() => {
            setMark(null);
            setChallenge(null);
          }, 1200);
        } else {
          flash(`Not quite. The best move was ${ch.bestSan}.`, 3200);
          window.setTimeout(() => {
            undoLast();
            move(ch.best);
            setMark({ square: ch.best.to, kind: 'ok' });
          }, 1100);
          window.setTimeout(() => {
            setMark(null);
            setChallenge(null);
          }, 2400);
        }
      });
      return;
    }
    if (plan && commands > 0) {
      const m = move(input);
      if (!m) return play('error');
      setPlan(null);
      setCommands((c) => c - 1);
      flash(`Command! Your Hero plays ${m.san}.`);
    }
  };

  // ---- result ---------------------------------------------------------------
  useEffect(() => {
    if (!result || !match || recorded.current) return;
    recorded.current = true;
    setPhase('over');
    setPlan(null);
    play('end');
    const outcome = result.winner == null ? 'draw' : result.winner === match.you ? 'win' : 'loss';
    if (match.rated) setGain(recordDuel(outcome));
    window.setTimeout(() => setShowResult(true), 900);
  }, [result, match]);

  // ---- what the hero says ---------------------------------------------------------------
  const planLeft = plan ? Math.max(0, (paused ? plan.remaining : plan.endsAt - now) / 1000) : 0;
  let says: string;
  if (phase === 'ready')
    says =
      left > 0
        ? `Your Hero is ready, Elo ${power}. Press Find match and watch it play!`
        : `No rated Duels left today. You can still watch practice matches, or train on puzzles.`;
  else if (phase === 'playing' && match) {
    if (note) says = note;
    else if (paused) says = 'Paused. Press Resume to keep watching.';
    else if (challenge) says = `Stop! Find the best move for ${SIDE_NAME[match.you]}.`;
    else if (plan)
      says =
        commands > 0
          ? `Your Hero wants ${plan.san}. Move a piece to command a different move (${commands} left).`
          : `Your Hero plays ${plan.san}. No commands left this game.`;
    else if (game.inCheck) says = 'Check!';
    else says = `${heroTurn ? 'Your Hero' : `${match.rival.name}'s Hero`} is thinking…`;
  } else says = resultLine(result, match);

  const plates = match ?? { you: 'w' as Color, rival: { name: 'Rival', power: 0 }, yourPower: power, rated: true };
  const other: Color = plates.you === 'w' ? 'b' : 'w';
  const tipSkill = skills.filter((s) => s.train != null).sort((a, b) => a.solved / a.max - b.solved / b.max)[0];
  const playerCanMove = phase === 'playing' && !paused && ((challenge && !challenge.answered) || (plan && commands > 0));
  // while the rival thinks (also when paused) the player can already queue their next command
  const canPremove = phase === 'playing' && !fast && game.isLive && !plan && !challenge && commands > 0 && premoveSec > 0;

  return (
    <>
      <aside className="path-col bot-col" aria-label="Your Hero">
        <PanelTabs tab={tab} onTab={setTab} tabs={DUEL_TABS} />
        {tab === 'map' ? (
          <div className="bot-card">
            <div className="bot-portrait" style={house ? { ['--house' as string]: house.text } : undefined}>
              <HeroFigure hero={hero} bust />
            </div>
            <h2 className="bot-name">{house ? `${house.name}'s champion` : 'Your Hero'}</h2>
            <div className="bot-power">
              <span>Elo</span>
              <b>{power}</b>
            </div>
            <p className="bot-hint">Solve puzzles to make your Hero stronger.</p>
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
            <div className="hero-setting">
              <span>Pre-move wait</span>
              <div className="stepper">
                <button onClick={() => changePremove(-1)} disabled={premoveSec <= 0} aria-label="Shorter wait">
                  −
                </button>
                <b>{premoveSec ? `${premoveSec}s` : 'Off'}</b>
                <button onClick={() => changePremove(1)} disabled={premoveSec >= MAX_PREMOVE_SEC} aria-label="Longer wait">
                  +
                </button>
              </div>
            </div>
            <div className="hero-setting">
              <span>Commands</span>
              <span className="commands" aria-label={`${commands} of ${COMMANDS_PER_GAME} commands left`}>
                {Array.from({ length: COMMANDS_PER_GAME }, (_, i) => (
                  <i key={i} className={i < commands ? 'command-on' : ''}>
                    ⚡
                  </i>
                ))}
              </span>
            </div>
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
          name: match ? `${match.rival.name}'s Hero` : 'Rival Hero',
          body: <SideChip color={other} label={match ? `${SIDE_NAME[other]} · ${match.rival.power}` : SIDE_NAME[other]} />,
          toMove: phase === 'playing' && turn === other,
          ticking: false,
        }}
        bottom={{
          color: plates.you,
          name: `Your Hero · ${SIDE_NAME[plates.you]}`,
          body: <PlayerHud showHearts={false} />,
          toMove: phase === 'playing' && turn === plates.you,
          you: true,
        }}
        says={says}
      />

      <main className="board-col">
        <Board
          key={matchNo}
          fen={game.fen}
          orientation={plates.you}
          movable={playerCanMove && match ? [match.you] : []}
          premovable={canPremove && match ? match.you : null}
          legalTargets={game.legalTargets}
          onMove={onPlayerMove}
          lastMove={game.lastMove}
          inCheck={game.inCheck}
          hint={plan ? { from: plan.move.from, to: plan.move.to } : null}
          mark={mark}
        />
        {match && banner > 0 && (
          <SideBanner
            key={banner}
            color={match.you}
            text={challenge ? 'Find the best move!' : `Your Hero plays ${SIDE_NAME[match.you]}`}
          />
        )}
        {plan && (
          <div className={`premove-pill${commands > 0 ? '' : ' premove-pill-locked'}`} role="status">
            <span>
              Hero plays <b>{plan.san}</b>
            </span>
            <span className="premove-time">{planLeft.toFixed(1)}s</span>
            <i style={{ width: `${(100 * planLeft) / Math.max(1, premoveSec)}%` }} />
          </div>
        )}
        {gain && phase === 'over' && <XpToast gain={gain} />}
        {phase === 'playing' && (
          <div className="duel-btns">
            <button className="wood-btn" onClick={togglePause} disabled={fast} aria-pressed={paused}>
              {paused ? '▶ Resume' : '❚❚ Pause'}
            </button>
            <button
              className="wood-btn"
              onClick={() => {
                setPaused(false);
                setPlan(null);
                setChallenge(null);
                setFast(true);
              }}
              disabled={fast || (!!challenge && !challenge.answered)}
            >
              {fast ? 'Skipping…' : 'Skip to the end'}
            </button>
          </div>
        )}
      </main>

      <Controls
        side={{ color: plates.you, top: 'Your Hero is' }}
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
          title={result.winner == null ? 'Draw' : result.winner === match.you ? 'Your Hero won!' : 'Your Hero lost'}
          actions={[
            ...(result.winner !== match.you && tipSkill ? [{ label: 'Train on puzzles', primary: true, onClick: onTrain }] : []),
            { label: left > 0 ? 'Next match' : 'Practice match', primary: result.winner === match.you || !tipSkill, onClick: findMatch },
            { label: 'Review', onClick: () => setShowResult(false) },
          ]}
        >
          <p>{resultLine(result, match)}</p>
          {challengeScore.asked > 0 && (
            <p>
              Best moves found: <b>{challengeScore.right}</b> of {challengeScore.asked}
            </p>
          )}
          {gain ? (
            <p className="duel-xp">+{gain.xp + challengeScore.xp} XP for you and your house</p>
          ) : (
            <p className="duel-xp">Practice match: no XP.</p>
          )}
          {result.winner !== match.you && tipSkill && (
            <p className="duel-tip">
              Tip: your Hero's weakest skill is <b>{tipSkill.name}</b>. Solve {tipSkill.noun} puzzles to make it stronger.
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
  return r.winner === m.you ? `Your Hero beat ${m.rival.name} ${how[r.reason]}!` : `${m.rival.name}'s Hero won ${how[r.reason]}.`;
}
