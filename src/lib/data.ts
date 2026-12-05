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

export const months = monthsRaw as Month[];
export const daily = dailyRaw as Day[];
export const bills = billsRaw as Bill[];
export const items = itemsRaw as Item[];
export const hourly = hourlyRaw as Hourly[];
export const payments = paymentsRaw as Payment[];
export const itemCosts = itemCostsRaw as ItemCost[];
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

// Management sales targets, gross sales (Penjualan Kotor, before discounts, excl. tax & service) per month.
export const TARGET = { min: 250_000_000, goal: 300_000_000 };
export type TargetState = 'goal' | 'min' | 'below';
export const targetState = (gross: number): TargetState => (gross >= TARGET.goal ? 'goal' : gross >= TARGET.min ? 'min' : 'below');
export const TARGET_LABEL: Record<TargetState, string> = { goal: 'Target reached', min: 'Above minimum', below: 'Below minimum' };
