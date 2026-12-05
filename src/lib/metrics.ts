// KPI engine. Each KPI is calculated only when its inputs exist; otherwise it carries a status
// and the reason, and its value stays null (never zero).
import { months, bills, items, itemCosts, labour, purchasing, payments, daily, prevMonth, GROUP_BILL, SOURCES, CATEGORIES } from './data';

export type Status = 'available' | 'partial' | 'na' | 'pending' | 'not_applicable';
export type Fmt = 'rpM' | 'rpK' | 'int' | 'pct' | 'dec';
export type Kpi = {
  id: string; label: string; value: number | null; fmt: Fmt; status: Status;
  source: string; note?: string; better?: 'up' | 'down';
  prev?: number | null; change?: number | null; changeUnit?: 'pct' | 'pts';
};

const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);
const month = (m: string) => months.find((x) => x.month === m)!;

export function categorySales(m: string) {
  const rows = items.filter((r) => r.month === m);
  const total = sum(rows, (r) => r.sales);
  return CATEGORIES.map((c) => {
    const s = sum(rows.filter((r) => r.category === c), (r) => r.sales);
    return { category: c, sales: s, share: total ? (s / total) * 100 : 0 };
  });
}

/** Recipe (theoretical) F&B cost: HPP × portions over the sales of items that have an HPP. */
export function recipeCost(m: string) {
  const hpp = new Map(itemCosts.map((c) => [c.item, c.hpp]));
  const rows = items.filter((r) => r.month === m && hpp.has(r.item) && r.units > 0);
  const cost = sum(rows, (r) => (hpp.get(r.item) as number) * r.units);
  const sales = sum(rows, (r) => r.sales);
  const fnb = sum(items.filter((r) => r.month === m && ['Food', 'Beverage', 'Coffee'].includes(r.category)), (r) => r.sales);
  return { cost, sales, pct: sales ? (cost / sales) * 100 : null, coverage: fnb ? (sales / fnb) * 100 : 0 };
}

export function groupBills(m: string) {
  const bs = bills.filter((b) => b.month === m);
  const g = bs.filter((b) => b.bill > GROUP_BILL);
  const value = sum(g, (b) => b.bill);
  const collected = month(m).collected;
  return { count: g.length, value, share: collected ? (value / collected) * 100 : 0 };
}

export function paymentMix(m: string) {
  const rows = payments.filter((p) => p.month === m);
  const total = sum(rows, (p) => p.value);
  return rows.map((p) => ({ method: p.method, value: p.value, share: (p.value / total) * 100 })).sort((a, b) => b.value - a.value);
}

/** Raw values per month, before statuses are attached. */
function base(m: string) {
  const mo = month(m);
  const cats = categorySales(m);
  const rc = recipeCost(m);
  const lab = labour.filter((l) => l.month === m);
  const labourCost = lab.length ? sum(lab, (l) => l.labour_cost) : null;
  const pur = purchasing.find((p) => p.month === m)?.total ?? mo.purchasing ?? null;
  const fnbCats = cats.filter((c) => ['Food', 'Group package'].includes(c.category));
  return {
    net: mo.net_sales, gross: mo.gross_sales, collected: mo.collected, discounts: mo.gross_sales - mo.net_sales,
    bills: mo.bills, covers: mo.guests, days: mo.days,
    avgCheck: mo.net_sales / mo.bills, spendPerGuest: mo.guests ? mo.net_sales / mo.guests : null,
    dailyNet: mo.net_sales / mo.days,
    food: sum(fnbCats, (c) => c.sales),
    beverage: sum(cats.filter((c) => ['Beverage', 'Coffee'].includes(c.category)), (c) => c.sales),
    recipePct: rc.pct, recipeCoverage: rc.coverage,
    labourCost, labourPct: labourCost != null ? (labourCost / mo.net_sales) * 100 : null,
    purchasing: pur, purchasingPct: pur != null ? (pur / mo.net_sales) * 100 : null,
    primePct: rc.pct != null && labourCost != null ? rc.pct + (labourCost / mo.net_sales) * 100 : null,
    groupShare: groupBills(m).share,
  };
}

const change = (a: number | null, b: number | null | undefined, unit: 'pct' | 'pts') =>
  a == null || b == null || b === 0 ? null : unit === 'pts' ? a - b : (a / b - 1) * 100;

