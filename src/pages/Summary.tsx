import { months, TARGET, targetState } from '../lib/data';
import { TargetBadge, targetGap, TARGET_LINES } from '../components/Target';
import { Panel } from '../components/ui';
import { BarChart } from '../components/charts';
import { MONTH_NAMES, MONTH_SHORT, int, pct, rpM, rpK } from '../lib/format';

// A plain-language page for owners: total sales since opening and each month next to the one before.
const rpB = (v: number) => 'Rp ' + new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v / 1e9) + ' miliar';
const sum = (f: (m: (typeof months)[number]) => number) => months.reduce((a, m) => a + f(m), 0);

function Change({ now, before, unit = 'sales' }: { now: number; before: number | null; unit?: string }) {
  if (before == null || before === 0) return <span className="plain-chg plain-chg--first">First month</span>;
  const c = (now / before - 1) * 100;
  const up = c >= 0;
  return (
    <span className={`plain-chg ${up ? 'plain-chg--up' : 'plain-chg--down'}`}>
      {up ? '▲ Up' : '▼ Down'} {pct(Math.abs(c))}
      <small> {unit === 'sales' ? '' : unit}</small>
    </span>
  );
}

export function Summary() {
  const total = sum((m) => m.net_sales);
  const guests = sum((m) => m.guests ?? 0);
  const bills = sum((m) => m.bills);
  const last = months[months.length - 1];
  const best = months.reduce((a, m) => (m.net_sales > a.net_sales ? m : a));
  const avgMonth = total / months.length;

  return (
    <div className="page">
      <div className="page__intro">
        <p className="eyebrow">Sales summary · since opening</p>
        <h1 className="page__title">Palalada Bali has sold {rpB(total)} since opening</h1>
        <p className="page__lead">From 1 August to 30 November 2026, after discounts. Tax and service charge are not included. Below, each month is set next to the month before it.</p>
      </div>

      <section className="hero-total glass">
        <div className="hero-total__main">
          <span className="hero-total__k">Total sales since opening</span>
          <span className="hero-total__v">{rpB(total)}</span>
          <span className="hero-total__s">Rp {new Intl.NumberFormat('id-ID').format(Math.round(total))}</span>
        </div>
        <div className="hero-total__facts">
          <div><b>{months.length}</b><span>months open</span></div>
          <div><b>{rpM(avgMonth)}</b><span>average per month</span></div>
          <div><b>{int(guests)}</b><span>guests served</span></div>
          <div><b>{int(bills)}</b><span>bills paid</span></div>
        </div>
      </section>

      <Panel title="Sales against target" sub="Gross sales (before discounts) each month. Minimum Rp 250 juta, target Rp 300 juta.">
        <BarChart
          height={260}
          colors={['var(--clay)']}
          yFormat={(v) => int(v / 1e6)}
          refLines={TARGET_LINES}
          showValues={(d) => rpM(d.values[0])}
          data={months.map((m) => ({
            key: m.month, label: MONTH_NAMES[m.month].replace(' 2026', ''), values: [m.gross_sales], highlight: targetState(m.gross_sales) === 'below' ? false : undefined,
            tip: [<b key="a">{MONTH_NAMES[m.month]}</b>, `Gross sales ${rpM(m.gross_sales)}`, targetGap(m.gross_sales)],
          }))}
        />
        <ul className="legend legend--inline"><li><i className="line" style={{ borderColor: 'var(--good)' }} />Rp 500 juta</li><li><i className="line" style={{ borderColor: '#D4A017' }} />Rp 300 juta (target)</li><li><i className="line" style={{ borderColor: 'var(--bad)' }} />Rp 250 juta (minimum)</li></ul>
        <p className="note">{months.filter((m) => m.gross_sales >= TARGET.goal).length} of {months.length} months reached Rp 300 juta; {months.filter((m) => m.gross_sales < TARGET.min).length} were below the Rp 250 juta minimum. Faded bars are below the minimum.</p>
      </Panel>

      <Panel title="Sales each month" sub="Rp million, after discounts. The tallest bar is the best month.">
        <BarChart
          height={260}
          colors={['var(--terracotta)']}
          yFormat={(v) => int(v / 1e6)}
          showValues={(d) => rpM(d.values[0])}
          data={months.map((m) => ({
            key: m.month, label: MONTH_NAMES[m.month].replace(' 2026', ''), values: [m.net_sales], highlight: m.month === best.month || undefined,
            tip: [<b key="a">{MONTH_NAMES[m.month]}</b>, `Sales ${rpM(m.net_sales)}`, `${int(m.guests ?? 0)} guests · ${int(m.bills)} bills`],
          }))}
        />
      </Panel>

      <div className="month-cards">
        {months.map((m, i) => {
          const p = i > 0 ? months[i - 1] : null;
          return (
            <article key={m.month} className="month-card glass">
              <header>
                <h3>{MONTH_NAMES[m.month].replace(' 2026', '')}</h3>
                <span className="muted">{m.days} days{m.month === best.month ? ' · best month' : ''}</span>
              </header>
              <div className="month-card__sales">{rpM(m.net_sales)}</div>
              <Change now={m.net_sales} before={p?.net_sales ?? null} />
              <p className="month-card__vs"><TargetBadge gross={m.gross_sales} /> Gross {rpM(m.gross_sales)}: {targetGap(m.gross_sales)}</p>
              {p && <p className="month-card__vs">vs {MONTH_NAMES[p.month].replace(' 2026', '')}: {rpM(p.net_sales)}</p>}
              <dl>
                <div><dt>Sales per day</dt><dd>{rpM(m.net_sales / m.days)}</dd></div>
                <div><dt>Guests</dt><dd>{m.guests == null ? 'N/A' : int(m.guests)}</dd></div>
                <div><dt>Spend per guest</dt><dd>{m.guests ? rpK(m.net_sales / m.guests) : 'N/A'}</dd></div>
                <div><dt>Bills</dt><dd>{int(m.bills)}</dd></div>
              </dl>
            </article>
          );
        })}
      </div>

      <Panel title="Month against month" sub="Each row compares a month with the one before it.">
        <div className="table-wrap">
          <table className="table table--plain">
            <thead><tr><th>Month</th><th>Sales</th><th>Change in sales</th><th>Guests</th><th>Change in guests</th><th>Spend per guest</th></tr></thead>
            <tbody>
              {months.map((m, i) => {
                const p = i > 0 ? months[i - 1] : null;
                return (
                  <tr key={m.month} className={m.month === last.month ? 'is-current' : ''}>
                    <td>{MONTH_NAMES[m.month]}</td>
                    <td>{rpM(m.net_sales)}</td>
                    <td><Change now={m.net_sales} before={p?.net_sales ?? null} /></td>
                    <td>{m.guests == null ? 'N/A' : int(m.guests)}</td>
                    <td>{m.guests != null && p?.guests != null ? <Change now={m.guests} before={p.guests} /> : <span className="plain-chg plain-chg--first">First month</span>}</td>
                    <td>{m.guests ? rpK(m.net_sales / m.guests) : 'N/A'}</td>
                  </tr>
                );
              })}
              <tr className="total">
                <td>Total</td><td>{rpB(total)}</td><td /><td>{int(guests)}</td><td /><td>{rpK(total / guests)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="How to read this page">
        <ul className="facts">
          <li><b>Sales</b> is what guests paid for food and drinks after discounts. Tax (PB1) and service charge are not included.</li>
          <li><b>Up / Down</b> compares a month with the month before it. Green means higher, red means lower.</li>
          <li><b>Spend per guest</b> is sales divided by the number of guests.</li>
          <li><b>M</b> means million (juta): Rp 213,1M is Rp 213,1 juta. <b>rb</b> means thousand (ribu).</li>
          <li><b>Target</b> is for gross sales (before discounts): at least Rp 250 juta a month, aiming for Rp 300 juta.</li>
          <li>August was the opening month, so it was much busier than the months after it.</li>
        </ul>
      </Panel>
    </div>
  );
}
