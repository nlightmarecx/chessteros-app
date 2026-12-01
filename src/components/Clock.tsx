export function formatClock(ms: number | null) {
  if (ms == null) return '--:--';
  const total = Math.ceil(ms / 1000);
  if (ms < 10_000 && ms > 0) return (Math.floor(ms / 100) / 10).toFixed(1).padStart(4, '0'); // "09.4"
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface Props {
  ms: number | null;
  active: boolean;
  label: string;
  className?: string;
}

export function Clock({ ms, active, label, className = '' }: Props) {
  const low = ms != null && ms < 30_000;
  return (
    <div
      className={`clock ${className}${active ? ' clock-active' : ''}${low ? ' clock-low' : ''}`}
      role="timer"
      aria-label={`${label} clock`}
    >
      <span className="clock-digits">{formatClock(ms)}</span>
    </div>
  );
}
