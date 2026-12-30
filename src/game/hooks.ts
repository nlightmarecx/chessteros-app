import { useCallback, useEffect, useRef, useState } from 'react';
import type { Move } from 'chess.js';
import { getLang } from '../i18n/lang';
import { isSoundOn, play } from './sound';
import { speak } from './voice';

/** Plays the right sound whenever a move is added to the list. */
export function useMoveSounds(moves: Move[]) {
  const lastCount = useRef(0);
  useEffect(() => {
    const n = moves.length;
    if (n > lastCount.current) {
      const m = moves[n - 1];
      play(m.san.includes('+') || m.san.includes('#') ? 'check' : m.captured ? 'capture' : 'move');
    }
    lastCount.current = n;
  }, [moves]);
}

/** A short-lived message for the mascot's speech bubble. */
export function useNote() {
  const [note, setNote] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const say = useCallback((text: string, ms = 2500) => {
    setNote(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNote(null), ms);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return { note, say };
}

/** Says a recorded line (key in game/voice.ts) once per page load, when the sound is on. */
export function useSpokenLine(key: string | undefined, text: string) {
  useEffect(() => {
    if (!key || !isSoundOn()) return;
    const speech = speak(key, text, getLang(), { once: true });
    return speech.stop;
    // the text belongs to the key
    // oxlint-disable-next-line react/exhaustive-deps
  }, [key]);
}
