import type { Report } from "./contracts";
import { metric } from "./chart-data";
import { formatMyt } from "../../lib/time";

/** Temporary object URLs are revoked even on failure; generated images never leave this browser. */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob), link = document.createElement("a");
  link.href = url; link.download = filename; document.body.append(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Capture SVG strings synchronously at click time so polling cannot mix chart versions during rasterization. */
export async function chartImage(report: Report, scope: string, sources: string[]) {
  if (sources.length !== 4) throw new Error("Charts unavailable");
  const canvas = document.createElement("canvas"); canvas.width = 1800; canvas.height = 3100;
  const context = canvas.getContext("2d"); if (!context) throw new Error("Image export unavailable");
  await document.fonts.ready;
  context.fillStyle = "#F7F8FA"; context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#20232A"; context.font = "600 38px Geist, Arial"; context.fillText("HSAAS · Overview", 50, 65);
  context.font = "20px Geist, Arial"; context.fillText(`${report.from} to ${report.to} · MYT`, 50, 108);
  context.fillText(scope, 50, 143, 1700); context.fillText(`Snapshot: ${formatMyt(report.serverUpdatedAt)} MYT · ${report.origin}`, 50, 178, 1700);
  const cards = [["visits", "Registrations"], ["issued", "Passes issued"], ["returned", "Passes returned"], ["lost", "Closed lost"]];
  cards.forEach(([key, label], index) => { const x = 50 + index * 430; context.fillStyle = "white"; context.fillRect(x, 205, 410, 110); context.fillStyle = "#606773"; context.font = "20px Geist, Arial"; context.fillText(label, x + 20, 238); context.fillStyle = "#20232A"; context.font = "600 33px Geist, Arial"; context.fillText(metric(report, key)?.toLocaleString() ?? "Unavailable", x + 20, 286); });
  context.font = "20px Geist, Arial"; context.fillText(`Current: Unreturned ${metric(report, "inUse") ?? "Unavailable"} · Overdue ${metric(report, "overdue") ?? "Unavailable"} · No deadline ${metric(report, "noDeadline") ?? "Unavailable"}`, 50, 355);
  const titles = ["Daily registrations", "Pass issues & actual returns", "Registrations by visitor type", "Pass inventory · All destinations"];
  const subtitles = ["Registrations by day · Selected period", "Operation counts · Selected period", "Selected period", "Current snapshot · Visitor type filter only"];
  for (let index = 0; index < sources.length; index++) {
    const x = 50, y = 390 + index * 640;
    context.fillStyle = "white"; context.fillRect(x, y, 1700, 620); context.fillStyle = "#20232A"; context.font = "600 27px Geist, Arial"; context.fillText(titles[index], x + 24, y + 40);
    context.fillStyle = "#606773"; context.font = "20px Geist, Arial"; context.fillText(subtitles[index], x + 24, y + 72);
    const url = URL.createObjectURL(new Blob([sources[index]], { type: "image/svg+xml;charset=utf-8" }));
    try {
      const image = new Image(); image.src = url; await image.decode();
      // Fit without stretching: circles stay circular even when a narrow-screen trend was captured.
      const scale = Math.min(1652 / image.naturalWidth, 510 / image.naturalHeight);
      const width = image.naturalWidth * scale, height = image.naturalHeight * scale;
      context.drawImage(image, x + (1700 - width) / 2, y + 90 + (510 - height) / 2, width, height);
    }
    finally { URL.revokeObjectURL(url); }
  }
  context.fillStyle = "#606773"; context.font = "18px Geist, Arial";
  context.fillText("Registrations and passes are counted separately. Current stock ignores historical dates and destination filters.", 50, 3005);
  context.fillText("Issue / return records describe staff handover, not detected hospital entry / exit. Lost is not an actual return.", 50, 3041);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Image export failed")), "image/png"));
}
