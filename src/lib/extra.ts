// Analysis helpers for menu engineering, cost, purchasing, operations and marketing.
import { items, itemCosts, months, stockin, purchasing, bills, controls, GROUP_BILL } from './data';
import suppliersRaw from '../data/suppliers.json';
import pettyRaw from '../data/petty_cash.json';
import consignmentRaw from '../data/consignment.json';
import reservationsRaw from '../data/reservations.json';
import codesRaw from '../data/discount_codes.json';
import stockCountsRaw from '../data/stock_counts.json';

export type Supplier = { supplier: string; category: string; month: string; amount: number; invoices: number };
export const suppliers = suppliersRaw as Supplier[];
export type PettyMonth = { month: string; total: number | null; detail_total: number; buys: number; categories: { category: string; amount: number; buys: number }[]; marketing: { what: string; amount: number }[] };
export const petty = pettyRaw as PettyMonth[];
export const consignment = consignmentRaw as { month: string; vendor: string; item: string; units: number; sales: number }[];
export const reservations = reservationsRaw as { month: string; kind: 'group' | 'table'; pax: number; vip: boolean }[];
export const discountCodes = codesRaw as { month: string; code: string; bills: number; discount: number; net: number }[];
export const stockCounts = stockCountsRaw as { month: string; form: string; listed: number; in_stock: number; same_as_prior: number | null }[];

const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);
export const netOf = (m: string) => months.find((x) => x.month === m)!.net_sales;

// ---------- menu engineering ----------
export const ADDON = /^(sambal|extra|add |oat milk|nasi putih|nasi uduk ala carte|nasi kecombrang|kerupuk|take away|keripik|kacang)/i;
/** Display names for the three menu groups (internal keys stay Star / Plowhorse / Puzzle). */
export const GROUP_NAME = { Star: 'Signature', Plowhorse: 'Crowd favourite', Puzzle: 'Hidden gem' } as const;
export type EngRow = { item: string; category: string; units: number; sales: number; price: number; hpp: number; cm: number; costPct: number; totalCm: number; mix: number; cls: 'Star' | 'Plowhorse' | 'Puzzle' };

/** Menu engineering (Kasavana–Smith thresholds): popular when share of portions ≥ 70% of an equal share; high margin when CM ≥ the weighted average CM.
 *  Management uses three groups: every item below the popularity line is a Puzzle, whatever its margin. */
export function menuEng(month: string, category: string) {
  const hpp = new Map(itemCosts.map((c) => [c.item, c.hpp]));
  const rows = items.filter((r) => r.month === month && r.category === category && r.units > 0 && hpp.has(r.item) && !ADDON.test(r.item));
  const units = sum(rows, (r) => r.units);
  const base = rows.map((r) => {
    const price = r.sales / r.units, h = hpp.get(r.item)!;
    return { item: r.item, category, units: r.units, sales: r.sales, price, hpp: h, cm: price - h, costPct: (h / price) * 100, totalCm: (price - h) * r.units, mix: (r.units / units) * 100 };
  });
  const cmAvg = base.length ? sum(base, (r) => r.totalCm) / units : 0;
  const popLine = base.length ? (0.7 / base.length) * 100 : 0;
  const out: EngRow[] = base.map((r) => ({ ...r, cls: r.mix >= popLine ? (r.cm >= cmAvg ? 'Star' : 'Plowhorse') : 'Puzzle' }));
  const uncosted = items.filter((r) => r.month === month && r.category === category && r.units > 0 && !hpp.has(r.item) && !ADDON.test(r.item));
  return { rows: out, cmAvg, popLine, uncosted };
}

// ---------- F&B cost ----------
export function recipeByCat(month: string) {
  const hpp = new Map(itemCosts.map((c) => [c.item, c.hpp]));
  return ['Food', 'Beverage', 'Coffee', 'Group package', 'All'].map((c) => {
    const inCat = (r: { month: string; category: string }) => r.month === month && (c === 'All' ? ['Food', 'Beverage', 'Coffee', 'Group package'].includes(r.category) : r.category === c);
    const costed = items.filter((r) => inCat(r) && hpp.has(r.item) && r.units > 0);
    const sales = sum(costed, (r) => r.sales), cost = sum(costed, (r) => hpp.get(r.item)! * r.units);
    const all = sum(items.filter(inCat), (r) => r.sales);
    return { category: c, cost, sales, pct: sales ? (cost / sales) * 100 : null, coverage: all ? (sales / all) * 100 : null };
  });
}
export const FNB_GROUPS = ['Raw ingredients', 'Ready-made & semi-finished', 'Bottled drinks & beer'];
export function stockInFnb(month: string) {
  const rows = stockin.filter((r) => r.month === month && FNB_GROUPS.includes(r.group));
  const total = sum(rows, (r) => r.amount);
  return { total, pct: (total / netOf(month)) * 100, byGroup: FNB_GROUPS.map((g) => ({ group: g, amount: sum(rows.filter((r) => r.group === g), (r) => r.amount) })) };
}
export function purchasingTotal(month: string) {
  return purchasing.find((p) => p.month === month)?.total ?? months.find((m) => m.month === month)?.purchasing ?? null;
}

// ---------- operations ----------
export function compliments(month: string) {
  const c = discountCodes.filter((d) => d.month === month && /compliment/i.test(d.code));
  return { bills: sum(c, (d) => d.bills), value: sum(c, (d) => d.discount) };
}
export const controlOf = (m: string) => controls.find((c) => c.month === m);

// ---------- marketing ----------
export function groupBillsOf(month: string) {
  const bs = bills.filter((b) => b.month === month);
  const g = bs.filter((b) => b.bill > GROUP_BILL);
  return { count: g.length, value: sum(g, (b) => b.bill), share: (sum(g, (b) => b.bill) / sum(bs, (b) => b.bill)) * 100 };
}
export function setMenus(month: string) {
  return items.filter((r) => r.month === month && r.category === 'Group package' && r.units > 0).sort((a, b) => b.sales - a.sales);
}
export function promoItems(month: string) {
  return items.filter((r) => r.month === month && /promo|paket/i.test(r.item) && r.units > 0);
}

// ---------- guest reviews ----------
import reviewsRaw from '../data/reviews.json';
export type Review = { id: number; source: string; posted: string; month: string; rating: number; food: number | null; service: number | null; atmosphere: number | null; meal: string | null; spend: string | null; lang: string; group: string | null; items: string[]; praise: string[]; watch: string[]; summary: string };
export const reviews = reviewsRaw as Review[];
export function menuClassOf(item: string, month = '2026-11') {
  for (const c of ['Food', 'Beverage', 'Coffee']) { const r = menuEng(month, c).rows.find((x) => x.item === item); if (r) return r.cls; }
  return null;
}

// ---------- payments by bank ----------
import banksRaw from '../data/payments_by_bank.json';
type BankRow = { month: string; method: string; bank: string; kind: string; value: number; bills: number };
const bankRows = banksRaw as BankRow[];
export function paymentsByBank(month: string) {
  const out = new Map<string, { label: string; bank: string; value: number; bills: number }>();
  for (const r of bankRows.filter((x) => x.month === month)) {
    const label = r.kind === 'Card' ? `${r.bank} card` : r.kind === 'Bank transfer' ? `${r.bank} transfer` : r.bank;
    const o = out.get(label) ?? { label, bank: r.bank, value: 0, bills: 0 };
    o.value += r.value; o.bills += r.bills; out.set(label, o);
  }
  return [...out.values()].sort((a, b) => b.value - a.value);
}
