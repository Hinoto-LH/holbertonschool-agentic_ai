# MÉMOIRE PROJET : Sentinel le créateur de dashboard

## 🛠️ Stack & Conventions
- Environnement : Vanilla JS et HTML/CSS pur.

## 📐 Décisions Architecturales (2026-12-15)
- On n'utilisera pas de frameworks (React/Vue) car c'est beaucoup trop lourd, on recherche la performance.
- le token GitHub sera protégé dans un .env pour éviter qu'il soit divulgé et caché par un .gitignore

## 📐 Décisions Architecturales (2026-12-16)
- Serveur MCP `sentinel-github` (`mcp_server.js`), même API du SDK que le projet 4 (Server, setRequestHandler, StdioServerTransport).
- Les appels à l'API GitHub sont isolés dans `github.service.js` (validation de owner/repo, délai de 10 s, erreurs 401/403/429/404/réseau).
- Le `.env` est chargé avec `process.loadEnvFile()` (natif, Node ≥ 21.7) : pas de dotenv.
- Dépendance npm : `@modelcontextprotocol/sdk` (^1.32.2), nécessaire pour parler le protocole MCP.

## 📊 État Actuel & Prochaine Étape
- Fait : CLAUDE.md MEMORY.md et CODING_STANDARDS.md
- Fait : serveur MCP avec l'outil `fetch_github_issues` (5 issues ouvertes les plus récentes, sans les PR), configs `.vscode/mcp.json` et `.mcp.json`, `.env.example`.
- Fait (2026-12-16) : outil `fetch_github_issues` testé avec succès sur `octocat/Hello-World` (5 issues renvoyées : numéro, titre, auteur, labels, date, URL).
- Fait (2026-12-16) : dashboard `dashboard/` pour `microsoft/vscode` (index.html, style.css, app.js, issues.service.js, issues.json). Indicateurs + tableau des 5 issues, états chargement/erreur/vide, responsive (cartes sous 700 px), mode sombre.
- Prochaine étape : générer `issues.json` automatiquement (script Node qui réutilise `github.service.js`) au lieu de le recopier depuis la sortie de l'outil MCP.

## 📐 Décisions Architecturales (dashboard, 2026-12-16)
- Le navigateur ne contacte jamais l'API GitHub : il lit `dashboard/issues.json`, un instantané sans token issu de `fetch_github_issues`.
- Données GitHub insérées avec `textContent` ; les liens ne sont acceptés que s'ils commencent par `https://github.com/`.
- Lancement : `cd dashboard && python3 -m http.server 8000`, puis ouvrir http://localhost:8000 (`fetch()` est bloqué en `file://`).
- Règle (CLAUDE.md) : Sentinel ne lit, n'affiche ni ne modifie jamais `.env` ; en cas de doute sur le token, il prévient l'utilisateur.
