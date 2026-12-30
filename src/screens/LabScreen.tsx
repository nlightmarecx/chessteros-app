import { useEffect, useRef, useState } from 'react';
import wr from '../assets/pieces-classic/wr.svg';
import wn from '../assets/pieces-classic/wn.svg';
import wb from '../assets/pieces-classic/wb.svg';
import wq from '../assets/pieces-classic/wq.svg';
import wk from '../assets/pieces-classic/wk.svg';
import wp from '../assets/pieces-classic/wp.svg';
import { useLang, useT } from '../i18n/lang';
import { DRAWS_A_DAY, MAX_WORDS, canDraw, draw, drawsLeft, latestDrawing, pick, type DrawError, type Drawing } from '../lab/draw';
import { createLab } from '../lab/scene';
import { MATERIALS, STEPS, VARIANTS, baseWidth, pieceVolume, type MaterialId, type StepId, type VariantId } from '../lab/data';

const SHELF = [wk, wq, wr, wb, wn, wp];
const ROOK = 2;
const SAMPLE_PROMPT = { en: 'A rook that looks like a stone tower from Svaneti', ka: 'ეტლი, რომელიც სვანურ კოშკს ჰგავს' };
const LAYER_MM = 0.05;

/**
 * The Laboratory: design a chess piece, make it castable, mold it, print the mold, cast it.
 * The first step is real: it draws what the player describes (lab/draw.ts). The steps after it are still a
 * clickable concept with one sample piece, and nothing is ordered or saved.
 */
