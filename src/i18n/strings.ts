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

/** Shota's greeting when the first lesson (mate in 1) opens. */
export const FIRST_LESSON: Text = {
  en: 'Ready for your first lesson? Checkmate in 1 move.',
  ka: 'მზად ხარ პირველი გაკვეთილისთვის? ჩასვი შამათი 1 სვლაში.',
};
