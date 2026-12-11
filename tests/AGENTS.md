# AGENTS.md — Suite de tests et démarche ATDD (`tests/`)

## Organisation des tests
- `tests/e2e/*.spec.js` : tests d'acceptation et de bout en bout avec **Playwright** (`@playwright/test`).
- `tests/unit/*.test.js` : tests unitaires natifs **Node.js** (`node:test` + `node:assert/strict`).

## Règles ATDD
1. **Tests d'acceptation d'abord (`tests/e2e/`)** :
   - Formuler chaque scénario en langage métier opérateur, structuré explicitement en `Given / When / Then` (via commentaires ou `test.step(...)`).
   - Vérifier que le nouveau test échoue (`npm run test:e2e`) avant de coder la fonctionnalité dans `src/`.
   - Ne jamais mocker `src/telemetry.js` ni contourner l'UI dans un test E2E : tester le flux réel servi sur `http://127.0.0.1:4173`.
   - Privilégier les sélecteurs accessibles (`getByRole`, `getByLabel`, `getByText`) et les identifiants sémantiques (`#pass-status`, `#feedback`, `#telemetry-rows`, etc.).
2. **Tests unitaires en boucle courte (`tests/unit/`)** :
   - Utiliser exclusivement `node:test` et `node:assert/strict`.
   - Importer les modules de `src/` avec des chemins relatifs (`../../src/telemetry.js`).
   - Couvrir systématiquement les cas nominaux, les cas d'erreur (trames vides, tronquées, champs mal formés) et les valeurs limites (`BAT:20` vs `BAT:19`, `TEMP:45` vs `TEMP:46`, `elevationDeg === 15`).
3. **Indépendance et clarté** :
   - Rédiger les intitulés `test("...")` en français, orientés comportement.
   - Garantir l'absence d'état partagé entre tests (recharger `/` dans chaque test Playwright ; fonctions pures sans effet de bord dans les tests unitaires).
4. **Validation finale** :
   - Considérer une tâche terminée uniquement lorsque `npm test` (`test:unit` + `test:e2e`) réussit sans test ignoré ni assertion affaiblie.
