// Navigation, module plan and the data-completeness rules.
import type { Status } from './metrics';

export type ModuleDef = {
  id: string; label: string; group: 'Overview' | 'Performance' | 'Operations' | 'Reporting' | 'Data & settings';
  icon: string; phase: number; built: boolean; summary: string; feeds: string[]; status: Status;
};

export const MODULES: ModuleDef[] = [
  { id: 'summary', label: 'Sales Summary', group: 'Overview', icon: 'chart', phase: 3, built: true, status: 'available', summary: 'Total sales since opening and each month compared with the one before, in plain words.', feeds: ['POS sales', 'Covers'] },
  { id: 'executive', label: 'Executive Overview', group: 'Overview', icon: 'home', phase: 3, built: true, status: 'partial', summary: 'Headline revenue, guests, cost ratios and commentary for the selected month.', feeds: ['POS sales', 'Transactions', 'Covers', 'HPP', 'Purchasing'] },
  { id: 'financial', label: 'Financial Performance', group: 'Performance', icon: 'wallet', phase: 3, built: true, status: 'partial', summary: 'Gross and net revenue, discounts, and purchasing against revenue.', feeds: ['POS sales', 'Purchasing'] },
  { id: 'sales', label: 'Sales & Revenue', group: 'Performance', icon: 'chart', phase: 3, built: true, status: 'available', summary: 'Daily and hourly sales, payment mix, best and slow sellers.', feeds: ['POS sales', 'Sales by hour', 'Product sales', 'Payments'] },
  { id: 'menu', label: 'Menu Engineering', group: 'Performance', icon: 'menu', phase: 3, built: true, status: 'available', summary: 'Stars, Plowhorses and Puzzles for items with a recipe cost.', feeds: ['Product sales', 'HPP'] },
  { id: 'fnb-cost', label: 'Food & Beverage Cost', group: 'Performance', icon: 'scale', phase: 3, built: true, status: 'partial', summary: 'Recipe cost vs purchasing; actual COGS once stock counts carry values.', feeds: ['HPP', 'Purchasing', 'Stock-in', 'Stock counts'] },
  { id: 'inventory', label: 'Inventory & Purchasing', group: 'Operations', icon: 'box', phase: 5, built: true, status: 'available', summary: 'Suppliers, petty cash, stock received, stock counts and discrepancies.', feeds: ['Supplier credit', 'Petty cash', 'Stock-in', 'SO forms'] },
  { id: 'operations', label: 'Operational Performance', group: 'Operations', icon: 'clipboard', phase: 5, built: true, status: 'partial', summary: 'Waste, breakage, sales controls, SOP and incident observations.', feeds: ['Waste logs', 'Sales control', 'Daily Ops Report'] },
  { id: 'guest', label: 'Guest Experience', group: 'Operations', icon: 'heart', phase: 5, built: true, status: 'partial', summary: 'Google reviews: ratings, what guests praise, things to watch and dishes they name.', feeds: ['Google reviews', 'Manual entry'] },
  { id: 'marketing', label: 'Marketing & Business Dev.', group: 'Operations', icon: 'megaphone', phase: 5, built: true, status: 'available', summary: 'Groups, set menus, reservations, discount codes, consignment and marketing spend.', feeds: ['Discount codes', 'Reservations', 'Consignment', 'Petty cash'] },
  { id: 'monthly', label: 'Monthly Management Report', group: 'Reporting', icon: 'file', phase: 6, built: true, status: 'partial', summary: '13-section monthly report, each section marked by data status, with PDF export.', feeds: ['All modules'] },
  { id: 'shareholder', label: 'Shareholder Report', group: 'Reporting', icon: 'briefcase', phase: 6, built: true, status: 'partial', summary: 'Executive summary, revenue, cost structure, risks and opportunities.', feeds: ['All modules'] },
  { id: 'annual', label: 'Annual Performance', group: 'Reporting', icon: 'calendar', phase: 6, built: true, status: 'partial', summary: 'Year view from August 2026, monthly trends and achievements.', feeds: ['All modules'] },
  { id: 'import', label: 'Data Import Center', group: 'Data & settings', icon: 'upload', phase: 4, built: false, status: 'pending', summary: 'Upload, preview, map, validate and confirm each month’s files.', feeds: ['Excel / CSV uploads'] },
  { id: 'completeness', label: 'Data Completeness', group: 'Data & settings', icon: 'check', phase: 4, built: true, status: 'available', summary: 'Which datasets and KPIs are available, partial or missing.', feeds: ['Import log', 'Rules below'] },
  { id: 'settings', label: 'System Settings', group: 'Data & settings', icon: 'settings', phase: 4, built: false, status: 'pending', summary: 'Users and roles, group-bill threshold and cost targets.', feeds: ['Admin'] },
];

export const STATUS_LABEL: Record<Status, string> = {
  available: 'Available', partial: 'Partial data', na: 'Not available', pending: 'Pending input', not_applicable: 'Not applicable',
};

