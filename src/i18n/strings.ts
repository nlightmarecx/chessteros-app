import type { Text } from './lang';

// Intro page, first lesson and rotate prompt. Spoken lines have recorded Georgian clips (see game/voice.ts).
export const INTRO = {
  tagline: { en: 'Learn chess with Shota Rustaveli', ka: 'ისწავლე ჭადრაკი შოთა რუსთაველთან ერთად' },
  continue: { en: 'Click to continue', ka: 'დააჭირე გასაგრძელებლად' },
  soundOn: { en: 'Play the voice-over', ka: 'ხმის ჩართვა' },
  soundOff: { en: 'Stop the voice-over', ka: 'ხმის გამორთვა' },
  language: { en: 'Language', ka: 'ენა' },
  voiceOver: [
    { en: 'Hello! I am Shota Rustaveli.', ka: 'გამარჯობა! მე ვარ შოთა რუსთაველი.' },
    { en: 'From now on, I will be your teacher, and you, mine.', ka: 'ამიერიდან მე ვიქნები შენი მასწავლებელი, და შენ, ჩემი.' },
  ] as Text[],
} satisfies Record<string, Text | Text[]>;

export const ROTATE: Text = {
  en: 'Rotate your device to landscape to play',
  ka: 'სათამაშოდ მოაბრუნე მოწყობილობა ჰორიზონტალურად',
};

/** The starting level test for new players. */
export const TEST = {
  title: { en: 'Starting test', ka: 'საწყისი ტესტი' },
  welcome: {
    en: "Welcome! Solve a few puzzles so I can find your level.",
    ka: 'მოგესალმები! ამოხსენი რამდენიმე ამოცანა, რომ შენი დონე გავიგო.',
  },
  about: {
    en: 'No hearts to lose here. If a puzzle is too hard, skip it.',
    ka: 'აქ გულებს არ კარგავ. თუ ამოცანა რთულია, გამოტოვე.',
  },
  bonus: { en: 'Bonus puzzle', ka: 'ბონუს ამოცანა' },
  skip: { en: 'Skip', ka: 'შემდეგი' },
  loading: { en: 'Finding a puzzle for you…', ka: 'ამოცანას გირჩევ…' },
  right: { en: 'Well done! The next one is a bit harder.', ka: 'ყოჩაღ! შემდეგი ცოტა უფრო რთულია.' },
  wrong: { en: 'Good try! Here comes another one.', ka: 'კარგი მცდელობა იყო! აი, შემდეგიც.' },
  find: { en: 'Find the best move!', ka: 'იპოვე საუკეთესო სვლა!' },
  keepGoing: { en: 'Good! Keep going.', ka: 'კარგია! განაგრძე.' },
  finished: { en: 'I know your level now!', ka: 'უკვე ვიცი შენი დონე!' },
  startAt: { en: 'You start at level', ka: 'იწყებ დონიდან' },
  start: { en: "Let's go", ka: 'დავიწყოთ' },
} satisfies Record<string, Text>;

export const testCount = (n: number, of: number): Text => ({ en: `Puzzle ${n} of ${of}`, ka: `ამოცანა ${n} / ${of}` });

/** Shota's greeting when the first lesson (mate in 1) opens. */
export const FIRST_LESSON: Text = {
  en: 'Ready for your first lesson? Checkmate in 1 move.',
  ka: 'მზად ხარ პირველი გაკვეთილისთვის? ჩასვი შამათი 1 სვლაში.',
};
