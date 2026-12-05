import { Panel } from '../components/ui';
import { HBars } from '../components/charts';
import { stockin, prevMonth } from '../lib/data';
import { suppliers, petty, stockCounts, purchasingTotal } from '../lib/extra';
import { MONTH_NAMES, MONTH_SHORT, int, pct, rpM, signed } from '../lib/format';

const PMONTHS = ['2026-09', '2026-10', '2026-11'];
const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);

export function Inventory({ month }: { month: string }) {
  const sup = suppliers.filter((s) => s.month === month).sort((a, b) => b.amount - a.amount);
  const supTotal = sum(sup, (s) => s.amount);
  const pm = prevMonth(month);
  const prevSup = (n: string) => suppliers.find((s) => s.month === pm && s.supplier === n)?.amount ?? null;
  const pc = petty.find((t) => t.month === month);
  const pcTotal = pc?.total ?? null;
  const pur = purchasingTotal(month);
  const si = stockin.filter((s) => s.month === month).sort((a, b) => b.amount - a.amount);
  const so = stockCounts.filter((s) => s.month === month);
  const names = [...new Set(suppliers.filter((s) => PMONTHS.includes(s.month)).map((s) => s.supplier))]
    .map((n) => ({ n, t: sum(suppliers.filter((s) => s.supplier === n && PMONTHS.includes(s.month)), (s) => s.amount) })).sort((a, b) => b.t - a.t);

  return (
    <div className="page">
      <div className="page__intro">
        <p className="eyebrow">Inventory & purchasing · {MONTH_NAMES[month]}</p>
        <h1 className="page__title">{pur != null ? `${rpM(pur)} bought this month` : `${rpM(supTotal)} of supplier invoices`}</h1>
        <p className="page__lead">Purchasing is supplier invoices plus petty cash. Stock received is what was booked into the POS. Stock counts are the monthly SO forms; they hold quantities only, so they show coverage, not value.</p>
      </div>

      <div className="stats">
        <div className="stat glass"><span>Supplier invoices</span><b>{rpM(supTotal)}</b><small>{int(sum(sup, (s) => s.invoices))} invoices from {sup.length} suppliers</small></div>
        <div className="stat glass"><span>Petty cash</span><b>{pcTotal != null ? rpM(pcTotal) : 'N/A'}</b><small>{pcTotal != null ? 'Small buys paid in cash' : 'No petty-cash report'}</small></div>
        <div className="stat glass"><span>Total purchasing</span><b>{pur != null ? rpM(pur) : 'N/A'}</b><small>{pur == null ? 'August has no purchasing report' : 'Invoices + petty cash'}</small></div>
        <div className="stat glass"><span>Stock received (POS)</span><b>{rpM(sum(si, (s) => s.amount))}</b><small>{int(sum(si, (s) => s.lines))} stock-in lines</small></div>
      </div>

      <div className="grid-2">
        <Panel title="Suppliers this month" sub="Invoice value by supplier, with change against the previous month.">
          <HBars rows={sup.slice(0, 10).map((s) => {
            const p = prevSup(s.supplier);
            return { label: s.supplier, value: s.amount, display: rpM(s.amount), sub: `${s.category}${p ? ' · ' + signed((s.amount / p - 1) * 100) : ''}` };
          })} />
          {month === '2026-08' && <p className="note">August invoices include pre-opening deliveries.</p>}
        </Panel>
        <Panel title="Petty cash by type" sub={pc ? `${int(pc.buys)} buys in ${MONTH_NAMES[month]}` : 'No petty-cash report for this month'}>
          {pc ? <HBars color="var(--clay)" rows={pc.categories.map((c) => ({ label: c.category, value: c.amount, display: rpM(c.amount, 2), sub: `${c.buys} buys` }))} /> : <p className="note">Petty cash starts in September.</p>}
          {pc && pc.total != null && Math.abs(pc.detail_total - pc.total) > 1000 && <p className="note">The line detail adds up to {rpM(pc.detail_total, 2)}; the purchasing total uses {rpM(pc.total, 2)} from the monthly report.</p>}
        </Panel>
      </div>

      <Panel title="Supplier invoices, month by month" sub="September to November. Sorted by total.">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Supplier</th><th>Supplies</th>{PMONTHS.map((m) => <th key={m} className="num">{MONTH_SHORT[m]}</th>)}<th className="num">Total</th></tr></thead>
            <tbody>
              {names.map(({ n, t }) => (
                <tr key={n}>
                  <td>{n}</td><td>{suppliers.find((s) => s.supplier === n)!.category}</td>
                  {PMONTHS.map((m) => { const v = suppliers.find((s) => s.supplier === n && s.month === m)?.amount; return <td key={m} className="num">{v ? rpM(v, 2) : '–'}</td>; })}
                  <td className="num"><b>{rpM(t, 2)}</b></td>
                </tr>
              ))}
              <tr><td><b>Total</b></td><td />{PMONTHS.map((m) => <td key={m} className="num"><b>{rpM(sum(suppliers.filter((s) => s.month === m), (s) => s.amount))}</b></td>)}<td className="num"><b>{rpM(sum(names, (x) => x.t))}</b></td></tr>
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid-2">
        <Panel title="Stock received in the POS" sub="By group, at buying price.">
          <HBars color="var(--gold)" rows={si.map((s) => ({ label: s.group, value: s.amount, display: rpM(s.amount), sub: `${int(s.lines)} lines` }))} />
        </Panel>
        <Panel title="Stock counts (SO forms)" sub={so.length ? 'Items listed on each form and how many had stock on count day.' : 'No SO forms for this month'}>
          {so.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Form</th><th className="num">Listed</th><th className="num">In stock</th><th className="num">% in stock</th>{month === '2026-11' && <th className="num">Same qty as Oct</th>}</tr></thead>
                <tbody>{so.map((s) => (
                  <tr key={s.form}><td>{s.form}</td><td className="num">{s.listed}</td><td className="num">{s.in_stock}</td><td className="num">{pct((s.in_stock / s.listed) * 100, 0)}</td>{month === '2026-11' && <td className="num">{s.same_as_prior}</td>}</tr>
                ))}</tbody>
              </table>
            </div>
          ) : <p className="note">SO forms were received for October and November.</p>}
          {month === '2026-11' && <p className="note">Every raw-bar line with stock shows the same quantity as in October, which suggests the October figures were carried over rather than counted. Kitchen equipment count: 60 of 62 lines match.</p>}
        </Panel>
      </div>
    </div>
  );
}
