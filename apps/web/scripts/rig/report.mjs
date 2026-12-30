/** Prints result files side by side as Markdown: `node scripts/rig/report.mjs <before.json> [after.json]`. Each cell is the median (lowest–highest). */
import { readFileSync } from "node:fs";

const files = process.argv.slice(2).map((file) => JSON.parse(readFileSync(file, "utf8")));
const columns = {
  deploy: { ttfb: "TTFB ms", htmlEnd: "HTML done ms", fcp: "FCP ms", lcp: "LCP ms", cls: "CLS" },
  load: { perSecond: "Pages/s", p50: "p50 ms", p95: "p95 ms", rssMb: "Memory MB", peakMb: "Peak MB", failed: "Failed" },
  navigation: { frame: "Frame ms", content: "Content ms", rscPrefetchKb: "RSC before click KB", rscClickKb: "RSC after click KB", apiPerPage: "API calls per page", apiPerClick: "API calls per click", cmsPerClick: "CMS calls per click" },
  pages: { ttfb: "TTFB ms", fcp: "FCP ms", lcp: "LCP ms", cls: "CLS", interaction: "Interaction ms", htmlKb: "HTML KB", rscKb: "RSC KB", scriptKb: "JS KB", cssKb: "CSS KB", fontKb: "Font KB", imageKb: "Image KB" },
  priorities: { ttfb: "TTFB ms", fcp: "FCP ms", lcp: "LCP ms", cls: "CLS" },
  shells: { bytes: "Bytes", frame: "Frame", gzip: "gzip" },
};
const round = (value) => (Math.abs(value) >= 10 || Number.isInteger(value) ? Math.round(value) : Math.round(value * 1000) / 1000);

function cell(value) {
  if (value === null || value === undefined || value === "") return "–";
  if (typeof value === "number") return String(round(value));
  if (typeof value === "string") return value;
  const [min, median, max] = [value.min ?? value.median, value.median, value.max].map(round);

  return min === max ? String(median) : `${median} (${min}–${max})`;
}

for (const [part, names] of Object.entries(columns)) {
  const rows = [...new Set(files.flatMap((file) => Object.keys(file[part] ?? {})))];

  if (rows.length === 0) continue;
  process.stdout.write(`\n**${part}**\n\n| | ${Object.values(names).join(" | ")} |\n| --- |${" --- |".repeat(Object.keys(names).length)}\n`);
  for (const row of rows) {
    const cells = Object.keys(names).map((key) => {
      const [first, ...rest] = files.map((file) => cell(file[part]?.[row]?.[key]));

      return [first, ...rest.map((value) => `**${value}**`)].filter((value, index, all) => index === 0 || value !== `**${all[0]}**`).join(" → ");
    });

    process.stdout.write(`| ${row} | ${cells.join(" | ")} |\n`);
  }
}
