import { useState } from 'react';
import bg from './assets/game/background.webp';
import { SideMenu } from './components/SideMenu';
import { RotatePrompt } from './components/RotatePrompt';
import { GameScreen } from './screens/GameScreen';
import { PuzzleScreen } from './screens/PuzzleScreen';
import { HousesScreen } from './screens/HousesScreen';
import { ClubsScreen } from './screens/ClubsScreen';
import type { ModeId } from './modes/modes';

export default function App() {
  const [mode, setMode] = useState<ModeId>('puzzles'); // the app opens straight into a puzzle
  return (
    <div className="viewport" style={{ backgroundImage: `url(${bg})` }}>
      <div className="stage">
        <SideMenu mode={mode} onSelect={setMode} />
        {mode === 'puzzles' && <PuzzleScreen />}
        {mode === 'duel' && <GameScreen mode="duel" />}
        {mode === 'houses' && <HousesScreen />}
        {mode === 'clubs' && <ClubsScreen />}
      </div>
      <RotatePrompt />
    </div>
  );
}
