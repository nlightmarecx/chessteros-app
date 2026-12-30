// Asks the picture server (picture-server/) to draw what the player described.

/** Address of the picture server. Empty until it is set up; then the Laboratory only shows its sample pictures. */
const SERVER: string = import.meta.env.VITE_PICTURE_SERVER ?? '';

export const canDraw = SERVER !== '';
export const MAX_WORDS = 200;
/** Prompts per day in one browser, so one player can't use up everybody's free pictures. */
export const DRAWS_A_DAY = 5;

export type DrawError = 'unfit' | 'slow' | 'usedup' | 'failed' | 'mine' | 'off';
export interface Drawing {
  words: string;
  pictures: string[];
  picked: number;
}

const KEY = 'chessteros.lab.draws';
const today = () => new Date().toLocaleDateString('en-CA');
const used = (): number => {
  try {
    const [day, n] = (localStorage.getItem(KEY) ?? '').split(' ');
    return day === today() ? Number(n) || 0 : 0;
  } catch {
    return 0;
  }
};
export const drawsLeft = () => Math.max(0, DRAWS_A_DAY - used());

/** The latest drawing, kept while the app is open, so leaving the Laboratory doesn't lose it. */
let latest: Drawing | null = null;
export const latestDrawing = () => latest;
export const pick = (picked: number) => {
  if (latest) latest = { ...latest, picked };
  return latest;
};

export async function draw(words: string): Promise<Drawing | DrawError> {
  if (!SERVER) return 'off';
  if (!drawsLeft()) return 'mine';
  try {
    const res = await fetch(SERVER, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ words }),
      signal: AbortSignal.timeout(90_000),
    });
    const body = (await res.json()) as { pictures?: string[]; error?: string };
    if (!res.ok || !body.pictures?.length) {
      const e = body.error;
      return e === 'unfit' || e === 'slow' || e === 'usedup' ? e : 'failed';
    }
    latest = { words, pictures: body.pictures, picked: 0 };
  } catch {
    return 'failed';
  }
  try {
    localStorage.setItem(KEY, `${today()} ${used() + 1}`);
  } catch {
    /* ignore */
  }
  return latest;
}
