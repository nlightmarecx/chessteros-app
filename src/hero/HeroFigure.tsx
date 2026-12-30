import { useId, type ReactNode } from 'react';
import { HAIR_COLORS, HEIGHTS, SKINS, type Hero } from './hero';

/** Mixes two #rrggbb colours: t = 0 gives a, t = 1 gives b. */
function mix(a: string, b: string, t: number) {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
}

const HIDE = '#a8703c';
const HIDE_DARK = '#6e4320';
const HIDE_LINE = '#4a2a12';

/** Mouth, brows and eyelids of each face (same order as FACES). `brow` turns the brows (+ = angry), `lid` closes the eyes. */
const LOOKS: { brow: number; lift: number; lid: number; eye: number; mouth: ReactNode; open?: boolean }[] = [
  { brow: -4, lift: 0, lid: 0, eye: 1, mouth: <path d="M-15,-27 Q0,-15 15,-27" /> },
  {
    brow: -8,
    lift: 4,
    lid: 0,
    eye: 1.05,
    open: true,
    mouth: (
      <>
        <path d="M-19,-31 Q0,-26 19,-31 Q16,-10 0,-10 Q-16,-10 -19,-31Z" fill="#7a2230" />
        <path d="M-17,-30 Q0,-25 17,-30 L15,-24 Q0,-20 -15,-24Z" fill="#fff" stroke="none" />
      </>
    ),
  },
  { brow: 17, lift: -3, lid: 0.12, eye: 0.95, mouth: <path d="M-14,-23 Q0,-28 14,-23" /> },
  { brow: 3, lift: -1, lid: 0.42, eye: 1, mouth: <path d="M-10,-24 Q6,-20 17,-31" /> },
  { brow: -13, lift: 3, lid: 0.2, eye: 0.95, mouth: <path d="M-11,-25 Q0,-20 11,-25" /> },
  {
    brow: 11,
    lift: 5,
    lid: 0,
    eye: 1.22,
    open: true,
    mouth: (
      <>
        <path d="M-22,-32 Q0,-29 22,-32 Q20,-14 0,-14 Q-20,-14 -22,-32Z" fill="#fff" />
        <path d="M-20,-23 Q0,-20 20,-23 M-11,-31 V-16 M0,-30 V-15 M11,-31 V-16" strokeWidth={1.8} />
      </>
    ),
  },
];

/** The top of the head down to a hairline. The inner path is drawn from the right temple back to the left one. */
const cap = (hairline: string) => `M-59,-54 C-70,-112 -42,-137 0,-137 C42,-137 70,-112 59,-54 ${hairline}Z`;

