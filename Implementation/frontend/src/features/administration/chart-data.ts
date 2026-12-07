import type { Report } from "./contracts";

export const categoryLabels: Record<string, string> = { PENJAGA: "Penjaga", EXECUTIVE: "Executive", VENDOR: "Vendor", CONTRACTOR: "Contractor" };
// Explicit colors keep charts consistent in the document and in standalone SVG captures.
export const colors = ["#990000", "#565b63", "#a7757b", "#c4c7cb"];
export function metric(report: Report, key: string) { return report.metrics.find(item => item.metric === key)?.amount; }

/** An empty population has no percentage; tiny positive shares must not round to zero or 100%. */
export function shareLabel(amount: number, total: number) {
  if (!total) return "—";
  if (!amount) return "0%";
  if (amount === total) return "100%";
  const share = amount / total * 100;
  if (share < .1) return "<0.1%";
  if (share > 99.9) return ">99.9%";
  return `${Number(share.toFixed(1))}%`;
}

/** Missing calendar groups from a successful query are zero-filled, including MYT boundary days. */
export function series(report: Report, key: string) {
  const values = new Map(report.metrics.filter(item => item.metric === key).map(item => [item.label, item.amount]));
  const points: { label: string; amount: number }[] = [];
  for (let day = Date.parse(`${report.from}T00:00:00Z`); day <= Date.parse(`${report.to}T00:00:00Z`) && points.length < 366; day += 86400000) {
    const label = new Date(day).toISOString().slice(0, 10); points.push({ label, amount: values.get(label) ?? 0 });
  }
  return points;
}
