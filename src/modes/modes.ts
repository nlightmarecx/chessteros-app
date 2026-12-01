import padPuzzles from '../assets/game/pad-puzzles.webp';
import padPuzzlesOn from '../assets/game/pad-puzzles-on.webp';
import padDuel from '../assets/game/pad-duel.webp';
import padDuelOn from '../assets/game/pad-duel-on.webp';
import padHouses from '../assets/game/pad-houses.webp';
import padHousesOn from '../assets/game/pad-houses-on.webp';
import padClubs from '../assets/game/pad-clubs.webp';
import padClubsOn from '../assets/game/pad-clubs-on.webp';

export type ModeId = 'puzzles' | 'duel' | 'houses' | 'clubs';

export interface ModeDef {
  id: ModeId;
  label: string;
  /** normal art and the glowing "Selected" art */
  art: string;
  artOn: string;
}

export const MODES: ModeDef[] = [
  { id: 'puzzles', label: 'Puzzles', art: padPuzzles, artOn: padPuzzlesOn },
  { id: 'duel', label: 'Duel', art: padDuel, artOn: padDuelOn },
  { id: 'houses', label: 'Houses', art: padHouses, artOn: padHousesOn },
  { id: 'clubs', label: 'Clubs', art: padClubs, artOn: padClubsOn },
];
