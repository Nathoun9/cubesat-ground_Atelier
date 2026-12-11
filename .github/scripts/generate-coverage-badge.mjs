import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/**
 * Parse un rapport LCOV et agrège les métriques globales et par fichier.
 */
export function parseLcov(lcovContent) {
  if (typeof lcovContent !== "string") {
    throw new TypeError("Contenu LCOV invalide");
  }

  const records = lcovContent.split(/\r?\nend_of_record\r?\n?/);
  const files = [];

  for (const block of records) {
    const lines = block
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (lines.length === 0) continue;

    let file = "";
    let linesFound = null;
    let linesHit = null;
    let functionsFound = 0;
    let functionsHit = 0;
    let branchesFound = 0;
    let branchesHit = 0;
    let daFound = 0;
    let daHit = 0;

    for (const line of lines) {
      if (line.startsWith("SF:")) {
        file = line.slice(3).replaceAll("\\", "/");
      } else if (line.startsWith("LF:")) {
        linesFound = Number(line.slice(3));
      } else if (line.startsWith("LH:")) {
        linesHit = Number(line.slice(3));
      } else if (line.startsWith("FNF:")) {
        functionsFound = Number(line.slice(4));
      } else if (line.startsWith("FNH:")) {
        functionsHit = Number(line.slice(4));
      } else if (line.startsWith("BRF:")) {
        branchesFound = Number(line.slice(4));
      } else if (line.startsWith("BRH:")) {
        branchesHit = Number(line.slice(4));
      } else if (line.startsWith("DA:")) {
        const [, countRaw] = line.slice(3).split(",");
        daFound += 1;
        if (Number(countRaw) > 0) {
          daHit += 1;
        }
      }
    }

    if (!file) continue;

    const resolvedLinesFound = linesFound ?? daFound;
    const resolvedLinesHit = linesHit ?? daHit;
    const linePct =
      resolvedLinesFound > 0
        ? (resolvedLinesHit / resolvedLinesFound) * 100
        : 0;

    files.push({
      file,
      linesFound: resolvedLinesFound,
      linesHit: resolvedLinesHit,
      linePct,
      functionsFound,
      functionsHit,
      branchesFound,
      branchesHit,
    });
  }

  const totals = files.reduce(
    (acc, item) => {
      acc.linesFound += item.linesFound;
      acc.linesHit += item.linesHit;
      acc.functionsFound += item.functionsFound;
      acc.functionsHit += item.functionsHit;
      acc.branchesFound += item.branchesFound;
      acc.branchesHit += item.branchesHit;
      return acc;
    },
    {
      linesFound: 0,
      linesHit: 0,
      functionsFound: 0,
      functionsHit: 0,
      branchesFound: 0,
      branchesHit: 0,
    }
  );

  const lineCoverage =
    totals.linesFound > 0 ? (totals.linesHit / totals.linesFound) * 100 : 0;

  return {
    files,
    totals,
    lineCoverage,
  };
}

export function formatCoveragePercent(percentage) {
  const clamped = Math.max(0, Math.min(100, percentage));
  if (clamped >= 100) return "100%";
  return `${clamped.toFixed(1)}%`;
}

export function getBadgeColor(percentage) {
  if (percentage >= 90) return "#4c1";
  if (percentage >= 80) return "#97ca00";
  if (percentage >= 70) return "#a4a61d";
  if (percentage >= 60) return "#dfb317";
  if (percentage >= 50) return "#fe7d37";
  return "#e05d44";
}

