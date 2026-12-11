# Modèle de scénario ATDD (Playwright + node:test)

## 1. Test d'acceptation Playwright (`tests/e2e/<feature>.spec.js`)

```js
import { test, expect } from "@playwright/test";

test("signale une alerte sur trame v2 avec batterie critique", async ({ page }) => {
  await test.step("Given la station sol est ouverte", async () => {
    await page.goto("/");
  });

  await test.step("When l'opérateur soumet une trame v2 avec BAT < 20", async () => {
    await page.fill("#telemetry-input", "V2|SAT1|BAT:15|TEMP:28|SOLAR:1|MODE:SAFE");
    await page.click('button[type="submit"]');
  });

  await test.step("Then le retour affiche une alerte et la ligne est archivée en ALERTE", async () => {
    await expect(page.locator("#feedback")).toContainText("Alerte détectée sur SAT1 (v2)");
    await expect(page.locator("#telemetry-rows tr")).toHaveCount(1);
    await expect(page.locator("#telemetry-rows")).toContainText("ALERTE");
  });
});
```

## 2. Tests unitaires associés (`tests/unit/telemetry.test.js`)

```js
import test from "node:test";
import assert from "node:assert/strict";
import { parseTelemetryFrame } from "../../src/telemetry.js";

test("déclenche une alerte sur trame v2 si batterie < 20", () => {
  const res = parseTelemetryFrame("V2|SAT1|BAT:19|TEMP:28|SOLAR:1|MODE:SAFE");
  assert.equal(res.valid, true);
  assert.equal(res.version, "v2");
  assert.equal(res.alert, true);
});
```
