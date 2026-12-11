---
name: self-hosted-coverage-badge
description: >-
  Set up self-hosted test coverage measurement, SVG badge generation, and
  gh-pages publication in GitHub Actions without third-party services, and
  embed a private-repo-compatible raw=true badge in README.md. Use when the user
  asks to measure coverage in CI, generate a local/SVG coverage badge, or
  publish coverage reports to GitHub Pages without Codecov, Coveralls, or
  Shields.io.
---

# Badge de couverture autonome (sans service tiers)

Skill réutilisable pour mesurer la couverture des tests en CI, générer un badge SVG autonome (et un rapport HTML) à partir d'un fichier LCOV, publier le tout sur la branche `gh-pages` sans polluer l'historique de `main`, et afficher le badge dans `README.md` (compatible dépôts publics et privés).

## Principes directeurs
1. **Zéro service tiers** : pas de Codecov, Coveralls, Code Climate ni d'appel API Shields.io.
2. **Historique `main` propre** : ne jamais commiter le badge SVG sur `main` ; publier sur une branche dédiée `gh-pages`.
3. **Compatible dépôts privés** : référencer le badge dans `README.md` via l'URL directe GitHub avec `?raw=true` (`https://github.com/<OWNER>/<REPO>/raw/gh-pages/badges/coverage.svg?raw=true`) pour éviter les jetons temporaires expirables.
4. **Permissions minimales** : garder `contents: read` sur les jobs de test / PR et réserver `contents: write` au job de publication hors `pull_request`.

## Procédure d'intégration

### 1. Inspecter le dépôt cible
- Identifier `<OWNER>/<REPO>` et la branche par défaut via `git remote -v`.
- Vérifier le runner de tests existant (`node --test`, Vitest, Jest, Pytest, etc.) et s'il produit déjà un rapport `lcov.info`.
- Vérifier `.gitignore` (le dossier `coverage/` et `*.lcov` doivent être ignorés) et l'existence éventuelle d'un workflow `.github/workflows/*.yml` déployant déjà sur GitHub Pages.

### 2. Configurer la génération de couverture (`lcov.info`)
- Pour **Node.js `>= 22`** (`node --test`), configurer un script `test:coverage` créant le dossier `coverage/` avant l'exécution (évite `ENOENT` avec `--test-reporter-destination`) :
  ```json
  "test:coverage": "node -e \"import('node:fs').then(fs => fs.mkdirSync('coverage', { recursive: true }))\" && node --test --experimental-test-coverage --test-coverage-include=\"src/**/*.js\" --test-reporter=spec --test-reporter-destination=stdout --test-reporter=lcov --test-reporter-destination=coverage/lcov.info tests/unit/*.test.js"
  ```
- Pour d'autres écosystèmes (Jest/Vitest, Pytest, etc.), activer simplement le reporter `lcov` vers `coverage/lcov.info` et adapter le chemin passé au script.

### 3. Ajouter le générateur SVG / HTML autonome
- Copier [generate-coverage-badge.mjs](./scripts/generate-coverage-badge.mjs) dans `.github/scripts/generate-coverage-badge.mjs`.
- Ce script sans dépendance externe lit `coverage/lcov.info`, calcule le pourcentage global de lignes couvertes (`LH / LF`, avec repli sur `DA:`), choisit la couleur selon le seuil (`>=90%` `#4c1`, `>=80%` `#97ca00`, `>=70%` `#a4a61d`, `>=60%` `#dfb317`, `>=50%` `#fe7d37`, `<50%` `#e05d44`) et écrit :
  - `coverage/report/badges/coverage.svg`
  - `coverage/report/index.html`
- Ajouter des tests unitaires sur le parseur LCOV et le rendu SVG si le projet utilise `node --test`.

### 4. Configurer GitHub Actions et `README.md`
- Suivre les modèles fournis dans [workflow-and-readme.md](./references/workflow-and-readme.md) :
  1. Exécuter `npm run test:coverage` dans le job de vérification (`test-and-verify`).
  2. Générer le badge/rapport avec `if: ${{ !cancelled() && hashFiles('coverage/lcov.info') != '' }}` et publier l'artefact `coverage-report`.
  3. Ajouter un job `publish-coverage-badge` (`needs: test-and-verify`, `if: github.event_name != 'pull_request'`, `permissions: contents: write`) utilisant `JamesIves/github-pages-deploy-action@v4` vers `branch: gh-pages`.
  4. Si le workflow possède déjà un job `deploy-pages` basé sur `actions/upload-pages-artifact`, fusionner le contenu statique du site et `coverage-report` dans `_site/` + `_site/coverage/` afin de conserver à la fois l'application et le rapport HTML en ligne.
  5. Ajouter le badge cliquable en tête de `README.md` avec `?raw=true`.

## Validation
- Vérifier la validité syntaxique de `package.json` et du workflow YAML modifié.
- Exécuter localement (si le runtime est présent) `npm run test:coverage` puis `node .github/scripts/generate-coverage-badge.mjs`, et vérifier la présence de `coverage/report/badges/coverage.svg` et `coverage/report/index.html`.
- Après push sur `main`, confirmer dans GitHub Actions que `publish-coverage-badge` crée/met à jour la branche `gh-pages` et que le badge s'affiche dans `README.md`.