/** Hair in head coordinates: the chin is at 0,0 and the top of the skull at 0,-124. `back` sits behind the head. */
function hairParts(style: number, fill: string, line: string, shine: string): { back?: ReactNode; front?: ReactNode } {
  const p = { fill, stroke: line, strokeWidth: 3, strokeLinejoin: 'round' as const };
  const s = { fill: 'none', stroke: shine, strokeWidth: 5, strokeLinecap: 'round' as const, opacity: 0.65 };
  switch (style) {
    case 1: // short
      return {
        front: (
          <>
            <path {...p} d={cap('L52,-72 C52,-92 40,-103 18,-104 C0,-105 -20,-98 -40,-104 C-50,-96 -52,-84 -52,-72 ')} />
            <path {...s} d="M-34,-119 Q-8,-130 20,-124" />
          </>
        ),
      };
    case 2: // messy
      return {
        front: (
          <>
            <path
              {...p}
              d="M-58,-52 L-72,-70 L-64,-80 L-78,-98 L-62,-104 L-66,-128 L-44,-125 L-38,-148 L-16,-136 L2,-154 L16,-137 L42,-147 L44,-126 L68,-126 L62,-104 L78,-94 L64,-80 L72,-66 L58,-52 L51,-76 L38,-98 L26,-86 L12,-102 L-4,-84 L-16,-102 L-32,-86 L-44,-98 L-51,-76Z"
            />
            <path {...s} d="M-38,-118 Q-10,-134 24,-126" />
          </>
        ),
      };
    case 3: // bowl cut
      return {
        front: (
          <>
            <path {...p} d="M-60,-38 C-74,-112 -44,-138 0,-138 C44,-138 74,-112 60,-38 L48,-40 C50,-60 50,-70 48,-84 Q0,-76 -48,-84 C-50,-70 -50,-60 -48,-40Z" />
            <path {...s} d="M-44,-104 Q0,-120 44,-104" />
          </>
        ),
      };
    case 4: // mohawk
      return {
        front: (
          <>
            <path d="M-55,-72 C-54,-108 -34,-122 0,-122 C34,-122 54,-108 55,-72 C46,-94 30,-101 0,-101 C-30,-101 -46,-94 -55,-72Z" fill={fill} opacity={0.3} />
            <path {...p} d="M-17,-98 L-24,-128 L-20,-150 L-10,-144 L-4,-168 L6,-150 L18,-160 L20,-138 L26,-126 L17,-98 Q0,-88 -17,-98Z" />
            <path {...s} d="M-8,-140 Q-10,-122 -6,-108" />
          </>
        ),
      };
    case 5: {
      // curly
      const curls: [number, number, number][] = [
        [-58, -62, 15], [-63, -84, 17], [-54, -106, 19], [-36, -124, 20], [-12, -134, 21], [14, -134, 21], [38, -123, 20], [55, -105, 19], [63, -83, 17], [58, -62, 15], [-36, -101, 14], [-13, -107, 15], [12, -107, 15], [35, -101, 14],
      ];
      return {
        front: (
          <>
            {curls.map(([x, y, r]) => (
              <circle key={`${x}${y}`} cx={x} cy={y} r={r} {...p} />
            ))}
            <path d="M-50,-84 C-48,-122 -24,-128 0,-128 C24,-128 48,-122 50,-84 C36,-104 -36,-104 -50,-84Z" fill={fill} />
            {curls.slice(2, 8).map(([x, y, r]) => (
              <path key={`s${x}`} {...s} strokeWidth={3.5} d={`M${x - r * 0.5},${y - r * 0.1} Q${x - r * 0.3},${y - r * 0.6} ${x + r * 0.25},${y - r * 0.55}`} />
            ))}
          </>
        ),
      };
    }
    case 6: // long
      return {
        back: <path {...p} d="M-60,-70 C-76,-20 -76,24 -66,62 Q-40,50 -24,58 L24,58 Q40,50 66,62 C76,24 76,-20 60,-70Z" />,
        front: (
          <>
            <path {...p} d="M-54,-4 C-76,-40 -74,-138 0,-138 C74,-138 76,-40 54,-4 C50,-30 58,-60 46,-80 C36,-96 14,-102 2,-116 C-8,-102 -34,-96 -46,-80 C-58,-60 -50,-30 -54,-4Z" />
            <path {...s} d="M-52,-88 Q-44,-118 -16,-126 M54,-84 Q48,-108 34,-118" />
          </>
        ),
      };
    case 7: // top knot
      return {
        front: (
          <>
            <ellipse cx={0} cy={-152} rx={24} ry={21} {...p} />
            <path {...s} strokeWidth={4} d="M-12,-157 Q-4,-168 8,-164" />
            <path {...p} d={cap('L53,-78 C44,-100 24,-108 0,-109 C-24,-108 -44,-100 -53,-78 ')} />
            <path d="M-13,-135 H13" stroke={HIDE} strokeWidth={7} strokeLinecap="round" />
            <path {...s} strokeWidth={3} d="M-38,-108 Q-28,-124 -10,-130 M38,-108 Q28,-124 10,-130" />
          </>
        ),
      };
    case 8: {
      // braids
      const braid = (x: number) => (
        <g key={x}>
          {[0, 1, 2, 3].map((i) => (
            <ellipse key={i} cx={x + (i % 2 ? 2 : -2)} cy={-26 + i * 19} rx={13 - i} ry={12} {...p} />
          ))}
          <path d={`M${x - 8},46 h16`} stroke={HIDE} strokeWidth={6} strokeLinecap="round" />
          <path {...p} d={`M${x - 7},49 L${x - 9},66 L${x},60 L${x + 9},66 L${x + 7},49Z`} />
        </g>
      );
      return {
        front: (
          <>
            {[-60, 60].map(braid)}
            <path {...p} d={cap('L50,-62 C54,-84 26,-94 0,-118 C-26,-94 -54,-84 -50,-62 ')} />
            <path {...s} d="M-48,-98 Q-38,-118 -14,-126 M48,-98 Q42,-110 32,-118" />
          </>
        ),
      };
    }
    default:
      return {};
  }
}

