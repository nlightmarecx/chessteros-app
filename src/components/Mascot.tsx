import avatar1 from '../assets/game/avatar-1.webp';
import avatar2 from '../assets/game/avatar-2.webp';
import avatar3 from '../assets/game/avatar-3.webp';

export type MascotMood = 'happy' | 'thinking' | 'serious';
const ART: Record<MascotMood, string> = { happy: avatar1, thinking: avatar2, serious: avatar3 };

export function Mascot({ mood, says }: { mood: MascotMood; says: string }) {
  return (
    <div className="mascot">
      {says && (
        <div className="speech" key={says}>
          {says}
        </div>
      )}
      <img className="mascot-img" src={ART[mood]} alt="Chessteros mascot" draggable={false} />
    </div>
  );
}
