// The starting level test. A new player solves a few puzzles that get harder or easier with every
// answer; the result sets their Elo and how far up the puzzle path they start. Nothing is at stake
// during the test: no hearts, no XP. Answers are saved as they come, so a reload continues the test.

import { LEVELS, loadPath, unlockUpTo } from '../modes/levels';
import { loadRating, setStartRating, START_RATING } from './rating';

const KEY = 'chessteros.placement';

/** everyone solves this many */
export const TEST_PUZZLES = 5;
/** a player who hasn't missed one yet gets up to this many, to find how high they really are */
export const TEST_MAX = 7;

export interface Answer {
  id: string;
  /** the puzzle's rating */
  rating: number;
  won: boolean;
  /** path level the puzzle came from */
  level: number;
}

export interface Placement {
  answers: Answer[];
  done: boolean;
}

export function loadPlacement(): Placement {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { answers: [], done: false, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return { answers: [], done: false };
}

function save(p: Placement) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* ignore */
  }
}

/** New players only: anyone who already played puzzles keeps the level they earned. */
export function needsPlacement(): boolean {
  if (loadPlacement().done) return false;
  const r = loadRating();
  return r.solved + r.failed === 0 && loadPath().solved.every((n) => n === 0);
}

const PRIOR_MEAN = 900;
const PRIOR_SD = 450;
const MAX_ELO = 2100;

/** The most likely Elo after these answers: the average of every possible Elo, weighted by how well it explains them. */
export function estimateElo(answers: Pick<Answer, 'rating' | 'won'>[]): number {
  let sum = 0;
  let total = 0;
  for (let elo = 200; elo <= 2600; elo += 20) {
    let w = Math.exp(-((elo - PRIOR_MEAN) ** 2) / (2 * PRIOR_SD ** 2));
    for (const a of answers) {
      const solves = 1 / (1 + 10 ** ((a.rating - elo) / 400));
      w *= a.won ? solves : 1 - solves;
    }
    sum += w * elo;
    total += w;
  }
  return Math.max(START_RATING, Math.min(MAX_ELO, Math.round(sum / total)));
}

/** Path level for an Elo: level 0 below 800, then one level per 100. The grandmaster mix always has to be earned. */
export const levelForElo = (elo: number) => Math.max(0, Math.min(LEVELS.length - 2, Math.floor((elo - 700) / 100)));

/** Where the next test puzzle comes from: near the estimate, but varied. Each use of a level counts as 3 levels away. */
export function nextTestLevel(answers: Answer[]): number {
  if (!answers.length) return 0; // always open with a friendly mate in 1
  const target = levelForElo(estimateElo(answers));
  const cost = (level: number) => Math.abs(level - target) + 3 * answers.filter((a) => a.level === level).length;
  return LEVELS.map((_, i) => i).sort((a, b) => cost(a) - cost(b))[0]; // ties go to the easier level
}

/** How many puzzles this test has, given the answers so far. */
export const testLength = (answers: Answer[]) =>
  answers.length >= TEST_PUZZLES && answers.every((a) => a.won) ? Math.min(TEST_MAX, answers.length + 1) : Math.max(TEST_PUZZLES, answers.length);

export const testOver = (answers: Answer[]) =>
  answers.length >= TEST_MAX || (answers.length >= TEST_PUZZLES && answers.some((a) => !a.won));

export const saveAnswers = (answers: Answer[]) => save({ answers, done: false });

/** Ends the test: sets the starting Elo and opens the path up to the matching level. */
export function finishPlacement(answers: Answer[]) {
  const elo = estimateElo(answers);
  const level = levelForElo(elo);
  setStartRating(elo);
  unlockUpTo(level);
  save({ answers, done: true });
  return { elo, level };
}
