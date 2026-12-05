import { KpiCard, Panel } from '../components/ui';
import { HBars } from '../components/charts';
import type { Kpi } from '../lib/metrics';
import { MONTHS, months, prevMonth } from '../lib/data';
import { recipeByCat, stockInFnb, purchasingTotal, netOf } from '../lib/extra';
import { MONTH_NAMES, MONTH_SHORT, pct, rpM } from '../lib/format';

const chgPts = (a: number | null, b: number | null | undefined) => (a == null || b == null ? null : a - b);

export function FnbCost({ month }: { month: string }) {
  const rc = recipeByCat(month), all = rc[4];
  const si = stockInFnb(month);
  const pm = prevMonth(month);
  const prc = pm ? recipeByCat(pm)[4] : null, psi = pm ? stockInFnb(pm) : null;
  const pur = purchasingTotal(month), ppur = pm ? purchasingTotal(pm) : null;
  const purPct = pur != null ? (pur / netOf(month)) * 100 : null, ppurPct = pm && ppur != null ? (ppur / netOf(pm)) * 100 : null;

  const kpis: Kpi[] = [
    { id: 'rc', label: 'Recipe food & beverage cost', value: all.pct, prev: prc?.pct, change: chgPts(all.pct, prc?.pct), changeUnit: 'pts', fmt: 'pct', status: 'partial', better: 'down', source: 'HPP × portions sold', note: `Covers ${pct(all.coverage ?? 0)} of food, beverage, coffee and set-menu sales` },
    { id: 'si', label: 'F&B stock received / net revenue', value: si.pct, prev: psi?.pct, change: chgPts(si.pct, psi?.pct), changeUnit: 'pts', fmt: 'pct', status: 'available', better: 'down', source: 'iSeller stock-in', note: `${rpM(si.total)} of ingredients and drinks received` },
    { id: 'pur', label: 'Purchasing / net revenue', value: purPct, prev: ppurPct, change: chgPts(purPct, ppurPct), changeUnit: 'pts', fmt: 'pct', status: purPct == null ? 'na' : 'available', better: 'down', source: 'Supplier invoices + petty cash', note: 'Includes non-food and equipment' },
    { id: 'cogs', label: 'Actual food & beverage cost (COGS)', value: null, fmt: 'pct', status: 'na', source: 'Needs stock values', note: 'Stock counts have quantities but no prices yet' },
  ];

  return (
    <div className="page">
      <div className="page__intro">
        <p className="eyebrow">Food & beverage cost · {MONTH_NAMES[month]}</p>
        <h1 className="page__title">Recipe cost {all.pct != null ? pct(all.pct) : 'N/A'} of the sales it covers</h1>
        <p className="page__lead">Three views of cost, each from a different source. Recipe cost is what the dishes should cost; stock received and purchasing are what came in. None of them is actual consumption yet: that needs priced stock counts at the start and end of each month.</p>
      </div>

      <div className="kpis">{kpis.map((k) => <KpiCard key={k.id} k={k} />)}</div>

      <div className="grid-2">
        <Panel title="Recipe cost by category" sub="HPP × portions sold, over the sales of those same items.">
          <HBars rows={rc.slice(0, 4).filter((r) => r.pct != null).map((r) => ({ label: r.category, value: r.pct!, display: pct(r.pct!), sub: `covers ${pct(r.coverage ?? 0)} of ${r.category.toLowerCase()} sales` }))} />
          <p className="note">Set menus use the cost per pax from the group-package costing sheet (including its 10% buffer). Bottled drinks, beer and wine have no recipe cost, so they are outside these figures.</p>
        </Panel>
        <Panel title="Food & beverage stock received" sub="From POS stock-in, by group.">
          <HBars color="var(--clay)" rows={si.byGroup.map((g) => ({ label: g.group, value: g.amount, display: rpM(g.amount) }))} />
        </Panel>
      </div>

      <Panel title="Month by month" sub="The three cost views side by side.">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Month</th><th className="num">Net revenue</th><th className="num">Recipe cost %</th><th className="num">F&B stock received</th><th className="num">% of net</th><th className="num">Purchasing</th><th className="num">% of net</th></tr></thead>
            <tbody>
              {MONTHS.map((m) => {
                const r = recipeByCat(m)[4], s = stockInFnb(m), p = purchasingTotal(m);
                const net = months.find((x) => x.month === m)!.net_sales;
                return (
                  <tr key={m} className={m === month ? 'is-current' : ''}>
                    <td>{MONTH_SHORT[m]}</td><td className="num">{rpM(net)}</td><td className="num">{r.pct != null ? pct(r.pct) : 'N/A'}</td>
                    <td className="num">{rpM(s.total)}</td><td className="num">{pct(s.pct)}</td>
                    <td className="num">{p == null ? 'N/A' : rpM(p)}</td><td className="num">{p == null ? 'N/A' : pct((p / net) * 100)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="note">August stock received includes pre-opening deliveries from 24 July. August has no purchasing report.</p>
      </Panel>
    </div>
  );
}
