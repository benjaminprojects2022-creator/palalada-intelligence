import { Panel } from '../components/ui';
import { BarChart } from '../components/charts';
import { MONTHS, months } from '../lib/data';
import { compliments, controlOf } from '../lib/extra';
import { MONTH_NAMES, MONTH_SHORT, dec, int, rpK } from '../lib/format';

const kg = (v: number | null | undefined) => (v == null ? 'N/A' : dec(v, 1) + ' kg');

export function Operations({ month }: { month: string }) {
  const c = controlOf(month)!;
  const mo = months.find((m) => m.month === month)!;
  const comp = compliments(month);
  return (
    <div className="page">
      <div className="page__intro">
        <p className="eyebrow">Operational performance · {MONTH_NAMES[month]}</p>
        <h1 className="page__title">{kg(c.kitchen_waste_kg)} kitchen waste and {int(mo.free_bills)} Rp 0 bills</h1>
        <p className="page__lead">From the waste and breakage logs, the sales-control report and the POS. Findings from the month's checks are listed at the bottom.</p>
      </div>

      <div className="stats">
        <div className="stat glass"><span>Kitchen waste</span><b>{kg(c.kitchen_waste_kg)}</b><small>{c.kitchen_waste_logs ? `${c.kitchen_waste_logs} log entries` : 'From the waste log'}</small></div>
        <div className="stat glass"><span>Bar waste</span><b>{kg(c.bar_waste_kg)}</b><small>From the bar waste log</small></div>
        <div className="stat glass"><span>Rp 0 bills</span><b>{int(mo.free_bills)}</b><small>{c.comp_bills != null ? `${c.comp_bills} complimentary, ${c.void_test_bills} voids or tests` : 'Not broken down this month'}</small></div>
        <div className="stat glass"><span>Refunds</span><b>{int(mo.refunds)}</b><small>{mo.refunds ? rpK(mo.refund_value) : 'None recorded'}</small></div>
      </div>

      <div className="grid-2">
        <Panel title="Waste by month" sub="Kitchen and bar, kilograms logged.">
          <BarChart height={220} colors={['var(--terracotta)', 'var(--gold)']} yFormat={(v) => `${v}`}
            data={MONTHS.map((m) => { const x = controlOf(m)!; return { key: m, label: MONTH_SHORT[m], highlight: m === month, values: [x.kitchen_waste_kg ?? 0, x.bar_waste_kg ?? 0], tip: [<b key="m">{MONTH_NAMES[m]}</b>, `Kitchen ${kg(x.kitchen_waste_kg)}`, `Bar ${kg(x.bar_waste_kg)}`] }; })} />
          <ul className="legend legend--inline"><li><i style={{ background: 'var(--terracotta)' }} />Kitchen</li><li><i style={{ background: 'var(--gold)' }} />Bar</li></ul>
        </Panel>
        <Panel title="Sales controls" sub="Bills that bring in no revenue, by month.">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Month</th><th className="num">Rp 0 bills</th><th className="num">Compliment code</th><th className="num">Refunds</th><th className="num">Glasses broken</th></tr></thead>
              <tbody>{MONTHS.map((m) => {
                const x = controlOf(m)!, y = months.find((z) => z.month === m)!, cp = compliments(m);
                return <tr key={m} className={m === month ? 'is-current' : ''}><td>{MONTH_SHORT[m]}</td><td className="num">{int(y.free_bills)}</td><td className="num">{cp.bills ? `${cp.bills} · ${rpK(cp.value)}` : '–'}</td><td className="num">{int(y.refunds)}</td><td className="num">{x.glasses_broken ?? 'N/A'}</td></tr>;
              })}</tbody>
            </table>
          </div>
          <p className="note">"Compliment code" is the value given away with the Diskon Compliment code: {comp.bills} {comp.bills === 1 ? 'bill' : 'bills'} in {MONTH_NAMES[month]}.</p>
        </Panel>
      </div>

      <Panel title="Findings from this month's checks">
        {c.notes.length ? <ul className="notes">{c.notes.map((n, i) => <li key={i}>{n}</li>)}</ul> : <p className="note">No control notes were recorded for this month.</p>}
      </Panel>

      <Panel title="Still to come" sub="Needs manager input">
        <p className="note">SOP compliance checks, incidents and maintenance need a daily operations log. They will appear here once the Phase 4 database lets managers enter them.</p>
      </Panel>
    </div>
  );
}
