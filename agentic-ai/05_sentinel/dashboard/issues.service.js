// Le navigateur ne parle jamais à l'API GitHub : il lit un instantané sans token,
// produit côté Node par l'outil MCP fetch_github_issues
const DATA_URL = "issues.json";
const REQUEST_TIMEOUT_MS = 5000;

/**
 * Charge l'instantané des issues affiché par le dashboard.
 * @returns {Promise<{repository: string, fetchedAt: string, issues: Array<object>}>}
 * @throws {Error} Message lisible si le fichier est absent, illisible ou trop lent
 */
export async function loadIssueSnapshot() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(DATA_URL, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`Le fichier ${DATA_URL} est introuvable (${response.status}).`);
    }
    const snapshot = await response.json();
    if (!Array.isArray(snapshot.issues)) {
      throw new Error(`Le fichier ${DATA_URL} ne contient pas de liste d'issues.`);
    }
    return snapshot;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error(`Le fichier ${DATA_URL} n'a pas répondu en ${REQUEST_TIMEOUT_MS / 1000} s.`);
    }
    // file:// bloque fetch() : c'est la cause la plus fréquente de TypeError ici
    if (error instanceof TypeError) {
      throw new Error("Impossible de lire les données : ouvre la page via un serveur local (voir MEMORY.md).");
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
