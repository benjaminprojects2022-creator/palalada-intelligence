import { daily, bills, months, GROUP_BILL, prevMonth } from '../lib/data';
import { executiveKpis, categorySales, verifiedFacts, monthBase } from '../lib/metrics';
import { KpiCard, Panel, StatusBadge } from '../components/ui';
import { BarChart, MixBar } from '../components/charts';
import { MONTH_NAMES, MONTH_SHORT, dayLabel, m1, rpM, pct, int } from '../lib/format';

const CAT_COLORS: Record<string, string> = {
  Food: 'var(--terracotta)', Beverage: 'var(--clay)', Coffee: 'var(--cocoa)', 'Group package': 'var(--gold)', 'Retail & other': 'var(--sand)',
};

export function Executive({ month }: { month: string }) {
  const kpis = executiveKpis(month);
  const days = daily.filter((d) => d.month === month);
  const groupByDay = new Map<string, number>();
  bills.filter((b) => b.month === month && b.bill > GROUP_BILL).forEach((b) => groupByDay.set(b.date, (groupByDay.get(b.date) ?? 0) + b.bill));
  const avg = days.reduce((a, d) => a + d.net_sales, 0) / days.length;
  const cats = categorySales(month);
  const b = monthBase(month);
  const pm = prevMonth(month);

  return (
    <div className="page">
      <div className="page__intro">
        <p className="eyebrow">Executive overview · {MONTH_NAMES[month]}</p>
        <h1 className="page__title">Net revenue {rpM(b.net)}, {int(b.bills)} bills, {b.covers != null ? `${int(b.covers)} covers` : 'covers not recorded'}</h1>
        <p className="page__lead">All amounts in IDR. Net revenue is the POS Penjualan Bersih, after discounts. F&B cost is the recipe (HPP) cost, marked Partial because some items have no HPP. PB1 tax, service charge, labour, utilities, rent and profit are handled by Finance and are not part of this app.</p>
      </div>

      <div className="kpis">
        {kpis.map((k) => <KpiCard key={k.id} k={k} />)}
      </div>

      <div className="grid-2">
        <Panel title="Net revenue by month" sub="Rp million. The selected month is darker.">
          <BarChart
            height={230}
            colors={['var(--terracotta)']}
            yFormat={(v) => int(v / 1e6)}
            showValues={(d) => m1(d.values[0])}
            data={months.map((m) => ({
              key: m.month, label: MONTH_SHORT[m.month], values: [m.net_sales], highlight: m.month === month,
              tip: [<b key="a">{MONTH_NAMES[m.month]}</b>, `Net revenue ${rpM(m.net_sales)}`, `${int(m.bills)} bills · ${m.days} days`],
            }))}
          />
        </Panel>
        <Panel title="Sales mix" sub="Product sales before discounts, by category.">
          <MixBar parts={cats.map((c) => ({ label: c.category === 'Group package' ? 'Group set menus' : c.category, value: c.sales, color: CAT_COLORS[c.category], display: `${rpM(c.sales)} · ${pct(c.share)}` }))} />
        </Panel>
      </div>

      <Panel
        title="Daily net revenue"
        sub="Rp million per day. Gold = bills above Rp 3 juta (groups and functions), shown at net value; the dashed line is the daily average."
        right={<ul className="legend legend--inline"><li><i style={{ background: 'var(--cocoa)' }} />Everyday</li><li><i style={{ background: 'var(--gold)' }} />Group bills</li></ul>}
      >
        <BarChart
          height={250}
          colors={['var(--cocoa)', 'var(--gold)']}
          yFormat={(v) => int(v / 1e6)}
          refLine={avg}
          refLabel={`avg ${m1(avg)}`}
          labelEvery={days.length > 20 ? 3 : 1}
          data={days.map((d) => {
            const g = Math.min(d.net_sales, d.collected ? (d.net_sales * (groupByDay.get(d.date) ?? 0)) / d.collected : 0);
            return {
              key: d.date, label: String(Number(d.date.slice(8))), values: [d.net_sales - g, g],
              tip: [<b key="a">{dayLabel(d.date)}</b>, `Net revenue ${rpM(d.net_sales)}`, `${int(d.bills)} bills`, ...(g > 0 ? [`Group bills ${rpM(g)}`] : [])],
            };
          })}
        />
      </Panel>

      <div className="grid-2">
        <Panel title="Verified facts" sub="Computed from the data; no interpretation.">
          <ul className="facts">{verifiedFacts(month).map((f) => <li key={f}>{f}</li>)}</ul>
        </Panel>
        <Panel title="What this month's figures cover" sub="Data status for the headline numbers.">
          <ul className="statuslist">
            <li><StatusBadge status="available" /> Revenue, bills, covers, sales mix, group bills</li>
            <li><StatusBadge status="partial" /> F&B cost uses recipe cost (HPP) and set-menu costing; bottled drinks, beer and wine have no HPP</li>
            <li><StatusBadge status={b.purchasing == null ? 'na' : 'available'} /> Purchasing {b.purchasing == null ? 'report not available' : `${rpM(b.purchasing)} (suppliers + petty cash)`}</li>
            <li><StatusBadge status="not_applicable" /> PB1, service charge, labour, utilities, rent and profit: handled by Finance</li>
          </ul>
          {pm == null && <p className="note">August is the opening month, so there is no prior-month comparison.</p>}
        </Panel>
      </div>
    </div>
  );
}
