import { setLang, useLang } from '../i18n/lang';

/** English or Georgian, in Settings. */
export function LangSwitch() {
  const lang = useLang();
  return (
    <div className="lang-switch" role="group" aria-label="Language / ენა">
      {(['en', 'ka'] as const).map((l) => (
        <button key={l} className={lang === l ? 'lang-on' : ''} aria-pressed={lang === l} aria-label={l === 'en' ? 'English' : 'ქართული'} onClick={() => setLang(l)}>
          {l === 'en' ? 'EN' : 'ქარ'}
        </button>
      ))}
    </div>
  );
}

/** The same at the foot of the menu: one button, so a small phone has a big enough place to tap. */
export function LangToggle() {
  const lang = useLang();
  return (
    <button className="lang-switch" onClick={() => setLang(lang === 'ka' ? 'en' : 'ka')} aria-label={lang === 'ka' ? 'Switch to English' : 'ქართულად გადართვა'}>
      <span className={lang === 'en' ? 'lang-on' : ''}>EN</span>
      <span className={lang === 'ka' ? 'lang-on' : ''}>ქარ</span>
    </button>
  );
}
