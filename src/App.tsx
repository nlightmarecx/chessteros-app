import { useState } from 'react';
import bg from './assets/game/background.webp';
import { SideMenu } from './components/SideMenu';
import { RotatePrompt } from './components/RotatePrompt';
import { GameScreen } from './screens/GameScreen';
import { ClubScreen } from './screens/ClubScreen';
import type { ModeId } from './modes/modes';

export default function App() {
  const [mode, setMode] = useState<ModeId>('duel');
  return (
    <div className="viewport" style={{ backgroundImage: `url(${bg})` }}>
      <div className="stage">
        <SideMenu mode={mode} onSelect={setMode} />
        {mode === 'club' ? <ClubScreen /> : <GameScreen key={mode} mode={mode} />}
      </div>
      <RotatePrompt />
    </div>
  );
}
