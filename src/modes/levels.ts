// The Duolingo-style puzzle path. Lichess has no "levels" API, but /api/puzzle/next takes a
// theme (`angle`) and a `difficulty` (relative to a 1500 rating when not logged in, so
// "easiest" is about 1000–1100). Each level is one theme at one difficulty; solve GOAL
// puzzles cleanly to unlock the next. For true beginner levels (rating 400–800), build a level
// pack from the free Lichess puzzle database (database.lichess.org, CC0) later.

export type Difficulty = 'easiest' | 'easier' | 'normal' | 'harder' | 'hardest';

export interface Level {
  title: string;
  angle: string;
  difficulty: Difficulty;
}

export const GOAL = 5;

export const LEVELS: Level[] = [
  { title: 'Mate in 1', angle: 'mateIn1', difficulty: 'easiest' },
  { title: 'Hanging pieces', angle: 'hangingPiece', difficulty: 'easiest' },
  { title: 'Forks', angle: 'fork', difficulty: 'easiest' },
  { title: 'Mate in 1 · II', angle: 'mateIn1', difficulty: 'easier' },
  { title: 'Pins', angle: 'pin', difficulty: 'easier' },
  { title: 'Back-rank mate', angle: 'backRankMate', difficulty: 'easier' },
  { title: 'Skewers', angle: 'skewer', difficulty: 'easier' },
  { title: 'Mate in 2', angle: 'mateIn2', difficulty: 'easier' },
  { title: 'Discovered attacks', angle: 'discoveredAttack', difficulty: 'normal' },
  { title: 'Sacrifices', angle: 'sacrifice', difficulty: 'normal' },
  { title: 'Endgames', angle: 'endgame', difficulty: 'normal' },
  { title: 'Mate in 2 · II', angle: 'mateIn2', difficulty: 'normal' },
  { title: 'Deflection', angle: 'deflection', difficulty: 'harder' },
  { title: 'Mate in 3', angle: 'mateIn3', difficulty: 'harder' },
  { title: 'Grandmaster mix', angle: 'mix', difficulty: 'hardest' },
];

export interface PathProgress {
  /** highest unlocked level (0-based) */
  unlocked: number;
  /** clean solves per level */
  solved: number[];
}

const KEY = 'chessteros.path';

export function loadPath(): PathProgress {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as PathProgress;
      return { unlocked: p.unlocked ?? 0, solved: LEVELS.map((_, i) => p.solved?.[i] ?? 0) };
    }
  } catch {
    /* ignore */
  }
  return { unlocked: 0, solved: LEVELS.map(() => 0) };
}

/** Opens the path up to `level` (the starting level test). */
export function unlockUpTo(level: number) {
  const p = loadPath();
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...p, unlocked: Math.max(p.unlocked, level) }));
  } catch {
    /* ignore */
  }
}

/** Records a clean solve; returns the new progress and whether the level was just completed. */
export function recordSolve(p: PathProgress, level: number) {
  const solved = [...p.solved];
  solved[level] = Math.min(GOAL, solved[level] + 1);
  const completed = solved[level] >= GOAL && p.solved[level] < GOAL;
  const unlocked = completed ? Math.max(p.unlocked, Math.min(level + 1, LEVELS.length - 1)) : p.unlocked;
  const next = { unlocked, solved };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  return { next, completed };
}
