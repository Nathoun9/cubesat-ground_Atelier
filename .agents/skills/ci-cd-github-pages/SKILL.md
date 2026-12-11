---
name: ci-cd-github-pages
description: >-
  Maintain and verify compatibility with the GitHub Actions CI/CD workflow
  (.github/workflows/ci-cd.yml) and static GitHub Pages deployment from src/.
  Use when changing scripts, dependencies, Node/Playwright setup, or performing
  pre-push validation.
---

# Pipeline CI/CD et déploiement GitHub Pages

Ce skill décrit le fonctionnement de `.github/workflows/ci-cd.yml` et les vérifications à effectuer avant un push vers `main`.

## Architecture du pipeline
1. **Déclencheurs** : `push` et `pull_request` sur `main`, plus `workflow_dispatch`.
2. **Job `test-and-verify`** (`ubuntu-latest`, Node `24`) :
   - `npm ci`
   - `npm run test:coverage` (génère `coverage/lcov.info`)
   - `node .github/scripts/generate-coverage-badge.mjs coverage/lcov.info coverage/report` (génère `badges/coverage.svg` et `index.html` sans service tiers)
   - `npx playwright install --with-deps --only-shell chromium`
   - `npm run test:e2e`
   - Publie l'artefact `coverage-report` et, en cas d'échec, `playwright-report/`.
3. **Job `publish-coverage-badge`** (`needs: test-and-verify`, hors `pull_request`) :
   - Publie `coverage/report` sur la branche `gh-pages` (`JamesIves/github-pages-deploy-action@v4`) pour le badge `raw=true` du `README.md`.
4. **Job `deploy-pages`** (`needs: test-and-verify`) :
   - Empaquette `src/` + le rapport de couverture dans `_site/` et déploie sur GitHub Pages.

## Liste de contrôle avant push (`main`)
1. Vérifier que le workspace est propre et que `package-lock.json` est à jour si `package.json` a changé (`npm ci`).
2. Vérifier que `src/` reste 100 % autonome en fichiers statiques (HTML/CSS/ES Modules relatifs `./...`) sans dépendance à `node_modules/` ni étape de build absente du workflow.
3. Exécuter la suite complète localement :
   ```bash
   npm test
   ```
4. En cas de divergence entre local et CI (ex. port `4173` déjà occupé localement), noter que `playwright.config.js` met `reuseExistingServer: !process.env.CI` : en CI, Playwright démarre toujours un serveur `http-server` neuf.

## Validation
- `npm test` passe localement sans erreur après la dernière modification.
- Si `.github/workflows/ci-cd.yml` est modifié, vérifier la cohérence des noms de scripts avec `package.json` et des chemins (`src/`, `playwright-report/`).
