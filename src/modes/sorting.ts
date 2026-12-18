import { HOUSES, type House } from './houses';

/**
 * The sorting ceremony: a few playing-style questions, each answer leaning towards a house.
 * Ties go to the smaller house, so houses stay a similar size (like school sorting).
 */
export interface SortQuestion {
  q: string;
  answers: { text: string; houses: string[] }[];
}

export const SORT_QUESTIONS: SortQuestion[] = [
  {
    q: 'Your opponent attacks your queen. What do you do?',
    answers: [
      { text: 'Attack back, even harder', houses: ['vazha', 'ilia'] },
      { text: 'Calmly guard everything', houses: ['ekvtime'] },
      { text: 'Set a sneaky trap', houses: ['saba'] },
      { text: 'Look at the whole board first', houses: ['vakhushti'] },
    ],
  },
  {
    q: 'Which piece is most like you?',
    answers: [
      { text: 'The knight: jumps where nobody expects', houses: ['vazha'] },
      { text: 'The bishop: quiet, clever, sees far', houses: ['saba', 'vakhushti'] },
      { text: 'The rook: strong and loyal', houses: ['ekvtime'] },
      { text: 'The queen: leads the whole army', houses: ['ilia'] },
    ],
  },
  {
    q: 'Your perfect free day?',
    answers: [
      { text: 'Climbing a mountain', houses: ['vazha'] },
      { text: 'Reading or writing a story', houses: ['ilia', 'saba'] },
      { text: 'Exploring a new town with a map', houses: ['vakhushti'] },
      { text: 'Finding old treasures in a museum', houses: ['ekvtime'] },
    ],
  },
  {
    q: 'You just lost a game. Now what?',
    answers: [
      { text: 'Play again right away!', houses: ['vazha'] },
      { text: 'Replay it and find the mistake', houses: ['vakhushti', 'saba'] },
      { text: 'Tell my friends what I learned', houses: ['ilia'] },
      { text: 'Keep going. I never give up', houses: ['ekvtime'] },
    ],
  },
];

/** answers[i] is the index picked for question i. */
export function sortIntoHouse(answers: number[]): House {
  const score: Record<string, number> = Object.fromEntries(HOUSES.map((h) => [h.id, 0]));
  answers.forEach((a, i) => {
    for (const id of SORT_QUESTIONS[i].answers[a].houses) score[id] += 1;
  });
  const best = Math.max(...Object.values(score));
  // a tie between houses goes to the smallest one
  return HOUSES.filter((h) => score[h.id] === best).sort((a, b) => a.members - b.members)[0];
}
