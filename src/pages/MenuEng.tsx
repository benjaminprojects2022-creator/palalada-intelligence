import { useState } from 'react';
import { Panel, Segmented } from '../components/ui';
import { Quadrant } from '../components/charts';
import { menuEng, GROUP_NAME, setMenuPortions, kitchenVolume, dishTrend, reviews, ADDON, type EngRow, type Trend } from '../lib/extra';
import { MONTHS, items } from '../lib/data';
import { HBars } from '../components/charts';
import { MONTH_NAMES, MONTH_SHORT, dec, int, pct, rpK } from '../lib/format';

const COLOR: Record<EngRow['cls'], string> = { Star: 'var(--good)', Plowhorse: 'var(--gold)', Puzzle: 'var(--clay)' };
const ACTION: Record<EngRow['cls'], [string, string]> = {
  Star: ['Ordered often, strong margin', 'Our strongest dishes: guests order them often and they earn well. Good to feature in photos, social media and staff recommendations.'],
  Plowhorse: ['Ordered often', 'Dishes guests come back for. They keep the kitchen busy and the tables happy, and pair well with a drink or dessert suggestion.'],
  Puzzle: ['Fewer guests find them yet', 'Good dishes that fewer guests discover. Ideas: staff recommendations, a spot in set menus, a feature on social media or a tasting for regulars.'],
};
type Cat = 'Food' | 'Beverage' | 'Coffee';
const TREND_CLS: Record<Trend, string> = { Rising: 'Star', Steady: 'Plowhorse', Easing: 'Puzzle', New: 'Plowhorse' };

