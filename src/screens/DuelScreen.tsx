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
import { useLang, useT, type T, type Text } from '../i18n/lang';
import { kaSide, SIDE_NAME } from '../assets/pieces';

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

const DUEL_TABS: [PanelTab, Text][] = [
  ['map', { en: 'Your Hero', ka: 'შენი გმირი' }],
  ['moves', { en: 'Notation', ka: 'ნოტაცია' }],
];

/** `ka` has its ending: "of Tamar" */
const RIVAL_NAMES: Text[] = [
  { en: 'Tamar', ka: 'თამარის' },
  { en: 'Davit', ka: 'დავითის' },
  { en: 'Medea', ka: 'მედეას' },
  { en: 'Amirani', ka: 'ამირანის' },
  { en: 'Nino', ka: 'ნინოს' },
  { en: 'Erekle', ka: 'ერეკლეს' },
  { en: 'Ketevan', ka: 'ქეთევანის' },
  { en: 'Giorgi', ka: 'გიორგის' },
];
const heroOf = (name: Text): Text => ({ en: `${name.en}'s Hero`, ka: `${name.ka} გმირი` });
const MAX_PLIES = 160; // a watched game shouldn't run forever: after this the position is judged
const STEP_MS = 750;

/** Theme groups shown as the bot's skills, from the puzzle path's levels. */
const SKILLS: { name: Text; noun: Text; angles: string[] }[] = [
  { name: { en: 'Checkmates', ka: 'შამათები' }, noun: { en: 'checkmate', ka: 'შამათის' }, angles: ['mateIn1', 'mateIn2', 'mateIn3', 'backRankMate'] },
  { name: { en: 'Tactics', ka: 'ტაქტიკა' }, noun: { en: 'tactics', ka: 'ტაქტიკის' }, angles: ['fork', 'pin', 'skewer', 'discoveredAttack', 'deflection'] },
  { name: { en: 'Material', ka: 'ფიგურების მოგება' }, noun: { en: 'winning-material', ka: 'ფიგურების მოგების' }, angles: ['hangingPiece', 'sacrifice'] },
  { name: { en: 'Endgames', ka: 'ენდშპილი' }, noun: { en: 'endgame', ka: 'ენდშპილის' }, angles: ['endgame', 'mix'] },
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
  rival: { name: Text; power: number };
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
  const lang = useLang();
  const t = useT();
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
        setChallengeTargets((c) => c.slice(1));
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
          flash(t('Great move!', 'შესანიშნავი სვლაა!') + (xp ? ` +${xp} XP` : ''));
          window.setTimeout(() => {
            setMark(null);
            setChallenge(null);
          }, 1200);
        } else {
          flash(t(`Not quite. The best move was ${ch.bestSan}.`, `მთლად ასე არა. საუკეთესო სვლა იყო ${ch.bestSan}.`), 3200);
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
      flash(t(`Command! Your Hero plays ${m.san}.`, `ბრძანებაა! შენი გმირი თამაშობს ${m.san}.`));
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
        ? t(`Your Hero is ready, Elo ${power}. Press Find match and watch it play!`, `შენი გმირი მზადაა, Elo ${power}. დააჭირე „მეტოქის პოვნას“ და უყურე თამაშს!`)
        : t('No rated Duels left today. You can still watch practice matches, or train on puzzles.', 'დღეს რეიტინგული დუელები აღარ დარჩა. შეგიძლია სავარჯიშო თამაშებს უყურო ან ამოცანებზე ივარჯიშო.');
  else if (phase === 'playing' && match) {
    if (note) says = note;
    else if (paused) says = t('Paused. Press Resume to keep watching.', 'შეჩერებულია. გასაგრძელებლად დააჭირე „გაგრძელებას“.');
    else if (challenge) says = t(`Stop! Find the best move for ${SIDE_NAME[match.you].en}.`, `შეჩერდი! იპოვე საუკეთესო სვლა ${kaSide(match.you, 'ისთვის')}.`);
    else if (plan)
      says =
        commands > 0
          ? t(`Your Hero wants ${plan.san}. Move a piece to command a different move (${commands} left).`, `შენს გმირს ${plan.san} უნდა. სხვა სვლა რომ უბრძანო, გადაადგილე ფიგურა (დარჩა ${commands}).`)
          : t(`Your Hero plays ${plan.san}. No commands left this game.`, `შენი გმირი თამაშობს ${plan.san}. ამ თამაშში ბრძანებები აღარ დარჩა.`);
    else if (game.inCheck) says = t('Check!', 'ქიში!');
    else says = heroTurn ? t('Your Hero is thinking…', 'შენი გმირი ფიქრობს…') : t(`${heroOf(match.rival.name).en} is thinking…`, `${heroOf(match.rival.name).ka} ფიქრობს…`);
  } else says = resultLine(result, match, t);

  const plates = match ?? { you: 'w' as Color, rival: { name: { en: 'Rival', ka: 'მეტოქის' }, power: 0 }, yourPower: power, rated: true };
  const other: Color = plates.you === 'w' ? 'b' : 'w';
  const tipSkill = skills.filter((s) => s.train != null).sort((a, b) => a.solved / a.max - b.solved / b.max)[0];
  const playerCanMove = phase === 'playing' && !paused && ((challenge && !challenge.answered) || (plan && commands > 0));
  // while the rival thinks (also when paused) the player can already queue their next command
  const canPremove = phase === 'playing' && !fast && game.isLive && !plan && !challenge && commands > 0 && premoveSec > 0;

  return (
    <>
      <aside className="path-col bot-col" aria-label={t('Your Hero', 'შენი გმირი')}>
        <PanelTabs tab={tab} onTab={setTab} tabs={DUEL_TABS} />
        {tab === 'map' ? (
          <div className="bot-card">
            <div className="bot-portrait" style={house ? { ['--house' as string]: house.text } : undefined}>
              <HeroFigure hero={hero} bust />
            </div>
            <h2 className="bot-name">{house ? t(`${house.name.en}'s champion`, `${house.kaOf} სახლის ჩემპიონი`) : t('Your Hero', 'შენი გმირი')}</h2>
            <div className="bot-power">
              <span>Elo</span>
              <b>{power}</b>
            </div>
            <p className="bot-hint">{t('Solve puzzles to make your Hero stronger.', 'ამოხსენი ამოცანები და გააძლიერე გმირი.')}</p>
            <ul className="bot-skills">
              {skills.map((s) => (
                <li key={s.name.en}>
                  <span>{s.name[lang]}</span>
                  <div className="bot-skill-bar">
                    <i style={{ width: `${(100 * s.solved) / s.max}%` }} />
                  </div>
                </li>
              ))}
            </ul>
            <div className="hero-setting">
              <span>{t('Pre-move wait', 'ლოდინი სვლამდე')}</span>
              <div className="stepper">
                <button onClick={() => changePremove(-1)} disabled={premoveSec <= 0} aria-label={t('Shorter wait', 'ნაკლები ლოდინი')}>
                  −
                </button>
                <b>{premoveSec ? `${premoveSec}${t('s', 'წმ')}` : t('Off', 'არა')}</b>
                <button onClick={() => changePremove(1)} disabled={premoveSec >= MAX_PREMOVE_SEC} aria-label={t('Longer wait', 'მეტი ლოდინი')}>
                  +
                </button>
              </div>
            </div>
            <div className="hero-setting">
              <span>{t('Commands', 'ბრძანებები')}</span>
              <span className="commands" aria-label={t(`${commands} of ${COMMANDS_PER_GAME} commands left`, `დარჩა ${commands} ბრძანება ${COMMANDS_PER_GAME}-დან`)}>
                {Array.from({ length: COMMANDS_PER_GAME }, (_, i) => (
                  <i key={i} className={i < commands ? 'command-on' : ''}>
                    ⚡
                  </i>
                ))}
              </span>
            </div>
            <p className="bot-duels">
              {t('Rated Duels left today:', 'დღეს დარჩენილი დუელები:')} <b>{left}</b> / {RATED_DUELS_PER_DAY}
            </p>
            <button className="wood-btn" onClick={onTrain}>
              {t('Train on puzzles', 'ივარჯიშე ამოცანებზე')}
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
          name: heroOf(plates.rival.name)[lang],
          body: <SideChip color={other} label={SIDE_NAME[other][lang] + (match ? ` · ${match.rival.power}` : '')} />,
          toMove: phase === 'playing' && turn === other,
          ticking: false,
        }}
        bottom={{
          color: plates.you,
          name: `${t('Your Hero', 'შენი გმირი')} · ${SIDE_NAME[plates.you][lang]}`,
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
            text={challenge ? t('Find the best move!', 'იპოვე საუკეთესო სვლა!') : t(`Your Hero plays ${SIDE_NAME[match.you].en}`, `შენი გმირი ${kaSide(match.you, 'ით')} თამაშობს`)}
          />
        )}
        {plan && (
          <div className={`premove-pill${commands > 0 ? '' : ' premove-pill-locked'}`} role="status">
            <span>
              {t('Hero plays', 'გმირის სვლა')} <b>{plan.san}</b>
            </span>
            <span className="premove-time">{planLeft.toFixed(1)}{t('s', 'წმ')}</span>
            <i style={{ width: `${(100 * planLeft) / Math.max(1, premoveSec)}%` }} />
          </div>
        )}
        {gain && phase === 'over' && <XpToast gain={gain} />}
        {phase === 'playing' && (
          <div className="duel-btns">
            <button className="wood-btn" onClick={togglePause} disabled={fast} aria-pressed={paused}>
              {paused ? `▶ ${t('Resume', 'გაგრძელება')}` : `❚❚ ${t('Pause', 'პაუზა')}`}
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
              {fast ? t('Skipping…', 'გადავდივარ…') : t('Skip to the end', 'ბოლოში გადასვლა')}
            </button>
          </div>
        )}
      </main>

      <Controls
        side={{ color: plates.you, top: t('Your Hero is', 'შენი გმირი') }}
        onDraw={() => {}}
        onResign={() => {}}
        onPrev={() => game.setView(game.view - 1)}
        onNext={() => game.setView(game.view + 1)}
        onHint={() => {}}
        onNextAction={findMatch}
        nextLabel={phase === 'playing' ? t('Playing…', 'თამაში…') : left > 0 ? t('Find match', 'მეტოქის პოვნა') : t('Practice match', 'სავარჯიშო')}
        canDraw={false}
        canResign={false}
        canPrev={game.view > 0}
        canNext={game.view < game.moves.length}
        canHint={false}
      />

      {showResult && match && result && (
        <Dialog
          title={result.winner == null ? t('Draw', 'ყაიმი') : result.winner === match.you ? t('Your Hero won!', 'შენმა გმირმა მოიგო!') : t('Your Hero lost', 'შენმა გმირმა წააგო')}
          actions={[
            ...(result.winner !== match.you && tipSkill ? [{ label: t('Train on puzzles', 'ივარჯიშე ამოცანებზე'), primary: true, onClick: onTrain }] : []),
            { label: left > 0 ? t('Next match', 'შემდეგი თამაში') : t('Practice match', 'სავარჯიშო'), primary: result.winner === match.you || !tipSkill, onClick: findMatch },
            { label: t('Review', 'გადახედვა'), onClick: () => setShowResult(false) },
          ]}
        >
          <p>{resultLine(result, match, t)}</p>
          {challengeScore.asked > 0 && (
            <p>
              {t('Best moves found:', 'ნაპოვნი საუკეთესო სვლები:')} <b>{challengeScore.right}</b> / {challengeScore.asked}
            </p>
          )}
          {gain ? (
            <p className="duel-xp">+{gain.xp + challengeScore.xp} XP {t('for you and your house', 'შენ და შენს სახლს')}</p>
          ) : (
            <p className="duel-xp">{t('Practice match: no XP.', 'სავარჯიშო თამაში: XP არ გემატება.')}</p>
          )}
          {result.winner !== match.you && tipSkill && (
            <p className="duel-tip">
              {t("Tip: your Hero's weakest skill is", 'რჩევა: შენი გმირის ყველაზე სუსტი მხარეა')} <b>{tipSkill.name[lang]}</b>.{' '}
              {t(`Solve ${tipSkill.noun.en} puzzles to make it stronger.`, `ამოხსენი ${tipSkill.noun.ka} ამოცანები, რომ გააძლიერო.`)}
            </p>
          )}
        </Dialog>
      )}
    </>
  );
}

