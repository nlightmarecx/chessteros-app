// Five houses players join and earn points for. Points are placeholders until there's a backend.
// Each house is named after a Georgian figure; `avatar` and `banner` are the Gemini-made artwork in src/assets/houses.

import type { Text } from '../i18n/lang';
import iliaAvatar from '../assets/houses/ilia-chavchavadze.webp';
import iliaBanner from '../assets/houses/ilia-banner.webp';
import vakhushtiAvatar from '../assets/houses/vakhushti-bagrationi.webp';
import vakhushtiBanner from '../assets/houses/vakhushti-banner.webp';
import sabaAvatar from '../assets/houses/sulkhan-saba-orbeliani.webp';
import sabaBanner from '../assets/houses/saba-banner.webp';
import ekvtimeAvatar from '../assets/houses/ekvtime-takaishvili.webp';
import ekvtimeBanner from '../assets/houses/ekvtime-banner.webp';
import vazhaAvatar from '../assets/houses/vazha-pshavela.webp';
import vazhaBanner from '../assets/houses/vazha-banner.webp';

export interface House {
  id: string;
  name: Text;
  /** the Georgian name with its ending: "of Saba". Add თვის for "for Saba" */
  kaOf: string;
  /** Who the house is named after, shown under the name. */
  figure: Text;
  motto: Text;
  /** Text color that reads on the banner fabric. */
  text: string;
  /** The banner's fabric colour, for plaques. */
  cloth: string;
  avatar: string;
  banner: string;
  points: number;
  /** Placeholder member count, used by the sorting ceremony to keep houses a similar size. */
  members: number;
}

/** In display order, left to right. Rank comes from points. */
export const HOUSES: House[] = [
  { id: 'saba', cloth: '#8fc3ee', name: { en: 'Saba', ka: 'საბა' }, kaOf: 'საბას', figure: { en: 'Sulkhan-Saba Orbeliani', ka: 'სულხან-საბა ორბელიანი' }, motto: { en: 'Wisdom wins wars', ka: 'სიბრძნე ომებს იგებს' }, text: '#13294b', avatar: sabaAvatar, banner: sabaBanner, members: 212, points: 22000 },
  { id: 'vakhushti', cloth: '#a3202a', name: { en: 'Vakhushti', ka: 'ვახუშტი' }, kaOf: 'ვახუშტის', figure: { en: 'Vakhushti Bagrationi', ka: 'ვახუშტი ბაგრატიონი' }, motto: { en: 'Map every move', ka: 'ყოველი სვლა რუკაზე' }, text: '#fff3d6', avatar: vakhushtiAvatar, banner: vakhushtiBanner, members: 205, points: 16820 },
  { id: 'ilia', cloth: '#f3ead8', name: { en: 'Ilia', ka: 'ილია' }, kaOf: 'ილიას', figure: { en: 'Ilia Chavchavadze', ka: 'ილია ჭავჭავაძე' }, motto: { en: 'The pen is mightier', ka: 'კალამი უფრო ძლიერია' }, text: '#8e1b1b', avatar: iliaAvatar, banner: iliaBanner, members: 231, points: 17350 },
  { id: 'vazha', cloth: '#1f6b3a', name: { en: 'Vazha', ka: 'ვაჟა' }, kaOf: 'ვაჟას', figure: { en: 'Vazha-Pshavela', ka: 'ვაჟა-ფშაველა' }, motto: { en: 'Free as the eagle', ka: 'არწივივით თავისუფალი' }, text: '#fff3d6', avatar: vazhaAvatar, banner: vazhaBanner, members: 188, points: 14780 },
  { id: 'ekvtime', cloth: '#1d2e5c', name: { en: 'Ekvtime', ka: 'ექვთიმე' }, kaOf: 'ექვთიმეს', figure: { en: 'Ekvtime Takaishvili', ka: 'ექვთიმე თაყაიშვილი' }, motto: { en: 'Guard the treasure', ka: 'გაუფრთხილდი საგანძურს' }, text: '#ffe7a3', avatar: ekvtimeAvatar, banner: ekvtimeBanner, members: 196, points: 15410 },
];

const MY_HOUSE_KEY = 'chessteros.house';

/** The player's house, once sorted (null before the sorting ceremony). Permanent once set. */
export function getMyHouse(): House | null {
  try {
    const id = localStorage.getItem(MY_HOUSE_KEY);
    return HOUSES.find((h) => h.id === id) ?? null;
  } catch {
    return null;
  }
}

export function setMyHouse(id: string) {
  try {
    if (!localStorage.getItem(MY_HOUSE_KEY)) localStorage.setItem(MY_HOUSE_KEY, id);
  } catch {
    /* ignore */
  }
}