export default function LabScreen() {
  const lang = useLang();
  const t = useT();
  const [step, setStep] = useState<StepId>('concept');
  const [variant, setVariant] = useState<VariantId>('square');
  const [pics, setPics] = useState<Record<string, string>>({});
  const [drawing, setDrawing] = useState<Drawing | null>(latestDrawing); // null = still showing the sample pictures
  const [typed, setTyped] = useState<string | null>(() => latestDrawing()?.words ?? null); // null = the sample words
  const [problem, setProblem] = useState<DrawError | null>(null);
  const [thinking, setThinking] = useState(false);
  const [height, setHeight] = useState(80);
  const [overhangFilled, setOverhang] = useState(false);
  const [windowsFilled, setWindows] = useState(false);
  const [moldOpen, setMoldOpen] = useState(0.8);
  const [printed, setPrinted] = useState(0.45);
  const [maker, setMaker] = useState('diym');
  const [material, setMaterial] = useState<MaterialId>('plaster');
  const [count, setCount] = useState(2);
  const [asked, setAsked] = useState(false);
  const [poured, setPoured] = useState(0);
  const [pouring, setPouring] = useState(false);
  const [unmolded, setUnmolded] = useState(false);
  const [failed, setFailed] = useState(false);

  const host = useRef<HTMLDivElement>(null);
  const lab = useRef<ReturnType<typeof createLab> | null>(null);

  useEffect(() => {
    try {
      lab.current = createLab(host.current!);
    } catch {
      setFailed(true); // no WebGL on this device
      return;
    }
    setPics(lab.current.pictures(VARIANTS.map((v) => v.id)));
    return () => {
      lab.current?.destroy();
      lab.current = null;
    };
  }, []);

  useEffect(() => {
    lab.current?.show({ step, variant, overhangFilled, windowsFilled, moldOpen, printed, poured, unmolded, material });
  }, [step, variant, overhangFilled, windowsFilled, moldOpen, printed, poured, unmolded, material, pics]);

  const words = typed ?? SAMPLE_PROMPT[lang];
  const drawIt = async () => {
    setThinking(true);
    setProblem(null);
    const got = await draw(words.trim());
    if (typeof got === 'string') setProblem(got);
    else setDrawing(got);
    setThinking(false);
  };
  const problems: Record<DrawError, string> = {
    unfit: t('I can’t draw that one. Try another idea!', 'ამას ვერ დავხატავ. სხვა იდეა სცადე!'),
    slow: t('Too many drawings at once. Wait a minute and try again.', 'ერთდროულად ბევრი ნახატია. ერთი წუთი დაიცადე და თავიდან სცადე.'),
    usedup: t('The paint has run out for today. Come back tomorrow!', 'დღეს საღებავი გათავდა. ხვალ დაბრუნდი!'),
    mine: t(`You used your ${DRAWS_A_DAY} drawings for today. Come back tomorrow!`, `დღევანდელი ${DRAWS_A_DAY} ნახატი უკვე გამოიყენე. ხვალ დაბრუნდი!`),
    failed: t('The drawing didn’t work. Try again.', 'დახატვა ვერ მოხერხდა. თავიდან სცადე.'),
    off: t('Drawing isn’t switched on yet.', 'ხატვა ჯერ ჩართული არ არის.'),
  };

  // hold the button to pour
  const full = poured >= 1;
  useEffect(() => {
    if (!pouring || full) return;
    const id = window.setInterval(() => setPoured((p) => Math.min(1, p + 0.012)), 30);
    return () => clearInterval(id);
  }, [pouring, full]);

  const at = STEPS.findIndex((s) => s.id === step);
  const go = (i: number) => {
    setPouring(false);
    setStep(STEPS[i]!.id);
  };
  const next = (label: string) => (
    <button className="wood-btn wood-btn-primary lab-next" onClick={() => go(at + 1)}>
      {label}
    </button>
  );

  const mat = MATERIALS.find((m) => m.id === material)!;
  const gaps = Number(!overhangFilled) + Number(!windowsFilled);
  const layers = Math.round(height / LAYER_MM);
  const grams = Math.ceil((pieceVolume(height) * mat.gramsPerCm3 * count * 1.15) / 10) * 10;

  return (
    <main className="lab">
      <header className="lab-head">
        <h1>
          {t('Laboratory', 'ლაბორატორია')}
        </h1>
        <ol className="lab-steps">
          {STEPS.map((s, i) => (
            <li key={s.id}>
              <button className={i === at ? 'lab-step-on' : i < at ? 'lab-step-done' : ''} onClick={() => go(i)} aria-current={i === at ? 'step' : undefined}>
                <b aria-hidden>{i < at ? '✓' : i + 1}</b>
                {s.label[lang]}
              </button>
            </li>
          ))}
        </ol>
      </header>

      <section className="lab-stage" aria-label={t('Your piece', 'შენი ფიგურა')}>
        <div className="lab-canvas" ref={host} style={{ visibility: step === 'concept' ? 'hidden' : 'visible' }} />
        {failed && <p className="lab-fail">{t('This device can\'t show 3D, so the piece is hidden. The steps still work.', 'ეს მოწყობილობა 3D-ს ვერ აჩვენებს, ამიტომ ფიგურა არ ჩანს. ნაბიჯები მაინც მუშაობს.')}</p>}
        {step === 'concept' && (
          <div className={`lab-pics${thinking ? ' lab-thinking' : ''}`}>
            {drawing?.pictures.map((src, i) => (
              <button key={i} className={i === drawing.picked ? 'lab-pic-on' : ''} onClick={() => setDrawing(pick(i))} aria-pressed={i === drawing.picked}>
                <img className="lab-drawn" src={src} alt={`${drawing.words} ${i + 1}`} draggable={false} />
              </button>
            ))}
            {!drawing && VARIANTS.map((v) => (
              <button key={v.id} className={v.id === variant ? 'lab-pic-on' : ''} onClick={() => setVariant(v.id)} aria-pressed={v.id === variant}>
                {pics[v.id] && <img src={pics[v.id]} alt="" draggable={false} />}
                <span>{v.label[lang]}</span>
              </button>
            ))}
          </div>
        )}
        {step !== 'concept' && drawing && (
          <figure className="lab-mine">
            <img src={drawing.pictures[drawing.picked]} alt={drawing.words} draggable={false} />
            <figcaption>{t('Your picture. Turning it into 3D comes later; this is a sample tower.', 'შენი სურათი. მისი 3D-დ გადაქცევა მოგვიანებით დაემატება. ეს კოშკი ნიმუშია.')}</figcaption>
          </figure>
        )}
        {step !== 'concept' && !failed && <span className="lab-hint">{t('Drag to turn', 'გადააადგილე, რომ მოაბრუნო')}</span>}
      </section>

      <section className="lab-panel">
        {step === 'concept' && (
          <>
            <h2>{t('What will you make?', 'რას შექმნი?')}</h2>
            <label className="lab-field">
              {t('Describe your piece', 'აღწერე შენი ფიგურა')}
              <textarea rows={3} maxLength={MAX_WORDS} value={words} onChange={(e) => setTyped(e.target.value)} disabled={thinking} />
            </label>
            <button className="wood-btn" onClick={() => void drawIt()} disabled={thinking || !words.trim()}>
              {thinking ? t('Drawing…', 'ვხატავ…') : t('Draw 4 new ideas', 'დახატე 4 ახალი იდეა')}
            </button>
            {problem && <p className="lab-problem" role="alert">{problems[problem]}</p>}
            {canDraw ? (
              !problem && (
                <p>
                  {t(
                    `Pick your favorite, or draw again: ${drawsLeft()} left today. A computer draws them. Don’t write your name.`,
                    `აირჩიე საუკეთესო ან თავიდან დახატე: დღეს დაგრჩა ${drawsLeft()}. სურათებს კომპიუტერი ხატავს. შენი სახელი არ დაწერო.`,
                  )}
                </p>
              )
            ) : (
              <p>{t('Pick the picture you like best. You can change the words and draw again.', 'აირჩიე სურათი, რომელიც ყველაზე მეტად მოგწონს. შეგიძლია ტექსტი შეცვალო და თავიდან დახატო.')}</p>
            )}
            {next(drawing ? t('See the next steps', 'ნახე შემდეგი ნაბიჯები') : t('Make it 3D', 'გადააქციე 3D-დ'))}
          </>
        )}

        {step === 'sculpt' && (
          <>
            <h2>{drawing ? t('A sample tower in 3D', 'ნიმუში კოშკი 3D-ში') : t('Your picture is now 3D', 'შენი სურათი უკვე 3D-ა')}</h2>
            <label className="lab-field">
              <span>
                {t('Height', 'სიმაღლე')} <b>{height} {t('mm', 'მმ')}</b>
              </span>
              <input type="range" min={50} max={110} step={5} value={height} onChange={(e) => setHeight(+e.target.value)} />
            </label>
            <p>
              {t(
                `The base is ${baseWidth(height)} mm wide, so it suits board squares of about ${Math.round(baseWidth(height) / 0.75)} mm.`,
                `ძირის სიგანე ${baseWidth(height)} მმ-ია, ამიტომ დაახლოებით ${Math.round(baseWidth(height) / 0.75)} მმ-იან უჯრებს უხდება.`,
              )}
            </p>
            <button className="wood-btn" onClick={() => go(0)}>
              {t('Back to pictures', 'სურათებზე დაბრუნება')}
            </button>
            {next(t('Check the gaps', 'შეამოწმე ღრიჭოები'))}
          </>
        )}

        {step === 'fill' && (
          <>
            <h2>{gaps ? t(`${gaps} ${gaps === 1 ? 'spot' : 'spots'} would get stuck`, `${gaps} ადგილი გაიჭედება`) : t('Ready for a mold', 'ყალიბისთვის მზადაა')}</h2>
            <p>
              {gaps
                ? t('The mold can’t slide off the red parts. Fill them so the piece comes out clean.', 'ყალიბი წითელ ადგილებს ვერ მოსცილდება. შეავსე ისინი, რომ ფიგურა სუფთად ამოვიდეს.')
                : t('Every gap is filled, so the mold can slide off.', 'ყველა ღრიჭო შევსებულია, ყალიბი ადვილად მოსცილდება.')}
            </p>
            <button className="lab-switch" role="switch" aria-checked={overhangFilled} onClick={() => setOverhang(!overhangFilled)}>
              <span>{t('Gaps under the top', 'ღრიჭოები თავის ქვეშ')}</span>
              <i aria-hidden />
            </button>
            <button className="lab-switch" role="switch" aria-checked={windowsFilled} onClick={() => setWindows(!windowsFilled)}>
              <span>{t('Side windows', 'გვერდითი ფანჯრები')}</span>
              <i aria-hidden />
            </button>
            {gaps > 0 ? (
              <button className="wood-btn wood-btn-primary lab-next" onClick={() => (setOverhang(true), setWindows(true))}>
                {t('Fill them all', 'შეავსე ყველა')}
              </button>
            ) : (
              next(t('Make the mold', 'გააკეთე ყალიბი'))
            )}
          </>
        )}

        {step === 'mold' && (
          <>
            <h2>{t('A mold in two halves', 'ორნაწილიანი ყალიბი')}</h2>
            <label className="lab-field">
              {t('Close and open it', 'დახურე და გახსენი')}
              <input type="range" min={0} max={1} step={0.01} value={moldOpen} onChange={(e) => setMoldOpen(+e.target.value)} />
            </label>
            <ul>
              <li>{t('Pins line the halves up', 'ღეროები ორ ნახევარს ასწორებს')}</li>
              <li>{t('You pour through the hole on top', 'ასხამ ზედა ნახვრეტიდან')}</li>
              <li>{t('Use it again for the second rook', 'მეორე ეტლისთვისაც გამოგადგება')}</li>
            </ul>
            {gaps > 0 && (
              <button className="lab-warn" onClick={() => go(2)}>
                {t(`${gaps} ${gaps === 1 ? 'gap is' : 'gaps are'} still open. Go back and fill`, `${gaps} ღრიჭო ისევ ღიაა. დაბრუნდი და შეავსე`)}
              </button>
            )}
            {next(t('Print it', 'დაბეჭდე'))}
          </>
        )}

        {step === 'print' && (
          <>
            <h2>{t('Who prints the mold?', 'ვინ დაბეჭდავს ყალიბს?')}</h2>
            <div className="lab-options" role="radiogroup" aria-label={t('Who prints the mold', 'ვინ დაბეჭდავს ყალიბს')}>
              {[
                ['diym', t('Print it for me', 'თქვენ დამიბეჭდეთ'), t('The mold arrives by post', 'ყალიბი ფოსტით მოვა')],
                ['home', t('My own printer', 'ჩემი პრინტერი'), t('Get the print file', 'მიიღე საბეჭდი ფაილი')],
                ['near', t('A printer near me', 'პრინტერი ჩემთან ახლოს'), t('Find a workshop or school', 'იპოვე სახელოსნო ან სკოლა')],
              ].map(([id, label, note]) => (
                <button key={id} role="radio" aria-checked={maker === id} onClick={() => setMaker(id!)}>
                  <b>{label}</b>
                  <small>{note}</small>
                </button>
              ))}
            </div>
            <label className="lab-field">
              <span>
                {t('Layer', 'შრე')} <b>{Math.round(layers * printed).toLocaleString('en-US')}</b> {t('of', '/')} {layers.toLocaleString('en-US')}
              </span>
              <input type="range" min={0} max={1} step={0.01} value={printed} onChange={(e) => setPrinted(+e.target.value)} />
            </label>
            {next(t('Choose materials', 'აირჩიე მასალა'))}
          </>
        )}

        {step === 'materials' && (
          <>
            <h2>{t('What is it made of?', 'რისგან იქნება?')}</h2>
            <div className="lab-swatches" role="radiogroup" aria-label={t('Material', 'მასალა')}>
              {MATERIALS.map((m) => (
                <button key={m.id} role="radio" aria-checked={m.id === material} onClick={() => (setMaterial(m.id), setAsked(false))}>
                  <i style={{ background: m.swatch }} aria-hidden />
                  {m.label[lang]}
                </button>
              ))}
            </div>
            <p>
              {mat.feel[lang]}. <b className={mat.adultOnly ? 'lab-adult' : ''}>{mat.safety[lang]}.</b>
            </p>
            <div className="lab-basket">
              <div className="lab-count">
                <span>{t('Pieces to cast', 'რამდენს ჩამოასხამ')}</span>
                <button onClick={() => setCount(Math.max(1, count - 1))} disabled={count === 1} aria-label={t('One less', 'ერთით ნაკლები')}>
                  −
                </button>
                <b>{count}</b>
                <button onClick={() => setCount(Math.min(32, count + 1))} disabled={count === 32} aria-label={t('One more', 'ერთით მეტი')}>
                  +
                </button>
              </div>
              <div>
                {mat.label[lang]}, {t('about', 'დაახლოებით')} {grams.toLocaleString('en-US')} {t('g', 'გ')}
              </div>
              <div>{t('Gloves, mixing cup, mold release', 'ხელთათმანი, სარევი ჭიქა, ყალიბის საცხი')}</div>
            </div>
            {asked ? next(t('Start casting', 'დაიწყე ჩამოსხმა')) : (
              <button className="wood-btn wood-btn-primary lab-next" onClick={() => setAsked(true)}>
                {t('Ask a parent to order', 'სთხოვე მშობელს შეკვეთა')}
              </button>
            )}
          </>
        )}

        {step === 'cast' && (
          <>
            <h2>{unmolded ? t('You made a real rook!', 'ნამდვილი ეტლი შექმენი!') : full ? t('Now let it set', 'ახლა გამაგრდეს') : t('Pour it in', 'ჩაასხი')}</h2>
            {!full && (
              <>
                <p>
                  {t(
                    `Mix the ${mat.label.en.toLowerCase()} until it is smooth. Then pour slowly, so no bubbles stay inside.`,
                    `კარგად აურიე მასალა (${mat.label.ka}), სანამ ერთგვაროვანი გახდება. მერე ნელა ჩაასხი, რომ შიგნით ბუშტუკები არ დარჩეს.`,
                  )}
                </p>
                <div className="lab-meter" aria-label={t(`${Math.round(poured * 100)}% full`, `სავსეა ${Math.round(poured * 100)}%`)}>
                  <i style={{ width: `${poured * 100}%` }} />
                </div>
                <button
                  className="wood-btn wood-btn-primary lab-next lab-pour"
                  onPointerDown={() => setPouring(true)}
                  onPointerUp={() => setPouring(false)}
                  onPointerLeave={() => setPouring(false)}
                  onPointerCancel={() => setPouring(false)}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setPouring(true)}
                  onKeyUp={() => setPouring(false)}
                >
                  {pouring ? t('Pouring…', 'ვასხამ…') : t('Hold to pour', 'დააჭირე და ჩაასხი')}
                </button>
              </>
            )}
            {full && !unmolded && (
              <>
                <p>
                  {t(`${mat.label.en} needs ${mat.wait.en}. We’ll send you a message when it’s time.`, `გამაგრებას ${mat.wait.ka} სჭირდება. როცა დრო მოვა, შეტყობინებას გამოგიგზავნით.`)}
                </p>
                <button className="wood-btn wood-btn-primary lab-next" onClick={() => setUnmolded(true)}>
                  {t('Open the mold', 'გახსენი ყალიბი')}
                </button>
              </>
            )}
            {unmolded && (
              <>
                <p>{t('It goes on your shelf, and you can play with it on the board in Chess.', 'ის შენს თაროზე დაიდება და ჭადრაკში დაფაზე ითამაშებ.')}</p>
                <button className="wood-btn" onClick={() => (setPoured(0), setUnmolded(false))}>
                  {t('Cast another', 'ჩამოასხი კიდევ ერთი')}
                </button>
                <button className="wood-btn wood-btn-primary lab-next" onClick={() => (setPoured(0), setUnmolded(false), go(0))}>
                  {t('Start a new piece', 'დაიწყე ახალი ფიგურა')}
                </button>
              </>
            )}
          </>
        )}
      </section>

      <footer className="lab-shelf">
        <span>{t('My set', 'ჩემი ნაკრები')}</span>
        {SHELF.map((src, i) => (
          <img key={src} src={src} alt="" className={i === ROOK ? (unmolded ? 'lab-made' : 'lab-making') : ''} />
        ))}
        <b>{t(`${unmolded ? 1 : 0} of 6 made`, `მზადაა ${unmolded ? 1 : 0} / 6`)}</b>
        <small>{canDraw ? t('The pictures are real. The steps after them still show one sample piece, and nothing is ordered.', 'სურათები ნამდვილად იხატება. შემდეგი ნაბიჯები ჯერ ერთ ნიმუშს აჩვენებს და არაფერი შეიკვეთება.') : t('Concept with one sample piece. Nothing is generated or ordered yet.', 'ეს ჯერ მხოლოდ იდეაა ერთი ნიმუშით. არაფერი იქმნება და არაფერი შეიკვეთება.')}</small>
      </footer>
    </main>
  );
}
