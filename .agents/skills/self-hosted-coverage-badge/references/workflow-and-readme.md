# Modèles réutilisables : GitHub Actions & README

## 1. Étapes de génération dans le job de test (`test-and-verify`)

```yaml
      - name: Exécuter les tests avec couverture
        run: npm run test:coverage

      - name: Générer le badge SVG et le rapport HTML
        if: ${{ !cancelled() && hashFiles('coverage/lcov.info') != '' }}
        run: node .github/scripts/generate-coverage-badge.mjs coverage/lcov.info coverage/report

      - name: Publier l'artefact de couverture
        if: ${{ !cancelled() && hashFiles('coverage/report/badges/coverage.svg') != '' }}
        uses: actions/upload-artifact@v7
        with:
          name: coverage-report
          path: coverage/report/
          retention-days: 7
```

## 2. Job de publication sur `gh-pages` (sans polluer `main`)

```yaml
  publish-coverage-badge:
    needs: test-and-verify
    if: github.event_name != 'pull_request'
    runs-on: ubuntu-latest
    timeout-minutes: 10
    permissions:
      contents: write
    concurrency:
      group: "gh-pages-badge"
      cancel-in-progress: false
    steps:
      - name: Récupérer les sources
        uses: actions/checkout@v7

      - name: Télécharger le rapport et le badge
        uses: actions/download-artifact@v7
        with:
          name: coverage-report
          path: coverage/report

      - name: Publier sur gh-pages
        uses: JamesIves/github-pages-deploy-action@v4
        with:
          branch: gh-pages
          folder: coverage/report
          clean: true
```

## 3. Intégration optionnelle avec `actions/deploy-pages`

Si le dépôt déploie déjà un site statique (ex. `src/` ou `dist/`) via `actions/deploy-pages`, fusionner les deux dans un répertoire temporaire `_site/` :

```yaml
      - name: Préparer _site/ avec le site et /coverage/
        run: |
          mkdir -p _site/coverage
          cp -r src/* _site/

      - name: Télécharger le rapport de couverture
        uses: actions/download-artifact@v7
        with:
          name: coverage-report
          path: _site/coverage
```

## 4. Badge dans `README.md`

Remplacer `<OWNER>` et `<REPO>` par les valeurs du dépôt (le paramètre `?raw=true` garantit l'affichage même sur dépôt privé) :

```markdown
[![Test Coverage](https://github.com/<OWNER>/<REPO>/raw/gh-pages/badges/coverage.svg?raw=true)](https://<OWNER>.github.io/<REPO>/coverage/)
```
