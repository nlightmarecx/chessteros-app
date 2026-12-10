import { useState } from 'react';
import { acknowledgeSound, isSoundAcknowledged, isSoundOn, play, setSoundOn } from '../game/sound';
import { SpeakerIcon } from './Icons';

// Browsers only allow audio after a click. Until the player has pressed the button once in this
// page load, it "beats" like a heart to invite a click; that first click only switches the sound
// on (plays a sample) and never mutes.

export function SoundToggle() {
  const [on, setOn] = useState(isSoundOn);
  const [calling, setCalling] = useState(() => !isSoundAcknowledged());
  return (
    <button
      className={`round-btn round-btn-green sound-btn${calling ? ' sound-calling' : ''}`}
      aria-label={on ? 'Mute sound' : 'Unmute sound'}
      aria-pressed={on}
      title={calling ? 'Tap to turn the sound on' : undefined}
      onClick={() => {
        if (!isSoundAcknowledged()) {
          acknowledgeSound();
          setCalling(false);
          setSoundOn(true);
          setOn(true);
          play('select');
          return;
        }
        setSoundOn(!on);
        setOn(!on);
        if (!on) play('select');
      }}
    >
      <SpeakerIcon on={on} />
    </button>
  );
}
