import { useEffect, useRef, useState } from 'react';
import introVideo from '../assets/game/mascot-intro.webm';
import loopVideo from '../assets/game/mascot-loop.webm';
import still from '../assets/game/mascot.webp';

/** Kept so screens can describe the mood; the video mascot doesn't switch art per mood (yet). */
export type MascotMood = 'happy' | 'thinking' | 'serious';

const BUBBLE_MS = 4500;

/**
 * The scholar mascot: plays the intro clip once, then loops the idle clip (transparent WebM).
 * Falls back to a still image if the browser can't play it. The speech bubble overlays the
 * mascot's body and fades away by itself, so it never takes layout space.
 */
export function Mascot({ says }: { mood?: MascotMood; says: string }) {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [clip, setClip] = useState<'intro' | 'loop'>('intro');
  const [visible, setVisible] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  // show each new message briefly, then hide it
  useEffect(() => {
    if (!says) return;
    setVisible(true);
    const id = window.setTimeout(() => setVisible(false), BUBBLE_MS);
    return () => window.clearTimeout(id);
  }, [says]);

  // switching clip needs an explicit play() (autoplay only covers the first load)
  useEffect(() => {
    const v = video.current;
    if (v && clip === 'loop') void v.play().catch(() => setFailed(true));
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
          loop={clip === 'loop'}
          preload="auto"
          onPlaying={() => setPlaying(true)}
          onEnded={() => clip === 'intro' && setClip('loop')}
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
