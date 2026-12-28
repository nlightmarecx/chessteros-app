// The player's puzzle rating. It's stored in this browser only, and moves up or down
// against each puzzle's Lichess rating using the standard Elo formula.
// Swap for a server-side rating once accounts exist.

const KEY = "chessteros.puzzleRating.v2"; // v2: everyone starts at 600
export const START_RATING = 600;

export interface RatingState {
  rating: number;
  solved: number;
  failed: number;
}

export function loadRating(): RatingState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...{ rating: START_RATING, solved: 0, failed: 0 }, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return { rating: START_RATING, solved: 0, failed: 0 };
}

function save(s: RatingState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

/** The Elo from the starting level test. No puzzles counted yet, so it still moves fast. */
export const setStartRating = (rating: number) => save({ rating, solved: 0, failed: 0 });

/** Returns the new state and the rating change (rounded). */
export function applyResult(state: RatingState, puzzleRating: number, won: boolean) {
  const games = state.solved + state.failed;
  const k = games < 20 ? 40 : 24; // move faster while the rating is still provisional
  const expected = 1 / (1 + 10 ** ((puzzleRating - state.rating) / 400));
  const delta = Math.round(k * ((won ? 1 : 0) - expected));
  const next: RatingState = {
    rating: Math.max(400, state.rating + delta),
    solved: state.solved + (won ? 1 : 0),
    failed: state.failed + (won ? 0 : 1),
  };
  save(next);
  return { next, delta };
}
