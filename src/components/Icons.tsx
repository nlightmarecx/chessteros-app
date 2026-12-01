type P = { className?: string };

export const SpeakerIcon = ({ on, className }: P & { on: boolean }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden>
    <path d="M8 18h8l11-9v30l-11-9H8z" fill="currentColor" />
    {on ? (
      <g fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round">
        <path d="M32 17c3 3.5 3 10.5 0 14" />
        <path d="M37 12c6 6.5 6 17.5 0 24" />
      </g>
    ) : (
      <g stroke="currentColor" strokeWidth="3.5" strokeLinecap="round">
        <path d="M33 18l10 12M43 18L33 30" />
      </g>
    )}
  </svg>
);

export const FlagIcon = ({ className }: P) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden>
    <path d="M13 6v38" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    <path d="M15 8c8-4 13 4 22 0v18c-9 4-14-4-22 0z" fill="currentColor" />
  </svg>
);

export const ChevronIcon = ({ dir, className }: P & { dir: 'left' | 'right' }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden>
    <path
      d={dir === 'left' ? 'M29 12L17 24l12 12' : 'M19 12l12 12-12 12'}
      fill="none"
      stroke="currentColor"
      strokeWidth="5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const DoubleChevronIcon = ({ className }: P) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden>
    <g fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 12l12 12-12 12" />
      <path d="M25 12l12 12-12 12" />
    </g>
  </svg>
);

export const HandshakeIcon = ({ className }: P) => (
  <svg viewBox="0 0 64 40" className={className} aria-hidden>
    <g fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12l10-6 9 4 8-3 10 4" />
      <path d="M61 12l-10-6-12 5-9 8c-2 2 0 5 3 4l8-5" />
      <path d="M13 6l-2 22 8 6c2 2 5 0 4-2 2 2 5 0 4-2 2 2 5 0 4-3 2 1 5-1 3-4L45 15" />
      <path d="M51 6l2 20-6 5" />
    </g>
  </svg>
);

export const RobotIcon = ({ className }: P) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden>
    <g fill="currentColor">
      <circle cx="32" cy="7" r="4" />
      <rect x="30" y="9" width="4" height="8" />
      <rect x="10" y="17" width="44" height="34" rx="9" />
      <rect x="2" y="27" width="6" height="14" rx="3" />
      <rect x="56" y="27" width="6" height="14" rx="3" />
    </g>
    <g fill="#6b3410">
      <circle cx="23" cy="31" r="5" />
      <circle cx="41" cy="31" r="5" />
      <rect x="21" y="41" width="22" height="4" rx="2" />
    </g>
  </svg>
);
