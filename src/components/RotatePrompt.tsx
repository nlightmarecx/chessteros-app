import { useLang } from '../i18n/lang';
import { FULLSCREEN, ROTATE } from '../i18n/strings';

/** Android: full screen, turned to landscape. iPhones can't do either, so they don't get the button. */
async function goLandscape() {
  try {
    await document.documentElement.requestFullscreen();
    await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape');
  } catch {
    /* refused: turning the phone still works */
  }
}

/** Shown (via CSS media query) when a phone/tablet is held in portrait. */
export function RotatePrompt() {
  const lang = useLang();
  return (
    <div className="rotate-prompt" aria-live="polite">
      <svg viewBox="0 0 100 100" className="rotate-phone" aria-hidden>
        <rect x="32" y="14" width="36" height="66" rx="7" fill="none" stroke="currentColor" strokeWidth="5" />
        <circle cx="50" cy="71" r="3" fill="currentColor" />
        <path d="M80 40a32 32 0 0 1-6 34" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        <path d="M70 70l4 6 7-3" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      </svg>
      <p>{ROTATE[lang]}</p>
      {document.fullscreenEnabled && (
        <button className="rotate-full" onClick={() => void goLandscape()}>
          {FULLSCREEN[lang]}
        </button>
      )}
    </div>
  );
}
