import type { PadDef } from '../modes/modes';

// both images stay mounted so switching is instant (no load flicker)
export const PadArt = ({ pad }: { pad: Pick<PadDef, 'art' | 'artOn'> }) => (
  <>
    <img className="pad-art" src={pad.art} alt="" draggable={false} />
    <img className="pad-art-on" src={pad.artOn} alt="" draggable={false} />
  </>
);
