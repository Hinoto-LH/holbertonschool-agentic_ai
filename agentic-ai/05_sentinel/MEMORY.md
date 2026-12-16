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
- Prochaine étape : coder le dashboard (Vanilla JS) à partir des issues récupérées.
