import { useSyncExternalStore } from 'react';

// The two languages the app speaks. Georgian by default; the player's choice is remembered.
export type Lang = 'en' | 'ka';

const KEY = 'chessteros.lang';
let lang: Lang = (() => {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'en' || saved === 'ka') return saved;
  } catch {
    /* ignore */
  }
  return 'ka';
})();
const listeners = new Set<() => void>();

const apply = () => {
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
};
apply();

export const getLang = () => lang;
export function setLang(next: Lang) {
  lang = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* ignore */
  }
  apply();
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useLang = () => useSyncExternalStore(subscribe, getLang, getLang);

/** A string in both languages. */
export type Text = Record<Lang, string>;

/** Picks the text for the language: t('Settings', 'პარამეტრები'). Components get it from useT, so they redraw on a switch. */
export type T = (en: string, ka: string) => string;
export const useT = (): T => {
  const l = useLang();
  return (en, ka) => (l === 'ka' ? ka : en);
};
/** The same outside components, for texts made at the moment something happens. */
export const t: T = (en, ka) => (lang === 'ka' ? ka : en);
