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
   - `npm run test:unit`
   - `npx playwright install --with-deps --only-shell chromium`
   - `npm run test:e2e`
   - En cas d'échec, publie l'artefact `playwright-report/` pendant 7 jours.
3. **Job `deploy-pages`** (`needs: test-and-verify`, uniquement si `test-and-verify` réussit sur `push` vers `main`) :
   - Empaquette uniquement le dossier `src/` (`actions/upload-pages-artifact@v5`) et le déploie sur GitHub Pages.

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
