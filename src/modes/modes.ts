import type { Lang, Text } from '../i18n/lang';
import padHouses from '../assets/game/pad-houses.webp';
import padHousesKa from '../assets/game/pad-houses-ka.webp';
import padHousesOn from '../assets/game/pad-houses-on.webp';
import padHousesKaOn from '../assets/game/pad-houses-ka-on.webp';
import padTutors from '../assets/game/pad-tutors.webp';
import padTutorsKa from '../assets/game/pad-tutors-ka.webp';
import padTutorsOn from '../assets/game/pad-tutors-on.webp';
import padTutorsKaOn from '../assets/game/pad-tutors-ka-on.webp';
import padClasses from '../assets/game/pad-classes.webp';
import padClassesKa from '../assets/game/pad-classes-ka.webp';
import padClassesOn from '../assets/game/pad-classes-on.webp';
import padClassesKaOn from '../assets/game/pad-classes-ka-on.webp';
import padLab from '../assets/game/pad-laboratory.webp';
import padLabKa from '../assets/game/pad-laboratory-ka.webp';
import padLabOn from '../assets/game/pad-laboratory-on.webp';
import padLabKaOn from '../assets/game/pad-laboratory-ka-on.webp';
import padDuel from '../assets/game/pad-duel.webp';
import padDuelKa from '../assets/game/pad-duel-ka.webp';
import padDuelOn from '../assets/game/pad-duel-on.webp';
import padDuelKaOn from '../assets/game/pad-duel-ka-on.webp';
import padChess from '../assets/game/pad-chess.webp';
import padChessKa from '../assets/game/pad-chess-ka.webp';
import padChessOn from '../assets/game/pad-chess-on.webp';
import padChessKaOn from '../assets/game/pad-chess-ka-on.webp';
import padMath from '../assets/game/pad-math.webp';
import padMathKa from '../assets/game/pad-math-ka.webp';
import padMathOn from '../assets/game/pad-math-on.webp';
import padMathKaOn from '../assets/game/pad-math-ka-on.webp';
import padLanguages from '../assets/game/pad-languages.webp';
import padLanguagesKa from '../assets/game/pad-languages-ka.webp';
import padLanguagesOn from '../assets/game/pad-languages-on.webp';
import padLanguagesKaOn from '../assets/game/pad-languages-ka-on.webp';

/** Every screen the menu can open. */
export type ModeId = 'houses' | 'tutors' | 'chess' | 'lab' | 'duel';

export interface PadDef {
  label: Text;
  /** normal art and the glowing "Selected" art; the word is part of the picture, so each language has its own */
  art: Record<Lang, string>;
  artOn: Record<Lang, string>;
}

/** A class in the Classes list. Without a `mode` it is shown but can't be opened yet. */
export interface ClassDef extends PadDef {
  id: string;
  mode?: ModeId;
}

/** A pad in the side menu: it opens a screen, or (with `classes`) slides out a list of classes. */
export type MenuDef = PadDef & ({ id: ModeId; classes?: undefined } | { id: 'classes'; classes: ClassDef[] });

export const CLASSES: ClassDef[] = [
  { id: 'chess', label: { en: 'Chess', ka: 'ჭადრაკი' }, art: { en: padChess, ka: padChessKa }, artOn: { en: padChessOn, ka: padChessKaOn }, mode: 'chess' },
  { id: 'math', label: { en: 'Math', ka: 'მათემატიკა' }, art: { en: padMath, ka: padMathKa }, artOn: { en: padMathOn, ka: padMathKaOn } },
  { id: 'languages', label: { en: 'Languages', ka: 'ენები' }, art: { en: padLanguages, ka: padLanguagesKa }, artOn: { en: padLanguagesOn, ka: padLanguagesKaOn } },
];

export const MENU: MenuDef[] = [
  { id: 'houses', label: { en: 'Houses', ka: 'სახლები' }, art: { en: padHouses, ka: padHousesKa }, artOn: { en: padHousesOn, ka: padHousesKaOn } },
  { id: 'classes', label: { en: 'Classes', ka: 'საგნები' }, art: { en: padClasses, ka: padClassesKa }, artOn: { en: padClassesOn, ka: padClassesKaOn }, classes: CLASSES },
  { id: 'tutors', label: { en: 'Tutors', ka: 'ტუტორები' }, art: { en: padTutors, ka: padTutorsKa }, artOn: { en: padTutorsOn, ka: padTutorsKaOn } },
  { id: 'lab', label: { en: 'Laboratory', ka: 'ლაბორატორია' }, art: { en: padLab, ka: padLabKa }, artOn: { en: padLabOn, ka: padLabKaOn } },
  { id: 'duel', label: { en: 'Duel', ka: 'დუელი' }, art: { en: padDuel, ka: padDuelKa }, artOn: { en: padDuelOn, ka: padDuelKaOn } },
];
