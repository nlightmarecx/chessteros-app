import { useMemo, useState } from 'react';
import { CATEGORIES, CLUBS, type Club, type ClubCategory } from '../modes/clubs';
import { useLang, useT, type Lang, type T, type Text } from '../i18n/lang';
import { Dialog } from '../components/Dialog';

type SortKey = 'recommended' | 'price-asc' | 'price-desc' | 'rating' | 'name';
const SORTS: { id: SortKey; label: Text }[] = [
  { id: 'recommended', label: { en: 'Recommended', ka: 'რეკომენდებული' } },
  { id: 'rating', label: { en: 'Top rated', ka: 'მაღალი შეფასება' } },
  { id: 'price-asc', label: { en: 'Price: low → high', ka: 'ფასი: ზრდადი' } },
  { id: 'price-desc', label: { en: 'Price: high → low', ka: 'ფასი: კლებადი' } },
  { id: 'name', label: { en: 'Name A–Z', ka: 'სახელი ა–ჰ' } },
];

const stars = (r: number) => '★'.repeat(Math.round(r)) + '☆'.repeat(5 - Math.round(r));

function sortClubs(list: Club[], key: SortKey, lang: Lang) {
  const l = [...list];
  switch (key) {
    case 'rating':
      return l.sort((a, b) => b.rating - a.rating);
    case 'price-asc':
      return l.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return l.sort((a, b) => b.price - a.price);
    case 'name':
      return l.sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang));
    default:
      return l;
  }
}

const ages = (c: Club, t: T) => (c.ages ? t(`Ages ${c.ages}`, `ასაკი: ${c.ages}`) : t('All ages', 'ყველა ასაკი'));

function ClubCard({ club, onPick }: { club: Club; onPick: (c: Club) => void }) {
  const lang = useLang();
  const t = useT();
  return (
    <li className={`club-card${club.promoted ? ' club-card-ad' : ''}`}>
      <span className="crest" style={{ background: club.color }} aria-hidden>
        {club.name[lang].replace(/^[„"]/, '')[0]}
      </span>
      <div className="club-main">
        <div className="club-name">
          {club.promoted && <span className="ad-tag">{t('Ad', 'რეკლამა')}</span>}
          {club.name[lang]}
        </div>
        <div className="club-meta">
          📍 {club.district[lang]} · {club.address[lang]}
        </div>
        <div className="club-meta">
          👤 {club.trainer[lang]} · {ages(club, t)}
        </div>
      </div>
      <div className="club-side">
        <span className="club-price">₾{club.price}/{t('mo', 'თვე')}</span>
        <span className="club-stars" aria-label={t(`${club.rating} out of 5`, `${club.rating} 5-დან`)}>
          {stars(club.rating)} <b>{club.rating.toFixed(1)}</b>
        </span>
      </div>
      <button className="pick-btn" onClick={() => onPick(club)}>
        {t('Pick', 'არჩევა')}
      </button>
    </li>
  );
}

/**
 * A search-engine-style directory of after-school clubs. Promoted clubs (paid placement) show first,
 * like ads in a search engine. Every "Pick" is a lead to send to the club later.
 */
export function ClubsScreen() {
  const lang = useLang();
  const t = useT();
  const [category, setCategory] = useState<ClubCategory>('chess');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('recommended');
  const [picked, setPicked] = useState<Club | null>(null);
  const [requested, setRequested] = useState(false);

  const cat = CATEGORIES.find((c) => c.id === category)!;
  const { ads, organic } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = CLUBS.filter(
      (c) =>
        c.category === category &&
        (!q || [c.name, c.district, c.address, c.trainer].some((f) => `${f.en} ${f.ka}`.toLowerCase().includes(q))),
    );
    // at most two ad slots, always on top; everything else follows the chosen sort
    const ads = matches.filter((c) => c.promoted).slice(0, 2);
    const organic = sortClubs(
      matches.filter((c) => !ads.includes(c)),
      sort,
      lang,
    );
    return { ads, organic };
  }, [category, query, sort, lang]);

  return (
    <main className="directory">
      <div className="directory-panel">
        <header className="directory-head">
          <h1>
            {t('Tutors', 'ტუტორები')} <small>{t(`${cat.label.en} clubs in Tbilisi`, `${cat.noun.ka} თბილისში`)}</small>
          </h1>
          <nav className="cat-tabs" aria-label={t('Club categories', 'წრეების სახეები')}>
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                className={`cat-tab${c.id === category ? ' cat-tab-on' : ''}`}
                onClick={() => setCategory(c.id)}
                aria-pressed={c.id === category}
              >
                <span aria-hidden>{c.icon}</span> {c.label[lang]}
              </button>
            ))}
          </nav>
          <div className="search-row">
            <label className="search-box">
              <span aria-hidden>🔍</span>
              <input
                type="search"
                placeholder={t(`Search ${cat.noun.en}, districts, trainers…`, 'მოძებნე წრე, უბანი, მწვრთნელი…')}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <label className="sort-box">
              {t('Sort', 'დალაგება')}
              <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label[lang]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="result-count">
            {t(
              `${ads.length + organic.length} results${query && ` for "${query}"`}`,
              `ნაპოვნია ${ads.length + organic.length}${query && `: „${query}“`}`,
            )}
          </div>
        </header>

        <ul className="club-list">
          {ads.map((c) => (
            <ClubCard key={c.id} club={c} onPick={setPicked} />
          ))}
          {ads.length > 0 && organic.length > 0 && <li className="list-divider" aria-hidden />}
          {organic.map((c) => (
            <ClubCard key={c.id} club={c} onPick={setPicked} />
          ))}
          {ads.length + organic.length === 0 && <li className="no-results">{t('No clubs match your search.', 'ასეთი წრე ვერ მოიძებნა.')}</li>}
        </ul>
        <p className="directory-note">
          {t('Trainers, prices and ratings are placeholders. Clubs marked Ad are promoted listings.', 'მწვრთნელები, ფასები და შეფასებები პირობითია. „რეკლამა“ აღნიშნავს რეკლამირებულ წრეებს.')}
        </p>
      </div>

      {picked && (
        <Dialog
          title={picked.name[lang]}
          actions={
            requested
              ? [{ label: t('Close', 'დახურვა'), primary: true, onClick: () => (setPicked(null), setRequested(false)) }]
              : [
                  { label: t('Request a free trial', 'უფასო საცდელი გაკვეთილი'), primary: true, onClick: () => setRequested(true) },
                  { label: t('Close', 'დახურვა'), onClick: () => setPicked(null) },
                ]
          }
        >
          {requested ? (
            <p>
              {t('Thanks! The club will contact you about a trial lesson.', 'მადლობა! კლუბი დაგიკავშირდება საცდელი გაკვეთილისთვის.')}{' '}
              <em>{t("(Demo: requests aren't sent yet.)", '(დემო: მოთხოვნა ჯერ არ იგზავნება.)')}</em>
            </p>
          ) : (
            <div className="club-detail">
              <p>
                📍 {picked.district[lang]}: {picked.address[lang]}
              </p>
              <p>👤 {t('Trainer', 'მწვრთნელი')}: {picked.trainer[lang]}</p>
              <p>
                🎂 {ages(picked, t)} · ₾{picked.price}/{t('month', 'თვე')} · {stars(picked.rating)} {picked.rating.toFixed(1)}
              </p>
              {picked.website && (
                <p>
                  🌐{' '}
                  <a href={picked.website} target="_blank" rel="noreferrer">
                    {picked.website.replace(/^https?:\/\//, '')}
                  </a>
                </p>
              )}
            </div>
          )}
        </Dialog>
      )}
    </main>
  );
}
