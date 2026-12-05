import { DATASETS, KPI_RULES, completeness, STATUS_LABEL } from '../lib/registry';
import { MONTHS } from '../lib/data';
import { MONTH_SHORT, pct } from '../lib/format';
import { Panel, StatusBadge } from '../components/ui';
import type { Status } from '../lib/metrics';

export function Completeness() {
  const kpiScore = completeness(KPI_RULES.map((k) => k.status));
  const count = (s: Status) => KPI_RULES.filter((k) => k.status === s).length;
  return (
    <div className="page">
      <div className="page__intro">
        <p className="eyebrow">Data completeness</p>
        <h1 className="page__title">KPI coverage {pct(kpiScore, 0)}: {count('available')} available, {count('partial')} partial, {count('na') + count('pending')} waiting on data</h1>
        <p className="page__lead">Rule: Available counts 1, Partial 0,5, Not available or Pending 0, and Not applicable is left out. The percentage is the average over the KPIs or datasets listed, so it rises only when a real file or entry arrives.</p>
      </div>

      <Panel title="Datasets by month" sub="One row per source. A month's score uses the same rule.">
        <div className="table-wrap">
          <table className="table table--status">
            <thead>
              <tr><th>Dataset</th><th>Source</th>{MONTHS.map((m) => <th key={m}>{MONTH_SHORT[m]}</th>)}</tr>
            </thead>
            <tbody>
              {DATASETS.map((d) => (
                <tr key={d.name}>
                  <td>{d.name}{d.note && <small className="cell-note">{d.note}</small>}</td>
                  <td className="muted">{d.source}</td>
                  {MONTHS.map((m) => <td key={m}><StatusBadge status={d.byMonth[m]} compact /></td>)}
                </tr>
              ))}
              <tr className="total">
                <td>Month score</td><td />
                {MONTHS.map((m) => <td key={m}>{pct(completeness(DATASETS.map((d) => d.byMonth[m])), 0)}</td>)}
              </tr>
            </tbody>
          </table>
        </div>
        <ul className="legend legend--inline legend--status">
          {(['available', 'partial', 'na', 'pending'] as Status[]).map((s) => <li key={s}><StatusBadge status={s} /></li>)}
        </ul>
      </Panel>

      <Panel title="KPIs and what each one needs" sub="Sorted by status. A KPI is calculated only when its inputs exist.">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>KPI</th><th>Status</th><th>Needs</th></tr></thead>
            <tbody>
              {KPI_RULES.map((k) => (
                <tr key={k.kpi}><td>{k.kpi}</td><td><StatusBadge status={k.status} /></td><td className="muted">{k.status === 'available' ? `Calculated from ${k.needs}` : k.needs}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">{STATUS_LABEL.na} and {STATUS_LABEL.pending.toLowerCase()} values are shown as N/A in the app, never as zero.</p>
      </Panel>
    </div>
  );
}
