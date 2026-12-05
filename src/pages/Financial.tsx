import { months, purchasing, prevMonth, MONTHS } from '../lib/data';
import pb1Raw from '../data/pb1.json';
import { KpiCard, Panel } from '../components/ui';
import { HBars } from '../components/charts';
import type { Kpi } from '../lib/metrics';
import { MONTH_NAMES, MONTH_SHORT, pct, rpM } from '../lib/format';

const pb1 = pb1Raw as { month: string; pb1: number }[];

function fin(m: string) {
  const mo = months.find((x) => x.month === m)!;
  const tax = pb1.find((x) => x.month === m)?.pb1 ?? null;
  const service = tax != null ? mo.collected - mo.net_sales - tax : null;
  const pur = purchasing.find((p) => p.month === m)?.total ?? mo.purchasing ?? null;
  const purPct = pur != null ? (pur / mo.net_sales) * 100 : null;
  return { mo, tax, service, pur, purPct };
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
    { id: 'net', label: 'Net revenue', value: mo.net_sales, prev: p?.mo.net_sales, change: chg(mo.net_sales, p?.mo.net_sales), fmt: 'rpM', status: 'available', better: 'up', source: 'iSeller POS sales', note: 'After discounts, before PB1 and service' },
    { id: 'collected', label: 'Total collected', value: mo.collected, prev: p?.mo.collected, change: chg(mo.collected, p?.mo.collected), fmt: 'rpM', status: 'available', better: 'up', source: 'iSeller POS sales', note: 'Net revenue + service 5% + PB1 10%' },
    { id: 'pb1', label: 'PB1 tax collected', value: f.tax, prev: p?.tax, change: chg(f.tax, p?.tax), fmt: 'rpM', status: f.tax == null ? 'na' : 'available', better: 'up', source: 'iSeller PB1 tax report', note: 'Collected for the local government; not Palalada revenue' },
    { id: 'svc', label: 'Service charge', value: f.service, prev: p?.service, change: chg(f.service, p?.service), fmt: 'rpM', status: f.service == null ? 'na' : 'available', better: 'up', source: 'Total collected − net − PB1', note: 'Collected from guests on top of net revenue' },
    { id: 'pur', label: 'Purchasing', value: f.pur, prev: p?.pur, change: chg(f.pur, p?.pur), fmt: 'rpM', status: f.pur == null ? 'na' : 'available', better: 'down', source: 'Supplier invoices + petty cash', note: f.pur == null ? 'No purchasing report for this month' : 'Food, beverage, non-food and equipment bought in the month' },
    { id: 'purpct', label: 'Purchasing / net revenue', value: f.purPct, prev: p?.purPct, change: f.purPct != null && p?.purPct != null ? f.purPct - p.purPct : null, changeUnit: 'pts', fmt: 'pct', status: f.purPct == null ? 'na' : 'available', better: 'down', source: 'Supplier invoices + petty cash', note: 'Purchasing is not consumption: stock on hand can move it' },
  ];

  const build = [
    { label: 'Gross sales', value: mo.gross_sales, display: rpM(mo.gross_sales), sub: 'before discounts' },
    { label: 'Discounts', value: disc, display: '− ' + rpM(disc), sub: pct((disc / mo.gross_sales) * 100) + ' of gross' },
    { label: 'Net revenue', value: mo.net_sales, display: rpM(mo.net_sales), sub: 'Palalada revenue' },
    ...(f.service != null ? [{ label: 'Service charge 5%', value: f.service, display: '+ ' + rpM(f.service), sub: 'added to the bill' }] : []),
    ...(f.tax != null ? [{ label: 'PB1 tax 10%', value: f.tax, display: '+ ' + rpM(f.tax), sub: 'paid to the government' }] : []),
    { label: 'Total collected', value: mo.collected, display: rpM(mo.collected), sub: 'paid by guests' },
  ];

  return (
    <div className="page">
      <div className="page__intro">
        <p className="eyebrow">Financial performance · {MONTH_NAMES[month]}</p>
        <h1 className="page__title">{rpM(mo.net_sales)} net revenue{f.purPct != null ? `; purchasing ${pct(f.purPct)} of it` : ''}</h1>
        <p className="page__lead">Revenue from the POS and purchasing from the outlet's own reports. Labour, utilities, rent and profit are reported by Finance and are not part of this app.</p>
      </div>

      <div className="kpis">{kpis.map((k) => <KpiCard key={k.id} k={k} />)}</div>

      <Panel title="From gross sales to cash collected" sub="How the guest bill builds up this month.">
        <HBars rows={build} />
      </Panel>

      <Panel title="Month by month" sub="Revenue and purchasing for each month since opening.">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Month</th><th>Gross sales</th><th>Net revenue</th><th>Total collected</th><th>Purchasing</th><th>% of net</th></tr></thead>
            <tbody>
              {MONTHS.map((m) => {
                const r = fin(m);
                return (
                  <tr key={m} className={m === month ? 'is-current' : ''}>
                    <td>{MONTH_SHORT[m]}</td>
                    <td>{rpM(r.mo.gross_sales)}</td>
                    <td>{rpM(r.mo.net_sales)}</td>
                    <td>{rpM(r.mo.collected)}</td>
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
