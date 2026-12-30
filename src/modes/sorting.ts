import type { Text } from '../i18n/lang';
import { HOUSES, type House } from './houses';

/**
 * The sorting ceremony: a few playing-style questions, each answer leaning towards a house.
 * Ties go to the smaller house, so houses stay a similar size (like school sorting).
 */
export interface SortQuestion {
  q: Text;
  answers: { text: Text; houses: string[] }[];
}

export const SORT_QUESTIONS: SortQuestion[] = [
  {
    q: { en: 'Your opponent attacks your queen. What do you do?', ka: 'მოწინააღმდეგე შენს ლაზიერს უტევს. რას იზამ?' },
    answers: [
      { text: { en: 'Attack back, even harder', ka: 'კიდევ უფრო ძლიერად შევუტევ' }, houses: ['vazha', 'ilia'] },
      { text: { en: 'Calmly guard everything', ka: 'მშვიდად დავიცავ ყველაფერს' }, houses: ['ekvtime'] },
      { text: { en: 'Set a sneaky trap', ka: 'ეშმაკურ ხაფანგს დავუგებ' }, houses: ['saba'] },
      { text: { en: 'Look at the whole board first', ka: 'ჯერ მთელ დაფას დავათვალიერებ' }, houses: ['vakhushti'] },
    ],
  },
  {
    q: { en: 'Which piece is most like you?', ka: 'რომელი ფიგურა გგავს ყველაზე მეტად?' },
    answers: [
      { text: { en: 'The knight: jumps where nobody expects', ka: 'მხედარი: ხტება იქ, სადაც არავინ ელის' }, houses: ['vazha'] },
      { text: { en: 'The bishop: quiet, clever, sees far', ka: 'კუ: ჩუმი, ჭკვიანი, შორს იყურება' }, houses: ['saba', 'vakhushti'] },
      { text: { en: 'The rook: strong and loyal', ka: 'ეტლი: ძლიერი და ერთგული' }, houses: ['ekvtime'] },
      { text: { en: 'The queen: leads the whole army', ka: 'ლაზიერი: მთელ ჯარს მიუძღვის' }, houses: ['ilia'] },
    ],
  },
  {
    q: { en: 'Your perfect free day?', ka: 'როგორია შენი იდეალური თავისუფალი დღე?' },
    answers: [
      { text: { en: 'Climbing a mountain', ka: 'მთაზე ასვლა' }, houses: ['vazha'] },
      { text: { en: 'Reading or writing a story', ka: 'მოთხრობის კითხვა ან წერა' }, houses: ['ilia', 'saba'] },
      { text: { en: 'Exploring a new town with a map', ka: 'ახალი ქალაქის აღმოჩენა რუკით' }, houses: ['vakhushti'] },
      { text: { en: 'Finding old treasures in a museum', ka: 'ძველი საგანძურის პოვნა მუზეუმში' }, houses: ['ekvtime'] },
    ],
  },
  {
    q: { en: 'You just lost a game. Now what?', ka: 'ახლახან წააგე. ახლა რას იზამ?' },
    answers: [
      { text: { en: 'Play again right away!', ka: 'მაშინვე თავიდან ვითამაშებ!' }, houses: ['vazha'] },
      { text: { en: 'Replay it and find the mistake', ka: 'გადავხედავ და შეცდომას ვიპოვი' }, houses: ['vakhushti', 'saba'] },
      { text: { en: 'Tell my friends what I learned', ka: 'მეგობრებს მოვუყვები, რა ვისწავლე' }, houses: ['ilia'] },
      { text: { en: 'Keep going. I never give up', ka: 'გავაგრძელებ. არასდროს ვნებდები' }, houses: ['ekvtime'] },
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
