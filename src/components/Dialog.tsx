import type { ReactNode } from 'react';

interface Action {
  label: string;
  onClick: () => void;
  primary?: boolean;
}

export function Dialog({ title, children, actions }: { title: string; children?: ReactNode; actions: Action[] }) {
  return (
    <div className="dialog-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className="dialog">
        <h2>{title}</h2>
        {children && <div className="dialog-body">{children}</div>}
        <div className="dialog-actions">
          {actions.map((a) => (
            <button key={a.label} className={a.primary ? 'wood-btn wood-btn-primary' : 'wood-btn'} onClick={a.onClick}>
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