const MOUSTACHE = 'M0,-37 C-10,-46 -24,-40 -34,-26 C-22,-28 -10,-27 0,-33 C10,-27 22,-28 34,-26 C24,-40 10,-46 0,-37Z';
const JAW = 'M-56,-62 C-60,-14 -34,10 0,12 C34,10 60,-14 56,-62 C50,-48 44,-42 34,-39 C20,-47 8,-44 0,-39 C-8,-44 -20,-47 -34,-39 C-44,-42 -50,-48 -56,-62Z';

function beardPart(style: number, fill: string, line: string, shine: string): ReactNode {
  const p = { fill, stroke: line, strokeWidth: 3, strokeLinejoin: 'round' as const };
  const s = { fill: 'none', stroke: shine, strokeWidth: 3.5, strokeLinecap: 'round' as const, opacity: 0.55 };
  switch (style) {
    case 1:
      return <path d={JAW} fill={fill} opacity={0.3} />;
    case 2:
      return <path {...p} d={MOUSTACHE} />;
    case 3:
      return (
        <>
          <path {...p} d="M-15,-12 Q0,-18 15,-12 Q16,14 0,22 Q-16,14 -15,-12Z" />
          <path {...p} d={MOUSTACHE} />
        </>
      );
    case 4:
      return (
        <>
          <path {...p} d={JAW} />
          <path {...s} d="M-42,-26 Q-32,-4 -14,2 M42,-26 Q34,-8 24,-3" />
        </>
      );
    case 5:
      return (
        <>
          <path {...p} d="M-56,-62 C-64,-10 -46,28 -30,46 L-18,40 L0,66 L18,40 L30,46 C46,28 64,-10 56,-62 C50,-48 44,-42 34,-39 C20,-47 8,-44 0,-39 C-8,-44 -20,-47 -34,-39 C-44,-42 -50,-48 -56,-62Z" />
          <path {...s} d="M-40,-24 Q-34,10 -20,28 M0,0 V44 M40,-24 Q34,10 20,28" />
        </>
      );
    case 6:
      return (
        <>
          {[0, 1, 2].map((i) => (
            <ellipse key={i} cx={i % 2 ? 2 : -2} cy={18 + i * 17} rx={14 - i} ry={11} {...p} />
          ))}
          <path {...p} d="M-7,62 L-9,78 L0,72 L9,78 L7,62Z" />
          <path d="M-8,61 h16" stroke={HIDE} strokeWidth={6} strokeLinecap="round" />
          <path {...p} d={JAW} />
          <path {...s} d="M-42,-26 Q-32,-4 -14,2 M42,-26 Q34,-8 24,-3" />
        </>
      );
    default:
      return null;
  }
}

/**
 * The player's hero, drawn from their choices. The body is drawn with the ground at y = 0 and stretches with the
 * height; the head keeps its size, so short heroes look chunky and tall ones long, like the house figures.
 * `bust` shows only the head and shoulders.
 */
