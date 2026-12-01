export interface Puzzle {
  id: string;
  title: string;
  fen: string;
  /**
   * Full solution in UCI, alternating solver / opponent replies.
   * Any player move that delivers checkmate is also accepted.
   */
  solution: string[];
  /** rough rating, used for the Elo change when this offline puzzle is played */
  rating: number;
}

// Starter set — validated by `npm run check:puzzles`. Later this can load from an API / Lichess puzzle DB.
export const PUZZLES: Puzzle[] = [
  { id: 'back-rank', title: 'Back-rank mate', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', solution: ['d1d8'], rating: 800 },
  {
    id: 'scholar',
    title: "Scholar's finish",
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 1',
    solution: ['f3f7'],
    rating: 700,
  },
  { id: 'smothered', title: 'Smothered mate', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', solution: ['g5f7'], rating: 1100 },
  { id: 'corner', title: 'King in the corner', fen: 'k7/8/1K6/8/8/8/8/7R w - - 0 1', solution: ['h1h8'], rating: 750 },
  {
    id: 'ladder',
    title: 'Rook ladder (mate in 2)',
    fen: '7k/8/8/8/8/8/R7/1R4K1 w - - 0 1',
    solution: ['a2a7', 'h8g8', 'b1b8'],
    rating: 1000,
  },
];
