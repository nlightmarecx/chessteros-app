// Start over: forgets everything the player earned in this browser, then reloads, so the starting
// test opens again. Their name, house (permanent) and settings stay.
const EARNED = ['chessteros.progress.v1', 'chessteros.puzzleRating.v2', 'chessteros.path', 'chessteros.missed', 'chessteros.placement'];

export function resetProgress() {
  try {
    EARNED.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
  window.location.reload();
}
