// The player's own hero: what can be chosen, and the saved choice (this browser only).
// The options follow the gladiator creator of Swords and Sandals 2: one screen, every change shows at once,
// a "surprise me" button, and plain first clothes. Drawing lives in HeroFigure.tsx.

import { useSyncExternalStore } from 'react';

export type Gender = 'man' | 'woman';
export type Race = 'human' | 'elf' | 'orc' | 'alien';

export interface Hero {
  gender: Gender;
  race: Race;
  /** index into SKINS[race] */
  skin: number;
  face: number;
  hair: number;
  hairColor: number;
  beard: number;
  /** index into HEIGHTS */
  height: number;
}

export const GENDERS: { id: Gender; name: string }[] = [
  { id: 'man', name: 'Man' },
  { id: 'woman', name: 'Woman' },
];

export const RACES: { id: Race; name: string }[] = [
  { id: 'human', name: 'Human' },
  { id: 'elf', name: 'Elf' },
  { id: 'orc', name: 'Orc' },
  { id: 'alien', name: 'Alien' },
];

/** Every race has the same number of skin colours, so a choice survives a change of race. */
export const SKINS: Record<Race, string[]> = {
  human: ['#fbdcc4', '#f0bd93', '#d99c68', '#b57545', '#8a5531', '#5d3822'],
  elf: ['#fbe6d6', '#f1cfa2', '#c99a6e', '#b9cbe8', '#a9d3b4', '#7d6a9c'],
  orc: ['#a3c266', '#7ba34a', '#57803f', '#8f9f95', '#b0714a', '#6b5f86'],
  alien: ['#86dc8e', '#74c9ec', '#b391e8', '#f293b8', '#f0cf5e', '#c3ccd6'],
};

export const HAIR_COLORS = ['#26201f', '#4f301b', '#8a4f25', '#c9602a', '#e8bd5c', '#d9d6d0', '#3f9b52', '#7a48b8'];
export const HAIR_COLOR_NAMES = ['Black', 'Dark brown', 'Brown', 'Ginger', 'Blond', 'White', 'Green', 'Purple'];

export const FACES = ['Friendly', 'Cheerful', 'Brave', 'Cool', 'Wise', 'Wild'];
export const HAIRS = ['Bald', 'Short', 'Messy', 'Bowl cut', 'Mohawk', 'Curly', 'Long', 'Top knot', 'Braids'];
export const BEARDS = ['None', 'Stubble', 'Moustache', 'Goatee', 'Full', 'Long', 'Braided'];
export const HEIGHTS = [
  { name: 'Very short', scale: 0.72 },
  { name: 'Short', scale: 0.86 },
  { name: 'Medium', scale: 1 },
  { name: 'Tall', scale: 1.13 },
  { name: 'Very tall', scale: 1.26 },
];

const DEFAULT: Hero = { gender: 'man', race: 'human', skin: 1, face: 0, hair: 2, hairColor: 1, beard: 0, height: 2 };

const KEY = 'chessteros.hero';

const inRange = (n: unknown, length: number, fallback: number) =>
  typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < length ? n : fallback;

/** Anything unknown in the saved record (an older version, a typo) falls back to the default look. */
function clean(raw: Partial<Hero>): Hero {
  const race = RACES.some((r) => r.id === raw.race) ? raw.race! : DEFAULT.race;
  return {
    gender: raw.gender === 'woman' ? 'woman' : 'man',
    race,
    skin: inRange(raw.skin, SKINS[race].length, DEFAULT.skin),
    face: inRange(raw.face, FACES.length, DEFAULT.face),
    hair: inRange(raw.hair, HAIRS.length, DEFAULT.hair),
    hairColor: inRange(raw.hairColor, HAIR_COLORS.length, DEFAULT.hairColor),
    beard: inRange(raw.beard, BEARDS.length, DEFAULT.beard),
    height: inRange(raw.height, HEIGHTS.length, DEFAULT.height),
  };
}

function read(): Hero | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? clean(JSON.parse(raw) as Partial<Hero>) : null;
  } catch {
    return null;
  }
}

/** `built` is false until the player changes something for the first time. */
let state = { hero: read() ?? DEFAULT, built: read() != null };
const listeners = new Set<() => void>();

export function setHero(change: Partial<Hero>) {
  state = { hero: clean({ ...state.hero, ...change }), built: true };
  try {
    localStorage.setItem(KEY, JSON.stringify(state.hero));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

const pick = (n: number) => Math.floor(Math.random() * n);

/** "Surprise me": everything at random. */
export function randomHero() {
  const race = RACES[pick(RACES.length)].id;
  setHero({
    gender: GENDERS[pick(GENDERS.length)].id,
    race,
    skin: pick(SKINS[race].length),
    face: pick(FACES.length),
    hair: pick(HAIRS.length),
    hairColor: pick(HAIR_COLORS.length),
    beard: pick(BEARDS.length),
    height: pick(HEIGHTS.length),
  });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useHero = () => useSyncExternalStore(subscribe, () => state, () => state);

// Coins: 1 for every 10 XP ever earned, so they need no record of their own and players who already have XP
// start with the coins it was worth. When the clothes shop comes, keep what was spent and subtract it here.
export const coinsFromXp = (xp: number) => Math.floor(xp / 10);
