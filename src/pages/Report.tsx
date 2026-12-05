// Printable reports compiled from the modules. Each section carries its data status; nothing is filled in by hand here.
import type { ReactNode } from 'react';
import { Panel, StatusBadge } from '../components/ui';
import { Icon } from '../components/Icon';
import type { Status } from '../lib/metrics';
import { monthBase, categorySales, verifiedFacts } from '../lib/metrics';
import { items, prevMonth, TARGET } from '../lib/data';
import { menuEng, recipeByCat, reviews, suppliers, petty, groupBillsOf, setMenus, reservations, controlOf, stockInFnb } from '../lib/extra';
import { MONTH_NAMES, dec, int, pct, rpK, rpM, signed } from '../lib/format';

type Sec = { title: string; status: Status; body: ReactNode };
const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);

function sections(month: string, kind: 'monthly' | 'shareholder'): Sec[] {
  const b = monthBase(month), pm = prevMonth(month), p = pm ? monthBase(pm) : null;
  const vs = (a: number | null, z: number | null | undefined) => (a == null || z == null || !z ? '' : ` (${signed((a / z - 1) * 100)} vs ${MONTH_NAMES[pm!]})`);
  const cats = categorySales(month);
  const top = items.filter((r) => r.month === month && ['Food', 'Beverage', 'Coffee'].includes(r.category)).sort((a, c) => c.sales - a.sales).slice(0, 5);
  const eng = menuEng(month, 'Food');
  const stars = eng.rows.filter((r) => r.cls === 'Star').sort((a, c) => c.totalCm - a.totalCm).slice(0, 5);
  const puzzles = eng.rows.filter((r) => r.cls === 'Puzzle').sort((a, c) => c.totalCm - a.totalCm).slice(0, 5);
  const rc = recipeByCat(month);
  const sup = suppliers.filter((s) => s.month === month).sort((a, c) => c.amount - a.amount);
  const g = groupBillsOf(month), sets = setMenus(month), res = reservations.filter((r) => r.month === month);
  const c = controlOf(month)!;
  const si = stockInFnb(month);

  const S: Record<string, Sec> = {
    exec: { title: 'Executive summary', status: 'available', body: <ul className="notes">{verifiedFacts(month).map((f, i) => <li key={i}>{f}</li>)}</ul> },
    sales: { title: 'Sales and revenue', status: 'available', body: <>
      <p>Net revenue {rpM(b.net)}{vs(b.net, p?.net)}, gross {rpM(b.gross)}, discounts {rpM(b.discounts)}. {int(b.bills)} bills at an average of {rpK(b.avgCheck)}{b.covers ? `; ${int(b.covers)} guests spending ${rpK(b.spendPerGuest!)} each` : ''}.</p>
      <p>Sales mix (item sales before discounts): {cats.filter((x) => x.sales > 0).map((x) => `${x.category} ${pct(x.share)}`).join(', ')}.</p>
      <p>Best sellers: {top.map((t) => `${t.item} (${rpM(t.sales)})`).join(', ')}.</p></> },
    menu: { title: 'Menu performance', status: 'partial', body: <>
      <p>Food items with a recipe cost: {eng.rows.length}. Stars (popular and profitable): {stars.map((s) => s.item).join(', ') || 'none'}.</p>
      <p>Puzzles to push (sell less): {puzzles.map((s) => s.item).join(', ') || 'none'}. {eng.uncosted.length} food items sold have no recipe cost yet.</p></> },
    cost: { title: 'Food and beverage cost', status: 'partial', body: <>
      <p>Recipe cost {rc[3].pct != null ? pct(rc[3].pct) : 'N/A'} of the sales it covers ({pct(rc[3].coverage ?? 0)} of F&B sales): food {rc[0].pct != null ? pct(rc[0].pct) : 'N/A'}, beverage {rc[1].pct != null ? pct(rc[1].pct) : 'N/A'}, coffee {rc[2].pct != null ? pct(rc[2].pct) : 'N/A'}.</p>
      <p>F&B stock received in the POS: {rpM(si.total)}, {pct(si.pct)} of net revenue. Actual cost needs priced stock counts and is not available yet.</p></> },
    purch: { title: 'Purchasing and inventory', status: b.purchasing != null ? 'available' : 'na', body: b.purchasing != null ? <>
      <p>Purchasing {rpM(b.purchasing)}, {pct(b.purchasingPct!)} of net revenue{vs(b.purchasing, p?.purchasing)}. Supplier invoices {rpM(sum(sup, (s) => s.amount))} from {sup.length} suppliers{petty.find((t) => t.month === month)?.total ? `; petty cash ${rpM(petty.find((t) => t.month === month)!.total!)}` : ''}.</p>
      <p>Largest suppliers: {sup.slice(0, 4).map((s) => `${s.supplier} ${rpM(s.amount)}`).join(', ')}.</p></> : <p>No purchasing report for this month.</p> },
    ops: { title: 'Operations', status: 'available', body: <>
      <p>Kitchen waste {c.kitchen_waste_kg != null ? dec(c.kitchen_waste_kg, 2) : 'N/A'} kg, bar waste {c.bar_waste_kg != null ? dec(c.bar_waste_kg, 2) : 'N/A'} kg.</p>
      {c.notes.length > 0 && <ul className="notes">{c.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}</> },
    mkt: { title: 'Groups and marketing', status: 'available', body: <>
      <p>{g.count} group bills worth {rpM(g.value)}, {pct(g.share)} of sales by bill value. {int(sum(sets, (s) => s.units))} set menus sold.{res.length ? ` ${res.length} reservations for ${int(sum(res, (r) => r.pax))} guests.` : ''}</p>
      <p>No paid campaigns. {petty.find((x) => x.month === month)?.marketing.length ? `Petty cash shows ${rpK(sum(petty.find((x) => x.month === month)!.marketing, (x) => x.amount))} of marketing items: ${petty.find((x) => x.month === month)!.marketing.map((x) => x.what).join(', ')}.` : 'No marketing spend recorded in petty cash.'}</p></> },
    guest: (() => { const rs = reviews.filter((r) => r.month === month); return { title: 'Guest experience', status: (rs.length ? 'partial' : 'pending') as Status, body: rs.length
      ? <p>{rs.length} Google reviews this month, averaging {(rs.reduce((a, r) => a + r.rating, 0) / rs.length).toFixed(1).replace('.', ',')} out of 5. Most mentioned: {[...new Set(rs.flatMap((r) => r.praise))].slice(0, 4).join(', ').toLowerCase()}.{rs.some((r) => r.watch.length) ? ` To watch: ${rs.flatMap((r) => r.watch).join(', ').toLowerCase()}.` : ''}</p>
      : <p>No reviews entered for this month yet.</p> }; })(),
    fin: { title: 'Tax, service charge, labour and profit', status: 'not_applicable', body: <p>Handled by Finance.</p> },
  };
  if (kind === 'monthly') return [S.exec, S.sales, S.menu, S.cost, S.purch, S.ops, S.mkt, S.guest, S.fin];
  const risks: string[] = [];
  if (b.collected < TARGET.min) risks.push(`Guests paid ${rpM(b.collected)} including tax & service, below the Rp 250jt monthly minimum.`);
  if (b.purchasingPct != null && p?.purchasingPct != null && b.purchasingPct > p.purchasingPct) risks.push(`Purchasing rose to ${pct(b.purchasingPct)} of net revenue from ${pct(p.purchasingPct)}.`);
  if (p && b.net < p.net) risks.push(`Net revenue fell ${pct(Math.abs((b.net / p.net - 1) * 100))} against ${MONTH_NAMES[pm!]}.`);
  if (g.share > 25) risks.push(`${pct(g.share)} of sales came from group bills, so a few large bookings move the month.`);
  risks.push('Stock counts carry no prices, so actual food and beverage cost cannot be measured yet.');
  const opps: string[] = [];
  if (stars.length) opps.push(`Stars to keep at the front of the menu: ${stars.slice(0, 3).map((s) => s.item).join(', ')}.`);
  if (sets.length) opps.push(`Set menus sold ${int(sum(sets, (s) => s.units))} portions; groups and events remain a steady channel.`);
  if (puzzles.length) opps.push(`Items for staff to recommend: ${puzzles.slice(0, 3).map((s) => s.item).join(', ')}.`);
  return [S.exec,
    { title: 'Revenue', status: 'available', body: S.sales.body },
    { title: 'Cost structure', status: 'partial', body: <>{S.cost.body}{S.purch.body}</> },
    S.mkt,
    S.guest,
    { title: 'Risks', status: 'available', body: <ul className="notes">{risks.map((r, i) => <li key={i}>{r}</li>)}</ul> },
    { title: 'Opportunities', status: 'available', body: <ul className="notes">{opps.map((r, i) => <li key={i}>{r}</li>)}</ul> },
    S.fin];
}

export function Report({ month, kind }: { month: string; kind: 'monthly' | 'shareholder' }) {
  const secs = sections(month, kind);
  return (
    <div className="page">
      <div className="page__intro">
        <p className="eyebrow">{kind === 'monthly' ? 'Monthly management report' : 'Shareholder report'} · {MONTH_NAMES[month]}</p>
        <h1 className="page__title">Palalada Bali, {MONTH_NAMES[month]}</h1>
        <p className="page__lead">Compiled from the modules in this app. Each section shows whether its data is complete. Use Print to save it as a PDF.</p>
        <p className="no-print"><button className="btn" onClick={() => window.print()}><Icon name="file" size={16} /> Print or save as PDF</button></p>
      </div>
      {secs.map((s, i) => (
        <Panel key={s.title} className="report-sec">
          <h2>{i + 1}. {s.title} <StatusBadge status={s.status} compact /></h2>
          {s.body}
        </Panel>
      ))}
    </div>
  );
}
