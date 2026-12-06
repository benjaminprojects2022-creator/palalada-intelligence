import { useState } from 'react';
import { daily, hourly, items, months, prevMonth, MONTHS } from '../lib/data';
import { paymentMix, groupBills } from '../lib/metrics';
import { paymentsByBank } from '../lib/extra';
import { Panel, Segmented } from '../components/ui';
import { BarChart, HBars } from '../components/charts';
import { MONTH_NAMES, MONTH_SHORT, dayLabel, int, m1, pct, rpM, rpK } from '../lib/format';

const ADDON = /^(sambal|extra|add |oat milk|nasi putih|take away|kerupuk)/i;
type Cat = 'Food' | 'Beverage' | 'Coffee';

export function Sales({ month }: { month: string }) {
  const [cat, setCat] = useState<Cat>('Food');
  const mo = months.find((m) => m.month === month)!;
  const days = daily.filter((d) => d.month === month);
  const best = days.reduce((a, d) => (d.net_sales > a.net_sales ? d : a));
  const worst = days.reduce((a, d) => (d.net_sales < a.net_sales ? d : a));
  const weekend = days.filter((d) => d.weekday === 'Sat' || d.weekday === 'Sun');
  const weekendShare = (weekend.reduce((a, d) => a + d.net_sales, 0) / mo.net_sales) * 100;
  const g = groupBills(month);
  const hours = hourly.filter((h) => h.month === month).sort((a, b) => a.hour - b.hour);
  const pm = prevMonth(month);
  const prevUnits = new Map(items.filter((r) => r.month === pm).map((r) => [r.item, r.units]));
  const list = items.filter((r) => r.month === month && r.category === cat && !ADDON.test(r.item));
  const top = [...list].sort((a, b) => b.units - a.units).slice(0, 10);
  const slow = [...list].filter((r) => r.units > 0).sort((a, b) => a.units - b.units).slice(0, 8);
  const pay = paymentMix(month);
  const banks = paymentsByBank(month);
  const bankTotal = banks.reduce((a, b) => a + b.value, 0);
  const BANKS = ['BNI', 'BCA', 'Mandiri', 'BRI', 'Cash', 'QRIS', 'Voucher'];
  const hl = (h: number) => (h === 12 ? '12PM' : h > 12 ? `${h - 12}PM` : `${h}AM`);

  return (
    <div className="page">
      <div className="page__intro">
        <p className="eyebrow">Sales & revenue analytics · {MONTH_NAMES[month]}</p>
        <h1 className="page__title">{rpM(mo.net_sales / mo.days)} a day across {mo.days} trading days</h1>
        <p className="page__lead">From the iSeller sales, transaction and product reports. Item sales are before discounts.</p>
      </div>

      <div className="stats">
        <div className="stat glass"><span>Best day</span><b>{rpM(best.net_sales)}</b><small>{dayLabel(best.date)}</small></div>
        <div className="stat glass"><span>Quietest day</span><b>{rpM(worst.net_sales)}</b><small>{dayLabel(worst.date)}</small></div>
        <div className="stat glass"><span>Weekend share</span><b>{pct(weekendShare)}</b><small>{weekend.length} Saturdays and Sundays</small></div>
        <div className="stat glass"><span>Group bills</span><b>{int(g.count)}</b><small>{pct(g.share)} of sales by bill value</small></div>
      </div>

      <div className="grid-2">
        <Panel title="Net revenue by opening hour" sub="Rp million, by the hour each bill was opened. Evening functions can make one hour stand out.">
          <BarChart
            height={230}
            colors={['var(--terracotta)']}
            yFormat={(v) => int(v / 1e6)}
            data={hours.map((h) => ({ key: String(h.hour), label: hl(h.hour), values: [h.net_sales], tip: [<b key="h">{hl(h.hour)}</b>, `Net revenue ${rpM(h.net_sales)}`] }))}
          />
        </Panel>
        <Panel title="How guests paid" sub="Share of bill value by payment method.">
          <HBars rows={pay.map((p) => ({ label: p.method, value: p.value, display: pct(p.share), sub: rpM(p.value) }))} />
          <p className="note">Some group transfers are recorded in the POS as card payments, so card is slightly overstated.</p>
        </Panel>
      </div>

      <Panel title="Payments by bank and method" sub={`What guests paid in ${MONTH_NAMES[month]}, including tax & service, by the payment type recorded in the POS.`}>
        <div className="grid-2">
          <HBars color="var(--clay)" rows={banks.map((p) => ({ label: p.label, value: p.value, display: rpM(p.value), sub: `${pct((p.value / bankTotal) * 100)} · ${int(p.bills)} bills` }))} />
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Bank / method</th>{MONTHS.map((m) => <th key={m} className="num">{MONTH_SHORT[m]}</th>)}</tr></thead>
              <tbody>
                {BANKS.map((bk) => (
                  <tr key={bk}><td>{bk}</td>{MONTHS.map((m) => { const v = paymentsByBank(m).filter((x) => x.bank === bk).reduce((a, x) => a + x.value, 0); return <td key={m} className={`num ${m === month ? 'is-cur' : ''}`}>{v ? rpM(v) : '–'}</td>; })}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p className="note">Card and transfer for the same bank are shown separately on the left and added together in the table. Some group bills paid by bank transfer were recorded in the POS as card. The 29 November group dinner was invoiced outside the POS and is not in this breakdown.</p>
      </Panel>

      <Panel
        title="Best sellers"
        sub={`Top 10 by portions sold. The last column shows portions sold in ${pm ? MONTH_NAMES[pm] : 'the prior month (none for August)'}. Add-ons such as sambal, extra rice and take-away charges are left out.`}
        right={<Segmented<Cat> label="Category" value={cat} onChange={setCat} options={[{ value: 'Food', label: 'Food' }, { value: 'Beverage', label: 'Beverage' }, { value: 'Coffee', label: 'Coffee' }]} />}
      >
        <div className="table-wrap">
          <table className="table table--nums2">
            <thead><tr><th>#</th><th>Item</th><th>Sold</th><th>Sales</th><th>Avg price</th><th>Prior month</th></tr></thead>
            <tbody>
              {top.map((r, i) => {
                const p = prevUnits.get(r.item);
                return (
                  <tr key={r.item}>
                    <td className="muted">{i + 1}</td><td>{r.item}</td><td>{int(r.units)}</td><td>{rpM(r.sales)}</td><td>{rpK(r.sales / r.units)}</td>
                    <td className="muted">{pm ? (p == null ? 'new' : int(p)) : '–'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Slowest sellers" sub={`${cat}: items with the fewest portions sold this month (at least one sale).`}>
        <HBars color="var(--clay)" rows={slow.map((r) => ({ label: r.item, value: r.units, display: `${int(r.units)} sold`, sub: pm ? `prior: ${prevUnits.get(r.item) == null ? 'not sold' : int(prevUnits.get(r.item)!)}` : undefined }))} />
      </Panel>
    </div>
  );
}
