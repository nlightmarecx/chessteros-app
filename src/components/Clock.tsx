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
  /** show this instead of a time (e.g. a rating) */
  text?: string;
  active: boolean;
  label: string;
}

export function Clock({ ms, text, active, label }: Props) {
  const low = text == null && ms != null && ms < 30_000;
  return (
    <div
      className={`clock${active ? ' clock-active' : ''}${low ? ' clock-low' : ''}`}
      role={text == null ? 'timer' : undefined}
      aria-label={`${label}: ${text ?? formatClock(ms)}`}
    >
      <span className="clock-digits">{text ?? formatClock(ms)}</span>
    </div>
  );
}
