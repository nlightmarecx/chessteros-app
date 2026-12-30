// The player's Elo. It's stored in this browser only and moves against each puzzle's Lichess rating.
// Like Lichess, it keeps a second number, the deviation (rd): how unsure we still are about the Elo.
// While that is high (new players) one puzzle moves the Elo a lot; it shrinks with every puzzle, so the
// steps settle. This is the Glicko formula Lichess builds on, without its volatility and time parts.
// Our floor is higher than theirs, so the Elo stays livelier: about 17 points for an even puzzle.
// Swap for a server-side rating once accounts exist.

const KEY = "chessteros.puzzleRating.v2"; // changing the name resets every player
export const START_RATING = 600;
export const MIN_RATING = 400;

/** deviation of a player we know little about: a new one, or one saved before deviations existed */
export const NEW_RD = 200;
const MIN_RD = 80;

export interface RatingState {
  rating: number;
  solved: number;
  failed: number;
  /** how unsure the rating is; higher = bigger steps */
  rd: number;
}

const START: RatingState = { rating: START_RATING, solved: 0, failed: 0, rd: NEW_RD };

export function loadRating(): RatingState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...START, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return START;
}

function save(s: RatingState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

/** The Elo from the starting level test, and how sure the test is about it. */
export const setStartRating = (rating: number, rd: number) =>
  save({ rating, solved: 0, failed: 0, rd: Math.max(MIN_RD, Math.min(NEW_RD, Math.round(rd))) });

/** A player jumping ahead is probably stronger than their Elo says, so let it move fast again. */
export function widenRating() {
  const s = loadRating();
  save({ ...s, rd: Math.max(s.rd, NEW_RD) });
}

const Q = Math.LN10 / 400;

/** Returns the new state and the rating change (rounded). */
export function applyResult(state: RatingState, puzzleRating: number, won: boolean) {
  const expected = 1 / (1 + 10 ** ((puzzleRating - state.rating) / 400));
  const information = Q * Q * expected * (1 - expected); // what one puzzle at this distance tells us
  const variance = 1 / (1 / state.rd ** 2 + information);
  const raw = Math.round(Q * variance * ((won ? 1 : 0) - expected));
  const rating = Math.max(MIN_RATING, state.rating + raw);
  const next: RatingState = {
    rating,
    solved: state.solved + (won ? 1 : 0),
    failed: state.failed + (won ? 0 : 1),
    rd: Math.max(MIN_RD, Math.sqrt(variance)),
  };
  save(next);
  return { next, delta: rating - state.rating };
}
