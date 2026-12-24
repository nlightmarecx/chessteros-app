import { useMemo, useState } from 'react';
import { CATEGORIES, CLUBS, type Club, type ClubCategory } from '../modes/clubs';
import { Dialog } from '../components/Dialog';

type SortKey = 'recommended' | 'price-asc' | 'price-desc' | 'rating' | 'name';
const SORTS: { id: SortKey; label: string }[] = [
  { id: 'recommended', label: 'Recommended' },
  { id: 'rating', label: 'Top rated' },
  { id: 'price-asc', label: 'Price: low → high' },
  { id: 'price-desc', label: 'Price: high → low' },
  { id: 'name', label: 'Name A–Z' },
];

const stars = (r: number) => '★'.repeat(Math.round(r)) + '☆'.repeat(5 - Math.round(r));

function sortClubs(list: Club[], key: SortKey) {
  const l = [...list];
  switch (key) {
    case 'rating':
      return l.sort((a, b) => b.rating - a.rating);
    case 'price-asc':
      return l.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return l.sort((a, b) => b.price - a.price);
    case 'name':
      return l.sort((a, b) => a.name.localeCompare(b.name));
    default:
      return l;
  }
}

function ClubCard({ club, onPick }: { club: Club; onPick: (c: Club) => void }) {
  return (
    <li className={`club-card${club.promoted ? ' club-card-ad' : ''}`}>
      <span className="crest" style={{ background: club.color }} aria-hidden>
        {club.name[0]}
      </span>
      <div className="club-main">
        <div className="club-name">
          {club.promoted && <span className="ad-tag">Ad</span>}
          {club.name}
        </div>
        <div className="club-meta">
          📍 {club.district} · {club.address}
        </div>
        <div className="club-meta">
          👤 {club.trainer} · Ages {club.ages}
        </div>
      </div>
      <div className="club-side">
        <span className="club-price">₾{club.price}/mo</span>
        <span className="club-stars" aria-label={`${club.rating} out of 5`}>
          {stars(club.rating)} <b>{club.rating.toFixed(1)}</b>
        </span>
      </div>
      <button className="pick-btn" onClick={() => onPick(club)}>
        Pick
      </button>
    </li>
  );
}

/**
 * A search-engine-style directory of after-school clubs. Promoted clubs (paid placement) show first,
 * like ads in a search engine. Every "Pick" is a lead to send to the club later.
 */
export function ClubsScreen() {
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
        (!q || [c.name, c.district, c.address, c.trainer].some((f) => f.toLowerCase().includes(q))),
    );
    // at most two ad slots, always on top; everything else follows the chosen sort
    const ads = matches.filter((c) => c.promoted).slice(0, 2);
    const organic = sortClubs(
      matches.filter((c) => !ads.includes(c)),
      sort,
    );
    return { ads, organic };
  }, [category, query, sort]);

  return (
    <main className="directory">
      <div className="directory-panel">
        <header className="directory-head">
          <h1>
            Get Tutors <small>{cat.label} clubs in Tbilisi</small>
          </h1>
          <nav className="cat-tabs" aria-label="Club categories">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                className={`cat-tab${c.id === category ? ' cat-tab-on' : ''}`}
                onClick={() => setCategory(c.id)}
                aria-pressed={c.id === category}
              >
                <span aria-hidden>{c.icon}</span> {c.label}
              </button>
            ))}
          </nav>
          <div className="search-row">
            <label className="search-box">
              <span aria-hidden>🔍</span>
              <input
                type="search"
                placeholder={`Search ${cat.noun}, districts, trainers…`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <label className="sort-box">
              Sort
              <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="result-count">
            {ads.length + organic.length} results{query && ` for "${query}"`}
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
          {ads.length + organic.length === 0 && <li className="no-results">No clubs match your search.</li>}
        </ul>
        <p className="directory-note">
          Trainers, prices and ratings are placeholders. Clubs marked <b>Ad</b> are promoted listings.
        </p>
      </div>

      {picked && (
        <Dialog
          title={picked.name}
          actions={
            requested
              ? [{ label: 'Close', primary: true, onClick: () => (setPicked(null), setRequested(false)) }]
              : [
                  { label: 'Request a free trial', primary: true, onClick: () => setRequested(true) },
                  { label: 'Close', onClick: () => setPicked(null) },
                ]
          }
        >
          {requested ? (
            <p>
              Thanks! The club will contact you about a trial lesson. <em>(Demo: requests aren't sent yet.)</em>
            </p>
          ) : (
            <div className="club-detail">
              <p>
                📍 {picked.district}: {picked.address}
              </p>
              <p>👤 Trainer: {picked.trainer}</p>
              <p>
                🎂 Ages {picked.ages} · ₾{picked.price}/month · {stars(picked.rating)} {picked.rating.toFixed(1)}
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