export function executiveKpis(m: string): Kpi[] {
  const b = base(m);
  const pm = prevMonth(m);
  const p = pm ? base(pm) : null;
  const k = (o: Omit<Kpi, 'prev' | 'change'> & { pv?: number | null }, unit: 'pct' | 'pts' = 'pct'): Kpi => ({
    ...o, prev: o.pv ?? null, change: o.status === 'na' ? null : change(o.value, o.pv, unit), changeUnit: unit,
  });
  return [
    k({ id: 'net', label: 'Net revenue', value: b.net, pv: p?.net, fmt: 'rpM', status: 'available', source: SOURCES.pos, better: 'up', note: 'After discounts, before PB1 tax and service' }),
    k({ id: 'gross', label: 'Gross revenue', value: b.gross, pv: p?.gross, fmt: 'rpM', status: 'available', source: SOURCES.pos, better: 'up', note: 'Before discounts' }),
    k({ id: 'collected', label: 'Total collected', value: b.collected, pv: p?.collected, fmt: 'rpM', status: 'available', source: SOURCES.pos, better: 'up', note: 'Incl. PB1 10% and service 5%' }),
    k({ id: 'bills', label: 'Transactions', value: b.bills, pv: p?.bills, fmt: 'int', status: 'available', source: SOURCES.trx, better: 'up', note: 'Paid bills; Rp 0 and refunded bills excluded' }),
    k({ id: 'covers', label: 'Covers', value: b.covers, pv: p?.covers, fmt: 'int', status: b.covers == null ? 'na' : 'available', source: SOURCES.covers, better: 'up' }),
    k({ id: 'avg', label: 'Average check', value: b.avgCheck, pv: p?.avgCheck, fmt: 'rpK', status: 'available', source: SOURCES.trx, better: 'up', note: 'Net revenue ÷ transactions' }),
    k({ id: 'spg', label: 'Spend per guest', value: b.spendPerGuest, pv: p?.spendPerGuest, fmt: 'rpK', status: b.spendPerGuest == null ? 'na' : 'available', source: SOURCES.covers, better: 'up' }),
    k({ id: 'group', label: 'Group bills share', value: b.groupShare, pv: p?.groupShare, fmt: 'pct', status: 'available', source: SOURCES.trx, better: 'up', note: 'Bills above Rp 3 juta, share of collected' }, 'pts'),
    k({ id: 'recipe', label: 'F&B cost (recipe)', value: b.recipePct, pv: p?.recipePct, fmt: 'pct', status: 'partial', source: SOURCES.hpp, better: 'down', note: `Theoretical cost; covers ${Math.round(b.recipeCoverage)}% of F&B sales` }, 'pts'),
    k({ id: 'labour', label: 'Labour cost', value: b.labourPct, pv: p?.labourPct, fmt: 'pct', status: b.labourPct == null ? 'na' : 'partial', source: SOURCES.staff, better: 'down', note: 'Salary + meal allowance only; BPJS, overtime and Operational Leader not included' }, 'pts'),
    k({ id: 'purch', label: 'Purchasing / net revenue', value: b.purchasingPct, pv: p?.purchasingPct, fmt: 'pct', status: b.purchasingPct == null ? 'na' : 'available', source: SOURCES.purch, better: 'down', note: b.purchasingPct == null ? 'No purchasing report for this month' : 'Supplier invoices + petty cash' }, 'pts'),
    k({ id: 'opprofit', label: 'Operating profit', value: null, fmt: 'rpM', status: 'na', source: 'Needs rent, utilities after Sept and HO costs', note: 'Not calculated: expenses incomplete' }),
  ];
}

export function verifiedFacts(m: string): string[] {
  const b = base(m);
  const pm = prevMonth(m);
  const out: string[] = [];
  const f = (v: number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(v);
  if (pm) {
    const p = base(pm);
    out.push(`Net revenue ${b.net >= p.net ? 'rose' : 'fell'} ${f(Math.abs((b.net / p.net - 1) * 100))}% against the prior month, to Rp ${f(b.net / 1e6)}M (Rp ${f(b.dailyNet / 1e6)}M a day).`);
    if (b.covers != null && p.covers != null) out.push(`Covers ${b.covers >= p.covers ? 'rose' : 'fell'} ${f(Math.abs((b.covers / p.covers - 1) * 100))}%, while spend per guest ${b.spendPerGuest! >= p.spendPerGuest! ? 'rose' : 'fell'} ${f(Math.abs((b.spendPerGuest! / p.spendPerGuest! - 1) * 100))}%.`);
  } else out.push(`Opening month: Rp ${f(b.net / 1e6)}M net revenue, Rp ${f(b.dailyNet / 1e6)}M a day.`);
  const g = groupBills(m);
  out.push(`${g.count} group bills (above Rp 3 juta) made up ${f(g.share)}% of collected sales.`);
  const days = daily.filter((d) => d.month === m);
  const best = days.reduce((a, d) => (d.net_sales > a.net_sales ? d : a));
  out.push(`Best day: ${best.date.slice(8)} ${m === '2026-08' ? 'Aug' : m === '2026-09' ? 'Sep' : m === '2026-10' ? 'Oct' : 'Nov'}, Rp ${f(best.net_sales / 1e6)}M.`);
  return out;
}

export { base as monthBase };
