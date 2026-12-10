import { useSyncExternalStore } from 'react';

// The two languages the app speaks. The choice is remembered; the first visit follows the browser.
export type Lang = 'en' | 'ka';

const KEY = 'chessteros.lang';
let lang: Lang = (() => {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'en' || saved === 'ka') return saved;
  } catch {
    /* ignore */
  }
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('ka') ? 'ka' : 'en';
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
