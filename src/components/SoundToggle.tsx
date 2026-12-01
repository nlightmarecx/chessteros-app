import { useState } from 'react';
import { isSoundOn, play, setSoundOn } from '../game/sound';
import { SpeakerIcon } from './Icons';

export function SoundToggle() {
  const [on, setOn] = useState(isSoundOn);
  return (
    <button
      className="round-btn round-btn-green sound-btn"
      aria-label={on ? 'Mute sound' : 'Unmute sound'}
      aria-pressed={on}
      onClick={() => {
        setSoundOn(!on);
        setOn(!on);
        if (!on) play('select');
      }}
    >
      <SpeakerIcon on={on} />
    </button>
  );
}
