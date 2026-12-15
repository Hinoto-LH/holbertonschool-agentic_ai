# MCP_SETUP : déploiement du serveur CRM

## Résultat

| Élément demandé | Valeur |
|---|---|
| **Nom du serveur MCP configuré** | `crm-server` |
| **Tool CRM détecté** | `get_customer_status` (paramètre obligatoire : `email`) |
| **Statut** | ✔ connected, 1 tool |

## Environnement

| | |
|---|---|
| Agent | **Claude Code** v2.1.292 (Opus 5.5), utilisé à la place de GitHub Copilot |
| Système | macOS |
| Node.js | v25.9.0 |
| SDK MCP | `@modelcontextprotocol/sdk` 1.32.2, celui du Starter Kit (aucune migration) |
| `package.json` | `"type": "module"` présent ✅ |

## Configuration

Claude Code lit les serveurs MCP d'un projet dans **`.mcp.json`**, à la racine du dossier où il est lancé. C'est l'équivalent du `.vscode/mcp.json` de Copilot, avec la clé `mcpServers` :

```json
{
  "mcpServers": {
    "crm-server": {
      "command": "/usr/bin/env",
      "args": ["node", "/Users/hinoto/holbertonschool-agentic_ai/agentic-ai/04_mcp/mcp_server.js"]
    }
  }
}
```

- **`command`** ne contient qu'un seul programme : `/usr/bin/env`.
- **`args`** contient chaque mot suivant dans sa propre case : `node`, puis le chemin **absolu** du serveur. Claude Code lance le serveur sans passer par un shell : personne ne découpe la ligne aux espaces.
- Le transport est **`stdio`** : le client et le serveur échangent des messages JSON-RPC par l'entrée et la sortie standard, sans réseau ni port.

## Vérification

### 1. Liste des serveurs (`/mcp`)

```text
Status:           ✔ connected
Command:          /usr/bin/env node /Users/hinoto/holbertonschool-agentic_ai/agentic-ai/04_mcp/mcp_server.js
Config location:  /Users/hinoto/holbertonschool-agentic_ai/agentic-ai/04_mcp/.mcp.json
Capabilities:     tools
Tools:            1 tool
```

### 2. Liste des Tools (`/mcp` → View tools)

```text
Tools for crm-server
1 tool
❯ get_customer_status
```

### 3. Question à l'agent

> Quels sont les outils externes (MCP) auxquels tu as accès ?

**Résumé de sa réponse :**

- **Serveur local du projet :** `crm-server`, avec un seul outil, `get_customer_status`, que l'agent relie de lui-même au module `04_mcp`.
- **Connecteurs du compte claude.ai :** Gmail et Claude Docs (utilisables), ainsi que Google Calendar, Google Drive, Canva et Postman (connexion requise).
- Il distingue ces outils MCP de ses **outils intégrés** (Bash, Read, Edit…), qui ne sont pas des MCP.
- Il termine par une **proposition**, sans agir seul : « Tu veux que je teste `get_customer_status` sur le `crm-server` ? »

## Constat

Le serveur CRM est **déployé, connecté et reconnu** par l'agent. Le nom affiché est `crm-server`, celui de la configuration, et non `crm-mock-server`, le nom que le serveur se donne dans son code : c'est la clé du `.mcp.json` qui identifie le serveur côté client.

L'agent ne voit pas seulement le serveur du projet : il liste **tous** les serveurs MCP de la session, y compris les connecteurs du compte. Chaque serveur branché élargit ce que l'agent peut faire, d'où l'importance de contrôler ce qui est connecté.

## Le Human-in-the-Loop, observé pendant l'installation

1. **Au premier lancement**, Claude Code a détecté le `.mcp.json` et a demandé l'autorisation **avant** de démarrer le serveur : « MCP servers may execute code or access system resources. All tool calls require approval. » L'option sélectionnée par défaut était « Continue without using this MCP server ».
2. **Le refus a été mémorisé.** Ce choix par défaut a été validé par erreur : `crm-server` a disparu de `/mcp`, et la question n'a plus été posée. `claude mcp reset-project-choices` n'a pas suffi, car le refus était inscrit dans les réglages locaux du dépôt (`.claude/settings.local.json`, clé `disabledMcpjsonServers`). Une fois `crm-server` retiré de cette liste, la question est revenue.
3. **Approbation ciblée.** L'option « Use this MCP server » a été choisie plutôt que « Use this and all future MCP servers in this project », qui aurait approuvé d'avance tout serveur ajouté plus tard au dépôt.
4. **Chaque appel d'outil** reste soumis à approbation : l'agent propose de tester l'outil, le développeur décide.

L'IA propose, le développeur dispose.
