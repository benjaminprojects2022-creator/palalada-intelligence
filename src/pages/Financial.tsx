import { months, purchasing, prevMonth, MONTHS } from '../lib/data';
import { KpiCard, Panel } from '../components/ui';
import { HBars } from '../components/charts';
import type { Kpi } from '../lib/metrics';
import { TargetBadge, targetGap } from '../components/Target';
import { MONTH_NAMES, MONTH_SHORT, pct, rpM } from '../lib/format';

function fin(m: string) {
  const mo = months.find((x) => x.month === m)!;
  const pur = purchasing.find((p) => p.month === m)?.total ?? mo.purchasing ?? null;
  const purPct = pur != null ? (pur / mo.net_sales) * 100 : null;
  return { mo, pur, purPct };
}

const chg = (a: number | null, b: number | null | undefined) => (a == null || b == null || b === 0 ? null : (a / b - 1) * 100);

export function Financial({ month }: { month: string }) {
  const f = fin(month);
  const pm = prevMonth(month);
  const p = pm ? fin(pm) : null;
  const { mo } = f;
  const disc = mo.gross_sales - mo.net_sales;
  const pDisc = p ? p.mo.gross_sales - p.mo.net_sales : null;

  const kpis: Kpi[] = [
    { id: 'gross', label: 'Gross sales', value: mo.gross_sales, prev: p?.mo.gross_sales, change: chg(mo.gross_sales, p?.mo.gross_sales), fmt: 'rpM', status: 'available', better: 'up', source: 'iSeller POS sales', note: 'Before discounts' },
    { id: 'disc', label: 'Discounts', value: disc, prev: pDisc, change: chg(disc, pDisc), fmt: 'rpM', status: 'available', better: 'down', source: 'iSeller POS sales', note: `${pct((disc / mo.gross_sales) * 100)} of gross sales` },
    { id: 'net', label: 'Net revenue', value: mo.net_sales, prev: p?.mo.net_sales, change: chg(mo.net_sales, p?.mo.net_sales), fmt: 'rpM', status: 'available', better: 'up', source: 'iSeller POS sales', note: 'Penjualan Bersih: after discounts' },
    { id: 'pur', label: 'Purchasing', value: f.pur, prev: p?.pur, change: chg(f.pur, p?.pur), fmt: 'rpM', status: f.pur == null ? 'na' : 'available', better: 'down', source: 'Supplier invoices + petty cash', note: f.pur == null ? 'No purchasing report for this month' : 'Food, beverage, non-food and equipment bought in the month' },
    { id: 'purpct', label: 'Purchasing / net revenue', value: f.purPct, prev: p?.purPct, change: f.purPct != null && p?.purPct != null ? f.purPct - p.purPct : null, changeUnit: 'pts', fmt: 'pct', status: f.purPct == null ? 'na' : 'available', better: 'down', source: 'Supplier invoices + petty cash', note: 'Purchasing is not consumption: stock on hand can move it' },
  ];

  const build = [
    { label: 'Gross sales', value: mo.gross_sales, display: rpM(mo.gross_sales), sub: 'before discounts' },
    { label: 'Discounts', value: disc, display: '− ' + rpM(disc), sub: pct((disc / mo.gross_sales) * 100) + ' of gross' },
    { label: 'Net revenue', value: mo.net_sales, display: rpM(mo.net_sales), sub: 'Palalada revenue' },
  ];

  return (
    <div className="page">
      <div className="page__intro">
        <p className="eyebrow">Financial performance · {MONTH_NAMES[month]}</p>
        <h1 className="page__title">{rpM(mo.net_sales)} net revenue{f.purPct != null ? `; purchasing ${pct(f.purPct)} of it` : ''}</h1>
        <p className="page__lead">Revenue from the POS and purchasing from the outlet's own reports. PB1 tax, service charge, labour, utilities, rent and profit are handled by Finance and are not part of this app.</p>
      </div>

      <div className="kpis">{kpis.map((k) => <KpiCard key={k.id} k={k} />)}</div>

      <p className="callout"><TargetBadge paid={mo.collected} /> Guests paid {rpM(mo.collected)} including tax & service: {targetGap(mo.collected)}. Monthly minimum Rp 250 juta, target Rp 300 juta.</p>

      <Panel title="From gross sales to net revenue" sub="Discounts given this month.">
        <HBars rows={build} />
      </Panel>

      <Panel title="Month by month" sub="Revenue and purchasing for each month since opening.">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Month</th><th>Gross sales</th><th>Target</th><th>Net revenue</th><th>Purchasing</th><th>% of net</th></tr></thead>
            <tbody>
              {MONTHS.map((m) => {
                const r = fin(m);
                return (
                  <tr key={m} className={m === month ? 'is-current' : ''}>
                    <td>{MONTH_SHORT[m]}</td>
                    <td>{rpM(r.mo.gross_sales)}</td>
                    <td><TargetBadge paid={r.mo.collected} /></td>
                    <td>{rpM(r.mo.net_sales)}</td>
                    <td>{r.pur == null ? 'N/A' : rpM(r.pur)}</td>
                    <td>{r.purPct == null ? 'N/A' : pct(r.purPct)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="note">August has no purchasing report, so its row shows N/A rather than an estimate.</p>
      </Panel>
    </div>
  );
}
