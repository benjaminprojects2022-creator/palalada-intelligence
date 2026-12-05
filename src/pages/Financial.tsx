import { months, labour, purchasing, utilities, prevMonth, MONTHS } from '../lib/data';
import pb1Raw from '../data/pb1.json';
import { KpiCard, Panel, StatusBadge } from '../components/ui';
import { HBars } from '../components/charts';
import type { Kpi, Status } from '../lib/metrics';
import { MONTH_NAMES, MONTH_SHORT, pct, rpM } from '../lib/format';

const pb1 = pb1Raw as { month: string; pb1: number }[];

function fin(m: string) {
  const mo = months.find((x) => x.month === m)!;
  const tax = pb1.find((x) => x.month === m)?.pb1 ?? null;
  const service = tax != null ? mo.collected - mo.net_sales - tax : null;
  const pur = purchasing.find((p) => p.month === m)?.total ?? mo.purchasing ?? null;
  const lab = labour.filter((l) => l.month === m).reduce((a, l) => a + l.labour_cost, 0) || null;
  const after = pur != null && lab != null ? mo.net_sales - pur - lab : null;
  return { mo, tax, service, pur, lab, after };
}

const chg = (a: number | null, b: number | null | undefined) => (a == null || b == null || b === 0 ? null : (a / b - 1) * 100);

