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
  skip: { en: 'Skip', ka: 'შემდეგი' },
  loading: { en: 'Finding a puzzle for you…', ka: 'ამოცანას გირჩევ…' },
  right: { en: 'Well done! The next one is a bit harder.', ka: 'ყოჩაღ! შემდეგი ცოტა უფრო რთულია.' },
  wrong: { en: 'Good try! Here comes another one.', ka: 'კარგი მცდელობა იყო! აი, შემდეგიც.' },
  find: { en: 'Find the best move!', ka: 'იპოვე საუკეთესო სვლა!' },
  keepGoing: { en: 'Good! Keep going.', ka: 'კარგია! განაგრძე.' },
  finished: { en: 'I know your level now!', ka: 'უკვე ვიცი შენი დონე!' },
  progress: { en: 'Goes on until you miss two', ka: 'გრძელდება, სანამ ორჯერ შეცდები' },
  mateIn1: { en: 'Find checkmate in 1 move!', ka: 'ჩასვი შამათი 1 სვლაში!' },
  hard: {
    en: 'Those were hard ones. Want to see how the pieces move first?',
    ka: 'ეს რთული ამოცანები იყო. გინდა, ჯერ ნახო, როგორ დადიან ფიგურები?',
  },
  learn: { en: 'Show me the moves', ka: 'მასწავლე სვლები' },
  startAt: { en: 'You start at level', ka: 'იწყებ დონიდან' },
  start: { en: "Let's go", ka: 'დავიწყოთ' },
} satisfies Record<string, Text>;

export const puzzleNumber = (n: number): Text => ({ en: `Puzzle ${n}`, ka: `ამოცანა ${n}` });

/** The first question for a new player: where to start. */
export const EXPERIENCE = {
  title: { en: 'How well do you know chess?', ka: 'რამდენად კარგად იცი ჭადრაკი?' },
  new: { en: "I'm new", ka: 'ახლა ვიწყებ' },
  newMore: { en: 'Show me how the pieces move', ka: 'მასწავლე, როგორ დადიან ფიგურები' },
  knows: { en: 'I know the moves', ka: 'სვლები ვიცი' },
  knowsMore: { en: 'A short test with easy puzzles', ka: 'მოკლე ტესტი მარტივი ამოცანებით' },
  plays: { en: 'I play often', ka: 'ხშირად ვთამაშობ' },
  playsMore: { en: 'A test with harder puzzles', ka: 'ტესტი უფრო რთული ამოცანებით' },
} satisfies Record<string, Text>;

/** The piece lessons for complete beginners (the lessons themselves are in game/lessons.ts). */
export const LEARN = {
  title: { en: 'How the pieces move', ka: 'როგორ დადიან ფიგურები' },
  how: { en: 'Tap the piece, then the square.', ka: 'დააჭირე ფიგურას, მერე უჯრას.' },
  good: { en: 'Well done!', ka: 'ყოჩაღ!' },
  again: { en: 'Not that one. Try again!', ka: 'ეს არა. სცადე თავიდან!' },
  skip: { en: 'Skip', ka: 'შემდეგი' },
  finished: { en: 'You know how the pieces move!', ka: 'უკვე იცი, როგორ დადიან ფიგურები!' },
  first: { en: 'Your first level is checkmate in one move.', ka: 'შენი პირველი დონეა შამათი ერთ სვლაში.' },
} satisfies Record<string, Text>;

export const lessonCount = (n: number, of: number): Text => ({ en: `Lesson ${n} of ${of}`, ka: `გაკვეთილი ${n} / ${of}` });

/** Jumping ahead on the puzzle path. */
export const JUMP = {
  rules: {
    en: 'Solve 5 puzzles from the levels you skip. You can miss one, and you lose no hearts.',
    ka: 'ამოხსენი 5 ამოცანა იმ დონეებიდან, რომლებსაც ახტები. ერთხელ შეგიძლია შეცდე, გულებს არ კარგავ.',
  },
  start: { en: 'Take the test', ka: 'ტესტის დაწყება' },
  cancel: { en: 'Not now', ka: 'ახლა არა' },
  stop: { en: 'Stop the test', ka: 'ტესტის შეწყვეტა' },
  right: { en: 'Right!', ka: 'სწორია!' },
  wrong: { en: 'Not this time.', ka: 'ამჯერად არა.' },
  failed: { en: 'Not yet', ka: 'ჯერ არა' },
  failedMore: { en: 'Practise a little more, or try again with new puzzles.', ka: 'კიდევ ცოტა ივარჯიშე, ან თავიდან სცადე ახალი ამოცანებით.' },
  again: { en: 'Try again', ka: 'თავიდან ცდა' },
  back: { en: 'Back to the map', ka: 'რუკაზე დაბრუნება' },
  go: { en: "Let's go", ka: 'დავიწყოთ' },
  offline: { en: 'No connection', ka: 'კავშირი არ არის' },
  offlineMore: {
    en: 'The test needs puzzles from the internet. Try again in a moment.',
    ka: 'ტესტს ამოცანები ინტერნეტიდან სჭირდება. ცოტა ხანში სცადე.',
  },
} satisfies Record<string, Text>;

export const jumpTitle = (level: number): Text => ({ en: `Jump to level ${level}?`, ka: `გადახტები მე-${level} დონეზე?` });
export const jumpHead = (level: number): Text => ({ en: `Jump to level ${level}`, ka: `გადახტომა მე-${level} დონეზე` });
export const jumpPassed = (level: number): Text => ({ en: `Level ${level} is open!`, ka: `მე-${level} დონე გახსნილია!` });
export const solvedOf = (n: number, of: number): Text => ({ en: `${n} of ${of} solved`, ka: `ამოხსნილია ${n} / ${of}` });

/** Shota's greeting when the first lesson (mate in 1) opens. */
export const FIRST_LESSON: Text = {
  en: 'Ready for your first lesson? Checkmate in 1 move.',
  ka: 'მზად ხარ პირველი გაკვეთილისთვის? ჩასვი შამათი 1 სვლაში.',
};
