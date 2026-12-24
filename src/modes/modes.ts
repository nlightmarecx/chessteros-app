import padHouses from '../assets/game/pad-houses.webp';
import padHousesOn from '../assets/game/pad-houses-on.webp';
import padTutors from '../assets/game/pad-tutors.webp';
import padTutorsOn from '../assets/game/pad-tutors-on.webp';
import padClasses from '../assets/game/pad-classes.webp';
import padClassesOn from '../assets/game/pad-classes-on.webp';
import padForge from '../assets/game/pad-forge.webp';
import padForgeOn from '../assets/game/pad-forge-on.webp';
import padDuel from '../assets/game/pad-duel.webp';
import padDuelOn from '../assets/game/pad-duel-on.webp';
import padChess from '../assets/game/pad-chess.webp';
import padChessOn from '../assets/game/pad-chess-on.webp';
import padMath from '../assets/game/pad-math.webp';
import padMathOn from '../assets/game/pad-math-on.webp';
import padLanguages from '../assets/game/pad-languages.webp';
import padLanguagesOn from '../assets/game/pad-languages-on.webp';

/** Every screen the menu can open. */
export type ModeId = 'houses' | 'tutors' | 'chess' | 'forge' | 'duel';

export interface PadDef {
  label: string;
  /** normal art and the glowing "Selected" art */
  art: string;
  artOn: string;
}

/** A class in the Classes list. Without a `mode` it is shown but can't be opened yet. */
export interface ClassDef extends PadDef {
  id: string;
  mode?: ModeId;
}

/** A pad in the side menu: it opens a screen, or (with `classes`) slides out a list of classes. */
export type MenuDef = PadDef & ({ id: ModeId; classes?: undefined } | { id: 'classes'; classes: ClassDef[] });

export const CLASSES: ClassDef[] = [
  { id: 'chess', label: 'Chess', art: padChess, artOn: padChessOn, mode: 'chess' },
  { id: 'math', label: 'Math', art: padMath, artOn: padMathOn },
  { id: 'languages', label: 'Languages', art: padLanguages, artOn: padLanguagesOn },
];

export const MENU: MenuDef[] = [
  { id: 'houses', label: 'Houses', art: padHouses, artOn: padHousesOn },
  { id: 'tutors', label: 'Get Tutors', art: padTutors, artOn: padTutorsOn },
  { id: 'classes', label: 'Classes', art: padClasses, artOn: padClassesOn, classes: CLASSES },
  { id: 'forge', label: 'Forge', art: padForge, artOn: padForgeOn },
  { id: 'duel', label: 'Duel', art: padDuel, artOn: padDuelOn },
];
