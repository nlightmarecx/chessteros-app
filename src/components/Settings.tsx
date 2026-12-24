import { useEffect, useState } from 'react';
import padSettings from '../assets/game/pad-settings.webp';
import padSettingsOn from '../assets/game/pad-settings-on.webp';
import { isSoundOn, play, setSoundOn } from '../game/sound';
import { Dialog } from './Dialog';
import { SpeakerIcon } from './Icons';
import { PadArt } from './PadArt';

export function SettingsButton({ open, onClick }: { open: boolean; onClick: () => void }) {
  return (
    <button className={`settings-pad${open ? ' pad-on' : ''}`} onClick={onClick} aria-label="Settings" aria-haspopup="dialog">
      <PadArt pad={{ art: padSettings, artOn: padSettingsOn }} />
    </button>
  );
}

export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const [sound, setSound] = useState(isSoundOn);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const toggleSound = () => {
    setSoundOn(!sound);
    setSound(!sound);
    if (!sound) play('select');
  };

  return (
    <Dialog title="Settings" actions={[{ label: 'Done', onClick: onClose, primary: true }]}>
      <button className="setting-row" role="switch" aria-checked={sound} onClick={toggleSound}>
        <SpeakerIcon on={sound} className="setting-icon" />
        <span>Sound</span>
        <span className="setting-switch" aria-hidden />
      </button>
    </Dialog>
  );
}
