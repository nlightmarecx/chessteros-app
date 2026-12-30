// The player's progression: XP and player levels, hearts, the daily Duel allowance and
// the points they've earned for their house. Stored in this browser only (no accounts yet),
// in one record so every screen reads the same numbers. Components subscribe with useProgress().

import { useSyncExternalStore } from 'react';
import { t, type Text } from '../i18n/lang';

const KEY = 'chessteros.progress.v1';

export const MAX_HEARTS = 3;
export const HEART_REFILL_MS = 30 * 60 * 1000;
export const RATED_DUELS_PER_DAY = 5;
/** solving this many puzzles in a row (first try) wins a heart back */
export const STREAK_FOR_HEART = 3;

export const XP = {
  solve: 100,
  firstTry: 25,
  /** +1 XP per this many rating points the puzzle is above the player, capped at hardBonusMax */
  hardStep: 4,
  hardBonusMax: 50,
  levelComplete: 200,
  duelWin: 150,
  duelDraw: 50,
  duelLoss: 20,
  dailyStreakPerDay: 10,
  dailyStreakMax: 100,
};

/** XP needed to go from level L to L+1: 800, 2000, then +1500 per level (hand-tuned start). */
export function xpForNext(level: number): number {
  if (level <= 1) return 800;
  return 2000 + (level - 2) * 1500;
}

/** Player level and progress inside it, from total XP. */
export function levelFromXp(total: number) {
  let level = 1;
  let rest = total;
  while (rest >= xpForNext(level)) {
    rest -= xpForNext(level);
    level++;
  }
  return { level, into: rest, need: xpForNext(level) };
}

export interface Reward {
  level: number;
  title: Text;
  detail: Text;
}

/** What each player level unlocks. Nothing is sold; everything is earned. */
export const REWARDS: Reward[] = [
  { level: 2, title: { en: 'Your Hero gets a cape', ka: 'შენი გმირი მოსასხამს იღებს' }, detail: { en: 'A cape in your house colours.', ka: 'მოსასხამი შენი სახლის ფერებში.' } },
  { level: 3, title: { en: 'Green board theme', ka: 'მწვანე დაფა' }, detail: { en: 'A green and white board you can switch to.', ka: 'მწვანე და თეთრი დაფა, რომელსაც აირჩევ.' } },
  { level: 4, title: { en: 'Daily challenge', ka: 'დღის გამოწვევა' }, detail: { en: 'One puzzle a day worth double XP.', ka: 'დღეში ერთი ამოცანა ორმაგი XP-ით.' } },
  { level: 5, title: { en: 'Chokha outfit', ka: 'ჩოხა' }, detail: { en: 'Your Hero wears a chokha in house colours.', ka: 'შენს გმირს სახლის ფერის ჩოხა აცვია.' } },
  { level: 6, title: { en: 'Bronze frame', ka: 'ბრინჯაოს ჩარჩო' }, detail: { en: 'A bronze frame around your profile.', ka: 'ბრინჯაოს ჩარჩო შენი პროფილის გარშემო.' } },
  { level: 8, title: { en: 'New piece set', ka: 'ახალი ფიგურები' }, detail: { en: 'A second set of chess pieces.', ka: 'ჭადრაკის ფიგურების მეორე ნაკრები.' } },
  { level: 10, title: { en: 'Title: Knight', ka: 'წოდება: მხედარი' }, detail: { en: 'Shown under your name, with a silver frame.', ka: 'ჩანს შენი სახელის ქვეშ, ვერცხლის ჩარჩოთი.' } },
  { level: 12, title: { en: 'Victory dance', ka: 'გამარჯვების ცეკვა' }, detail: { en: 'Your Hero celebrates after every win.', ka: 'შენი გმირი ყოველ მოგებას ზეიმობს.' } },
  { level: 15, title: { en: 'Armour of your house', ka: 'შენი სახლის ჯავშანი' }, detail: { en: "Your Hero wears armour from your house figure's era.", ka: 'შენს გმირს შენი სახლის ეპოქის ჯავშანი აცვია.' } },
  { level: 20, title: { en: 'Title: Master', ka: 'წოდება: ოსტატი' }, detail: { en: 'A gold frame, and housemates can spar with your Hero.', ka: 'ოქროს ჩარჩო, და თანასახლელებს შენს გმირთან ვარჯიში შეეძლებათ.' } },
];

