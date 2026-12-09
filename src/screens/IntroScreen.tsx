import { useEffect, useRef, useState } from 'react';
import introVideo from '../assets/game/mascot-intro.webm';
import loopVideo from '../assets/game/mascot-loop.webm';
import still from '../assets/game/mascot.webp';
import { SpeakerIcon } from '../components/Icons';
import { acknowledgeSound, setSoundOn } from '../game/sound';
import { speak } from '../game/voice';
import { setLang, useLang, type Lang } from '../i18n/lang';
import { INTRO } from '../i18n/strings';

const CONTINUE_AFTER_MS = 4000;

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
  const [canContinue, setCanContinue] = useState(false);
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
      const s = speak(`intro-${i + 1}`, INTRO.voiceOver[i][lang], lang);
      stopCurrent.current = s.stop;
      await s.done;
    }
    if (run.current === me) setTalking(false);
  };

  useEffect(() => () => {
    run.current++;
    stopCurrent.current();
  }, []);
  // the Continue button appears after 4 seconds
  useEffect(() => {
    const id = window.setTimeout(() => setCanContinue(true), CONTINUE_AFTER_MS);
    return () => window.clearTimeout(id);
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
        <div className="intro-caption" role="status">
          {INTRO.voiceOver.map((t, i) => (
            <p key={i} className={talking && line === i ? 'intro-line-on' : undefined}>
              {t[lang]}
            </p>
          ))}
        </div>
      </div>

      <button
        className={`wood-btn wood-btn-primary intro-continue${canContinue ? ' intro-continue-on' : ''}`}
        disabled={!canContinue}
        aria-hidden={!canContinue}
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
