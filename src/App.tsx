import { useState } from 'react';
import bg from './assets/game/background.webp';
import housesArt from './assets/game/pad-houses.webp';
import clubsArt from './assets/game/pad-clubs.webp';
import { SideMenu } from './components/SideMenu';
import { RotatePrompt } from './components/RotatePrompt';
import { GameScreen } from './screens/GameScreen';
import { PuzzleScreen } from './screens/PuzzleScreen';
import { ComingSoonScreen } from './screens/ComingSoonScreen';
import type { ModeId } from './modes/modes';

export default function App() {
  const [mode, setMode] = useState<ModeId>('puzzles'); // the app opens straight into a puzzle
  return (
    <div className="viewport" style={{ backgroundImage: `url(${bg})` }}>
      <div className="stage">
        <SideMenu mode={mode} onSelect={setMode} />
        {mode === 'puzzles' && <PuzzleScreen />}
        {mode === 'duel' && <GameScreen mode="duel" />}
        {mode === 'houses' && (
          <ComingSoonScreen
            title="Houses"
            art={housesArt}
            text="Pick a house, earn points for it with every win, and climb the house leaderboard."
            says="Which house will you join?"
          />
        )}
        {mode === 'clubs' && (
          <ComingSoonScreen
            title="Clubs"
            art={clubsArt}
            text="Gather friends in the arena: club chat, club tournaments and challenges."
            says="The arena opens soon!"
          />
        )}
      </div>
      <RotatePrompt />
    </div>
  );
}
