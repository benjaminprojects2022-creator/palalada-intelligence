// Small SVG charts in the Palalada style. Sized from their container width; tooltips stay inside the panel.
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { scaleBand, scaleLinear } from 'd3-scale';

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(600);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth || 600));
    ro.observe(el);
    setW(el.clientWidth || 600);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

type Tip = { x: number; y: number; lines: ReactNode[] } | null;
function Tooltip({ tip, width }: { tip: Tip; width: number }) {
  if (!tip) return null;
  const left = Math.max(4, Math.min(width - 190, tip.x - 90));
  return (
    <div className="tip" style={{ left, top: Math.max(0, tip.y - 70) }} role="status">
      {tip.lines.map((l, i) => <div key={i}>{l}</div>)}
    </div>
  );
}

export type BarDatum = { key: string; label: string; values: number[]; highlight?: boolean; tip: ReactNode[] };

/** Vertical bars; values[] stack bottom-up using `colors`. */
export function BarChart({ data, colors, height = 240, yFormat, refLine, refLabel, refLines = [], showValues, labelEvery = 1 }: {
  data: BarDatum[]; colors: string[]; height?: number; yFormat: (v: number) => string;
  refLine?: number; refLabel?: string; refLines?: { value: number; label?: string; tone?: 'high' | 'goal' | 'min' }[]; showValues?: (d: BarDatum) => string | null; labelEvery?: number;
}) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [tip, setTip] = useState<Tip>(null);
  const m = { t: 22, r: 8, b: 26, l: 40 };
  const max = Math.max(...data.map((d) => d.values.reduce((a, v) => a + v, 0)), refLine ?? 0, ...refLines.map((r) => r.value)) * 1.12 || 1;
  const x = scaleBand<string>().domain(data.map((d) => d.key)).range([m.l, w - m.r]).padding(data.length > 20 ? 0.2 : 0.32);
  const y = scaleLinear().domain([0, max]).nice(4).range([height - m.b, m.t]);
  const ticks = y.ticks(4);
  return (
    <div className="chart" ref={ref} onMouseLeave={() => setTip(null)}>
      <svg width={w} height={height} role="img" aria-label="Bar chart">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} className="grid" />
            <text x={m.l - 6} y={y(t) + 4} textAnchor="end" className="axis">{yFormat(t)}</text>
          </g>
        ))}
        {refLines.map((r) => (
          <g key={r.value}>
            <line x1={m.l} x2={w - m.r} y1={y(r.value)} y2={y(r.value)} className={`ref ref--${r.tone ?? 'goal'}`} />
            {r.label && <text x={w - m.r} y={y(r.value) - 5} textAnchor="end" className={`val ref-lab--${r.tone ?? 'goal'}`}>{r.label}</text>}
          </g>
        ))}
        {data.map((d, i) => {
          let acc = 0;
          return (
            <g key={d.key} onMouseMove={(e) => {
              const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
              setTip({ x: e.clientX - r.left, y: e.clientY - r.top, lines: d.tip });
            }}>
              <rect x={x(d.key)! - 2} y={m.t} width={x.bandwidth() + 4} height={height - m.t - m.b} fill="transparent" />
              {d.values.map((v, j) => {
                const y0 = y(acc), y1 = y(acc + v);
                acc += v;
                return v > 0 ? <rect key={j} x={x(d.key)} y={y1} width={x.bandwidth()} height={Math.max(0, y0 - y1)} rx={Math.min(5, x.bandwidth() / 3)} fill={colors[j]} opacity={d.highlight === false ? 0.42 : 1} /> : null;
              })}
              {showValues && showValues(d) && <text x={x(d.key)! + x.bandwidth() / 2} y={y(acc) - 6} textAnchor="middle" className="val">{showValues(d)}</text>}
              {i % labelEvery === 0 && <text x={x(d.key)! + x.bandwidth() / 2} y={height - 8} textAnchor="middle" className="axis">{d.label}</text>}
            </g>
          );
        })}
        {refLine != null && (
          <g>
            <line x1={m.l} x2={w - m.r} y1={y(refLine)} y2={y(refLine)} className="ref" />
            {refLabel && <text x={w - m.r} y={y(refLine) - 5} textAnchor="end" className="val">{refLabel}</text>}
          </g>
        )}
      </svg>
      <Tooltip tip={tip} width={w} />
    </div>
  );
}

