import type { Text } from './lang';

// Intro page and rotate prompt. The voice-over lines are spoken (where the browser has a voice for
// the language) and shown as captions; swap in recorded audio later via `voiceOverAudio` in IntroScreen.
export const INTRO = {
  tagline: { en: 'Learn chess with Shota Rustaveli', ka: 'ისწავლე ჭადრაკი შოთა რუსთაველთან ერთად' },
  continue: { en: 'Click to continue', ka: 'დააჭირე გასაგრძელებლად' },
  soundOn: { en: 'Play the voice-over', ka: 'ხმის ჩართვა' },
  soundOff: { en: 'Stop the voice-over', ka: 'ხმის გამორთვა' },
  language: { en: 'Language', ka: 'ენა' },
  voiceOver: [
    { en: 'Hello! I am Shota Rustaveli.', ka: 'გამარჯობა! მე ვარ შოთა რუსთაველი.' },
    { en: 'From now on, I will be your teacher, and you, mine.', ka: 'ამიერიდან მე ვიქნები შენი მასწავლებელი, და შენ, ჩემი.' },
    { en: "Let's learn chess together!", ka: 'მოდი, ერთად ვისწავლოთ ჭადრაკი!' },
  ] as Text[],
} satisfies Record<string, Text | Text[]>;

export const ROTATE: Text = {
  en: 'Rotate your device to landscape to play',
  ka: 'სათამაშოდ მოაბრუნე მოწყობილობა ჰორიზონტალურად',
};
