import { useLang } from '../i18n/lang';
import type { PadDef } from '../modes/modes';

// both images stay mounted so switching is instant (no load flicker)
export const PadArt = ({ pad }: { pad: Pick<PadDef, 'art' | 'artOn'> }) => {
  const lang = useLang();
  return (
    <>
      <img className="pad-art" src={pad.art[lang]} alt="" draggable={false} />
      <img className="pad-art-on" src={pad.artOn[lang]} alt="" draggable={false} />
    </>
  );
};
