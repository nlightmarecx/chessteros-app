import { Clock } from '../components/Clock';
import { Mascot } from '../components/Mascot';
import { SoundToggle } from '../components/SoundToggle';
import clubsArt from '../assets/game/pad-clubs.webp';
import housesArt from '../assets/game/pad-houses.webp';

/**
 * Placeholder for the social side (clubs, houses, chat, online duels).
 * Needs a backend (accounts + realtime); see README "Roadmap".
 */
export function ClubScreen() {
  return (
    <>
      <section className="left-col">
        <div className="left-top">
          <SoundToggle />
          <Clock ms={null} active={false} label="Opponent" />
        </div>
        <Mascot mood="happy" says="Clubs are coming soon. Gather your house!" />
        <div className="left-bottom">
          <Clock ms={null} active={false} label="You" />
        </div>
      </section>
      <main className="board-col">
        <div className="board-frame">
          <div className="club-panel">
            <h1>The Great Hall</h1>
            <p>Join a club, pick a house and challenge friends. Online play is on the roadmap.</p>
            <div className="club-cards">
              <figure>
                <img src={clubsArt} alt="" />
                <figcaption>Clubs</figcaption>
              </figure>
              <figure>
                <img src={housesArt} alt="" />
                <figcaption>Houses</figcaption>
              </figure>
            </div>
          </div>
        </div>
      </main>
      <aside className="controls controls-empty" />
    </>
  );
}
