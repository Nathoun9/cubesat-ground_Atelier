# AGENTS.md — Station Sol CubeSat 3U (MVP)

## Vue d'ensemble et stack technique
- **Application** : station sol CubeSat 3U statique en **Vanilla JavaScript (ES Modules)**, sans bundler ni étape de build.
- **Runtime** : Node.js `>= 22` (`"type": "module"` dans `package.json`, Node `24` en CI).
- **Serveur local** : `http-server` servant directement le dossier `src/` sur `http://127.0.0.1:4173`.
- **Tests unitaires** : runner natif Node.js (`node --test` + `node:assert/strict`) dans `tests/unit/`.
- **Tests fonctionnels / d'acceptation (E2E)** : `@playwright/test` dans `tests/e2e/` (`playwright.config.js`).
- **CI/CD** : GitHub Actions (`.github/workflows/ci-cd.yml`) exécutant `test-and-verify` (`test:unit` puis `test:e2e`), puis déployant `src/` tel quel sur **GitHub Pages** (`deploy-pages`) sur `push` vers `main`.

## Commandes du projet
- `npm ci` : installer les dépendances à l'identique du `package-lock.json`.
- `npm start` : démarrer l'application en local (`http://127.0.0.1:4173`).
- `npm run test:unit` : exécuter les tests unitaires (`node --test tests/unit/*.test.js`).
- `npm run test:coverage` : exécuter les tests unitaires avec mesure de couverture LCOV (`coverage/lcov.info`).
- `npm run test:e2e` : exécuter les tests Playwright (`playwright test`).
- `npm test` : enchaîner `test:unit` puis `test:e2e` (porte d'entrée avant tout push).

## Méthode de travail : ATDD (Acceptance Test-Driven Development)
Toute nouvelle fonctionnalité, évolution de format ou correction de bug suit la **double boucle ATDD** :
1. **Spécifier par l'acceptation (Given / When / Then)** : formaliser le comportement attendu côté opérateur avant d'écrire du code applicatif.
2. **Boucle externe — Rouge (`tests/e2e/`)** : écrire ou adapter le test d'acceptation Playwright dans `tests/e2e/*.spec.js` et vérifier qu'il échoue pour la bonne raison.
3. **Boucle interne — TDD (`tests/unit/` → `src/`)** :
   - Écrire les tests unitaires `node --test` dans `tests/unit/` pour les règles métier pures (parseur, seuils, calculs de passage, cas limites).
   - Implémenter le code minimal dans `src/` pour faire passer les tests unitaires, puis brancher l'interface si nécessaire.
4. **Boucle externe — Vert (`npm test`)** : vérifier que `npm run test:unit` et `npm run test:e2e` passent intégralement.
5. **Refactorer** : nettoyer le code et les tests sans modifier le comportement, puis relancer `npm test`.

## Contraintes d'architecture et garde-fous
- Ne pas introduire de transpilation, bundler ou dépendance runtime dans `src/` sans adapter `package.json` et `.github/workflows/ci-cd.yml` (le job `deploy-pages` publie `src/` directement).
- Toujours utiliser des imports ES Modules relatifs avec extension explicite (ex. `./telemetry.js`).
- Ne jamais modifier ou assouplir une assertion de test pour faire passer un test en échec : corriger l'implémentation ou discuter la spécification.
- Consulter les skills du workspace dans `.agents/skills/` selon la tâche (`atdd-feature-workflow`, `playwright-e2e-testing`, `node-unit-testing`, `ci-cd-github-pages`, `self-hosted-coverage-badge`).
