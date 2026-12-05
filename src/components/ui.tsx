import { useState, type ReactNode } from 'react';
import type { Kpi, Status } from '../lib/metrics';
import { STATUS_LABEL } from '../lib/registry';
import { int, pct, rpK, rpM, dec, signed } from '../lib/format';
import { Icon } from './Icon';

export function StatusBadge({ status, compact = false }: { status: Status; compact?: boolean }) {
  return (
    <span className={`badge badge--${status}`} title={STATUS_LABEL[status]}>
      <i className="badge__dot" />
      {compact ? null : STATUS_LABEL[status]}
    </span>
  );
}

export function Panel({ title, sub, right, children, id, className = '' }: { title?: string; sub?: string; right?: ReactNode; children: ReactNode; id?: string; className?: string }) {
  return (
    <section className={`glass panel ${className}`} id={id}>
      {(title || right) && (
        <header className="panel__head">
          <div>
            {title && <h3 className="panel__title">{title}</h3>}
            {sub && <p className="panel__sub">{sub}</p>}
          </div>
          {right}
        </header>
      )}
      {children}
    </section>
  );
}

export const fmtValue = (k: Pick<Kpi, 'fmt'>, v: number | null | undefined) => {
  if (v == null) return 'N/A';
  switch (k.fmt) {
    case 'rpM': return rpM(v);
    case 'rpK': return rpK(v);
    case 'pct': return pct(v);
    case 'dec': return dec(v);
    default: return int(v);
  }
};

export function KpiCard({ k }: { k: Kpi }) {
  const [open, setOpen] = useState(false);
  let tone = 'flat';
  if (k.change != null) {
    const dir = k.better === 'down' ? -k.change : k.change;
    const band = k.changeUnit === 'pts' ? 2 : 2;
    tone = dir > band ? 'good' : dir < -band ? 'bad' : 'flat';
  }
  return (
    <article className={`kpi glass ${k.status === 'na' ? 'kpi--na' : ''}`}>
      <div className="kpi__top">
        <span className="kpi__label">{k.label}</span>
        <StatusBadge status={k.status} compact />
      </div>
      <div className="kpi__value">{fmtValue(k, k.value)}</div>
      <div className="kpi__meta">
        {k.change != null ? (
          <span className={`chg chg--${tone}`}>{signed(k.change, k.changeUnit)}</span>
        ) : (
          <span className="chg chg--none">{k.status === 'na' ? STATUS_LABEL.na : 'No prior month'}</span>
        )}
        {k.prev != null && <span className="kpi__prev">prior {fmtValue(k, k.prev)}</span>}
      </div>
      <button className="kpi__src" onClick={() => setOpen(!open)} aria-expanded={open}>
        <Icon name="info" size={13} /> {open ? 'Hide source' : 'Source'}
      </button>
      {open && (
        <p className="kpi__note">
          <b>{k.source}.</b> {k.note}
        </p>
      )}
    </article>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} role="radio" aria-checked={value === o.value} className={value === o.value ? 'is-on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