export function renderBadgeSvg(percentage, label = "coverage") {
  const valueText = formatCoveragePercent(percentage);
  const color = getBadgeColor(percentage);
  const leftWidth = Math.max(54, label.length * 7 + 14);
  const rightWidth = Math.max(44, Math.ceil(valueText.length * 7.2 + 16));
  const totalWidth = leftWidth + rightWidth;

  const escapedLabel = escapeXml(label);
  const escapedValue = escapeXml(valueText);
  const leftCenter = leftWidth * 5;
  const rightCenter = (leftWidth + rightWidth / 2) * 10;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="20" role="img" aria-label="${escapedLabel}: ${escapedValue}">
  <title>${escapedLabel}: ${escapedValue}</title>
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#bbb" stop-opacity=".1"/>
    <stop offset="1" stop-opacity=".1"/>
  </linearGradient>
  <clipPath id="r">
    <rect width="${totalWidth}" height="20" rx="3" fill="#fff"/>
  </clipPath>
  <g clip-path="url(#r)">
    <rect width="${leftWidth}" height="20" fill="#555"/>
    <rect x="${leftWidth}" width="${rightWidth}" height="20" fill="${color}"/>
    <rect width="${totalWidth}" height="20" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="110">
    <text aria-hidden="true" x="${leftCenter}" y="150" fill="#010101" fill-opacity=".3" transform="scale(.1)">${escapedLabel}</text>
    <text x="${leftCenter}" y="140" transform="scale(.1)" fill="#fff">${escapedLabel}</text>
    <text aria-hidden="true" x="${rightCenter}" y="150" fill="#010101" fill-opacity=".3" transform="scale(.1)">${escapedValue}</text>
    <text x="${rightCenter}" y="140" transform="scale(.1)" fill="#fff">${escapedValue}</text>
  </g>
</svg>
`;
}

export function renderHtmlReport(summary, generatedAt = new Date().toISOString()) {
  const pct = formatCoveragePercent(summary.lineCoverage);
  const color = getBadgeColor(summary.lineCoverage);
  const rows = summary.files
    .map((item) => {
      const filePct = formatCoveragePercent(item.linePct);
      const barColor = getBadgeColor(item.linePct);
      return `      <tr>
        <td><code>${escapeXml(item.file)}</code></td>
        <td>${item.linesHit} / ${item.linesFound}</td>
        <td>${item.functionsHit} / ${item.functionsFound}</td>
        <td>${item.branchesHit} / ${item.branchesFound}</td>
        <td>
          <div class="bar-wrap">
            <div class="bar-fill" style="width:${Math.min(100, item.linePct).toFixed(1)}%;background:${barColor}"></div>
          </div>
          <span>${escapeXml(filePct)}</span>
        </td>
      </tr>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Couverture des tests — CubeSat 3U</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; margin: 2rem auto; max-width: 900px; padding: 0 1rem; color: #1f2937; }
    h1 { margin-bottom: 0.25rem; }
    .meta { color: #4b5563; margin-bottom: 1.5rem; }
    .summary { display: flex; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.5rem; }
    .card { border: 1px solid #e5e7eb; border-radius: 8px; padding: 0.75rem 1rem; min-width: 160px; }
    .card strong { display: block; font-size: 1.4rem; color: ${color}; }
    table { width: 100%; border-collapse: collapse; }
    th, td { text-align: left; padding: 0.6rem; border-bottom: 1px solid #e5e7eb; }
    th { background: #f9fafb; }
    .bar-wrap { display: inline-block; width: 100px; height: 10px; background: #e5e7eb; border-radius: 999px; overflow: hidden; vertical-align: middle; margin-right: 0.5rem; }
    .bar-fill { height: 100%; }
  </style>
</head>
<body>
  <h1>Rapport de couverture des tests — Station Sol CubeSat 3U</h1>
  <p class="meta">Généré le ${escapeXml(generatedAt)} • <a href="../">Retour à la station sol</a></p>
  <section class="summary">
    <div class="card"><span>Lignes couvertes</span><strong>${escapeXml(pct)}</strong><small>${summary.totals.linesHit} / ${summary.totals.linesFound}</small></div>
    <div class="card"><span>Fonctions</span><strong>${summary.totals.functionsHit} / ${summary.totals.functionsFound}</strong></div>
    <div class="card"><span>Branches</span><strong>${summary.totals.branchesHit} / ${summary.totals.branchesFound}</strong></div>
  </section>
  <table>
    <thead>
      <tr><th>Fichier</th><th>Lignes</th><th>Fonctions</th><th>Branches</th><th>Couverture</th></tr>
    </thead>
    <tbody>
${rows || '      <tr><td colspan="5">Aucun fichier couvert trouvé dans lcov.info.</td></tr>'}
    </tbody>
  </table>
</body>
</html>
`;
}

export function generateCoverageArtifacts({
  lcovPath = "coverage/lcov.info",
  outputDir = "coverage/report",
} = {}) {
  const raw = fs.readFileSync(lcovPath, "utf8");
  const summary = parseLcov(raw);

  const badgesDir = path.join(outputDir, "badges");
  fs.mkdirSync(badgesDir, { recursive: true });

  const svgPath = path.join(badgesDir, "coverage.svg");
  const htmlPath = path.join(outputDir, "index.html");

  fs.writeFileSync(svgPath, renderBadgeSvg(summary.lineCoverage), "utf8");
  fs.writeFileSync(htmlPath, renderHtmlReport(summary), "utf8");

  return {
    summary,
    svgPath,
    htmlPath,
  };
}

const isCli =
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isCli) {
  const lcovPath = process.argv[2] ?? "coverage/lcov.info";
  const outputDir = process.argv[3] ?? "coverage/report";
  const result = generateCoverageArtifacts({ lcovPath, outputDir });
  console.log(
    `Badge généré (${formatCoveragePercent(result.summary.lineCoverage)}) -> ${result.svgPath}`
  );
}
