import { Panel } from '../components/ui';
import { BarChart } from '../components/charts';
import { MONTHS, months, daily, TARGET } from '../lib/data';
import { TargetBadge } from '../components/Target';
import { monthBase } from '../lib/metrics';
import { controlOf, groupBillsOf } from '../lib/extra';
import { MONTH_NAMES, MONTH_SHORT, dec, int, pct, rpK, rpM, dayLabel } from '../lib/format';

const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);

export function Annual() {
  const rows = MONTHS.map((m) => ({ m, b: monthBase(m), g: groupBillsOf(m), c: controlOf(m)! }));
  const net = sum(months, (m) => m.net_sales), bills = sum(months, (m) => m.bills), guests = sum(months, (m) => m.guests ?? 0);
  const best = rows.reduce((a, r) => (r.b.net > a.b.net ? r : a));
  const bestDay = daily.reduce((a, d) => (d.net_sales > a.net_sales ? d : a));
  const groups = sum(rows, (r) => r.g.count);
  const purMonths = rows.filter((r) => r.b.purchasing != null);
  return (
    <div className="page">
      <div className="page__intro">
        <p className="eyebrow">Annual performance · 2026 to date</p>
        <h1 className="page__title">{rpM(net)} net revenue in {MONTHS.length} months since opening</h1>
        <p className="page__lead">August to November 2026. What guests paid (incl. tax & service) is compared with the monthly target: at least Rp 250 juta, aiming for Rp 300 juta.</p>
      </div>

      <div className="stats">
        <div className="stat glass"><span>Net revenue</span><b>{rpM(net)}</b><small>{rpM(net / MONTHS.length)} a month on average</small></div>
        <div className="stat glass"><span>Guests</span><b>{int(guests)}</b><small>{rpK(net / guests)} per guest</small></div>
        <div className="stat glass"><span>Bills</span><b>{int(bills)}</b><small>{rpK(net / bills)} average check</small></div>
        <div className="stat glass"><span>Group bills</span><b>{int(groups)}</b><small>Bills above Rp 3 juta</small></div>
      </div>

      <div className="grid-2">
        <Panel title="Net revenue by month" sub="Rp million">
          <BarChart height={240} colors={['var(--terracotta)']} yFormat={(v) => int(v / 1e6)} showValues={(d) => rpM(d.values[0])}
            data={rows.map((r) => ({ key: r.m, label: MONTH_SHORT[r.m], values: [r.b.net], highlight: r.m === best.m, tip: [<b key="m">{MONTH_NAMES[r.m]}</b>, rpM(r.b.net), `${int(r.b.bills)} bills`] }))} />
        </Panel>
        <Panel title="Milestones">
          <ul className="notes">
            <li>Best month so far: <b>{MONTH_NAMES[best.m]}</b>, {rpM(best.b.net)}.</li>
            <li>Best single day: <b>{dayLabel(bestDay.date)}</b>, {rpM(bestDay.net_sales)}.</li>
            <li>What guests paid (incl. tax & service) reached the Rp 300jt target in {months.filter((m) => m.collected >= TARGET.goal).length} of {months.length} months; {months.filter((m) => m.collected < TARGET.min).length} months were below the Rp 250jt minimum.</li>
            <li>{int(guests)} guests served across {int(sum(months, (m) => m.days))} trading days.</li>
            <li>Purchasing averaged {pct(sum(purMonths, (r) => r.b.purchasingPct!) / purMonths.length)} of net revenue over the {purMonths.length} months with a purchasing report.</li>
          </ul>
        </Panel>
      </div>

      <Panel title="Month by month" sub="The main figures for every month in one table.">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Month</th><th className="num">Paid by guests</th><th>Target</th><th className="num">Net revenue</th><th className="num">Per day</th><th className="num">Bills</th><th className="num">Guests</th><th className="num">Spend / guest</th><th className="num">Group bills</th><th className="num">Recipe cost</th><th className="num">Purchasing %</th><th className="num">Kitchen waste</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.m}>
                  <td>{MONTH_SHORT[r.m]}</td><td className="num">{rpM(r.b.collected)}</td><td><TargetBadge paid={r.b.collected} /></td><td className="num">{rpM(r.b.net)}</td><td className="num">{rpM(r.b.dailyNet)}</td><td className="num">{int(r.b.bills)}</td>
                  <td className="num">{r.b.covers != null ? int(r.b.covers) : 'N/A'}</td><td className="num">{r.b.spendPerGuest != null ? rpK(r.b.spendPerGuest) : 'N/A'}</td>
                  <td className="num">{r.g.count}</td><td className="num">{r.b.recipePct != null ? pct(r.b.recipePct) : 'N/A'}</td>
                  <td className="num">{r.b.purchasingPct != null ? pct(r.b.purchasingPct) : 'N/A'}</td><td className="num">{r.c.kitchen_waste_kg != null ? dec(r.c.kitchen_waste_kg) + ' kg' : 'N/A'}</td>
                </tr>
              ))}
              <tr><td><b>Total</b></td><td className="num"><b>{rpM(sum(months, (m) => m.collected))}</b></td><td /><td className="num"><b>{rpM(net)}</b></td><td className="num">{rpM(net / sum(months, (m) => m.days))}</td><td className="num"><b>{int(bills)}</b></td><td className="num"><b>{int(guests)}</b></td><td className="num">{rpK(net / guests)}</td><td className="num"><b>{groups}</b></td><td /><td /><td /></tr>
            </tbody>
          </table>
        </div>
        <p className="note">August opened mid-month with pre-opening stock, and has no purchasing report. Recipe cost covers items that have an HPP only.</p>
      </Panel>
    </div>
  );
}