export const rewardFor = (level: number) => REWARDS.find((r) => r.level === level) ?? null;
export const nextReward = (level: number) => REWARDS.find((r) => r.level > level) ?? null;

export interface Progress {
  xp: number;
  /** hearts available right now, before counting refills since heartsAt */
  hearts: number;
  /** when the refill timer started (ms epoch); null when full */
  heartsAt: number | null;
  /** puzzles solved first-try in a row (resets on a miss) */
  streak: number;
  /** consecutive days played, and the last day (YYYY-MM-DD) */
  days: number;
  lastDay: string | null;
  /** rated Duels played today */
  duels: { day: string; count: number };
  /** house points the player has earned, per month ("2026-12") */
  housePoints: Record<string, number>;
}

const today = () => new Date().toISOString().slice(0, 10);
export const thisMonth = () => new Date().toISOString().slice(0, 7);

const DEFAULT: Progress = {
  xp: 0,
  hearts: MAX_HEARTS,
  heartsAt: null,
  streak: 0,
  days: 0,
  lastDay: null,
  duels: { day: '', count: 0 },
  housePoints: {},
};

function read(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULT, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return DEFAULT;
}

let state: Progress = settle(read());
const listeners = new Set<() => void>();

function commit(next: Progress) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

/** Applies hearts that refilled while away. Returns the settled record (doesn't save). */
function settle(p: Progress, now = Date.now()): Progress {
  if (p.hearts >= MAX_HEARTS || p.heartsAt == null) return { ...p, hearts: Math.min(p.hearts, MAX_HEARTS), heartsAt: null };
  const gained = Math.floor((now - p.heartsAt) / HEART_REFILL_MS);
  if (gained <= 0) return p;
  const hearts = Math.min(MAX_HEARTS, p.hearts + gained);
  return { ...p, hearts, heartsAt: hearts >= MAX_HEARTS ? null : p.heartsAt + gained * HEART_REFILL_MS };
}

/** Saves hearts that refilled since the last look. */
function tick() {
  const s = settle(state);
  if (s.hearts !== state.hearts || s.heartsAt !== state.heartsAt) commit(s);
}

export const getProgress = (): Progress => state;

export function useProgress(): Progress {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      tick();
      // refill hearts on time even when nothing else changes
      const id = window.setInterval(tick, 5000);
      return () => {
        listeners.delete(l);
        clearInterval(id);
      };
    },
    getProgress,
    getProgress,
  );
}

/** ms until the next heart, or null when hearts are full */
export function nextHeartIn(p: Progress, now = Date.now()): number | null {
  if (p.hearts >= MAX_HEARTS || p.heartsAt == null) return null;
  return Math.max(0, p.heartsAt + HEART_REFILL_MS - now);
}

export interface Gain {
  xp: number;
  lines: string[];
  levelBefore: number;
  levelAfter: number;
  heartWon?: boolean;
}

function addXp(p: Progress, xp: number): Progress {
  const m = thisMonth();
  return { ...p, xp: p.xp + xp, housePoints: { ...p.housePoints, [m]: (p.housePoints[m] ?? 0) + xp } };
}

/** First activity of a new day continues or resets the daily streak and pays its bonus. */
function touchDay(p: Progress): { p: Progress; bonus: number } {
  const d = today();
  if (p.lastDay === d) return { p, bonus: 0 };
  const yesterday = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const days = p.lastDay === yesterday ? p.days + 1 : 1;
  const bonus = days > 1 ? Math.min(XP.dailyStreakMax, XP.dailyStreakPerDay * (days - 1)) : 0;
  return { p: { ...p, days, lastDay: d }, bonus };
}

