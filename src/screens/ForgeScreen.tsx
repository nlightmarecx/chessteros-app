import { useEffect, useRef, useState } from 'react';
import wr from '../assets/pieces-classic/wr.svg';
import wn from '../assets/pieces-classic/wn.svg';
import wb from '../assets/pieces-classic/wb.svg';
import wq from '../assets/pieces-classic/wq.svg';
import wk from '../assets/pieces-classic/wk.svg';
import wp from '../assets/pieces-classic/wp.svg';
import { createForge } from '../forge/scene';
import { MATERIALS, STEPS, VARIANTS, baseWidth, pieceVolume, type MaterialId, type StepId, type VariantId } from '../forge/data';

const SHELF = [wk, wq, wr, wb, wn, wp];
const ROOK = 2;
const SAMPLE_PROMPT = 'A rook that looks like a stone tower from Svaneti';
const LAYER_MM = 0.05;

/**
 * სამჭედლო, the Forge: design a chess piece, make it castable, mold it, print the mold, cast it.
 * This is a clickable UI concept: one sample piece, and nothing is generated, ordered or saved.
 */
export default function ForgeScreen() {
  const [step, setStep] = useState<StepId>('imagine');
  const [variant, setVariant] = useState<VariantId>('square');
  const [pics, setPics] = useState<Record<string, string>>({});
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
  const forge = useRef<ReturnType<typeof createForge> | null>(null);

  useEffect(() => {
    try {
      forge.current = createForge(host.current!);
    } catch {
      setFailed(true); // no WebGL on this device
      return;
    }
    setPics(forge.current.pictures(VARIANTS.map((v) => v.id)));
    return () => {
      forge.current?.destroy();
      forge.current = null;
    };
  }, []);

  useEffect(() => {
    forge.current?.show({ step, variant, overhangFilled, windowsFilled, moldOpen, printed, poured, unmolded, material });
  }, [step, variant, overhangFilled, windowsFilled, moldOpen, printed, poured, unmolded, material, pics]);

  useEffect(() => {
    if (!thinking) return;
    const id = window.setTimeout(() => setThinking(false), 1400); // stands in for the picture generator
    return () => clearTimeout(id);
  }, [thinking]);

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
    <button className="wood-btn wood-btn-primary forge-next" onClick={() => go(at + 1)}>
      {label}
    </button>
  );

  const mat = MATERIALS.find((m) => m.id === material)!;
  const gaps = Number(!overhangFilled) + Number(!windowsFilled);
  const layers = Math.round(height / LAYER_MM);
  const grams = Math.ceil((pieceVolume(height) * mat.gramsPerCm3 * count * 1.15) / 10) * 10;

  return (
    <main className="forge">
      <header className="forge-head">
        <h1>
          Forge <span lang="ka">სამჭედლო</span>
        </h1>
        <ol className="forge-steps">
          {STEPS.map((s, i) => (
            <li key={s.id}>
              <button className={i === at ? 'forge-step-on' : i < at ? 'forge-step-done' : ''} onClick={() => go(i)} aria-current={i === at ? 'step' : undefined}>
                <b aria-hidden>{i < at ? '✓' : i + 1}</b>
                {s.label}
              </button>
            </li>
          ))}
        </ol>
      </header>

      <section className="forge-stage" aria-label="Your piece">
        <div className="forge-canvas" ref={host} style={{ visibility: step === 'imagine' ? 'hidden' : 'visible' }} />
        {failed && <p className="forge-fail">This device can't show 3D, so the piece is hidden. The steps still work.</p>}
        {step === 'imagine' && (
          <div className={`forge-pics${thinking ? ' forge-thinking' : ''}`}>
            {VARIANTS.map((v) => (
              <button key={v.id} className={v.id === variant ? 'forge-pic-on' : ''} onClick={() => setVariant(v.id)} aria-pressed={v.id === variant}>
                {pics[v.id] && <img src={pics[v.id]} alt="" draggable={false} />}
                <span>{v.label}</span>
              </button>
            ))}
          </div>
        )}
        {step !== 'imagine' && !failed && <span className="forge-hint">Drag to turn</span>}
      </section>

      <section className="forge-panel">
        {step === 'imagine' && (
          <>
            <h2>What will you make?</h2>
            <label className="forge-field">
              Describe your piece
              <textarea rows={3} defaultValue={SAMPLE_PROMPT} />
            </label>
            <button className="wood-btn" onClick={() => setThinking(true)} disabled={thinking}>
              {thinking ? 'Drawing…' : 'Draw 4 new ideas'}
            </button>
            <p>Pick the picture you like best. You can change the words and draw again.</p>
            {next('Make it 3D')}
          </>
        )}

        {step === 'sculpt' && (
          <>
            <h2>Your picture is now 3D</h2>
            <label className="forge-field">
              <span>
                Height <b>{height} mm</b>
              </span>
              <input type="range" min={50} max={110} step={5} value={height} onChange={(e) => setHeight(+e.target.value)} />
            </label>
            <p>
              The base is {baseWidth(height)} mm wide, so it suits board squares of about {Math.round(baseWidth(height) / 0.75)} mm.
            </p>
            <button className="wood-btn" onClick={() => go(0)}>
              Back to pictures
            </button>
            {next('Check the gaps')}
          </>
        )}

        {step === 'fill' && (
          <>
            <h2>{gaps ? `${gaps} ${gaps === 1 ? 'spot' : 'spots'} would get stuck` : 'Ready for a mold'}</h2>
            <p>{gaps ? 'The mold can’t slide off the red parts. Fill them so the piece comes out clean.' : 'Every gap is filled, so the mold can slide off.'}</p>
            <button className="forge-switch" role="switch" aria-checked={overhangFilled} onClick={() => setOverhang(!overhangFilled)}>
              <span>Gaps under the top</span>
              <i aria-hidden />
            </button>
            <button className="forge-switch" role="switch" aria-checked={windowsFilled} onClick={() => setWindows(!windowsFilled)}>
              <span>Side windows</span>
              <i aria-hidden />
            </button>
            {gaps > 0 ? (
              <button className="wood-btn wood-btn-primary forge-next" onClick={() => (setOverhang(true), setWindows(true))}>
                Fill them all
              </button>
            ) : (
              next('Make the mold')
            )}
          </>
        )}

        {step === 'mold' && (
          <>
            <h2>A mold in two halves</h2>
            <label className="forge-field">
              Close and open it
              <input type="range" min={0} max={1} step={0.01} value={moldOpen} onChange={(e) => setMoldOpen(+e.target.value)} />
            </label>
            <ul>
              <li>Pins line the halves up</li>
              <li>You pour through the hole on top</li>
              <li>Use it again for the second rook</li>
            </ul>
            {gaps > 0 && (
              <button className="forge-warn" onClick={() => go(2)}>
                {gaps} {gaps === 1 ? 'gap is' : 'gaps are'} still open. Go back and fill
              </button>
            )}
            {next('Print it')}
          </>
        )}

        {step === 'print' && (
          <>
            <h2>Who prints the mold?</h2>
            <div className="forge-options" role="radiogroup" aria-label="Who prints the mold">
              {[
                ['diym', 'Print it for me', 'The mold arrives by post'],
                ['home', 'My own printer', 'Get the print file'],
                ['near', 'A printer near me', 'Find a workshop or school'],
              ].map(([id, label, note]) => (
                <button key={id} role="radio" aria-checked={maker === id} onClick={() => setMaker(id!)}>
                  <b>{label}</b>
                  <small>{note}</small>
                </button>
              ))}
            </div>
            <label className="forge-field">
              <span>
                Layer <b>{Math.round(layers * printed).toLocaleString('en-US')}</b> of {layers.toLocaleString('en-US')}
              </span>
              <input type="range" min={0} max={1} step={0.01} value={printed} onChange={(e) => setPrinted(+e.target.value)} />
            </label>
            {next('Choose materials')}
          </>
        )}

        {step === 'materials' && (
          <>
            <h2>What is it made of?</h2>
            <div className="forge-swatches" role="radiogroup" aria-label="Material">
              {MATERIALS.map((m) => (
                <button key={m.id} role="radio" aria-checked={m.id === material} onClick={() => (setMaterial(m.id), setAsked(false))}>
                  <i style={{ background: m.swatch }} aria-hidden />
                  {m.label}
                </button>
              ))}
            </div>
            <p>
              {mat.feel}. <b className={mat.adultOnly ? 'forge-adult' : ''}>{mat.safety}.</b>
            </p>
            <div className="forge-basket">
              <div className="forge-count">
                <span>Pieces to cast</span>
                <button onClick={() => setCount(Math.max(1, count - 1))} disabled={count === 1} aria-label="One less">
                  −
                </button>
                <b>{count}</b>
                <button onClick={() => setCount(Math.min(32, count + 1))} disabled={count === 32} aria-label="One more">
                  +
                </button>
              </div>
              <div>
                {mat.label}, about {grams.toLocaleString('en-US')} g
              </div>
              <div>Gloves, mixing cup, mold release</div>
            </div>
            {asked ? next('Start casting') : (
              <button className="wood-btn wood-btn-primary forge-next" onClick={() => setAsked(true)}>
                Ask a parent to order
              </button>
            )}
          </>
        )}

        {step === 'cast' && (
          <>
            <h2>{unmolded ? 'You made a real rook!' : full ? 'Now let it set' : 'Pour it in'}</h2>
            {!full && (
              <>
                <p>Mix the {mat.label.toLowerCase()} until it is smooth. Then pour slowly, so no bubbles stay inside.</p>
                <div className="forge-meter" aria-label={`${Math.round(poured * 100)}% full`}>
                  <i style={{ width: `${poured * 100}%` }} />
                </div>
                <button
                  className="wood-btn wood-btn-primary forge-next forge-pour"
                  onPointerDown={() => setPouring(true)}
                  onPointerUp={() => setPouring(false)}
                  onPointerLeave={() => setPouring(false)}
                  onPointerCancel={() => setPouring(false)}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setPouring(true)}
                  onKeyUp={() => setPouring(false)}
                >
                  {pouring ? 'Pouring…' : 'Hold to pour'}
                </button>
              </>
            )}
            {full && !unmolded && (
              <>
                <p>
                  {mat.label} needs {mat.wait}. We’ll send you a message when it’s time.
                </p>
                <button className="wood-btn wood-btn-primary forge-next" onClick={() => setUnmolded(true)}>
                  Open the mold
                </button>
              </>
            )}
            {unmolded && (
              <>
                <p>It goes on your shelf, and you can play with it on the board in Chess.</p>
                <button className="wood-btn" onClick={() => (setPoured(0), setUnmolded(false))}>
                  Cast another
                </button>
                <button className="wood-btn wood-btn-primary forge-next" onClick={() => (setPoured(0), setUnmolded(false), go(0))}>
                  Start a new piece
                </button>
              </>
            )}
          </>
        )}
      </section>

      <footer className="forge-shelf">
        <span>My set</span>
        {SHELF.map((src, i) => (
          <img key={src} src={src} alt="" className={i === ROOK ? (unmolded ? 'forge-made' : 'forge-making') : ''} />
        ))}
        <b>{unmolded ? '1' : '0'} of 6 made</b>
        <small>Concept with one sample piece. Nothing is generated or ordered yet.</small>
      </footer>
    </main>
  );
}