export function HeroFigure({ hero, className, bust = false }: { hero: Hero; className?: string; bust?: boolean }) {
  const id = useId();
  const url = (n: string) => `url(#${id}${n})`;
  const { race } = hero;
  const man = hero.gender === 'man';
  const skin = SKINS[race][hero.skin];
  const skinDark = mix(skin, race === 'human' || race === 'elf' ? '#7a2f14' : '#1d2f4a', 0.28);
  const skinLine = mix(skin, '#2a1206', 0.62);
  const skinLight = mix(skin, '#ffffff', 0.38);
  const hairC = HAIR_COLORS[hero.hairColor];
  const hairLine = mix(hairC, '#120804', 0.55);
  const shine = mix(hairC, '#ffffff', 0.4);
  const look = LOOKS[hero.face];
  const beard = man ? hero.beard : 0;

  const k = HEIGHTS[hero.height].scale;
  const kx = 1 + (k - 1) * 0.3;
  const broad = (man ? 1 : 0.8) * (race === 'orc' ? 1.14 : race === 'alien' ? 0.86 : 1);
  const S = 58 * broad; // half the shoulders
  const W = (man ? 46 : 38) * (race === 'orc' ? 1.12 : race === 'alien' ? 0.88 : 1); // half the waist
  const H = man ? 50 : 52; // half the hem of the tunic
  const arm = (man ? 32 : 25) * (race === 'orc' ? 1.18 : race === 'alien' ? 0.8 : 1);
  const leg = man ? 40 : 34;
  const neck = -228 * k; // where the chin rests

  const hair = hairParts(hero.hair, url('hair'), hairLine, shine);

  const limb = (d: string, w: number) => (
    <>
      <path d={d} stroke={skinLine} strokeWidth={w + 6} fill="none" strokeLinecap="round" />
      <path d={d} stroke={skin} strokeWidth={w} fill="none" strokeLinecap="round" />
      <path d={d} stroke={skinLight} strokeWidth={w * 0.24} fill="none" strokeLinecap="round" opacity={0.55} transform={`translate(${-w * 0.2} 0)`} />
    </>
  );

  const eyeX = race === 'alien' ? 26 : 23;
  const eye = (side: -1 | 1) => (
    <g transform={`translate(${side * eyeX} -62)`}>
      {race === 'alien' ? (
        <g transform={`rotate(${side * -16}) scale(${look.eye})`}>
          <ellipse rx={18} ry={23} fill="#10131f" stroke={skinLine} strokeWidth={2.5} />
          <ellipse cx={-5} cy={-9} rx={5} ry={7} fill="#fff" />
          <circle cx={6} cy={9} r={3} fill="#8fd8ff" />
        </g>
      ) : (
        <g transform={`scale(${look.eye})`}>
          <ellipse rx={13} ry={15} fill="#fff" stroke={skinLine} strokeWidth={2.5} />
          <circle cx={side * -1.5} cy={1} r={9} fill={race === 'orc' ? '#c9861d' : race === 'elf' ? '#3f8f6b' : '#6b3d1c'} />
          <circle cx={side * -1.5} cy={1} r={5} fill="#140c08" />
          <circle cx={side * -1.5 - 3} cy={-4} r={3.2} fill="#fff" />
        </g>
      )}
      {look.lid > 0 && (
        <path
          d={race === 'alien' ? `M-23,-28 H23 V${-24 + 46 * look.lid} H-23Z` : `M-16,-19 H16 V${-15 + 30 * look.lid} H-16Z`}
          fill={skin}
          stroke={skinLine}
          strokeWidth={2.5}
          clipPath={race === 'alien' ? undefined : url('lid')}
        />
      )}
      {!man && <path d={`M${side * 10},-13 l${side * 9},-6 M${side * 13},-8 l${side * 9},-3`} stroke="#1c100a" strokeWidth={3} strokeLinecap="round" />}
      <path
        d={`M${side * -13},0 Q${side * 2},-7 ${side * 16},1`}
        transform={`translate(0 ${(race === 'alien' ? -32 : -24) - look.lift}) rotate(${side * -look.brow})`}
        fill="none"
        stroke={race === 'alien' ? skinLine : hairLine}
        strokeWidth={man ? 7 : 4.5}
        strokeLinecap="round"
      />
    </g>
  );

  const ear = (side: -1 | 1) => {
    if (race === 'alien') return null;
    const d =
      race === 'elf'
        ? 'M50,-74 C70,-86 88,-104 104,-112 C100,-82 84,-54 54,-44Z'
        : race === 'orc'
          ? 'M50,-74 C66,-84 78,-86 90,-92 C88,-70 76,-50 54,-44Z'
          : 'M52,-74 C66,-82 76,-72 74,-60 C72,-48 62,-40 52,-46Z';
    return (
      <g transform={`scale(${side} 1)`}>
        <path d={d} fill={skin} stroke={skinLine} strokeWidth={3} strokeLinejoin="round" />
        <path d={d} fill={skinDark} opacity={0.55} transform="translate(28 -28) scale(.55)" />
      </g>
    );
  };

  const headShape =
    race === 'alien'
      ? 'M0,2 C-26,0 -48,-28 -60,-66 C-72,-108 -40,-130 0,-130 C40,-130 72,-108 60,-66 C48,-28 26,0 0,2Z'
      : race === 'orc'
        ? 'M0,8 C-36,8 -58,-8 -60,-40 C-62,-90 -46,-124 0,-124 C46,-124 62,-90 60,-40 C58,-8 36,8 0,8Z'
        : man
          ? 'M0,5 C-30,5 -52,-14 -56,-46 C-62,-94 -42,-124 0,-124 C42,-124 62,-94 56,-46 C52,-14 30,5 0,5Z'
          : 'M0,4 C-24,4 -50,-18 -55,-50 C-60,-96 -42,-124 0,-124 C42,-124 60,-96 55,-50 C50,-18 24,4 0,4Z';

  const view = bust ? `-92 ${neck - 178} 184 210` : '-130 -470 260 492';

  return (
    <svg className={className} viewBox={view} role="img" aria-label="Your hero">
      <defs>
        <radialGradient id={`${id}head`} cx="38%" cy="30%" r="78%">
          <stop offset="0" stopColor={skinLight} />
          <stop offset="0.45" stopColor={skin} />
          <stop offset="1" stopColor={skinDark} />
        </radialGradient>
        <linearGradient id={`${id}hair`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor={mix(hairC, '#ffffff', 0.18)} />
          <stop offset="1" stopColor={mix(hairC, '#000000', 0.2)} />
        </linearGradient>
        <linearGradient id={`${id}hide`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c98f52" />
          <stop offset="0.5" stopColor={HIDE} />
          <stop offset="1" stopColor={HIDE_DARK} />
        </linearGradient>
        <clipPath id={`${id}lid`}>
          <ellipse rx={15 * look.eye} ry={17 * look.eye} />
        </clipPath>
      </defs>

      {!bust && <ellipse cx={0} cy={2} rx={84 * kx} ry={14} fill="#1f3a0c" opacity={0.35} />}

      <g className="hero-breath">
        <g transform={`translate(0 ${neck})`}>{hair.back}</g>

        <g transform={`scale(${kx} ${k})`}>
          {/* legs and bare feet */}
          {([-1, 1] as const).map((s) => (
            <g key={s}>
              {limb(`M${s * 23},-84 L${s * 27},-22`, leg)}
              <path d={`M${s * 27 - 24},0 C${s * 27 - 28},-20 ${s * 27 - 12},-26 ${s * 27},-26 C${s * 27 + 12},-26 ${s * 27 + 28},-20 ${s * 27 + 24},0Z`} fill={skin} stroke={skinLine} strokeWidth={3} strokeLinejoin="round" />
              <path d={`M${s * 27 - 10},-1 v-7 M${s * 27},-1 v-8 M${s * 27 + 10},-1 v-7`} stroke={skinLine} strokeWidth={2.2} strokeLinecap="round" />
            </g>
          ))}
          {/* arms */}
          {([-1, 1] as const).map((s) => (
            <g key={s}>
              {limb(`M${s * (S - arm * 0.32)},-190 Q${s * (S + 16)},-150 ${s * (S + 12)},-104`, arm)}
              <circle cx={s * (S + 11)} cy={-90} r={arm * 0.62} fill={skin} stroke={skinLine} strokeWidth={3} />
              <path d={`M${s * (S + 3)},-86 q${s * 3},8 ${s * 9},8`} fill="none" stroke={skinLine} strokeWidth={2.2} strokeLinecap="round" />
            </g>
          ))}
          {/* neck and chest */}
          <path d={`M-20,-246 H20 V-214 C${S * 0.7},-212 ${S},-208 ${S},-186 L${W},-110 H${-W} L${-S},-186 C${-S},-208 ${-S * 0.7},-212 -20,-214Z`} fill={url('head')} stroke={skinLine} strokeWidth={3} strokeLinejoin="round" />
          <path d="M-20,-222 Q0,-206 20,-222 V-246 H-20Z" fill={skinDark} opacity={0.6} />
          {/* stone age tunic: one piece of hide over one shoulder, a rope for a belt */}
          <path
            d={`M${-S - 3},-196 C${-S},-214 ${-S * 0.6},-218 ${-S * 0.42},-217 C${-S * 0.2},-196 ${S * 0.5},-196 ${S - 1},-180 L${W + 4},-112 L${H + 8},-52 l-13,-3 l-9,14 l-13,-11 l-12,15 l-12,-13 l-12,12 l-13,-14 l-11,12 l-10,-15 L${-H - 8},-52 L${-W - 4},-112Z`}
            fill={url('hide')}
            stroke={HIDE_LINE}
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
          <path d={`M${-S * 0.42},-215 C${-S * 0.2},-194 ${S * 0.5},-194 ${S - 3},-178`} fill="none" stroke="#e6c693" strokeWidth={7} strokeLinecap="round" strokeDasharray="1 8" />
          <g fill={HIDE_DARK} opacity={0.55}>
            <ellipse cx={-W * 0.55} cy={-165} rx={8} ry={6} />
            <ellipse cx={W * 0.35} cy={-150} rx={10} ry={6} transform={`rotate(-20 ${W * 0.35} -150)`} />
            <ellipse cx={-W * 0.15} cy={-138} rx={6} ry={4} />
            <ellipse cx={-H * 0.5} cy={-78} rx={9} ry={6} />
            <ellipse cx={H * 0.45} cy={-84} rx={7} ry={6} />
          </g>
          <path d={`M-10,-182 l-3,8 M8,-172 l-2,9 M${W * 0.7},-168 l-3,8 M-6,-72 l-2,9 M14,-66 l-2,9`} stroke={HIDE_DARK} strokeWidth={3} strokeLinecap="round" />
          <path d={`M${-W - 5},-114 Q0,-102 ${W + 5},-114`} fill="none" stroke={HIDE_LINE} strokeWidth={13} strokeLinecap="round" />
          <path d={`M${-W - 5},-114 Q0,-102 ${W + 5},-114`} fill="none" stroke="#d9b479" strokeWidth={8} strokeLinecap="round" strokeDasharray="7 3.5" />
          <path d="M18,-108 l-4,24 M18,-108 l9,21" stroke={HIDE_LINE} strokeWidth={8} strokeLinecap="round" />
          <path d="M18,-108 l-4,24 M18,-108 l9,21" stroke="#d9b479" strokeWidth={4} strokeLinecap="round" />
          <circle cx={18} cy={-108} r={7} fill="#d9b479" stroke={HIDE_LINE} strokeWidth={3} />
        </g>

        <g className="hero-head" transform={`translate(0 ${neck})`}>
          {race === 'alien' &&
            ([-1, 1] as const).map((s) => (
              <g key={s}>
                <path d={`M${s * 26},-122 Q${s * 30},-150 ${s * 46},-162`} fill="none" stroke={skinLine} strokeWidth={9} strokeLinecap="round" />
                <path d={`M${s * 26},-122 Q${s * 30},-150 ${s * 46},-162`} fill="none" stroke={skin} strokeWidth={4} strokeLinecap="round" />
                <circle cx={s * 48} cy={-165} r={9} fill={skinLight} stroke={skinLine} strokeWidth={3} />
              </g>
            ))}
          {ear(-1)}
          {ear(1)}
          <path d={headShape} fill={url('head')} stroke={skinLine} strokeWidth={3.5} />
          <ellipse cx={-37} cy={-38} rx={11} ry={7} fill="#e8503a" opacity={race === 'human' || race === 'elf' ? 0.22 : 0.1} />
          <ellipse cx={37} cy={-38} rx={11} ry={7} fill="#e8503a" opacity={race === 'human' || race === 'elf' ? 0.22 : 0.1} />
          {eye(-1)}
          {eye(1)}
          {beardPart(beard, url('hair'), hairLine, shine)}
          {race === 'alien' ? (
            <path d="M-5,-41 v3 M5,-41 v3" stroke={skinLine} strokeWidth={4} strokeLinecap="round" />
          ) : (
            <path
              d={race === 'orc' ? 'M-13,-42 Q-15,-52 -6,-54 Q0,-58 6,-54 Q15,-52 13,-42 Q0,-36 -13,-42Z' : man ? 'M-9,-43 Q-10,-54 0,-60 Q10,-54 9,-43 Q0,-37 -9,-43Z' : 'M-6,-43 Q-6,-51 0,-54 Q6,-51 6,-43 Q0,-39 -6,-43Z'}
              fill={mix(skin, skinDark, 0.45)}
              stroke={skinLine}
              strokeWidth={2.2}
            />
          )}
          <g fill="none" stroke={look.open || beard < 4 ? '#4a1a14' : '#2a0d08'} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
            {beard >= 4 && !look.open && <ellipse cx={0} cy={-24} rx={20} ry={8} fill="#c9705c" stroke="none" />}
            {look.mouth}
          </g>
          {race === 'orc' && <path d="M-22,-22 Q-24,-38 -17,-46 Q-11,-36 -12,-22Z M22,-22 Q24,-38 17,-46 Q11,-36 12,-22Z" fill="#fff6dc" stroke={skinLine} strokeWidth={2.5} strokeLinejoin="round" />}
          {hair.front}
        </g>
      </g>
    </svg>
  );
}
