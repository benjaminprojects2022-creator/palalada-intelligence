// Prototype data layer: the cleaned Aug–Nov 2026 datasets, bundled as JSON.
// Phase 4 replaces these imports with API calls to Cloudflare D1; the shapes stay the same.
import monthsRaw from '../data/months.json';
import dailyRaw from '../data/daily.json';
import billsRaw from '../data/bills.json';
import itemsRaw from '../data/items.json';
import hourlyRaw from '../data/hourly.json';
import paymentsRaw from '../data/payments.json';
import itemCostsRaw from '../data/item_costs.json';
import purchasingRaw from '../data/purchasing.json';
import stockinRaw from '../data/pos_stockin.json';
import controlsRaw from '../data/controls.json';
import manualRaw from '../data/manual_sales.json';
import packageCostsRaw from '../data/package_costs.json';

export type Month = {
  month: string; label: string; days: number; net_sales: number; gross_sales: number; collected: number;
  free_bills: number; refunds: number; refund_value: number; bills: number; items: number;
  guests: number | null; purchasing: number | null;
};
export type Day = { date: string; month: string; weekday: string; net_sales: number; gross_sales: number; collected: number; bills: number; items: number };
export type Bill = { month: string; date: string; hour: number; items: number; bill: number };
export type Item = { month: string; item: string; category: string; units: number; sales: number };
export type Hourly = { month: string; hour: number; net_sales: number };
export type Payment = { month: string; method: string; value: number };
export type ItemCost = { item: string; category: string; hpp: number };
export type Purchasing = { month: string; total: number; supplier_credit: number; petty_cash: number; transactions: number };
export type StockIn = { month: string; group: string; amount: number; lines: number };
export type Control = { month: string; kitchen_waste_kg: number | null; bar_waste_kg: number | null; glasses_broken: number | null; notes: string[] };

/** Sales invoiced outside the POS (group events). Added on top of the POS figures; listed on the Data Completeness page. */
export type ManualSale = { ref: string; date: string; hour: number; what: string; item: string; category: string; units: number; pax: number; net_sales: number; gross_sales: number; collected: number; note: string };
export const manualSales = manualRaw as ManualSale[];

function withManual() {
  const ms = (monthsRaw as Month[]).map((m) => ({ ...m }));
  const ds = (dailyRaw as Day[]).map((d) => ({ ...d }));
  const bs = [...(billsRaw as Bill[])];
  const its = (itemsRaw as Item[]).map((i) => ({ ...i }));
  for (const x of manualSales) {
    const mk = x.date.slice(0, 7);
    const m = ms.find((r) => r.month === mk);
    if (m) { m.net_sales += x.net_sales; m.gross_sales += x.gross_sales; m.collected += x.collected; m.bills += 1; m.items += x.units; if (m.guests != null) m.guests += x.pax; }
    const d = ds.find((r) => r.date === x.date);
    if (d) { d.net_sales += x.net_sales; d.gross_sales += x.gross_sales; d.collected += x.collected; d.bills += 1; d.items += x.units; }
    bs.push({ month: mk, date: x.date, hour: x.hour, items: x.units, bill: x.collected });
    const it = its.find((r) => r.month === mk && r.item === x.item);
    if (it) { it.units += x.units; it.sales += x.gross_sales; } else its.push({ month: mk, item: x.item, category: x.category, units: x.units, sales: x.gross_sales });
  }
  return { ms, ds, bs, its };
}
const merged = withManual();
export const months = merged.ms;
export const daily = merged.ds;
export const bills = merged.bs;
export const items = merged.its;
export const hourly = (hourlyRaw as Hourly[]).map((h) => ({ ...h, net_sales: h.net_sales + manualSales.filter((x) => x.date.startsWith(h.month) && x.hour === h.hour).reduce((a, x) => a + x.net_sales, 0) }));
export const payments = paymentsRaw as Payment[];
// Recipe HPP per portion, plus group-package COGS per pax from the Group Package costing sheet.
export const itemCosts = [...(itemCostsRaw as ItemCost[]), ...(packageCostsRaw as ItemCost[])];
export const purchasing = purchasingRaw as Purchasing[];
export const stockin = stockinRaw as StockIn[];
export const controls = controlsRaw as Control[];

export const MONTHS = months.map((m) => m.month);
export const prevMonth = (m: string) => { const i = MONTHS.indexOf(m); return i > 0 ? MONTHS[i - 1] : null; };

// Management rule: a single bill above Rp 3 juta (incl. tax & service) is a group bill.
export const GROUP_BILL = 3_000_000;
export const CATEGORIES = ['Food', 'Beverage', 'Coffee', 'Group package', 'Retail & other'] as const;

/** Where a figure comes from: shown on hover and on the Data Completeness page. */
export const SOURCES = {
  pos: 'iSeller POS sales reports',
  trx: 'iSeller transaction export',
  items: 'iSeller product sales',
  covers: 'iSeller table report / monthly reports',
  hpp: 'Resep & HPP 2026',
  purch: 'Supplier credit sheet + petty cash report',
  stock: 'iSeller stock-in (Masuk)',
  waste: 'Waste & breakage logs',
};

// Management sales targets per month, measured on what guests paid (incl. tax & service).
export const TARGET = { min: 250_000_000, goal: 300_000_000, high: 500_000_000 };
export type TargetState = 'high' | 'goal' | 'min' | 'below';
export const targetState = (paid: number): TargetState => (paid >= TARGET.high ? 'high' : paid >= TARGET.goal ? 'goal' : paid >= TARGET.min ? 'min' : 'below');
export const TARGET_LABEL: Record<TargetState, string> = { high: 'Above Rp 500jt', goal: 'Target reached', min: 'Above minimum', below: 'Below minimum' };
