// Indonesian number formatting used across Palalada reports: 1.159 · Rp 213,1M · 31,0%
const nf = (d: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });

export const int = (v: number) => nf(0).format(Math.round(v));
export const dec = (v: number, d = 1) => nf(d).format(v);
export const rp = (v: number) => 'Rp ' + nf(0).format(Math.round(v));
export const rpM = (v: number, d = 1) => 'Rp ' + nf(d).format(v / 1e6) + 'M';
export const rpK = (v: number) => 'Rp ' + nf(0).format(Math.round(v / 1e3)) + 'rb';
export const pct = (v: number, d = 1) => nf(d).format(v) + '%';
export const m1 = (v: number) => nf(1).format(v / 1e6);

export const signed = (v: number, unit: 'pct' | 'pts' = 'pct') => {
  const s = v > 0 ? '▲ ' : v < 0 ? '▼ ' : '';
  return s + nf(1).format(Math.abs(v)) + (unit === 'pct' ? '%' : ' pts');
};

export const MONTH_NAMES: Record<string, string> = {
  '2026-08': 'August 2026', '2026-09': 'September 2026', '2026-10': 'October 2026', '2026-11': 'November 2026',
};
export const MONTH_SHORT: Record<string, string> = {
  '2026-08': 'Aug', '2026-09': 'Sep', '2026-10': 'Oct', '2026-11': 'Nov',
};

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const dayLabel = (iso: string) => {
  const d = new Date(iso + 'T00:00:00Z');
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MON[d.getUTCMonth()]}`;
};
