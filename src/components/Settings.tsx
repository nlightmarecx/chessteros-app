import { useEffect, useState } from 'react';
import padSettings from '../assets/game/pad-settings.webp';
import padSettingsOn from '../assets/game/pad-settings-on.webp';
import { isSoundOn, play, setSoundOn } from '../game/sound';
import { setLang, useLang } from '../i18n/lang';
import { LANGUAGE } from '../i18n/strings';
import { resetProgress } from '../game/reset';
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
  const lang = useLang();

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const [confirming, setConfirming] = useState(false);

  const toggleSound = () => {
    setSoundOn(!sound);
    setSound(!sound);
    if (!sound) play('select');
  };

  if (confirming)
    return (
      <Dialog
        title="Start from zero?"
        actions={[
          { label: 'Keep my progress', onClick: () => setConfirming(false), primary: true },
          { label: 'Start over', onClick: resetProgress },
        ]}
      >
        <p className="reset-text">Your Elo, XP, hearts, map levels and house points go back to the start, and you take the starting test again. This can't be undone.</p>
      </Dialog>
    );

  return (
    <Dialog title="Settings" actions={[{ label: 'Done', onClick: onClose, primary: true }]}>
      <button className="setting-row" role="switch" aria-checked={sound} onClick={toggleSound}>
        <SpeakerIcon on={sound} className="setting-icon" />
        <span>Sound</span>
        <span className="setting-switch" aria-hidden />
      </button>
      <div className="setting-row">
        <span className="setting-icon setting-lang" aria-hidden>
          Aა
        </span>
        <span>{LANGUAGE[lang]}</span>
        <div className="lang-switch" role="group" aria-label={LANGUAGE[lang]}>
          {(['en', 'ka'] as const).map((l) => (
            <button key={l} className={lang === l ? 'lang-on' : ''} aria-pressed={lang === l} onClick={() => setLang(l)}>
              {l === 'en' ? 'EN' : 'ქარ'}
            </button>
          ))}
        </div>
      </div>
      <button className="setting-row" onClick={() => setConfirming(true)}>
        <span className="setting-icon setting-reset" aria-hidden>
          ↺
        </span>
        <span>Start over</span>
      </button>
    </Dialog>
  );
}
