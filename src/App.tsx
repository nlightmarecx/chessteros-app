import { lazy, Suspense, useState } from 'react';
import bg from './assets/game/background.webp';
import { SideMenu } from './components/SideMenu';
import { RotatePrompt } from './components/RotatePrompt';
import { DuelScreen } from './screens/DuelScreen';
import { PuzzleScreen } from './screens/PuzzleScreen';
import { PlacementScreen } from './screens/PlacementScreen';
import { needsPlacement } from './game/placement';
import { HousesScreen } from './screens/HousesScreen';
import { ClubsScreen } from './screens/ClubsScreen';
import { IntroScreen } from './screens/IntroScreen';
import type { ModeId } from './modes/modes';

// loaded on first visit: the 3D library is only needed here
const LabScreen = lazy(() => import('./screens/LabScreen'));

export default function App() {
  const [intro, setIntro] = useState(true); // the intro page shows on every visit, before the game
  const [mode, setMode] = useState<ModeId>('chess'); // the app opens straight into a puzzle
  const [testing, setTesting] = useState(needsPlacement); // new players take the starting level test first
  return (
    <div className="viewport" style={{ backgroundImage: `url(${bg})` }}>
      {!intro && (
        <div className="stage">
        <SideMenu mode={mode} onSelect={setMode} />
        {mode === 'chess' && (testing ? <PlacementScreen onDone={() => setTesting(false)} /> : <PuzzleScreen />)}
        {mode === 'duel' && <DuelScreen onTrain={() => setMode('chess')} />}
        {mode === 'houses' && <HousesScreen />}
        {mode === 'tutors' && <ClubsScreen />}
        {mode === 'lab' && (
          <Suspense fallback={<main className="lab lab-loading">Opening the laboratory…</main>}>
            <LabScreen />
          </Suspense>
        )}
        </div>
      )}
      {intro ? <IntroScreen onContinue={() => setIntro(false)} /> : <RotatePrompt />}
    </div>
  );
}
