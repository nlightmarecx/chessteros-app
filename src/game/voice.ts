import type { Lang } from '../i18n/lang';

// Spoken lines. A recorded clip (public/voice/…) is used when there is one; otherwise the browser's
// speech voice for the language, if it has one; otherwise nothing is heard and the caption times out.

const CAPTION_MS = 3800;

/** Recorded clips by key and language, relative to the site root. */
const CLIPS: Record<string, Partial<Record<Lang, string>>> = {
  'intro-1': { ka: 'voice/ka-intro-1.mp3' },
  'intro-2': { ka: 'voice/ka-intro-2.mp3' },
  'lesson-1': { ka: 'voice/ka-lesson-1.mp3' },
};

export interface Speech {
  done: Promise<void>;
  stop: () => void;
}

function timer(ms: number): Speech {
  let id = 0;
  const done = new Promise<void>((res) => (id = window.setTimeout(res, ms)));
  return { done, stop: () => window.clearTimeout(id) };
}

function browserVoice(text: string, lang: Lang): Speech {
  const synth = window.speechSynthesis;
  const voice = synth?.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));
  if (!synth || !voice) return timer(CAPTION_MS);
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = 0.95;
  const done = new Promise<void>((res) => {
    u.onend = () => res();
    u.onerror = () => res();
  });
  synth.speak(u);
  return { done, stop: () => synth.cancel() };
}

/** Say line `key` (text `text`) in `lang`. If the recorded clip is missing, fall back to the browser voice. */
export function speak(key: string, text: string, lang: Lang): Speech {
  const clip = CLIPS[key]?.[lang];
  if (!clip) return browserVoice(text, lang);
  const a = new Audio(import.meta.env.BASE_URL + clip);
  let fallback: Speech | null = null;
  const done = new Promise<void>((res) => {
    a.onended = () => res();
    a.onerror = () => {
      fallback = browserVoice(text, lang);
      void fallback.done.then(res);
    };
  });
  void a.play().catch(() => a.onerror?.(new Event('error')));
  return {
    done,
    stop: () => {
      a.pause();
      (fallback as Speech | null)?.stop();
    },
  };
}
