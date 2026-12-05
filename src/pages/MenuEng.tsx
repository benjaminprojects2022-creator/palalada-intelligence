import { useState } from 'react';
import { Panel, Segmented } from '../components/ui';
import { Quadrant } from '../components/charts';
import { menuEng, type EngRow } from '../lib/extra';
import { MONTH_NAMES, int, pct, rpK } from '../lib/format';

const COLOR: Record<EngRow['cls'], string> = { Star: 'var(--good)', Plowhorse: 'var(--gold)', Puzzle: 'var(--clay)', Dog: 'var(--cocoa)' };
const ACTION: Record<EngRow['cls'], [string, string]> = {
  Star: ['Popular and profitable', 'Keep the recipe and portion steady; give it the best spot on the menu.'],
  Plowhorse: ['Popular, lower margin', 'Check portion and recipe cost; a small price step is usually accepted.'],
  Puzzle: ['Profitable, sells less', 'Move it up the menu, have staff recommend it, or try it as a set-menu item.'],
  Dog: ['Sells less, lower margin', 'Review: rework the recipe, combine it with a better seller, or take it off.'],
};
type Cat = 'Food' | 'Beverage' | 'Coffee';

export function MenuEng({ month }: { month: string }) {
  const [cat, setCat] = useState<Cat>('Food');
  const { rows, cmAvg, popLine, uncosted } = menuEng(month, cat);
  const byCls = (c: EngRow['cls']) => rows.filter((r) => r.cls === c).sort((a, b) => b.totalCm - a.totalCm);
  const sorted = [...rows].sort((a, b) => b.totalCm - a.totalCm);
  return (
    <div className="page">
      <div className="page__intro">
        <p className="eyebrow">Menu engineering · {MONTH_NAMES[month]}</p>
        <h1 className="page__title">{byCls('Star').length} Stars, {byCls('Plowhorse').length} Plowhorses, {byCls('Puzzle').length} Puzzles and {byCls('Dog').length} Dogs in {cat.toLowerCase()}</h1>
        <p className="page__lead">Each menu item with a recipe cost (HPP) is placed by how often it sells and how much it earns per portion after ingredient cost. Prices are the average actually charged in the POS, before discounts. Add-ons such as sambal and extra rice are left out.</p>
      </div>

      <div className="no-print" style={{ marginBottom: 16 }}>
        <Segmented<Cat> label="Category" value={cat} onChange={setCat} options={[{ value: 'Food', label: 'Food' }, { value: 'Beverage', label: 'Beverage' }, { value: 'Coffee', label: 'Coffee' }]} />
      </div>

      <div className="stats">
        {(['Star', 'Plowhorse', 'Puzzle', 'Dog'] as const).map((c) => (
          <div className="stat glass" key={c}><span>{c}s</span><b>{byCls(c).length}</b><small>{ACTION[c][0]}</small></div>
        ))}
      </div>

      <div className="grid-2">
        <Panel title="Menu matrix" sub={`Lines: popularity at ${pct(popLine)} of portions (70% of an equal share) and average margin ${rpK(cmAvg)} per portion.`}>
          <Quadrant xLine={popLine} yLine={cmAvg} color={(k) => COLOR[rows.find((r) => r.item === k)!.cls]}
            points={rows.map((r) => ({ key: r.item, x: r.mix, y: r.cm, label: r.item, tip: [<b key="n">{r.item}</b>, `${r.cls} · ${int(r.units)} sold`, `Margin ${rpK(r.cm)} per portion`, `Recipe cost ${pct(r.costPct)}`] }))} />
          <ul className="legend legend--inline">{(Object.keys(COLOR) as EngRow['cls'][]).map((c) => <li key={c}><i style={{ background: COLOR[c] }} />{c}</li>)}</ul>
        </Panel>
        <Panel title="What to do with each group">
          <ul className="notes">
            {(['Star', 'Plowhorse', 'Puzzle', 'Dog'] as const).map((c) => (
              <li key={c}><span className={`cls cls--${c}`}>{c}</span> {ACTION[c][1]} {byCls(c).length > 0 && <><br /><small>{byCls(c).slice(0, 4).map((r) => r.item).join(', ')}{byCls(c).length > 4 ? ` and ${byCls(c).length - 4} more` : ''}</small></>}</li>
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
                  <td>{r.item}</td><td><span className={`cls cls--${r.cls}`}>{r.cls}</span></td>
                  <td className="num">{int(r.units)}</td><td className="num">{rpK(r.price)}</td><td className="num">{rpK(r.hpp)}</td>
                  <td className="num">{pct(r.costPct)}</td><td className="num">{rpK(r.cm)}</td><td className="num">{rpK(r.totalCm)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {uncosted.length > 0 && <p className="note">{uncosted.length} {cat.toLowerCase()} items sold this month have no recipe cost yet, so they are not placed: {uncosted.slice(0, 8).map((r) => r.item).join(', ')}{uncosted.length > 8 ? ' …' : ''}.</p>}
      </Panel>
    </div>
  );
}
