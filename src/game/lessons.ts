// "How the pieces move": short lessons for someone who has never played. Each is one board with one
// piece to move. They land on every star, or give check, or give checkmate. The opponent never moves.

import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import type { Text } from '../i18n/lang';
import type { MoveInput } from './useChessGame';

export interface Lesson {
  piece: PieceSymbol;
  title: Text;
  /** how it moves, in one or two short sentences */
  text: Text;
  /** what to do on the board */
  task: Text;
  fen: string;
  stars: string[];
  /** instead of stars: the move has to give check or checkmate */
  goal?: 'check' | 'mate';
  /** a move that misses the star is taken back (when the piece couldn't return) */
  strict?: boolean;
}

const STARS: Text = { en: 'Collect the stars', ka: 'შეაგროვე ვარსკვლავები' };

export const LESSONS: Lesson[] = [
  {
    piece: 'r',
    title: { en: 'The rook', ka: 'ეტლი' },
    text: { en: 'It moves in straight lines, as far as it likes.', ka: 'დადის სწორ ხაზზე, რამდენ უჯრაზეც უნდა.' },
    task: STARS,
    fen: '8/8/8/8/8/8/8/R7 w - - 0 1',
    stars: ['a6', 'f6'],
  },
  {
    piece: 'b',
    title: { en: 'The bishop', ka: 'კუ' },
    text: { en: 'It moves along diagonals and always stays on its own colour.', ka: 'დადის დიაგონალზე და სულ ერთ ფერზე რჩება.' },
    task: STARS,
    fen: '8/8/8/8/8/8/8/2B5 w - - 0 1',
    stars: ['f4', 'c7'],
  },
  {
    piece: 'q',
    title: { en: 'The queen', ka: 'ლაზიერი' },
    text: { en: 'The strongest piece. It moves straight or diagonally.', ka: 'ყველაზე ძლიერი ფიგურაა. დადის სწორადაც და დიაგონალზეც.' },
    task: STARS,
    fen: '8/8/8/8/8/8/8/3Q4 w - - 0 1',
    stars: ['d5', 'g8'],
  },
  {
    piece: 'k',
    title: { en: 'The king', ka: 'მეფე' },
    text: { en: 'It moves one square in any direction. Keep it safe: lose it and you lose the game.', ka: 'დადის ერთი უჯრით, ნებისმიერ მხარეს. გაუფრთხილდი: მეფის დაკარგვა თამაშის წაგებაა.' },
    task: STARS,
    fen: '8/8/8/8/8/8/8/4K3 w - - 0 1',
    stars: ['e2', 'f3'],
  },
  {
    piece: 'n',
    title: { en: 'The knight', ka: 'მხედარი' },
    text: { en: 'Two squares straight, then one to the side. Only the knight can jump over other pieces.', ka: 'ორი უჯრა სწორად, შემდეგ ერთი გვერდზე. მხოლოდ მხედარს შეუძლია სხვა ფიგურებს გადაახტეს.' },
    task: STARS,
    fen: '8/8/8/8/8/8/PPPP4/1N6 w - - 0 1',
    stars: ['c3', 'd5'],
  },
  {
    piece: 'p',
    title: { en: 'The pawn', ka: 'პაიკი' },
    text: { en: 'It only goes forward, one square at a time. On its first move it can go two.', ka: 'მხოლოდ წინ მიდის, თითო უჯრით. პირველ სვლაზე ორი უჯრითაც შეუძლია.' },
    task: STARS,
    fen: '8/8/8/8/8/8/4P3/8 w - - 0 1',
    stars: ['e4', 'e5'],
  },
  {
    piece: 'p',
    title: { en: 'Capturing', ka: 'აყვანა' },
    text: {
      en: "You capture by landing on an enemy piece. Every piece captures the way it moves, except the pawn: it captures diagonally.",
      ka: 'მოწინააღმდეგის ფიგურის ასაყვანად მის უჯრაზე უნდა დადგე. ყველა ფიგურას ისე აჰყავს, როგორც დადის, მხოლოდ პაიკს აჰყავს დიაგონალზე.',
    },
    task: { en: 'Capture the black pawn', ka: 'აიყვანე შავი პაიკი' },
    fen: '8/8/8/3p4/4P3/8/8/8 w - - 0 1',
    stars: ['d5'],
    strict: true,
  },
  {
    piece: 'r',
    title: { en: 'Check', ka: 'ქიში' },
    text: { en: 'Attacking the enemy king is called check. The king must escape at once.', ka: 'როცა მოწინააღმდეგის მეფეს უტევ, ეს ქიშია. მეფემ მაშინვე უნდა უშველოს თავს.' },
    task: { en: 'Attack the black king', ka: 'დაემუქრე შავ მეფეს' },
    fen: '4k3/8/8/8/8/8/8/R5K1 w - - 0 1',
    stars: [],
    goal: 'check',
  },
  {
    piece: 'r',
    title: { en: 'Checkmate', ka: 'შამათი' },
    text: { en: 'The king is attacked and has no way out: checkmate, you win!', ka: 'მეფეს უტევენ და გასაქცევი აღარ აქვს: შამათია, შენ იგებ!' },
    task: { en: 'Trap the king in one move', ka: 'ჩასვი შამათი ერთ სვლაში' },
    fen: '7k/R7/8/8/8/8/8/1R4K1 w - - 0 1',
    stars: [],
    goal: 'mate',
  },
];

/** A lesson board has no kings most of the time, so chess.js must not check it. */
const open = (fen: string) => new Chess(fen, { skipValidation: true });

/** Where the lesson's piece can go from this square. The other pieces only stand there. */
export function lessonMoves(lesson: Lesson, fen: string, from: string): Move[] {
  const c = open(fen);
  if (c.get(from as Square)?.type !== lesson.piece) return [];
  return c.moves({ square: from as Square, verbose: true });
}

/** Plays the move. `ok` = it was a good one; `done` = the lesson is finished. */
export function playLesson(lesson: Lesson, fen: string, left: string[], input: MoveInput) {
  const c = open(fen);
  const m = c.move(input);
  const stars = left.filter((s) => s !== m.to);
  const hit = stars.length < left.length;
  const ok = lesson.goal === 'mate' ? c.isCheckmate() : lesson.goal === 'check' ? c.inCheck() : hit || !lesson.strict;
  const done = lesson.goal ? ok : stars.length === 0;
  // it's always the learner's turn
  const next = done ? c.fen() : c.fen().replace(/ b .*/, ' w - - 0 1');
  return { move: m, fen: next, stars, hit, ok, done };
}
