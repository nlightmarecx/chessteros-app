import { useCallback, useEffect, useRef, useState } from 'react';
import introVideo from '../assets/game/mascot-intro.webm';
import loopVideo from '../assets/game/mascot-loop.webm';
import still from '../assets/game/mascot.webp';
import { isSoundOn } from '../game/sound';
import { speak } from '../game/voice';
import { getLang } from '../i18n/lang';

/** Kept so screens can describe the mood; the video mascot doesn't switch art per mood (yet). */
export type MascotMood = 'happy' | 'thinking' | 'serious';

const BUBBLE_MS = 4500;
/** rest between clips (he holds the last frame), 5–10 s */
const PAUSE_MIN_MS = 5000;
const PAUSE_MAX_MS = 10000;
/** the intro only plays once per page load, not every time you switch tabs */
let introSeen = false;
const pause = () => PAUSE_MIN_MS + Math.random() * (PAUSE_MAX_MS - PAUSE_MIN_MS);

/**
 * The scholar mascot. The intro clip plays once; the speech bubble waits until it has finished.
 * After that the idle clip plays now and then, with a 5–10 s rest in between (not a constant loop).
 * Falls back to a still image if the browser can't play transparent WebM. The bubble overlays the
 * mascot's body and fades away by itself, so it never takes layout space.
 */
/**
 * Safari and every iPhone/iPad browser (all WebKit) play VP9 WebM but drop its alpha channel,
 * which shows the clip on an off-white box. Those get the transparent still image instead.
 */
export const NO_ALPHA_VIDEO =
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
    (/Safari\//.test(navigator.userAgent) && !/Chrome|Chromium|CriOS|Edg|OPR|Android|Firefox|FxiOS/.test(navigator.userAgent)));

export function Mascot({ says, voice }: { mood?: MascotMood; says: string; voice?: string }) {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(NO_ALPHA_VIDEO);
  const [clip, setClip] = useState<'intro' | 'idle'>(introSeen ? 'idle' : 'intro');
  const [bookOpen, setBookOpen] = useState(introSeen);
  const [visible, setVisible] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const restTimer = useRef<number | undefined>(undefined);

  const ready = bookOpen || failed;

  // show each new message briefly (only after the intro clip has finished), then hide it
  useEffect(() => {
    if (!says || !ready) return;
    setVisible(true);
    const id = window.setTimeout(() => setVisible(false), voice ? BUBBLE_MS + 2000 : BUBBLE_MS);
    const speech = voice && isSoundOn() ? speak(voice, says, getLang(), { once: true }) : null;
    return () => {
      window.clearTimeout(id);
      speech?.stop();
    };
  }, [says, ready, voice]);

  useEffect(() => () => window.clearTimeout(restTimer.current), []);

  const onEnded = useCallback(() => {
    window.clearTimeout(restTimer.current);
    restTimer.current = window.setTimeout(() => {
      const v = video.current;
      if (!v) return;
      if (clip === 'intro') setClip('idle'); // new src autoplays
      else {
        v.currentTime = 0;
        void v.play().catch(() => setFailed(true));
      }
    }, pause());
  }, [clip]);

  return (
    <div className="mascot">
      {(!playing || failed) && <img className="mascot-media" src={still} alt="" draggable={false} />}
      {!failed && (
        <video
          ref={video}
          className="mascot-media"
          src={clip === 'intro' ? introVideo : loopVideo}
          autoPlay
          muted
          playsInline
          preload="auto"
          onPlaying={() => setPlaying(true)}
          onEnded={() => {
            if (clip === 'intro') {
              introSeen = true;
              setBookOpen(true);
            }
            onEnded();
          }}
          onError={() => setFailed(true)}
          aria-label="Chessteros mascot"
        />
      )}
      {says && visible && (
        <div className="speech" key={says} role="status">
          {says}
        </div>
      )}
    </div>
  );
}