/** Datasets × months. 'available' | 'partial' | 'na' | 'pending'. Source: discovery inventory, 5 Dec 2026. */
export type DatasetRow = { name: string; source: string; byMonth: Record<string, Status>; note?: string };
const all = (s: Status) => ({ '2026-08': s, '2026-09': s, '2026-10': s, '2026-11': s });
export const DATASETS: DatasetRow[] = [
  { name: 'Sales per bill and day', source: 'iSeller', byMonth: all('available') },
  { name: 'Sales by hour', source: 'iSeller', byMonth: all('available') },
  { name: 'Transactions and payments', source: 'iSeller', byMonth: all('available') },
  { name: 'Product sales', source: 'iSeller', byMonth: all('available') },
  { name: 'Covers (pax)', source: 'Table report / monthly reports', byMonth: all('available') },
  { name: 'Discount codes', source: 'iSeller', byMonth: all('available') },
  { name: 'Sales invoiced outside the POS', source: 'Group-event invoices', byMonth: { '2026-08': 'na', '2026-09': 'na', '2026-10': 'na', '2026-11': 'available' }, note: '1 group dinner in November (Rp 14,0M net)' },
  { name: 'Recipe cost (HPP)', source: 'Resep & HPP 2026', byMonth: all('partial'), note: 'Pending: bottled drinks, beer, wine and 5 menu items (Nasi Goreng Cakalang, Bebek Garing, Tumis Tauge Ikan Asin, Sate Lilit, Buah Potong)' },
  { name: 'Supplier invoices', source: 'Kredit Supplier sheet', byMonth: all('available') },
  { name: 'Petty cash', source: 'Outlet report', byMonth: { '2026-08': 'na', '2026-09': 'available', '2026-10': 'available', '2026-11': 'available' }, note: 'Line detail for Sept–Nov' },
  { name: 'Stock received (stock-in)', source: 'iSeller', byMonth: all('available') },
  { name: 'Stock counts (quantities)', source: 'SO forms', byMonth: { '2026-08': 'na', '2026-09': 'na', '2026-10': 'partial', '2026-11': 'partial' }, note: 'No prices, so no stock value' },
  { name: 'Waste and breakage', source: 'Waste logs', byMonth: all('available') },
  { name: 'Sales targets', source: 'Management: paid by guests (incl. tax & service), Rp 250jt minimum, Rp 300jt target', byMonth: all('available'), note: 'No cost budgets' },
  { name: 'Guest reviews', source: 'Google reviews (screenshots)', byMonth: { '2026-08': 'na', '2026-09': 'partial', '2026-10': 'partial', '2026-11': 'partial' }, note: '34 Google reviews entered; month approximate' },
  { name: 'Reservations (counts)', source: 'Reservation book', byMonth: { '2026-08': 'na', '2026-09': 'na', '2026-10': 'available', '2026-11': 'available' } },
  { name: 'Consignment sales', source: 'iSeller consignment report', byMonth: { '2026-08': 'na', '2026-09': 'available', '2026-10': 'available', '2026-11': 'available' } },
  { name: 'Marketing spend', source: 'Management (no paid campaigns) + petty cash', byMonth: { '2026-08': 'na', '2026-09': 'available', '2026-10': 'available', '2026-11': 'available' } },
];

export type KpiRule = { kpi: string; status: Status; needs: string };
export const KPI_RULES: KpiRule[] = [
  { kpi: 'Gross and net revenue, discounts', status: 'available', needs: 'POS sales' },
  { kpi: 'Transactions, average check', status: 'available', needs: 'Transactions' },
  { kpi: 'Covers, spend per guest', status: 'available', needs: 'Covers' },
  { kpi: 'Food, beverage, coffee revenue', status: 'available', needs: 'Product sales' },
  { kpi: 'Daily, weekly, hourly sales', status: 'available', needs: 'Sales by hour' },
  { kpi: 'Payment mix, discounts, voids', status: 'available', needs: 'Transactions, sales control' },
  { kpi: 'Group bills share', status: 'available', needs: 'Transactions' },
  { kpi: 'Best and slow sellers', status: 'available', needs: 'Product sales' },
  { kpi: 'Menu engineering', status: 'available', needs: 'Product sales + HPP' },
  { kpi: 'Purchasing % of revenue', status: 'available', needs: 'Supplier invoices + petty cash' },
  { kpi: 'Waste and breakage', status: 'available', needs: 'Waste logs' },
  { kpi: 'F&B cost % (recipe, theoretical)', status: 'partial', needs: 'HPP pending for bottled drinks, beer, wine and 5 menu items' },
  { kpi: 'Inventory value', status: 'partial', needs: 'Prices on stock counts' },
  { kpi: 'Actual COGS', status: 'na', needs: 'Opening and closing stock value' },
  { kpi: 'Sales vs target', status: 'available', needs: 'Sales target on paid by guests (Rp 250jt minimum, Rp 300jt target)' },
  { kpi: 'Cost budget vs actual', status: 'not_applicable', needs: 'No cost budgets are set' },
  { kpi: 'Guest satisfaction', status: 'pending', needs: 'Feedback entries' },
  { kpi: 'Marketing ROI', status: 'pending', needs: 'Campaign spend' },
  { kpi: 'PB1, service charge, labour, utilities, rent and profit', status: 'not_applicable', needs: 'Handled by Finance' },
  { kpi: 'Year on year', status: 'not_applicable', needs: 'First year of trading' },
];

/** Completeness rule: Available = 1, Partial = 0.5, Not available / Pending = 0; Not applicable is left out. */
export const score = (s: Status) => (s === 'available' ? 1 : s === 'partial' ? 0.5 : 0);
export function completeness(statuses: Status[]) {
  const xs = statuses.filter((s) => s !== 'not_applicable');
  return xs.length ? (xs.reduce((a, s) => a + score(s), 0) / xs.length) * 100 : 0;
}
