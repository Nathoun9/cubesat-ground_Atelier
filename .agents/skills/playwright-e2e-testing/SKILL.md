---
name: playwright-e2e-testing
description: >-
  Author, run, and debug Playwright E2E acceptance tests in tests/e2e/ against
  the static http-server configured in playwright.config.js. Use when writing
  ATDD acceptance scenarios, running E2E verification, or diagnosing Playwright
  test failures and reports.
---

# Tests d'acceptation E2E avec Playwright

Ce skill couvre l'écriture et le diagnostic des tests Playwright dans `tests/e2e/` (`@playwright/test`).

## Configuration du projet (`playwright.config.js`)
- `testDir`: `./tests/e2e`
- `baseURL`: `http://127.0.0.1:4173`
- `webServer`: lance automatiquement `npx http-server src -p 4173 -c-1` (`reuseExistingServer: !process.env.CI`).
- `headless`: `true` par défaut, timeout `30_000` ms.

## Commandes courantes
- Lancer toute la suite E2E :
  ```bash
  npm run test:e2e
  ```
- Lancer un fichier ou un scénario précis (idéal en boucle rouge/verte ATDD) :
  ```bash
  npx playwright test tests/e2e/station.spec.js
  npx playwright test -g "fenêtre de passage"
  ```
- Inspecter un échec localement avec traces ou rapport HTML :
  ```bash
  npx playwright test --trace on
  npx playwright show-report
  ```
- Installer uniquement le navigateur utilisé en CI si absent localement :
  ```bash
  npx playwright install --only-shell chromium
  ```

## Conventions d'écriture ATDD
- Toujours partir de `await page.goto("/")` pour garantir un état vierge (`history` en mémoire dans `src/app.js`).
- Structurer les scénarios en étapes métier (`Given` / `When` / `Then`) via `test.step(...)`.
- Utiliser prioritairement les rôles accessibles et les IDs stables de `src/index.html` :
  - `#elevation-input` (élévation antenne)
  - `#pass-status` (`role="status"`, état de la fenêtre de passage)
  - `#telemetry-form`, `#telemetry-input`, `button[type="submit"]`
  - `#feedback` (`role="status"`, message de confirmation/alerte/erreur)
  - `#telemetry-rows` (corps du tableau d'archivage)
- Ne jamais mocker `src/telemetry.js` ni injecter d'état interne dans un test E2E.

## Validation
- Vérifier que les tests passent en mode headless standard (`npm run test:e2e`), identique au job CI `test-and-verify`.