export function Financial({ month }: { month: string }) {
  const f = fin(month);
  const pm = prevMonth(month);
  const p = pm ? fin(pm) : null;
  const { mo } = f;

  const kpis: Kpi[] = [
    { id: 'net', label: 'Net revenue', value: mo.net_sales, prev: p?.mo.net_sales, change: chg(mo.net_sales, p?.mo.net_sales), fmt: 'rpM', status: 'available', better: 'up', source: 'iSeller POS sales', note: 'After discounts, before PB1 and service' },
    { id: 'collected', label: 'Total collected', value: mo.collected, prev: p?.mo.collected, change: chg(mo.collected, p?.mo.collected), fmt: 'rpM', status: 'available', better: 'up', source: 'iSeller POS sales', note: 'Net revenue + service 5% + PB1 10%' },
    { id: 'pb1', label: 'PB1 tax collected', value: f.tax, prev: p?.tax, change: chg(f.tax, p?.tax), fmt: 'rpM', status: f.tax == null ? 'na' : 'available', better: 'up', source: 'iSeller PB1 tax report', note: 'Collected for the local government; not Palalada revenue' },
    { id: 'svc', label: 'Service charge', value: f.service, prev: p?.service, change: chg(f.service, p?.service), fmt: 'rpM', status: f.service == null ? 'na' : 'available', better: 'up', source: 'Total collected − net − PB1', note: 'Distribution between company and team not yet set' },
    { id: 'pur', label: 'Purchasing', value: f.pur, prev: p?.pur, change: chg(f.pur, p?.pur), fmt: 'rpM', status: f.pur == null ? 'na' : 'available', better: 'down', source: 'Supplier invoices + petty cash', note: f.pur == null ? 'No purchasing report for this month' : 'Food, beverage and non-food purchases' },
    { id: 'lab', label: 'Labour', value: f.lab, prev: p?.lab, change: chg(f.lab, p?.lab), fmt: 'rpM', status: f.lab == null ? 'na' : 'partial', better: 'down', source: 'Staff list, 19 Nov (team totals)', note: 'Salary + meal allowance only; BPJS, overtime and Operational Leader not included' },
    { id: 'after', label: 'Left after purchasing & labour', value: f.after, prev: p?.after, change: chg(f.after, p?.after), fmt: 'rpM', status: f.after == null ? 'na' : 'partial', better: 'up', source: 'Net revenue − purchasing − labour', note: 'Not operating profit: rent, utilities, BPJS and HO costs are not deducted' },
    { id: 'op', label: 'Operating profit', value: null, fmt: 'rpM', status: 'na', source: 'Needs rent, utilities after Sept, BPJS and HO costs', note: 'Not calculated: expenses incomplete' },
  ];

  const build = [
    { label: 'Gross sales', value: mo.gross_sales, display: rpM(mo.gross_sales), sub: 'before discounts' },
    { label: 'Discounts', value: mo.gross_sales - mo.net_sales, display: '− ' + rpM(mo.gross_sales - mo.net_sales), sub: pct(((mo.gross_sales - mo.net_sales) / mo.gross_sales) * 100) + ' of gross' },
    { label: 'Net revenue', value: mo.net_sales, display: rpM(mo.net_sales), sub: 'Palalada revenue' },
    ...(f.service != null ? [{ label: 'Service charge 5%', value: f.service, display: '+ ' + rpM(f.service), sub: 'to be shared with the team' }] : []),
    ...(f.tax != null ? [{ label: 'PB1 tax 10%', value: f.tax, display: '+ ' + rpM(f.tax), sub: 'paid to the government' }] : []),
    { label: 'Total collected', value: mo.collected, display: rpM(mo.collected), sub: 'paid by guests' },
  ];

  const costs: { line: string; value: number | null; status: Status; note: string }[] = [
    { line: 'Purchasing (suppliers + petty cash)', value: f.pur, status: f.pur == null ? 'na' : 'available', note: f.pur == null ? 'No purchasing report for August' : 'Includes non-food and equipment bought in the month' },
    { line: 'Labour (salary + meal allowance)', value: f.lab, status: 'partial', note: 'BPJS, overtime, Operational Leader not included' },
    { line: 'Utilities (electricity, gas, water)', value: null, status: month === '2026-08' || month === '2026-09' ? 'partial' : 'na', note: 'Billed mid-month to mid-month; bills after 15 Sept not received (periods below)' },
    { line: 'Rent / Sira Village charges', value: null, status: 'na', note: 'Held by HO Jakarta' },
    { line: 'BPJS and HO costs', value: null, status: 'na', note: 'Held by HO / HR Jakarta' },
    { line: 'Marketing and other expenses', value: null, status: 'pending', note: 'Part of petty cash today; separate entry planned' },
  ];

  const periods = Array.from(new Set(utilities.map((u) => u.period)));

  return (
    <div className="page">
      <div className="page__intro">
        <p className="eyebrow">Financial performance · {MONTH_NAMES[month]}</p>
        <h1 className="page__title">{rpM(mo.net_sales)} net revenue; {f.after != null ? `${rpM(f.after)} left after purchasing and labour` : 'cost data incomplete for this month'}</h1>
        <p className="page__lead">Revenue is complete. Costs cover what the outlet holds: purchasing and partial labour. Profit lines stay unavailable until rent, utilities, BPJS and head-office costs are supplied, so nothing here is an operating profit.</p>
      </div>

      <div className="kpis">{kpis.map((k) => <KpiCard key={k.id} k={k} />)}</div>

      <div className="grid-2">
        <Panel title="From gross sales to cash collected" sub="How the guest bill builds up this month.">
          <HBars rows={build} />
        </Panel>
        <Panel title="Costs known for this month" sub="Lines without data are listed so the gap stays visible.">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Cost line</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>
                {costs.map((c) => (
                  <tr key={c.line}>
                    <td>{c.line}<small className="cell-note">{c.note}</small></td>
                    <td style={{ whiteSpace: 'nowrap' }}>{c.value == null ? 'N/A' : rpM(c.value)}</td>
                    <td><StatusBadge status={c.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <Panel title="Month by month" sub="Ratios are against net revenue. The last column is not operating profit.">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Month</th><th>Net revenue</th><th>Purchasing</th><th>% of net</th><th>Labour (partial)</th><th>% of net</th><th>Left after both</th></tr></thead>
            <tbody>
              {MONTHS.map((m) => {
                const r = fin(m);
                return (
                  <tr key={m} className={m === month ? 'is-current' : ''}>
                    <td>{MONTH_SHORT[m]}</td>
                    <td>{rpM(r.mo.net_sales)}</td>
                    <td>{r.pur == null ? 'N/A' : rpM(r.pur)}</td>
                    <td>{r.pur == null ? 'N/A' : pct((r.pur / r.mo.net_sales) * 100)}</td>
                    <td>{r.lab == null ? 'N/A' : rpM(r.lab)}</td>
                    <td>{r.lab == null ? 'N/A' : pct((r.lab / r.mo.net_sales) * 100)}</td>
                    <td>{r.after == null ? 'N/A' : rpM(r.after)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="note">August has no purchasing report, so its row shows N/A rather than an estimate.</p>
      </Panel>

      <Panel title="Utility bills received" sub="Sira Village bills, mid-month to mid-month, net of the electricity rebate.">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Billing period</th><th>Electricity</th><th>Gas</th><th>Water</th><th>Total</th></tr></thead>
            <tbody>
              {periods.map((per) => {
                const us = utilities.filter((u) => u.period === per);
                const s = (f: (u: (typeof us)[number]) => boolean) => us.filter(f).reduce((a, u) => a + u.amount, 0);
                return (
                  <tr key={per}>
                    <td>{per}</td>
                    <td>{rpM(s((u) => u.utility.startsWith('Electricity')))}</td>
                    <td>{rpM(s((u) => u.utility === 'Gas'))}</td>
                    <td>{rpM(s((u) => u.utility === 'Water'))}</td>
                    <td><b>{rpM(s(() => true))}</b></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="note">Bills from 16 September onwards have not been received.</p>
      </Panel>
    </div>
  );
}
