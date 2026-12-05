import { Panel } from '../components/ui';
import { HBars } from '../components/charts';
import { MONTHS, prevMonth } from '../lib/data';
import { groupBillsOf, setMenus, reservations, discountCodes, consignment, petty } from '../lib/extra';
import { MONTH_NAMES, MONTH_SHORT, int, pct, rpM, rpK } from '../lib/format';

const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);

export function Marketing({ month }: { month: string }) {
  const g = groupBillsOf(month), pg = prevMonth(month) ? groupBillsOf(prevMonth(month)!) : null;
  const sets = setMenus(month);
  const res = reservations.filter((r) => r.month === month);
  const resG = res.filter((r) => r.kind === 'group'), resT = res.filter((r) => r.kind === 'table');
  const codes = discountCodes.filter((d) => d.month === month && !/compliment/i.test(d.code)).sort((a, b) => b.net - a.net);
  const cons = consignment.filter((c) => c.month === month);
  const vendors = [...new Set(cons.map((c) => c.vendor))].map((v) => ({ v, s: sum(cons.filter((c) => c.vendor === v), (c) => c.sales), u: sum(cons.filter((c) => c.vendor === v), (c) => c.units) })).sort((a, b) => b.s - a.s);

  return (
    <div className="page">
      <div className="page__intro">
        <p className="eyebrow">Marketing & business development · {MONTH_NAMES[month]}</p>
        <h1 className="page__title">{g.count} group bills brought in {rpM(g.value)}, {pct(g.share)} of sales</h1>
        <p className="page__lead">Groups, set menus, reservations, partner discounts and consignment products, from the POS and the reservation book. Guest names are never shown, only counts.</p>
      </div>

      <div className="stats">
        <div className="stat glass"><span>Group bills</span><b>{int(g.count)}</b><small>{pg ? `${pg.count} the month before` : 'Bills above Rp 3 juta'}</small></div>
        <div className="stat glass"><span>Set menus sold</span><b>{int(sum(sets, (s) => s.units))}</b><small>{rpM(sum(sets, (s) => s.sales))} before discounts</small></div>
        <div className="stat glass"><span>Reservations</span><b>{res.length ? int(res.length) : 'N/A'}</b><small>{res.length ? `${int(sum(res, (r) => r.pax))} guests booked` : 'Reservation book starts in October'}</small></div>
        <div className="stat glass"><span>Consignment sales</span><b>{cons.length ? rpM(sum(cons, (c) => c.sales), 2) : 'N/A'}</b><small>{cons.length ? `${vendors.length} vendors` : 'No consignment report'}</small></div>
      </div>

      <div className="grid-2">
        <Panel title="Set menus and packages" sub="Group package items sold this month.">
          {sets.length ? <HBars rows={sets.slice(0, 8).map((s) => ({ label: s.item, value: s.sales, display: rpM(s.sales), sub: `${int(s.units)} sold` }))} /> : <p className="note">No set menus sold this month.</p>}
        </Panel>
        <Panel title="Reservations" sub="From the reservation book: counts and guests only.">
          {res.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Type</th><th className="num">Bookings</th><th className="num">Guests</th><th className="num">VIP room</th></tr></thead>
                <tbody>
                  <tr><td>Big groups</td><td className="num">{resG.length}</td><td className="num">{int(sum(resG, (r) => r.pax))}</td><td className="num">{resG.filter((r) => r.vip).length}</td></tr>
                  <tr><td>Table bookings</td><td className="num">{resT.length}</td><td className="num">{int(sum(resT, (r) => r.pax))}</td><td className="num">{resT.filter((r) => r.vip).length}</td></tr>
                </tbody>
              </table>
            </div>
          ) : <p className="note">The reservation book was shared for October and November.</p>}
        </Panel>
      </div>

      <div className="grid-2">
        <Panel title="Discount codes" sub="Partner and management discounts. Compliments are on the Operational page.">
          {codes.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Code</th><th className="num">Bills</th><th className="num">Discount</th><th className="num">Sales after discount</th></tr></thead>
                <tbody>{codes.map((d) => <tr key={d.code}><td>{d.code}</td><td className="num">{d.bills}</td><td className="num">{rpK(d.discount)}</td><td className="num">{rpM(d.net, 2)}</td></tr>)}</tbody>
              </table>
            </div>
          ) : <p className="note">No discount codes used this month.</p>}
        </Panel>
        <Panel title="Consignment and own-label products" sub="Sales from the POS consignment report.">
          {vendors.length ? <HBars color="var(--gold)" rows={vendors.map((v) => ({ label: v.v, value: v.s, display: rpK(v.s), sub: `${int(v.u)} sold` }))} /> : <p className="note">No consignment report for this month.</p>}
        </Panel>
      </div>

      <Panel title="Group business, month by month">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Month</th><th className="num">Group bills</th><th className="num">Value</th><th className="num">Share of sales</th><th className="num">Set menus sold</th></tr></thead>
            <tbody>{MONTHS.map((m) => { const x = groupBillsOf(m), s = setMenus(m); return <tr key={m} className={m === month ? 'is-current' : ''}><td>{MONTH_SHORT[m]}</td><td className="num">{x.count}</td><td className="num">{rpM(x.value)}</td><td className="num">{pct(x.share)}</td><td className="num">{int(sum(s, (y) => y.units))}</td></tr>; })}</tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Marketing spend" sub="Palalada runs no paid campaigns. Small marketing items paid from petty cash are listed here.">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Month</th><th>Items</th><th className="num">Amount</th></tr></thead>
            <tbody>{MONTHS.map((m) => { const pm = petty.find((x) => x.month === m); return (
              <tr key={m} className={m === month ? 'is-current' : ''}><td>{MONTH_SHORT[m]}</td>
                <td>{!pm ? <small>No petty-cash report</small> : pm.marketing.length ? <small>{pm.marketing.map((x) => x.what).join(', ')}</small> : <small>None</small>}</td>
                <td className="num">{pm ? rpK(sum(pm.marketing, (x) => x.amount)) : 'N/A'}</td></tr>); })}</tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
