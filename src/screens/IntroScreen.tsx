import { useEffect, useRef, useState } from 'react';
import introVideo from '../assets/game/mascot-intro.webm';
import loopVideo from '../assets/game/mascot-loop.webm';
import still from '../assets/game/mascot.webp';
import { SpeakerIcon } from '../components/Icons';
import { acknowledgeSound, setSoundOn } from '../game/sound';
import { setLang, useLang, type Lang } from '../i18n/lang';
import { INTRO } from '../i18n/strings';

/** Recorded voice-over files per language, one per line of INTRO.voiceOver. Empty = browser speech. */
const voiceOverAudio: Record<Lang, string[]> = { en: [], ka: [] };

const CAPTION_MS = 3800; // how long a line stays up when there's no voice to time it by

function speak(text: string, lang: Lang, audio: string | undefined): { done: Promise<void>; stop: () => void } {
  if (audio) {
    const a = new Audio(audio);
    const done = new Promise<void>((res) => {
      a.onended = () => res();
      a.onerror = () => res();
    });
    void a.play().catch(() => undefined);
    return { done, stop: () => a.pause() };
  }
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
  const voice = synth?.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));
  if (!synth || !voice) {
    let id = 0;
    const done = new Promise<void>((res) => (id = window.setTimeout(res, CAPTION_MS)));
    return { done, stop: () => window.clearTimeout(id) };
  }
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

/** Phones: after Continue, go full screen and try to lock landscape (Android); iOS shows the rotate prompt. */
async function goLandscape() {
  if (!window.matchMedia('(pointer: coarse)').matches) return;
  try {
    await document.documentElement.requestFullscreen?.();
    await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape');
  } catch {
    /* not supported: the rotate prompt asks instead */
  }
}

/**
 * The first page: Shota on white, a voice-over behind the sound button, an English/Georgian switch
 * and a Continue button. Built for portrait phones; on wider screens it is the same column, centred.
 */
export function IntroScreen({ onContinue }: { onContinue: () => void }) {
  const lang = useLang();
  const [clip, setClip] = useState<'intro' | 'idle'>('intro');
  const [videoFailed, setVideoFailed] = useState(false);
  const [line, setLine] = useState<number | null>(null);
  const [talking, setTalking] = useState(false);
  const run = useRef(0);
  const stopCurrent = useRef<() => void>(() => undefined);

  const stop = () => {
    run.current++;
    stopCurrent.current();
    setTalking(false);
  };

  const talk = async (lang: Lang) => {
    const me = ++run.current;
    setTalking(true);
    for (let i = 0; i < INTRO.voiceOver.length; i++) {
      if (run.current !== me) return;
      setLine(i);
      const s = speak(INTRO.voiceOver[i][lang], lang, voiceOverAudio[lang][i]);
      stopCurrent.current = s.stop;
      await s.done;
    }
    if (run.current === me) setTalking(false);
  };

  useEffect(() => () => {
    run.current++;
    stopCurrent.current();
  }, []);

  // a language switch mid-speech restarts the voice-over in the new language
  const choose = (l: Lang) => {
    setLang(l);
    if (talking && l !== lang) {
      stop();
      void talk(l);
    }
  };

  return (
    <div className="intro" role="dialog" aria-label="Chessteros">
      <div className="intro-top">
        <div className="lang-switch" role="group" aria-label={INTRO.language[lang]}>
          {(['en', 'ka'] as const).map((l) => (
            <button key={l} className={lang === l ? 'lang-on' : ''} aria-pressed={lang === l} onClick={() => choose(l)}>
              {l === 'en' ? 'EN' : 'ქარ'}
            </button>
          ))}
        </div>
        <button
          className={`round-btn round-btn-green intro-sound${talking ? '' : ' sound-calling'}`}
          aria-label={talking ? INTRO.soundOff[lang] : INTRO.soundOn[lang]}
          aria-pressed={talking}
          onClick={() => {
            if (talking) return stop();
            acknowledgeSound();
            setSoundOn(true);
            void talk(lang);
          }}
        >
          <SpeakerIcon on={talking} />
        </button>
      </div>

      <h1 className="intro-title">Chessteros</h1>
      <p className="intro-tagline">{INTRO.tagline[lang]}</p>

      <div className="intro-hero">
        {videoFailed ? (
          <img className="intro-mascot" src={still} alt="Shota Rustaveli" draggable={false} />
        ) : (
          <video
            className="intro-mascot"
            src={clip === 'intro' ? introVideo : loopVideo}
            poster={still}
            autoPlay
            muted
            playsInline
            loop={clip === 'idle'}
            onEnded={() => setClip('idle')}
            onError={() => setVideoFailed(true)}
            aria-label="Shota Rustaveli"
          />
        )}
        {line !== null && (
          <p className="intro-caption" key={`${lang}-${line}`} role="status">
            {INTRO.voiceOver[line][lang]}
          </p>
        )}
      </div>

      <button
        className="wood-btn wood-btn-primary intro-continue"
        onClick={() => {
          stop();
          void goLandscape();
          onContinue();
        }}
      >
        {INTRO.continue[lang]}
      </button>
    </div>
  );
}
