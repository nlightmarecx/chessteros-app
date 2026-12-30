import { useEffect, useState } from 'react';
import padSettings from '../assets/game/pad-settings.webp';
import padSettingsOn from '../assets/game/pad-settings-on.webp';
import { isSoundOn, play, setSoundOn } from '../game/sound';
import { useT } from '../i18n/lang';
import { resetProgress } from '../game/reset';
import { Dialog } from './Dialog';
import { SpeakerIcon } from './Icons';
import { LangSwitch } from './LangSwitch';

export function SettingsButton({ open, onClick }: { open: boolean; onClick: () => void }) {
  const t = useT();
  return (
    <button className={`settings-pad${open ? ' pad-on' : ''}`} onClick={onClick} aria-label={t('Settings', 'პარამეტრები')} aria-haspopup="dialog">
      <img className="pad-art" src={padSettings} alt="" draggable={false} />
      <img className="pad-art-on" src={padSettingsOn} alt="" draggable={false} />
    </button>
  );
}

export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const [sound, setSound] = useState(isSoundOn);
  const t = useT();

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
        title={t('Start from zero?', 'თავიდან დავიწყოთ?')}
        actions={[
          { label: t('Keep my progress', 'არა, დამიტოვე პროგრესი'), onClick: () => setConfirming(false), primary: true },
          { label: t('Start over', 'თავიდან დაწყება'), onClick: resetProgress },
        ]}
      >
        <p className="reset-text">{t('Your Elo, XP, hearts, map levels and house points go back to the start, and you take the starting test again. This can\'t be undone.', 'შენი Elo, XP, გულები, რუკის დონეები და სახლის ქულები საწყისზე დაბრუნდება და საწყის ტესტს თავიდან გაივლი. ამას ვეღარ გააუქმებ.')}</p>
      </Dialog>
    );

  return (
    <Dialog title={t('Settings', 'პარამეტრები')} actions={[{ label: t('Done', 'მზადაა'), onClick: onClose, primary: true }]}>
      <button className="setting-row" role="switch" aria-checked={sound} onClick={toggleSound}>
        <SpeakerIcon on={sound} className="setting-icon" />
        <span>{t('Sound', 'ხმა')}</span>
        <span className="setting-switch" aria-hidden />
      </button>
      <div className="setting-row">
        <span className="setting-icon setting-lang" aria-hidden>
          Aა
        </span>
        <span>{t('Language', 'ენა')}</span>
        <LangSwitch />
      </div>
      <button className="setting-row" onClick={() => setConfirming(true)}>
        <span className="setting-icon setting-reset" aria-hidden>
          ↺
        </span>
        <span>{t('Start over', 'თავიდან დაწყება')}</span>
      </button>
    </Dialog>
  );
}