function resultLine(r: GameResult | null, m: Match | null, t: T) {
  if (!r || !m) return '';
  const how: Record<GameResult['reason'], string> = {
    checkmate: t('by checkmate', 'შამათით'),
    stalemate: t('by stalemate', 'პატით'),
    repetition: t('by repetition', 'პოზიციის გამეორებით'),
    insufficient: t('with too few pieces left', 'რადგან ფიგურები აღარ ეყოთ'),
    'fifty-move': t('by the 50-move rule', '50 სვლის წესით'),
    agreement: t('on points (the game ran long and was even)', 'ქულებით (თამაში გაგრძელდა და თანაბარი იყო)'),
    resignation: t('on points (the game ran long)', 'ქულებით (თამაში გაგრძელდა)'),
    timeout: t('on time', 'დროით'),
  };
  if (r.winner == null) return t(`Draw ${how[r.reason]}.`, `ყაიმი ${how[r.reason]}.`);
  return r.winner === m.you
    ? t(`Your Hero beat ${m.rival.name.en} ${how[r.reason]}!`, `შენმა გმირმა ${m.rival.name.ka} გმირს მოუგო ${how[r.reason]}!`)
    : t(`${m.rival.name.en}'s Hero won ${how[r.reason]}.`, `${m.rival.name.ka} გმირმა მოიგო ${how[r.reason]}.`);
}
