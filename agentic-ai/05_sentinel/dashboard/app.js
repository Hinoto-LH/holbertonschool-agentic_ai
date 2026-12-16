import { loadIssueSnapshot } from "./issues.service.js";

// Un lien venu des données externes ne doit pouvoir mener que vers GitHub (pas de javascript:)
const ALLOWED_LINK_PREFIX = "https://github.com/";
const DATE_FORMAT = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" });
const RELATIVE_FORMAT = new Intl.RelativeTimeFormat("fr-FR", { numeric: "auto" });

const elements = {
  status: document.getElementById("status"),
  repoName: document.getElementById("repo-name"),
  fetchedAt: document.getElementById("fetched-at"),
  summary: document.getElementById("summary"),
  issues: document.getElementById("issues"),
  rows: document.getElementById("issue-rows"),
  statCount: document.getElementById("stat-count"),
  statAuthors: document.getElementById("stat-authors"),
  statUnlabeled: document.getElementById("stat-unlabeled"),
  statLatest: document.getElementById("stat-latest"),
};

async function init() {
  try {
    const snapshot = await loadIssueSnapshot();
    renderHeader(snapshot);
    if (snapshot.issues.length === 0) {
      showStatus("Aucune issue ouverte pour ce dépôt.", "empty");
      return;
    }
    renderSummary(snapshot.issues);
    renderRows(snapshot.issues);
    elements.status.hidden = true;
    elements.summary.hidden = false;
    elements.issues.hidden = false;
  } catch (error) {
    console.error("Dashboard :", error.message);
    showStatus(error.message, "error");
  }
}

function showStatus(message, state) {
  elements.status.textContent = message;
  elements.status.dataset.state = state;
  elements.status.hidden = false;
}

function renderHeader({ repository, fetchedAt }) {
  elements.repoName.textContent = repository ?? "dépôt inconnu";
  elements.fetchedAt.textContent = formatDate(fetchedAt);
  elements.fetchedAt.dateTime = fetchedAt ?? "";
}

function renderSummary(issues) {
  const authors = new Set(issues.map((issue) => issue.author));
  const unlabeled = issues.filter((issue) => issue.labels.length === 0).length;
  const latest = issues.reduce((a, b) => (a.createdAt > b.createdAt ? a : b));

  elements.statCount.textContent = String(issues.length);
  elements.statAuthors.textContent = String(authors.size);
  elements.statUnlabeled.textContent = `${unlabeled} / ${issues.length}`;
  elements.statLatest.textContent = formatRelative(latest.createdAt);
}

function renderRows(issues) {
  const rows = issues.map(createRow);
  elements.rows.replaceChildren(...rows);
}

function createRow(issue) {
  const row = document.createElement("tr");
  row.append(
    createCell(`#${issue.number}`, "N°", "cell-number"),
    createTitleCell(issue),
    createCell(issue.author, "Auteur"),
    createLabelsCell(issue.labels),
    createDateCell(issue.createdAt),
  );
  return row;
}

function createCell(text, heading, className = "") {
  const cell = document.createElement("td");
  cell.textContent = text;
  // Sert d'intitulé quand le tableau passe en cartes sur mobile
  cell.dataset.heading = heading;
  if (className) cell.className = className;
  return cell;
}

function createTitleCell(issue) {
  const cell = createCell("", "Titre", "cell-title");
  if (!isSafeLink(issue.url)) {
    cell.textContent = issue.title;
    return cell;
  }
  const link = document.createElement("a");
  link.href = issue.url;
  link.textContent = issue.title;
  link.rel = "noopener noreferrer";
  link.target = "_blank";
  cell.append(link);
  return cell;
}

function createLabelsCell(labels) {
  const cell = createCell("", "Labels");
  if (labels.length === 0) {
    const none = document.createElement("span");
    none.className = "label-none";
    none.textContent = "aucun";
    cell.append(none);
    return cell;
  }
  const chips = labels.map((name) => {
    const chip = document.createElement("span");
    chip.className = "label-chip";
    chip.textContent = name;
    return chip;
  });
  cell.append(...chips);
  return cell;
}

function createDateCell(isoDate) {
  const cell = createCell("", "Créée");
  const time = document.createElement("time");
  time.dateTime = isoDate;
  time.textContent = formatRelative(isoDate);
  time.title = formatDate(isoDate);
  cell.append(time);
  return cell;
}

function isSafeLink(url) {
  return typeof url === "string" && url.startsWith(ALLOWED_LINK_PREFIX);
}

function formatDate(isoDate) {
  const date = new Date(isoDate);
  return Number.isNaN(date.getTime()) ? "date inconnue" : DATE_FORMAT.format(date);
}

function formatRelative(isoDate) {
  const minutes = Math.round((new Date(isoDate) - Date.now()) / 60000);
  if (Number.isNaN(minutes)) return "date inconnue";
  if (Math.abs(minutes) < 60) return RELATIVE_FORMAT.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return RELATIVE_FORMAT.format(hours, "hour");
  return RELATIVE_FORMAT.format(Math.round(hours / 24), "day");
}

init();
