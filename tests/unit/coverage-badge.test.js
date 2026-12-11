import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  parseLcov,
  formatCoveragePercent,
  getBadgeColor,
  renderBadgeSvg,
  generateCoverageArtifacts,
} from "../../.github/scripts/generate-coverage-badge.mjs";

const SAMPLE_LCOV = `TN:
SF:src\\telemetry.js
FNF:2
FNH:2
LF:40
LH:36
BRF:10
BRH:8
end_of_record
SF:src/app.js
FNF:1
FNH:0
LF:10
LH:4
BRF:4
BRH:1
end_of_record
`;

test("parseLcov agrège les métriques sur plusieurs fichiers", () => {
  const res = parseLcov(SAMPLE_LCOV);
  assert.equal(res.files.length, 2);
  assert.equal(res.files[0].file, "src/telemetry.js");
  assert.equal(res.totals.linesFound, 50);
  assert.equal(res.totals.linesHit, 40);
  assert.equal(res.lineCoverage, 80);
});

test("parseLcov utilise DA quand LF et LH sont absents", () => {
  const res = parseLcov("SF:src/telemetry.js\nDA:1,2\nDA:2,0\nend_of_record\n");
  assert.equal(res.totals.linesFound, 2);
  assert.equal(res.totals.linesHit, 1);
  assert.equal(res.lineCoverage, 50);
});

test("formatCoveragePercent et getBadgeColor couvrent les seuils", () => {
  assert.equal(formatCoveragePercent(100), "100%");
  assert.equal(formatCoveragePercent(87.34), "87.3%");
  assert.equal(getBadgeColor(95), "#4c1");
  assert.equal(getBadgeColor(80), "#97ca00");
  assert.equal(getBadgeColor(65), "#dfb317");
  assert.equal(getBadgeColor(42), "#e05d44");
});

test("renderBadgeSvg génère un SVG autonome valide", () => {
  const svg = renderBadgeSvg(92.4);
  assert.match(svg, /^<svg /);
  assert.match(svg, /coverage: 92\.4%/);
  assert.match(svg, /fill="#4c1"/);
});

test("generateCoverageArtifacts écrit badges/coverage.svg et index.html", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cov-badge-"));
  try {
    const lcovPath = path.join(tmpDir, "lcov.info");
    const outDir = path.join(tmpDir, "report");
    fs.writeFileSync(lcovPath, SAMPLE_LCOV, "utf8");

    const { svgPath, htmlPath, summary } = generateCoverageArtifacts({
      lcovPath,
      outputDir: outDir,
    });

    assert.equal(summary.lineCoverage, 80);
    assert.ok(fs.existsSync(svgPath));
    assert.ok(fs.existsSync(htmlPath));
    assert.match(fs.readFileSync(svgPath, "utf8"), /80\.0%/);
    assert.match(fs.readFileSync(htmlPath, "utf8"), /src\/telemetry\.js/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
