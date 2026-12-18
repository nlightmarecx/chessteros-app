import { useState } from 'react';
import bg from './assets/game/background.webp';
import { SideMenu } from './components/SideMenu';
import { RotatePrompt } from './components/RotatePrompt';
import { DuelScreen } from './screens/DuelScreen';
import { PuzzleScreen } from './screens/PuzzleScreen';
import { HousesScreen } from './screens/HousesScreen';
import { ClubsScreen } from './screens/ClubsScreen';
import { IntroScreen } from './screens/IntroScreen';
import type { ModeId } from './modes/modes';

export default function App() {
  const [intro, setIntro] = useState(true); // the intro page shows on every visit, before the game
  const [mode, setMode] = useState<ModeId>('puzzles'); // the app opens straight into a puzzle
  return (
    <div className="viewport" style={{ backgroundImage: `url(${bg})` }}>
      {!intro && (
        <div className="stage">
        <SideMenu mode={mode} onSelect={setMode} />
        {mode === 'puzzles' && <PuzzleScreen />}
        {mode === 'duel' && <DuelScreen onTrain={() => setMode('puzzles')} />}
        {mode === 'houses' && <HousesScreen />}
        {mode === 'clubs' && <ClubsScreen />}
        </div>
      )}
      {intro ? <IntroScreen onContinue={() => setIntro(false)} /> : <RotatePrompt />}
    </div>
  );
}
