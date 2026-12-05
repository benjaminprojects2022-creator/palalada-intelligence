import { Panel } from '../components/ui';
import { HBars } from '../components/charts';
import { MONTHS } from '../lib/data';
import { reviews, menuClassOf } from '../lib/extra';
import { MONTH_NAMES, MONTH_SHORT, dec, pct } from '../lib/format';

const avg = (xs: (number | null)[]) => { const v = xs.filter((x): x is number => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const count = (key: 'praise' | 'watch') => {
  const m = new Map<string, number>();
  reviews.forEach((r) => r[key].forEach((t) => m.set(t, (m.get(t) ?? 0) + 1)));
  return [...m].sort((a, b) => b[1] - a[1]);
};
const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n);

export function Guest() {
  const n = reviews.length;
  const rating = avg(reviews.map((r) => r.rating))!;
  const five = reviews.filter((r) => r.rating === 5).length;
  const praise = count('praise'), watch = count('watch');
  const itemCount = new Map<string, number>(); reviews.forEach((r) => r.items.forEach((i) => itemCount.set(i, (itemCount.get(i) ?? 0) + 1)));
  const items = [...itemCount].sort((a, b) => b[1] - a[1]).map(([i]) => i);
  return (
    <div className="page">
      <div className="page__intro">
        <p className="eyebrow">Guest experience · Google reviews</p>
        <h1 className="page__title">{dec(rating, 1)} out of 5 from {n} Google reviews</h1>
        <p className="page__lead">Entered from Google Maps screenshots. Reviewer names are not stored. The month is approximate, worked out from Google's "2 bulan lalu" style dates as of 5 December 2026.</p>
      </div>

      <div className="stats">
        <div className="stat glass"><span>Average rating</span><b>{dec(rating, 1)} ★</b><small>{n} reviews entered</small></div>
        <div className="stat glass"><span>5-star reviews</span><b>{five} of {n}</b><small>{pct((five / n) * 100, 0)}</small></div>
        <div className="stat glass"><span>Food · Service · Atmosphere</span><b>{dec(avg(reviews.map((r) => r.food))!, 1)} · {dec(avg(reviews.map((r) => r.service))!, 1)} · {dec(avg(reviews.map((r) => r.atmosphere))!, 1)}</b><small>Google sub-ratings, out of 5</small></div>
        <div className="stat glass"><span>Things to watch</span><b>{watch.reduce((a, w) => a + w[1], 0)}</b><small>Mentions across all reviews</small></div>
      </div>

      <div className="grid-2">
        <Panel title="What guests praise" sub="Number of reviews mentioning each point.">
          <HBars rows={praise.map(([t, c]) => ({ label: t, value: c, display: `${c}` }))} />
        </Panel>
        <div style={{ display: 'grid', gap: 18 }}>
          <Panel title="Things to watch" sub="Points that held a rating back or came up as a concern.">
            {watch.length ? <ul className="notes">{watch.map(([t, c]) => <li key={t}>{t} <small>({c})</small></li>)}</ul> : <p className="note">None so far.</p>}
          </Panel>
          <Panel title="Dishes named in reviews" sub="With their menu-engineering group for November.">
            <ul className="notes">{items.map((i) => { const c = menuClassOf(i); return <li key={i}>{i} <small>({itemCount.get(i)})</small> {c && <span className={`cls cls--${c}`}>{c}</span>}</li>; })}</ul>
            <p className="note">Oseng Kecipir is praised in two reviews but sells little: a candidate for staff to recommend. Rujak Buah is also a Puzzle with a strong review. Iga Sapi Bakar and Rendang drew the one low rating (overcooked, dry): worth a recipe and consistency check.</p>
          </Panel>
        </div>
      </div>

      <Panel title="Reviews by month" sub="Approximate month of posting.">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Month</th><th className="num">Reviews</th><th className="num">Average</th><th className="num">5-star</th></tr></thead>
            <tbody>{MONTHS.map((m) => { const rs = reviews.filter((r) => r.month === m); return <tr key={m}><td>{MONTH_SHORT[m]}</td><td className="num">{rs.length || '–'}</td><td className="num">{rs.length ? dec(avg(rs.map((r) => r.rating))!, 1) : '–'}</td><td className="num">{rs.length ? rs.filter((r) => r.rating === 5).length : '–'}</td></tr>; })}</tbody>
          </table>
        </div>
      </Panel>

      <Panel title="All reviews" sub="Summarised; newest first.">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Posted</th><th>Rating</th><th>Visit</th><th>Summary</th></tr></thead>
            <tbody>{[...reviews].sort((a, b) => b.month.localeCompare(a.month) || a.id - b.id).map((r) => (
              <tr key={r.id}><td style={{ whiteSpace: 'nowrap' }}>{r.posted}<br /><small>{MONTH_NAMES[r.month]}</small></td><td style={{ color: 'var(--gold)', whiteSpace: 'nowrap' }}>{stars(r.rating)}</td>
                <td><small>{[r.meal, r.spend, r.group ? `group ${r.group}` : null, r.lang].filter(Boolean).join(' · ')}</small></td><td>{r.summary}</td></tr>
            ))}</tbody>
          </table>
        </div>
        <p className="note">Complaints given directly to staff and service-recovery notes need manager input and will be added with the Phase 4 database.</p>
      </Panel>
    </div>
  );
}
