import { test, expect } from "@playwright/test";

test("affiche la fenêtre de passage et archive une trame décodée", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: /Station Sol CubeSat 3U/i })).toBeVisible();
  await expect(page.locator("#pass-status")).toContainText("Passage actif");

  await page.fill("#telemetry-input", "SAT1|BAT:75|TEMP:25|MODE:NOMINAL");
  await page.click('button[type="submit"]');

  await expect(page.locator("#feedback")).toContainText("Trame v1 archivée pour SAT1");
  await expect(page.locator("#telemetry-rows tr")).toHaveCount(1);
  await expect(page.locator("#telemetry-rows")).toContainText("75%");
  await expect(page.locator("#telemetry-rows")).toContainText("25°C");
});

test("signale une erreur sur une trame mal formée", async ({ page }) => {
  await page.goto("/");

  await page.fill("#telemetry-input", "CHAMP_SANS_DEUX_POINTS");
  await page.click('button[type="submit"]');

  await expect(page.locator("#feedback")).toContainText("Erreur :");
  await expect(page.locator("#telemetry-rows tr")).toHaveCount(0);
});

test("compte en direct les trames archivées en alerte", async ({ page }) => {
  await test.step("Given la station sol est ouverte avec 0 trame en alerte", async () => {
    await page.goto("/");
    await expect(page.locator("#alert-counter")).toContainText("Trames en alerte : 0");
    await expect(page.locator("#alert-count")).toHaveText("0");
  });

  await test.step("When une trame nominale puis une trame invalide sont soumises", async () => {
    await page.fill("#telemetry-input", "SAT1|BAT:85|TEMP:25|MODE:NOMINAL");
    await page.click('button[type="submit"]');
    await expect(page.locator("#alert-count")).toHaveText("0");

    await page.fill("#telemetry-input", "TRAME_INVALIDE");
    await page.click('button[type="submit"]');
    await expect(page.locator("#alert-count")).toHaveText("0");
  });

  await test.step("When deux trames en alerte (batterie faible et surchauffe) sont archivées", async () => {
    await page.fill("#telemetry-input", "SAT1|BAT:15|TEMP:25|MODE:SAFE");
    await page.click('button[type="submit"]');
    await expect(page.locator("#alert-count")).toHaveText("1");

    await page.fill("#telemetry-input", "V2|SAT1|BAT:80|TEMP:50|SOLAR:1|MODE:PAYLOAD");
    await page.click('button[type="submit"]');
  });

  await test.step("Then le compteur affiche 2 trames en alerte", async () => {
    await expect(page.locator("#alert-counter")).toContainText("Trames en alerte : 2");
    await expect(page.locator("#alert-count")).toHaveText("2");
    await expect(page.locator("#telemetry-rows tr")).toHaveCount(3);
  });
});
