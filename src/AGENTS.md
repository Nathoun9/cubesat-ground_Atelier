# AGENTS.md — Code source applicatif (`src/`)

## Portée et structure
- `src/index.html` : structure sémantique et points d'accroche UI de la station sol.
- `src/styles.css` : feuille de styles statique.
- `src/telemetry.js` : logique métier pure (décodage de trames `v1`/`v2`, règles d'alerte, fenêtre de passage).
- `src/app.js` : orchestration DOM, écouteurs d'événements et rendu du journal de télémétrie via `initApp(doc = document)`.

## Règles de conception
- **Séparation domaine / DOM** : toute logique métier pure (parsing, validation, seuils, calculs) doit rester dans `src/telemetry.js` (ou un module pur dédié) sans aucune référence à `document` ou `window`, afin d'être testable directement avec `node --test`.
- **Compatibilité navigateur statique** :
  - Vanilla JS uniquement (ES Modules natifs, extensions `.js` explicites dans les `import`).
  - Aucune API Node.js ni chemin absolu dans `src/` (le dossier est servi directement par `http-server` et déployé à la racine de GitHub Pages).
  - Conserver des chemins relatifs (`./styles.css`, `./app.js`).
- **Contrats métier de télémétrie** :
  - Trame `v1` : `SAT1|BAT:85|TEMP:21|MODE:NOMINAL`.
  - Trame `v2` : `V2|SAT1|BAT:64|TEMP:28|SOLAR:1|MODE:PAYLOAD`.
  - Alerte (`alert: true`) : batterie `< 20` ou température `> 45` (ou valeurs invalides si la validation le prévoit).
  - Fenêtre de passage : `elevationDeg >= minElevationDeg` (défaut `15°`).
- **Accessibilité et testabilité Playwright** :
  - Conserver les attributs sémantiques (`role="status"`, `<label for=...>`, `<button type="submit">`) et les identifiants stables utilisés par les tests d'acceptation (`#elevation-input`, `#pass-status`, `#telemetry-form`, `#telemetry-input`, `#feedback`, `#telemetry-rows`).
- **Discipline ATDD** : ne modifier `src/` qu'en réponse à un test d'acceptation ou unitaire en échec (phase *Green*) ou lors d'un refactoring à tests verts.