/** Horizontal bars with label and value, one per row. */
export function HBars({ rows, color = 'var(--terracotta)' }: { rows: { label: string; value: number; display: string; sub?: string }[]; color?: string }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <div className="hbars">
      {rows.map((r) => (
        <div className="hbar" key={r.label}>
          <div className="hbar__label">{r.label}{r.sub && <small>{r.sub}</small>}</div>
          <div className="hbar__track"><div className="hbar__fill" style={{ width: `${(r.value / max) * 100}%`, background: color }} /></div>
          <div className="hbar__val">{r.display}</div>
        </div>
      ))}
    </div>
  );
}

/** One stacked bar showing parts of a whole, with a legend. */
export function MixBar({ parts }: { parts: { label: string; value: number; color: string; display: string }[] }) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  return (
    <div>
      <div className="mix">
        {parts.filter((p) => p.value > 0).map((p) => (
          <div key={p.label} className="mix__seg" style={{ width: `${(p.value / total) * 100}%`, background: p.color }} title={`${p.label}: ${p.display}`} />
        ))}
      </div>
      <ul className="legend">
        {parts.map((p) => (
          <li key={p.label}><i style={{ background: p.color }} />{p.label}<b>{p.display}</b></li>
        ))}
      </ul>
    </div>
  );
}

/** Menu-engineering matrix: x = share of portions, y = contribution margin per portion; lines at the two thresholds. */
export function Quadrant({ points, xLine, yLine, color }: {
  points: { key: string; x: number; y: number; label: string; tip: ReactNode[] }[]; xLine: number; yLine: number; color: (k: string) => string;
}) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [tip, setTip] = useState<Tip>(null);
  const h = 320, m = { t: 14, r: 12, b: 34, l: 46 };
  const x = scaleLinear().domain([0, Math.max(...points.map((p) => p.x), xLine) * 1.08]).nice().range([m.l, w - m.r]);
  const y = scaleLinear().domain([Math.min(0, ...points.map((p) => p.y)), Math.max(...points.map((p) => p.y), yLine) * 1.08]).nice().range([h - m.b, m.t]);
  const lab = ['Hidden gems', 'Signature', '', 'Crowd favourites'];
  return (
    <div className="chart" ref={ref} onMouseLeave={() => setTip(null)}>
      <svg width={w} height={h} role="img" aria-label="Menu engineering matrix">
        {y.ticks(4).map((t) => <g key={t}><line x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} className="grid" /><text x={m.l - 6} y={y(t) + 4} textAnchor="end" className="axis">{Math.round(t / 1000)}rb</text></g>)}
        {x.ticks(5).map((t) => <text key={t} x={x(t)} y={h - m.b + 16} textAnchor="middle" className="axis">{t}%</text>)}
        <line x1={x(xLine)} x2={x(xLine)} y1={m.t} y2={h - m.b} className="refline" />
        <line x1={m.l} x2={w - m.r} y1={y(yLine)} y2={y(yLine)} className="refline" />
        {[[m.l + 6, m.t + 12, 'start'], [w - m.r - 6, m.t + 12, 'end'], [m.l + 6, h - m.b - 8, 'start'], [w - m.r - 6, h - m.b - 8, 'end']].map(([px, py, a], i) => (
          <text key={i} x={px as number} y={py as number} textAnchor={a as 'start' | 'end'} className="quad__lab">{lab[i]}</text>
        ))}
        <text x={(m.l + w - m.r) / 2} y={h - 4} textAnchor="middle" className="axis">Share of portions sold →</text>
        {points.map((p) => (
          <circle key={p.key} cx={x(p.x)} cy={y(p.y)} r={6} fill={color(p.key)} fillOpacity={0.85} stroke="#fff" strokeWidth={1.5}
            onMouseMove={(e) => { const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect(); setTip({ x: e.clientX - r.left, y: e.clientY - r.top, lines: p.tip }); }} />
        ))}
      </svg>
      <Tooltip tip={tip} width={w} />
    </div>
  );
}