/** A puzzle was solved. `firstTry` = no wrong move and no peeking at the solution. */
export function recordPuzzleSolved(opts: { firstTry: boolean; puzzleRating: number; playerRating: number; levelDone: boolean; practice: boolean }): Gain {
  let p = settle(state);
  const before = levelFromXp(p.xp).level;
  const lines: string[] = [];
  let xp = XP.solve;
  if (opts.firstTry) {
    xp += XP.firstTry;
    lines.push(t(`First try +${XP.firstTry}`, `პირველივე ცდაზე +${XP.firstTry}`));
  }
  const above = opts.puzzleRating - opts.playerRating;
  if (above > 0) {
    const b = Math.min(XP.hardBonusMax, Math.floor(above / XP.hardStep));
    if (b > 0) {
      xp += b;
      lines.push(t(`Hard puzzle +${b}`, `რთული ამოცანა +${b}`));
    }
  }
  if (opts.practice) xp = Math.round(xp / 2);
  if (opts.levelDone) {
    xp += XP.levelComplete;
    lines.push(t(`Level complete +${XP.levelComplete}`, `დონე დასრულდა +${XP.levelComplete}`));
  }
  const day = touchDay(p);
  p = day.p;
  if (day.bonus) {
    xp += day.bonus;
    lines.push(t(`${p.days}-day streak +${day.bonus}`, `${p.days} დღე ზედიზედ +${day.bonus}`));
  }
  let heartWon = false;
  const streak = opts.firstTry ? p.streak + 1 : 0;
  p = { ...p, streak };
  if (opts.practice && p.hearts < MAX_HEARTS) heartWon = true;
  else if (opts.firstTry && streak > 0 && streak % STREAK_FOR_HEART === 0 && p.hearts < MAX_HEARTS) heartWon = true;
  if (heartWon) p = { ...p, hearts: p.hearts + 1, heartsAt: p.hearts + 1 >= MAX_HEARTS ? null : p.heartsAt };
  p = addXp(p, xp);
  commit(p);
  return { xp, lines, levelBefore: before, levelAfter: levelFromXp(p.xp).level, heartWon };
}

/** A wrong first move in a rated puzzle: one heart and the streak are lost. */
export function loseHeart() {
  const p = settle(state);
  if (p.hearts <= 0) return;
  const hearts = p.hearts - 1;
  commit({ ...p, hearts, streak: 0, heartsAt: p.heartsAt ?? Date.now() });
}

export function duelsLeft(p: Progress) {
  return p.duels.day === today() ? Math.max(0, RATED_DUELS_PER_DAY - p.duels.count) : RATED_DUELS_PER_DAY;
}

/** A rated Duel ended. */
export function recordDuel(outcome: 'win' | 'draw' | 'loss'): Gain {
  let p = settle(state);
  const before = levelFromXp(p.xp).level;
  const day = touchDay(p);
  p = day.p;
  let xp = outcome === 'win' ? XP.duelWin : outcome === 'draw' ? XP.duelDraw : XP.duelLoss;
  const lines: string[] = [];
  if (day.bonus) {
    xp += day.bonus;
    lines.push(t(`${p.days}-day streak +${day.bonus}`, `${p.days} დღე ზედიზედ +${day.bonus}`));
  }
  const d = today();
  p = { ...p, duels: { day: d, count: (p.duels.day === d ? p.duels.count : 0) + 1 } };
  p = addXp(p, xp);
  commit(p);
  return { xp, lines, levelBefore: before, levelAfter: levelFromXp(p.xp).level };
}

/** A "find the best move" stop in a Duel, answered right. */
export const CHALLENGE_XP = 30;
export function recordChallenge(): Gain {
  const p = settle(state);
  const before = levelFromXp(p.xp).level;
  const next = addXp(p, CHALLENGE_XP);
  commit(next);
  return { xp: CHALLENGE_XP, lines: [t('Best move found', 'საუკეთესო სვლა იპოვე')], levelBefore: before, levelAfter: levelFromXp(next.xp).level };
}
