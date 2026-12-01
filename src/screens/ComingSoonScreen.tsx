import { LeftColumn } from '../components/LeftColumn';

/**
 * Placeholder for Houses and Clubs. Both need accounts plus a realtime backend; see README "Roadmap".
 */
export function ComingSoonScreen({ title, art, text, says }: { title: string; art: string; text: string; says: string }) {
  const plate = { color: null, ms: null, toMove: false } as const;
  return (
    <>
      <LeftColumn top={{ ...plate, name: 'Opponent' }} bottom={{ ...plate, name: 'You' }} mood="happy" says={says} />
      <main className="board-col">
        <div className="board-frame">
          <div className="club-panel">
            <img className="club-art" src={art} alt="" />
            <h1>{title}</h1>
            <p>{text}</p>
            <span className="soon-tag">Coming soon</span>
          </div>
        </div>
      </main>
      <aside className="controls controls-empty" />
    </>
  );
}
