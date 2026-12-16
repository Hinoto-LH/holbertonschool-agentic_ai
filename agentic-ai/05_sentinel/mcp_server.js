import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { join } from "node:path";
import { fetchRecentIssues } from "./github.service.js";

// 1. Chargement du .env
// Chemin relatif au script et non au dossier courant : le client MCP lance le serveur depuis n'importe où
try {
  process.loadEnvFile(join(import.meta.dirname, ".env"));
} catch {
  // Pas de .env : le serveur démarre quand même, et l'outil signalera le token manquant
  console.error("Avertissement : fichier .env introuvable, GITHUB_TOKEN doit venir de l'environnement.");
}

// 2. Initialisation du Serveur
const server = new Server(
  { name: "sentinel-github", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

// 3. Déclaration des Outils
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "fetch_github_issues",
        description: "Récupère les 5 issues ouvertes les plus récentes d'un dépôt GitHub (sans les pull requests).",
        inputSchema: {
          type: "object",
          properties: {
            owner: { type: "string", description: "Propriétaire du dépôt (ex: octocat)" },
            repo: { type: "string", description: "Nom du dépôt (ex: hello-world)" }
          },
          required: ["owner", "repo"]
        }
      }
    ]
  };
});

// 4. Exécution de la logique
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name === "fetch_github_issues") {
    const token = process.env.GITHUB_TOKEN;
    if (!token) {
      return errorResult("Erreur: GITHUB_TOKEN est absent. Renseigne-le dans le fichier .env de 05_sentinel/.");
    }

    const { owner, repo } = request.params.arguments ?? {};
    try {
      const issues = await fetchRecentIssues(owner, repo, token);
      return {
        content: [{ type: "text", text: JSON.stringify(issues, null, 2) }]
      };
    } catch (error) {
      return errorResult(`Erreur: ${error.message}`);
    }
  }

  return errorResult(`Erreur: outil inconnu "${request.params.name}"`);
});

function errorResult(message) {
  return {
    content: [{ type: "text", text: message }],
    isError: true,
  };
}

// 5. Démarrage du serveur sur stdio
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("MCP Server sentinel-github démarré et en écoute sur stdio");
}

main().catch((error) => {
  console.error("Erreur fatale:", error.message);
  process.exit(1);
});
