import { useState } from 'react';
import { HOUSES, getMyHouse, setMyHouse, type House } from '../modes/houses';
import { SORT_QUESTIONS, sortIntoHouse } from '../modes/sorting';
import { thisMonth, useProgress } from '../game/progress';
import { useLang, useT } from '../i18n/lang';
import valley from '../assets/houses/podium/valley.webp';

const MONTH = new Date().toLocaleString('en-US', { month: 'long' });
/** in Georgian with the ending of "of December" */
const MONTH_KA = ['იანვრის', 'თებერვლის', 'მარტის', 'აპრილის', 'მაისის', 'ივნისის', 'ივლისის', 'აგვისტოს', 'სექტემბრის', 'ოქტომბრის', 'ნოემბრის', 'დეკემბრის'][new Date().getMonth()];
/** "of …" for a full name: ჭავჭავაძე becomes ჭავჭავაძის, ვაჟა-ფშაველა becomes ვაჟა-ფშაველას */
const kaGenitive = (name: string) => (/[ეი]$/.test(name) ? name.slice(0, -1) + 'ის' : name + 'ს');
const houseName = (h: House) => ({ en: `House ${h.name.en}`, ka: `${h.kaOf} სახლი` });

/** Five hanging house banners with their figure and this month's points (the House Cup). */
export function HousesScreen() {
  const lang = useLang();
  const t = useT();
  const [mine, setMine] = useState<House | null>(() => getMyHouse());
  const progress = useProgress();
  const myPoints = progress.housePoints[thisMonth()] ?? 0;

  if (!mine) return <SortingCeremony onSorted={(h) => setMine(h)} />;

  const points = (h: House) => h.points + (h.id === mine.id ? myPoints : 0);
  const ranked = [...HOUSES].sort((a, b) => points(b) - points(a));
  const leader = ranked[0];

  return (
    <main className="houses cup" style={{ backgroundImage: `url(${valley})` }}>
      <header className="cup-head">
        <h1 className="sr-only">{t('House Cup', 'სახლების თასი')}</h1>
        <p>
          <b>{t(`${MONTH} House Cup.`, `${MONTH_KA} სახლების თასი.`)}</b>{' '}
          {t('Every puzzle and every Duel earns points for your house. You:', 'ყოველი ამოცანა და დუელი შენს სახლს ქულებს მატებს. შენ:')}{' '}
          <b>+{myPoints.toLocaleString('en-US')}</b> {t(`for ${mine.name.en}`, `${mine.kaOf}თვის`)}
        </p>
      </header>
      <div className="cup-row">
        {HOUSES.map((h) => {
          const isMine = mine.id === h.id;
          const isLeader = h.id === leader.id;
          return (
            <section
              key={h.id}
              className={`cup-house${isLeader ? ' cup-leader' : ''}${isMine ? ' cup-mine' : ''}`}
              style={{ ['--ink' as string]: h.text, ['--cloth' as string]: h.cloth }}
            >
              <div className="cup-pair">
                <div className="cup-banner">
                  <div className="cup-title">
                    {isLeader && (
                      <span className="cup-lead">
                        <span className="spark">✦</span> {t('Leader', 'ლიდერი')} <span className="spark">✦</span>
                      </span>
                    )}
                    <h2 className="cup-name">{houseName(h)[lang]}</h2>
                    <span className="cup-points">{points(h).toLocaleString('en-US')} {t('points', 'ქულა')}</span>
                  </div>
                  <img className="cup-banner-art" src={h.banner} alt="" draggable={false} />
                </div>
                <img className="cup-figure" src={h.avatar} alt={h.figure[lang]} title={h.figure[lang]} draggable={false} />
              </div>
              <div className="cup-you" aria-hidden={!isMine}>
                <span className="cup-you-label">{t('Your House', 'შენი სახლი')}</span>
                <span className="cup-you-bar">{houseName(h)[lang]}</span>
              </div>
            </section>
          );
        })}
      </div>
      <p className="directory-note cup-note">{t('Other houses\' points are placeholders until there\'s a backend.', 'სხვა სახლების ქულები ჯერ პირობითია.')}</p>
    </main>
  );
}

