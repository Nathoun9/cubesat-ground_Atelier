---
name: node-unit-testing
description: >-
  Write and execute fast native Node.js unit tests using node:test and
  node:assert/strict in tests/unit/. Use when testing pure ES module functions
  in src/telemetry.js, boundary conditions, malformed inputs, or regression fixes
  during the ATDD inner loop.
---

# Tests unitaires natifs Node.js (`node --test`)

Ce projet utilise exclusivement le runner natif Node.js (`node:test` et `node:assert/strict`) sans framework tiers.

## Commandes
- Exécuter tous les tests unitaires :
  ```bash
  npm run test:unit
  ```
- Exécuter les tests unitaires avec mesure de couverture LCOV sur `src/` :
  ```bash
  npm run test:coverage
  ```
- Filtrer par nom de test (boucle TDD rapide) :
  ```bash
  node --test --test-name-pattern="trame v2" tests/unit/telemetry.test.js
  ```
- Mode watch pendant l'implémentation :
  ```bash
  node --test --watch tests/unit/*.test.js
  ```

## Règles de conception des tests (`tests/unit/`)
- Importer les fonctions métier pures depuis `../../src/telemetry.js` (ESM natif).
- Utiliser `assert.equal`, `assert.deepEqual` et `assert.throws` depuis `node:assert/strict`.
- Couvrir systématiquement pour chaque règle métier :
  - **Cas nominaux** : formats `v1` et `v2` (`SOLAR:0` et `SOLAR:1`, `MODE` renseigné ou absent).
  - **Valeurs limites** :
    - Batterie : `BAT:19` (`alert: true`) vs `BAT:20` (`alert: false`).
    - Température : `TEMP:45` (`alert: false`) vs `TEMP:46` (`alert: true`).
    - Fenêtre de passage : `evaluatePassWindow(15, 15).visible === true` vs `14.9` (`false`).
  - **Entrées invalides / tronquées** : chaîne vide, espaces, absence de `|`, champ sans `:`, identifiant satellite manquant, champ obligatoire manquant (`BAT` ou `TEMP` absent), élévation `NaN` ou non numérique.

## Validation
- Confirmer que chaque nouveau test unitaire échoue avant la modification de `src/telemetry.js`, puis passe avec `npm run test:unit`.
