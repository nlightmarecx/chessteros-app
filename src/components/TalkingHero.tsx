import { useEffect, useState } from 'react';
import { HeroFigure } from '../hero/HeroFigure';
import { useHero } from '../hero/hero';

const BUBBLE_MS = 4500;

/** The player's own hero with a speech bubble that shows each new message briefly, over the body. */
export function TalkingHero({ says }: { says: string }) {
  const { hero } = useHero();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!says) return;
    setVisible(true);
    const id = window.setTimeout(() => setVisible(false), BUBBLE_MS);
    return () => window.clearTimeout(id);
  }, [says]);
  return (
    <div className="mascot">
      <HeroFigure hero={hero} className="mascot-media" />
      {says && visible && (
        <div className="speech" key={says} role="status">
          {says}
        </div>
      )}
    </div>
  );
}
