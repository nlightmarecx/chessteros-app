import padPuzzles from '../assets/game/pad-puzzles.webp';
import padPuzzlesOn from '../assets/game/pad-puzzles-on.webp';
import padDuel from '../assets/game/pad-duel.webp';
import padDuelOn from '../assets/game/pad-duel-on.webp';
import padBlankOn from '../assets/game/pad-blank-on.webp';
import padChatsOn from '../assets/game/pad-chats-on.webp';

export type ModeId = 'puzzles' | 'duel' | 'bot' | 'club';

export interface ModeDef {
  id: ModeId;
  label: string;
  /** artwork for the pad; `art` null means the label + icon are drawn on the blank pad */
  art: string | null;
  artOn: string;
  /** true when we only have the "selected" art, so the idle state is a dimmed version */
  dimWhenIdle?: boolean;
}

export const MODES: ModeDef[] = [
  { id: 'puzzles', label: 'Puzzles', art: padPuzzles, artOn: padPuzzlesOn },
  { id: 'duel', label: 'Duel', art: padDuel, artOn: padDuelOn },
  { id: 'bot', label: 'AI Bot', art: null, artOn: padBlankOn, dimWhenIdle: true },
  { id: 'club', label: 'Club', art: padChatsOn, artOn: padChatsOn, dimWhenIdle: true },
];
