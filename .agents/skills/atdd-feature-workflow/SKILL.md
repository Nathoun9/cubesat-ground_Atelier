---
name: atdd-feature-workflow
description: >-
  Guide the double-loop Acceptance Test-Driven Development (ATDD) workflow for
  this CubeSat ground station project using Playwright E2E acceptance tests and
  Node.js native unit tests. Use when implementing a new feature, user story,
  telemetry format extension, or bug fix starting from acceptance criteria.
---

# Workflow ATDD (Double Boucle)

Appliquer cette procédure pour toute évolution fonctionnelle ou correction de bug sur `cubesat-ground-mvp`.

## Étapes

### 1. Formaliser les critères d'acceptation
- Traduire le besoin opérateur en scénarios **Given / When / Then** (contexte initial, action utilisateur/trame, résultat observable dans le DOM ou retour d'erreur).
- Identifier ce qui relève :
  - du **domaine pur** (`src/telemetry.js` : parsing `v1`/`v2`, validations, alertes, fenêtre de passage),
  - de l'**interface et du DOM** (`src/index.html`, `src/app.js`, `src/styles.css`).
- Voir le modèle dans [atdd-scenario-template.md](./examples/atdd-scenario-template.md).

### 2. Boucle externe — RED (Test d'acceptation Playwright)
1. Ajouter ou mettre à jour le scénario d'acceptation dans `tests/e2e/station.spec.js` (ou un nouveau fichier `tests/e2e/*.spec.js`) avec des étapes `test.step("Given ...", ...)` / `When` / `Then`.
2. Exécuter uniquement le test ciblé pour confirmer qu'il échoue pour la bonne raison (comportement absent ou erroné) :
   ```bash
   npx playwright test tests/e2e/station.spec.js
   ```

### 3. Boucle interne — TDD (`node --test` → `src/`)
1. Pour chaque règle métier ou cas limite (trame tronquée, champ manquant, seuil `BAT < 20` ou `TEMP > 45`, élévation limite), écrire d'abord un test unitaire en échec dans `tests/unit/telemetry.test.js`.
2. Vérifier l'échec avec :
   ```bash
   npm run test:unit
   ```
3. Implémenter le code minimal dans `src/telemetry.js` pour passer au vert, puis relancer `npm run test:unit`.
4. Brancher le rendu et les événements DOM dans `src/app.js` / `src/index.html` si le scénario d'acceptation l'exige.

### 4. Boucle externe — GREEN et Refactoring
1. Lancer le test d'acceptation Playwright puis toute la suite :
   ```bash
   npm test
   ```
2. Refactorer le code et les tests (lisibilité, suppression de duplication, séparation domaine/DOM) sans changer le comportement.
3. Revalider `npm test` après le dernier refactoring.

## Critères de validation
- Le test Playwright d'acceptation a été observé **en échec** avant l'implémentation, puis **vert** après.
- Tous les tests `npm run test:unit` et `npm run test:e2e` passent sans test ignoré ni assertion affaiblie.
- Aucune logique métier pure n'a été couplée au DOM dans `src/app.js`.