function Spark({ vals }: { vals: number[] }) {
  const w = 84, h = 24, mx = Math.max(...vals, 0.01);
  const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * (w - 4) + 2},${h - 2 - (v / mx) * (h - 4)}`).join(' ');
  return <svg width={w} height={h} aria-hidden="true"><polyline points={pts} fill="none" stroke="var(--terracotta)" strokeWidth={1.8} strokeLinejoin="round" />{vals.map((v, i) => <circle key={i} cx={(i / (vals.length - 1)) * (w - 4) + 2} cy={h - 2 - (v / mx) * (h - 4)} r={i === vals.length - 1 ? 2.6 : 1.6} fill="var(--terracotta)" />)}</svg>;
}

export function MenuEng({ month }: { month: string }) {
  const [cat, setCat] = useState<Cat>('Food');
  const { rows, cmAvg, popLine } = menuEng(month, cat);
  const byCls = (c: EngRow['cls']) => rows.filter((r) => r.cls === c).sort((a, b) => b.totalCm - a.totalCm);
  const sorted = [...rows].sort((a, b) => b.totalCm - a.totalCm);
  return (
    <div className="page">
      <div className="page__intro">
        <p className="eyebrow">Menu engineering · {MONTH_NAMES[month]}</p>
        <h1 className="page__title">{byCls('Star').length} signature dishes, {byCls('Plowhorse').length} crowd favourites and {byCls('Puzzle').length} hidden gems in {cat.toLowerCase()}</h1>
        <p className="page__lead">Each menu item with a recipe cost (HPP) is placed by how often it sells and how much it earns per portion after ingredient cost. Prices are the average actually charged in the POS, before discounts. Add-ons such as sambal and extra rice are left out.</p>
      </div>

      <div className="no-print" style={{ marginBottom: 16 }}>
        <Segmented<Cat> label="Category" value={cat} onChange={setCat} options={[{ value: 'Food', label: 'Food' }, { value: 'Beverage', label: 'Beverage' }, { value: 'Coffee', label: 'Coffee' }]} />
      </div>

      <div className="stats">
        {(['Star', 'Plowhorse', 'Puzzle'] as const).map((c) => (
          <div className="stat glass" key={c}><span>{GROUP_NAME[c]}</span><b>{byCls(c).length}</b><small>{ACTION[c][0]}</small></div>
        ))}
      </div>

      <div className="grid-2">
        <Panel title="Menu matrix" sub={`Lines: popularity at ${pct(popLine)} of portions (70% of an equal share) and average margin ${rpK(cmAvg)} per portion.`}>
          <Quadrant xLine={popLine} yLine={cmAvg} color={(k) => COLOR[rows.find((r) => r.item === k)!.cls]}
            points={rows.map((r) => ({ key: r.item, x: r.mix, y: r.cm, label: r.item, tip: [<b key="n">{r.item}</b>, `${GROUP_NAME[r.cls]} · ${int(r.units)} sold`, `Margin ${rpK(r.cm)} per portion`, `Recipe cost ${pct(r.costPct)}`] }))} />
          <ul className="legend legend--inline">{(Object.keys(COLOR) as EngRow['cls'][]).map((c) => <li key={c}><i style={{ background: COLOR[c] }} />{GROUP_NAME[c]}</li>)}</ul>
        </Panel>
        <Panel title="The three groups">
          <ul className="notes">
            {(['Star', 'Plowhorse', 'Puzzle'] as const).map((c) => (
              <li key={c}><span className={`cls cls--${c}`}>{GROUP_NAME[c]}</span> {ACTION[c][1]} {byCls(c).length > 0 && <><br /><small>{byCls(c).slice(0, 4).map((r) => r.item).join(', ')}{byCls(c).length > 4 ? ` and ${byCls(c).length - 4} more` : ''}</small></>}</li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="All costed items" sub="Sorted by total margin earned in the month.">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Item</th><th>Group</th><th className="num">Sold</th><th className="num">Avg price</th><th className="num">HPP</th><th className="num">Cost %</th><th className="num">Margin / portion</th><th className="num">Total margin</th></tr></thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.item}>
                  <td>{r.item}</td><td><span className={`cls cls--${r.cls}`}>{GROUP_NAME[r.cls]}</span></td>
                  <td className="num">{int(r.units)}</td><td className="num">{rpK(r.price)}</td><td className="num">{rpK(r.hpp)}</td>
                  <td className="num">{pct(r.costPct)}</td><td className="num">{rpK(r.cm)}</td><td className="num">{rpK(r.totalCm)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <h2 className="section-title">Kitchen view</h2>

      {(() => {
        const kv = kitchenVolume(month);
        const setP = [...setMenuPortions(month)].filter(([d]) => !ADDON.test(d)).sort((a, b) => b[1] - a[1]);
        const alcOf = (d: string) => items.find((r) => r.month === month && r.item === d)?.units ?? 0;
        return (
          <>
            <div className="stats">
              <div className="stat glass"><span>Food portions</span><b>{int(kv.total)}</b><small>{int(kv.alc)} à la carte + {int(kv.set)} in set menus</small></div>
              <div className="stat glass"><span>Portions per day</span><b>{int(kv.perDay)}</b><small>Average across the month</small></div>
              <div className="stat glass"><span>From set menus</span><b>{pct((kv.set / kv.total) * 100)}</b><small>Of all food portions</small></div>
              <div className="stat glass"><span>Kitchen waste</span><b>{kv.wastePer100 != null ? `${dec(kv.wastePer100, 2)} kg` : 'N/A'}</b><small>Per 100 food portions</small></div>
            </div>
            <div className="grid-2">
              <Panel title="Dishes cooked for set menus" sub={`Portions that went out inside group set menus in ${MONTH_NAMES[month]}, on top of à la carte orders.`}>
                {setP.length ? <HBars color="var(--gold)" rows={setP.slice(0, 10).map(([d, v]) => ({ label: d, value: v, display: `${int(v)}`, sub: `+ ${int(alcOf(d))} à la carte` }))} /> : <p className="note">No set menus this month.</p>}
                <p className="note">Based on the set-menu recipes in the group package sheet (portions per pax × pax sold). Rice is left out.</p>
              </Panel>
              <Panel title="Kitchen month by month" sub="Food portions and kitchen waste.">
                <div className="table-wrap">
                  <table className="table">
                    <thead><tr><th>Month</th><th className="num">À la carte</th><th className="num">Set menus</th><th className="num">Per day</th><th className="num">Waste</th><th className="num">Per 100 portions</th></tr></thead>
                    <tbody>{MONTHS.map((m) => { const x = kitchenVolume(m); return (
                      <tr key={m} className={m === month ? 'is-current' : ''}><td>{MONTH_SHORT[m]}</td><td className="num">{int(x.alc)}</td><td className="num">{int(x.set)}</td><td className="num">{int(x.perDay)}</td>
                        <td className="num">{x.waste != null ? `${dec(x.waste, 1)} kg` : 'N/A'}</td><td className="num">{x.wastePer100 != null ? `${dec(x.wastePer100, 2)} kg` : 'N/A'}</td></tr>); })}</tbody>
                  </table>
                </div>
                <p className="note">August was the opening month. Waste is what the kitchen logged on the waste form.</p>
              </Panel>
            </div>
          </>
        );
      })()}

      {(() => {
        const ms = MONTHS;
        const list = items.filter((r) => r.month === month && r.category === cat && r.units > 0 && !ADDON.test(r.item)).sort((a, b) => b.units - a.units);
        const rowsT = list.map((r) => ({ r, t: dishTrend(r.item, cat, month, ms) }));
        const count = (t: Trend) => rowsT.filter((x) => x.t.trend === t).length;
        return (
          <Panel title={`${cat} trends, month by month`} sub={`Portions sold each month, à la carte. The trend looks at each dish's share of all ${cat.toLowerCase()} orders, so busy and quiet months compare fairly: this month against the two months before (August, the opening month, is not used as a base).`}>
            <p className="note" style={{ marginTop: 0 }}><span className="cls cls--Star">Rising</span> {count('Rising')} &nbsp; <span className="cls cls--Plowhorse">Steady</span> {count('Steady')} &nbsp; <span className="cls cls--Puzzle">Easing</span> {count('Easing')}{count('New') ? <> &nbsp; <span className="cls cls--Plowhorse">New</span> {count('New')}</> : null}</p>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Item</th>{ms.map((m) => <th key={m} className="num">{MONTH_SHORT[m]}</th>)}<th>Share of orders</th><th>Trend</th></tr></thead>
                <tbody>{rowsT.map(({ r, t }) => (
                  <tr key={r.item}><td>{r.item}</td>{ms.map((m) => <td key={m} className={`num ${m === month ? 'is-cur' : ''}`}>{int(items.find((x) => x.month === m && x.item === r.item)?.units ?? 0) || '–'}</td>)}
                    <td style={{ whiteSpace: 'nowrap' }}><Spark vals={t.share} /> <small>{pct(t.share[ms.indexOf(month)])}</small></td><td><span className={`cls cls--${TREND_CLS[t.trend]}`}>{t.trend}</span></td></tr>
                ))}</tbody>
              </table>
            </div>
          </Panel>
        );
      })()}

      {(() => {
        const cnt = new Map<string, number>(); reviews.forEach((r) => r.items.forEach((i) => cnt.set(i, (cnt.get(i) ?? 0) + 1)));
        const praised = [...cnt].filter(([i]) => !reviews.some((r) => r.watch.length && r.items.includes(i))).sort((a, b) => b[1] - a[1]);
        const comments = reviews.filter((r) => r.watch.length && r.items.length);
        const cls = (i: string) => { for (const c of ['Food', 'Beverage', 'Coffee']) { const x = menuEng(month, c).rows.find((y) => y.item === i); if (x) return x.cls; } return null; };
        return (
          <Panel title="What guests say about the dishes" sub={`From ${reviews.length} Google reviews. Dishes named by guests, with how many reviews mention them.`}>
            <div className="grid-2">
              <ul className="notes">{praised.map(([i, n]) => { const c = cls(i); return <li key={i}>{i} <small>({n} {n === 1 ? 'review' : 'reviews'})</small> {c && <span className={`cls cls--${c}`}>{GROUP_NAME[c]}</span>}</li>; })}</ul>
              <div>
                <p className="note" style={{ marginTop: 0 }}>Other comments on dishes, for the kitchen to look at:</p>
                <ul className="notes">{comments.map((r) => <li key={r.id}>{r.watch.filter((w) => !/price/i.test(w)).join('; ')} <small>({r.posted})</small></li>)}</ul>
                <p className="note">Most mentioned overall: food taste in {reviews.filter((r) => r.praise.includes('Food taste')).length} of {reviews.length} reviews, presentation in {reviews.filter((r) => r.praise.includes('Presentation')).length}.</p>
              </div>
            </div>
          </Panel>
        );
      })()}
    </div>
  );
}
