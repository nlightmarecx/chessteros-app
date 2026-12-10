// Five houses players join and earn points for. Points are placeholders until there's a backend.
// Each house is named after a Georgian figure; `avatar` and `banner` are the Gemini-made artwork in src/assets/houses.

import iliaAvatar from '../assets/houses/ilia-chavchavadze.webp';
import iliaBanner from '../assets/houses/ilia-banner.webp';
import vakhushtiAvatar from '../assets/houses/vakhushti-bagrationi.webp';
import vakhushtiBanner from '../assets/houses/vakhushti-banner.webp';
import sabaAvatar from '../assets/houses/sulkhan-saba-orbeliani.webp';
import sabaBanner from '../assets/houses/sulkhan-saba-banner.webp';
import ekvtimeAvatar from '../assets/houses/ekvtime-takaishvili.webp';
import ekvtimeBanner from '../assets/houses/ekvtime-banner.webp';
import vazhaAvatar from '../assets/houses/vazha-pshavela.webp';
import vazhaBanner from '../assets/houses/vazha-banner.webp';

export interface House {
  id: string;
  name: string;
  /** Who the house is named after, shown under the name. */
  figure: string;
  motto: string;
  /** Text color that reads on the banner fabric. */
  text: string;
  avatar: string;
  banner: string;
  points: number;
}

/** In display order, left to right. Rank comes from points. */
export const HOUSES: House[] = [
  { id: 'saba', name: 'Saba', figure: 'Sulkhan-Saba Orbeliani', motto: 'Wisdom wins wars', text: '#13294b', avatar: sabaAvatar, banner: sabaBanner, points: 15990 },
  { id: 'vakhushti', name: 'Vakhushti', figure: 'Vakhushti Bagrationi', motto: 'Map every move', text: '#fff3d6', avatar: vakhushtiAvatar, banner: vakhushtiBanner, points: 16820 },
  { id: 'vazha', name: 'Vazha', figure: 'Vazha-Pshavela', motto: 'Free as the eagle', text: '#fff3d6', avatar: vazhaAvatar, banner: vazhaBanner, points: 14780 },
  { id: 'ekvtime', name: 'Ekvtime', figure: 'Ekvtime Takaishvili', motto: 'Guard the treasure', text: '#ffe7a3', avatar: ekvtimeAvatar, banner: ekvtimeBanner, points: 15410 },
  { id: 'ilia', name: 'Ilia', figure: 'Ilia Chavchavadze', motto: 'The pen is mightier', text: '#8e1b1b', avatar: iliaAvatar, banner: iliaBanner, points: 17350 },
];
