// How a new player gets a starting Elo and level. First they say how well they know chess:
//   new   - they learn how the pieces move (game/lessons.ts) and start at the bottom, no test
//   knows - the test starts with the easiest puzzles
//   plays - the test starts higher up
// The test gets harder or easier with every answer and goes on until the player has missed two puzzles,
// so a strong player is not cut off early. Nothing is at stake: no hearts, no XP. Everything is saved
// as it comes, so a reload continues where the player was.

import { LEVELS, loadPath, unlockUpTo } from '../modes/levels';
import { loadRating, MIN_RATING, NEW_RD, setStartRating } from './rating';

const KEY = 'chessteros.placement';

/** everyone solves this many, unless they miss the first three */
export const TEST_PUZZLES = 5;
/** the test never gets longer than this */
export const TEST_MAX = 10;
const MISSES_TO_STOP = 2;
const EARLY_STOP = 3;

export type Experience = 'new' | 'knows' | 'plays';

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
  /** what the player said about themselves; not set until they choose */
  experience?: Experience;
  /** the piece lesson they are on (experience "new") */
  lesson?: number;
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

/** Changes part of the saved placement. */
export function savePlacement(change: Partial<Placement>) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...loadPlacement(), ...change }));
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

/** What we assume before the first answer: the likely Elo, how unsure that is, and the first puzzle's level. */
const PRIOR = {
  knows: { mean: 750, sd: 350, level: 0 },
  plays: { mean: 1300, sd: 400, level: 3 },
};
type Tested = keyof typeof PRIOR;
const tested = (e?: Experience): Tested => (e === 'plays' ? 'plays' : 'knows');

const MAX_ELO = 2300;

/** The likely Elo after these answers and how unsure it is: every possible Elo, weighted by how well it explains them. */
export function estimateElo(answers: Pick<Answer, 'rating' | 'won'>[], experience?: Experience) {
  const prior = PRIOR[tested(experience)];
  let total = 0;
  let sum = 0;
  let squares = 0;
  for (let elo = 100; elo <= 2800; elo += 20) {
    let w = Math.exp(-((elo - prior.mean) ** 2) / (2 * prior.sd ** 2));
    for (const a of answers) {
      const solves = 1 / (1 + 10 ** ((a.rating - elo) / 400));
      w *= a.won ? solves : 1 - solves;
    }
    total += w;
    sum += w * elo;
    squares += w * elo * elo;
  }
  const mean = sum / total;
  return {
    elo: Math.max(MIN_RATING, Math.min(MAX_ELO, Math.round(mean))),
    rd: Math.sqrt(squares / total - mean * mean),
  };
}

/** Path level for an Elo: level 0 below 800, then one level per 100. The grandmaster mix always has to be earned. */
export const levelForElo = (elo: number) => Math.max(0, Math.min(LEVELS.length - 2, Math.floor((elo - 700) / 100)));

/** Where the next test puzzle comes from: near the estimate, but varied. Each use of a level counts as 2 levels away. */
export function nextTestLevel(answers: Answer[], experience?: Experience): number {
  if (!answers.length) return PRIOR[tested(experience)].level;
  const target = levelForElo(estimateElo(answers, experience).elo);
  const cost = (level: number) => Math.abs(level - target) + 2 * answers.filter((a) => a.level === level).length;
  return LEVELS.map((_, i) => i).sort((a, b) => cost(a) - cost(b))[0]; // ties go to the easier level
}

/** The first puzzles were all too hard: stop there, and offer the piece lessons. */
export const struggled = (answers: Answer[]) => answers.length >= EARLY_STOP && answers.every((a) => !a.won);

export function testOver(answers: Answer[]) {
  if (answers.length >= TEST_MAX || struggled(answers)) return true;
  return answers.length >= TEST_PUZZLES && answers.filter((a) => !a.won).length >= MISSES_TO_STOP;
}

/** Ends the test: sets the starting Elo and opens the path up to the matching level. */
export function finishTest(answers: Answer[], experience?: Experience) {
  const { elo, rd } = estimateElo(answers, experience);
  const level = levelForElo(elo);
  setStartRating(elo, rd);
  unlockUpTo(level);
  savePlacement({ answers, done: true });
  return { elo, level };
}

/** Ends the piece lessons: a complete beginner starts at the bottom, with an Elo that moves fast. */
export function finishLessons() {
  setStartRating(MIN_RATING, NEW_RD);
  savePlacement({ done: true });
}