/** First visit: a few questions, then the house is chosen for you, for good. */
function SortingCeremony({ onSorted }: { onSorted: (h: House) => void }) {
  const lang = useLang();
  const t = useT();
  const [step, setStep] = useState(-1); // -1 = intro, 0..n-1 = questions
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<House | null>(null);

  const answer = (a: number) => {
    const next = [...answers, a];
    setAnswers(next);
    if (next.length < SORT_QUESTIONS.length) setStep(step + 1);
    else {
      const h = sortIntoHouse(next);
      setMyHouse(h.id);
      setResult(h);
    }
  };

  if (result)
    return (
      <main className="houses sorting sorting-bg" style={{ backgroundImage: `url(${valley})` }}>
        <div className="sorting-reveal" style={{ ['--ink' as string]: result.text }}>
          <img className="sorting-figure" src={result.avatar} alt={result.figure[lang]} draggable={false} />
          <div className="sorting-card">
            <p className="sorting-kicker">{t('Welcome to', 'კეთილი იყოს შენი მობრძანება')}</p>
            <h1 className="sorting-house">{houseName(result)[lang]}</h1>
            <p className="sorting-motto">{t(`“${result.motto.en}”`, `„${result.motto.ka}“`)}</p>
            <p>
              {t(
                `Named after ${result.figure.en}. Every puzzle you solve and every Duel your Hero plays now earns points for ${result.name.en}. This is your house for good.`,
                `სახლს ${kaGenitive(result.figure.ka)} სახელი ჰქვია. ყოველი ამოხსნილი ამოცანა და შენი გმირის ყოველი დუელი ახლა ${result.kaOf} სახლს ქულებს მატებს. ეს სახლი სამუდამოდ შენია.`,
              )}
            </p>
            <button className="wood-btn wood-btn-primary" onClick={() => onSorted(result)}>
              {t('See the House Cup', 'ნახე სახლების თასი')}
            </button>
          </div>
        </div>
      </main>
    );

  if (step < 0)
    return (
      <main className="houses sorting sorting-bg" style={{ backgroundImage: `url(${valley})` }}>
        <div className="sorting-figures" aria-hidden="true">
          {HOUSES.map((h) => (
            <img key={h.id} src={h.avatar} alt="" draggable={false} />
          ))}
        </div>
        <div className="sorting-card">
          <h1 className="sorting-house">{t('The Sorting', 'განაწილება')}</h1>
          <p>{t(
              `Five great Georgians lead the five houses. Answer ${SORT_QUESTIONS.length} quick questions and find out which house is yours.`,
              `ხუთ სახლს ხუთი დიდი ქართველი მიუძღვის. უპასუხე ${SORT_QUESTIONS.length} მოკლე კითხვას და გაიგე, რომელი სახლია შენი.`,
            )}</p>
          <p className="sorting-warn">{t('Choose honestly: your house is for life, and you can never switch.', 'გულწრფელად აირჩიე: სახლი სამუდამოა და ვერასდროს შეცვლი.')}</p>
          <button className="wood-btn wood-btn-primary" onClick={() => setStep(0)}>
            {t('Begin', 'დაწყება')}
          </button>
        </div>
      </main>
    );

  const q = SORT_QUESTIONS[step];
  return (
    <main className="houses sorting sorting-bg" style={{ backgroundImage: `url(${valley})` }}>
      <div className="sorting-card sorting-q">
        <p className="sorting-kicker">
          {t(`Question ${step + 1} of ${SORT_QUESTIONS.length}`, `კითხვა ${step + 1} / ${SORT_QUESTIONS.length}`)}
        </p>
        <h1 className="sorting-question">{q.q[lang]}</h1>
        <div className="sorting-answers">
          {q.answers.map((a, i) => (
            <button key={a.text.en} className="sorting-answer" onClick={() => answer(i)}>
              {a.text[lang]}
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}
