import { useEffect, useId, useRef, useState } from "react";
import type { Report } from "./contracts";
import { colors, categoryLabels, metric, series, shareLabel } from "./chart-data";

// Stroke attributes survive SVG export, including the dash pattern that distinguishes actual returns.
const issuedColor = "#990000";
const returnedColor = "#59616b";
const returnedDash = "7 4";
const gridColor = "#E7E9E7";

/** Adapt plot coordinates, rather than shrinking text, as the full-width card reflows. */
export function TrendChart({ report, movement = false }: { report: Report; movement?: boolean }) {
  const title = useId(), container = useRef<HTMLDivElement>(null);
  const [{ width, height }, setPlotSize] = useState({ width: 650, height: 280 });
  useEffect(() => {
    const node = container.current;
    if (!node) return;
    // Recalculate both axes from the available plot area so taller cards enlarge the actual chart.
    const observer = new ResizeObserver(([{ contentRect }]) => {
      setPlotSize({ width: Math.max(240, Math.round(contentRect.width)), height: Math.max(280, Math.round(contentRect.height)) });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const first = series(report, movement ? "dayIssued" : "day"), second = movement ? series(report, "dayReturned") : [];
  const ceiling = Math.max(2, Math.ceil(Math.max(...first.map(item => item.amount), ...second.map(item => item.amount), 0) / 2) * 2);
  const left = Math.max(42, String(ceiling).length * 9 + 16), right = width - 24;
  const stackedLegend = movement && width < 420;
  const baseline = height - (stackedLegend ? 90 : 72);
  const legendY = baseline + 52;
  const returnedLegendY = legendY + (stackedLegend ? 26 : 0);
  const returnedLegendX = left + (stackedLegend ? 0 : 140);
  const x = (index: number) => left + (first.length <= 1 ? (right - left) / 2 : index * (right - left) / (first.length - 1));
  const y = (amount: number) => baseline - amount * (baseline - 42) / ceiling;
  const points = (items: typeof first) => items.map((item, index) => `${x(index)},${y(item.amount)}`).join(" ");
  // Fewer date ticks keep narrow cards legible; every day still contributes to the line.
  const tickCount = Math.max(2, Math.min(6, Math.floor((right - left) / 85)));
  const tickIndices = new Set(Array.from({ length: Math.min(first.length, tickCount) }, (_, index) => Math.round(index * (first.length - 1) / Math.max(1, Math.min(first.length, tickCount) - 1))));
  return <div ref={container} className="admin-trend-chart"><svg data-report-chart="true" xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-labelledby={title} fontFamily="Arial, sans-serif" fontSize={width >= 850 ? 16 : 14} fill="#606773">
    <title id={title}>{movement ? "Passes issued and actually returned" : "Daily registrations"}, {report.from} to {report.to}, MYT. Exact daily values are available through View details.</title>
    {[0, .5, 1].map(step => <g key={step}><line x1={left} x2={right} y1={y(ceiling * step)} y2={y(ceiling * step)} stroke={gridColor} /><text x={left - 10} y={y(ceiling * step) + 5} textAnchor="end">{ceiling * step}</text></g>)}
    <text x={left} y="20">{movement ? "Pass count" : "Registration count"}</text>
    <polyline points={points(first)} fill="none" stroke={issuedColor} strokeWidth="2" strokeLinejoin="round" />
    {movement && <polyline points={points(second)} fill="none" stroke={returnedColor} strokeWidth="2" strokeDasharray={returnedDash} />}
    {first.length <= 31 && first.map((item, index) => <circle key={item.label} cx={x(index)} cy={y(item.amount)} r="3" fill="white" stroke={issuedColor}><title>{item.label}: {item.amount}</title></circle>)}
    {movement && second.length <= 31 && second.map((item, index) => <rect key={item.label} x={x(index) - 2} y={y(item.amount) - 2} width="4" height="4" fill="white" stroke={returnedColor}><title>{item.label}: {item.amount} actually returned</title></rect>)}
    {first.map((item, index) => tickIndices.has(index) && <text key={item.label} x={x(index)} y={baseline + 26} textAnchor="middle">{item.label.slice(5)}</text>)}
    <line x1={left} x2={left + 26} y1={legendY} y2={legendY} stroke={issuedColor} strokeWidth="2" /><text x={left + 34} y={legendY + 5} fill={issuedColor}>{movement ? "Issued" : "Registrations"}</text>
    {movement && <><line x1={returnedLegendX} x2={returnedLegendX + 26} y1={returnedLegendY} y2={returnedLegendY} stroke={returnedColor} strokeWidth="2" strokeDasharray={returnedDash} /><text x={returnedLegendX + 34} y={returnedLegendY + 5} fill={returnedColor}>Actually returned</text></>}
  </svg></div>;
}

type DonutItem = { label: string; amount: number; color: string };

/** Reuse vector geometry for the responsive page and the self-contained export. */
function DonutRing({ items, total, unit }: { items: DonutItem[]; total: number; unit: string }) {
  const positive = items.filter(item => item.amount > 0);
  return <g>
    <circle cx="150" cy="150" r="108" fill="none" stroke="#EEF0F3" strokeWidth="44" />
    {positive.map((item, index) => {
      const start = positive.slice(0, index).reduce((sum, previous) => sum + previous.amount, 0) / total * 100;
      const length = item.amount / total * 100;
      // A sole category is a full circle; bounded gaps separate multiple segments without erasing tiny shares.
      const gap = positive.length > 1 ? Math.min(.8, length * .2) : 0;
      return <circle key={item.label} cx="150" cy="150" r="108" fill="none" stroke={item.color} strokeWidth="44" pathLength="100" strokeDasharray={positive.length === 1 ? undefined : `${length - gap} ${100 - length + gap}`} strokeDashoffset={-start - gap / 2} transform="rotate(-90 150 150)"><title>{item.label}: {item.amount.toLocaleString()} ({shareLabel(item.amount, total)})</title></circle>;
    })}
    <text x="150" y="149" textAnchor="middle" fontSize={total >= 1000000 ? 27 : 38} fontWeight="600" fill="#20232A">{total.toLocaleString()}</text>
    <text x="150" y="177" textAnchor="middle" fontSize="16" fill="#606773">{unit}</text>
  </g>;
}

/** HTML exposes exact values without color dependence; a hidden SVG carries the same legend into PNG exports. */
function DonutChart({ items, unit, title, empty, column }: { items: DonutItem[]; unit: string; title: string; empty: string; column: string }) {
  const id = useId(), total = items.reduce((sum, item) => sum + item.amount, 0);
  return <div className="admin-donut-chart">
    <div className="admin-donut-figure"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" role="img" aria-labelledby={id} fontFamily="Arial, sans-serif"><title id={id}>{title}: {total.toLocaleString()} {unit}. {total ? "Counts and shares follow in the table." : empty}</title><DonutRing items={items} total={total} unit={unit} /></svg>{!total && <p className="admin-chart-empty">{empty}</p>}</div>
    <table className="admin-chart-legend"><caption className="sr-only">{title} — counts and shares</caption><thead><tr><th scope="col">{column}</th><th scope="col">Count</th><th scope="col">Share</th></tr></thead><tbody>{items.map(item => <tr key={item.label}><th scope="row"><span className="admin-chart-legend-label">{total > 0 && <span className="admin-chart-swatch" style={{ background: item.color }} aria-hidden="true" />}{item.label}</span></th><td>{item.amount.toLocaleString()}</td><td>{shareLabel(item.amount, total)}</td></tr>)}</tbody></table>
    <svg data-report-chart="true" className="admin-chart-export" style={{ display: "none" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 320" aria-hidden="true" fontFamily="Arial, sans-serif" fontSize="18" fill="#20232A">
      <g transform="translate(10 10)"><DonutRing items={items} total={total} unit={unit} /></g>
      <rect x="340" y="50" width="600" height="38" rx="6" fill="#F1F3F5" /><text x="356" y="75" fontWeight="bold">{column}</text><text x="760" y="75" textAnchor="end" fontWeight="bold">Count</text><text x="924" y="75" textAnchor="end" fontWeight="bold">Share</text>
      {items.map((item, index) => <g key={item.label}>{total > 0 && <rect x="356" y={105 + index * 42} width="14" height="14" rx="2" fill={item.color} />}<text x={total ? 382 : 356} y={118 + index * 42}>{item.label}</text><text x="760" y={118 + index * 42} textAnchor="end">{item.amount.toLocaleString()}</text><text x="924" y={118 + index * 42} textAnchor="end">{shareLabel(item.amount, total)}</text><line x1="340" x2="940" y1={132 + index * 42} y2={132 + index * 42} stroke="#E5E7EB" /></g>)}
      {!total && <text x="640" y="302" textAnchor="middle" fill="#606773">{empty}</text>}
    </svg>
  </div>;
}

/** Missing category groups in a successful aggregate query are zeros; all four known types remain visible. */
export function CategoryChart({ report }: { report: Report }) {
  const items = Object.entries(categoryLabels).map(([code, label], index) => ({ label, amount: report.metrics.find(item => item.metric === "category" && item.label === code)?.amount ?? 0, color: colors[index] }));
  return <DonutChart items={items} unit="registrations" title="Registrations by visitor type" column="Category" empty="No registrations in the selected period." />;
}

/** Stock retains the category-only current snapshot, independent of dates and registration destination. */
export function InventoryChart({ report }: { report: Report }) {
  const values = [["available", "Available"], ["issuedCards", "Issued / overdue"], ["lostCards", "Lost"], ["disabledCards", "Disabled"]].map(([key, label], index) => ({ label, amount: metric(report, key), color: colors[index] }));
  if (values.some(item => item.amount === undefined)) return <p>Inventory breakdown unavailable. Refresh the report.</p>;
  return <DonutChart items={values.map(item => ({ ...item, amount: item.amount! }))} unit="passes" title="Current pass inventory · All destinations" column="Status" empty="No enrolled passes in this scope." />;
}
