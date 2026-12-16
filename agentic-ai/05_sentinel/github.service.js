const GITHUB_API_URL = "https://api.github.com";
const REQUEST_TIMEOUT_MS = 10000;
const MAX_ISSUES = 5;
// L'API mélange issues et pull requests : on en demande plus pour en garder 5 après filtrage
const PER_PAGE = 100;
// Caractères autorisés par GitHub dans un nom de compte ou de dépôt
const NAME_PATTERN = /^[A-Za-z0-9_.-]{1,100}$/;

/**
 * Récupère les issues ouvertes les plus récentes d'un dépôt, sans les pull requests.
 * @param {string} owner - Propriétaire du dépôt (compte ou organisation)
 * @param {string} repo - Nom du dépôt
 * @param {string} token - Token GitHub, utilisé uniquement dans l'en-tête Authorization
 * @returns {Promise<Array<{number: number, title: string, author: string, labels: string[], createdAt: string, url: string}>>}
 * @throws {Error} Message lisible, qui ne contient jamais le token
 */
export async function fetchRecentIssues(owner, repo, token) {
  validateName(owner, "owner");
  validateName(repo, "repo");

  const url = `${GITHUB_API_URL}/repos/${owner}/${repo}/issues?state=open&sort=created&direction=desc&per_page=${PER_PAGE}`;
  const response = await requestWithTimeout(url, token);

  if (!response.ok) {
    throw new Error(describeHttpError(response, owner, repo));
  }

  const items = await response.json();
  return items
    .filter((item) => !item.pull_request)
    .slice(0, MAX_ISSUES)
    .map(toIssueSummary);
}

function validateName(value, field) {
  // "." et ".." passeraient le motif mais remonteraient dans le chemin de l'URL
  if (typeof value !== "string" || !NAME_PATTERN.test(value) || /^\.+$/.test(value)) {
    throw new Error(`Paramètre "${field}" invalide : lettres, chiffres, "-", "_" et "." uniquement.`);
  }
}

async function requestWithTimeout(url, token) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.v3+json",
      },
      signal: controller.signal,
    });
  } catch (error) {
    // On ne relaie pas l'erreur brute : seul le type de panne est utile à l'utilisateur
    if (error.name === "AbortError") {
      throw new Error(`Réseau indisponible : GitHub n'a pas répondu en ${REQUEST_TIMEOUT_MS / 1000} s.`);
    }
    throw new Error("Réseau indisponible : impossible de joindre l'API GitHub.");
  } finally {
    clearTimeout(timer);
  }
}

function describeHttpError(response, owner, repo) {
  const { status } = response;
  if (status === 401) {
    return "GitHub a refusé l'authentification (401) : le token GITHUB_TOKEN est invalide ou expiré.";
  }
  if (status === 403 || status === 429) {
    const reset = response.headers.get("x-ratelimit-reset");
    const resumeAt = reset ? new Date(Number(reset) * 1000).toLocaleTimeString("fr-FR") : "inconnue";
    return `Limite de requêtes GitHub atteinte (${status}). Reprise possible à : ${resumeAt}.`;
  }
  if (status === 404) {
    return `Dépôt ${owner}/${repo} introuvable (404), ou privé et inaccessible avec ce token.`;
  }
  return `GitHub a répondu ${status} pour ${owner}/${repo}.`;
}

function toIssueSummary(issue) {
  return {
    number: issue.number,
    title: issue.title,
    author: issue.user?.login ?? "inconnu",
    labels: issue.labels.map((label) => (typeof label === "string" ? label : label.name)),
    createdAt: issue.created_at,
    url: issue.html_url,
  };
}
