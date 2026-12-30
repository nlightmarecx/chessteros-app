// Jumping ahead on the puzzle path, like on Duolingo: tap a locked level, solve a few puzzles from
// the levels in between, and it opens.

export const JUMP_PUZZLES = 5;
export const JUMP_MISSES = 1;

/** The level each test puzzle comes from: spread over everything being skipped, easiest first. */
export function jumpPlan(from: number, to: number): number[] {
  const last = Math.max(0, to - from - 1);
  return Array.from({ length: JUMP_PUZZLES }, (_, i) => from + Math.round((i * last) / (JUMP_PUZZLES - 1)));
}

export type JumpState = 'going' | 'passed' | 'failed';

export function jumpState(answers: boolean[]): JumpState {
  if (answers.filter((won) => !won).length > JUMP_MISSES) return 'failed';
  return answers.length >= JUMP_PUZZLES ? 'passed' : 'going';
}
