import { readFileSync } from 'node:fs';

const TASKS_FILE = 'tasks.json';
const INTERVAL_MS = 5000;

// EF-09 : ISO 8601 en UTC, à la seconde près.
function timestamp() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

// ENF-06 et ENF-07 : INFO sur stdout, WARN et ERROR sur stderr.
function log(level, message) {
  const line = `[${timestamp()}] ${level} ${message}`;
  if (level === 'INFO') {
    console.log(line);
  } else {
    console.error(line);
  }
}

// EF-08 : renvoie la raison de l'invalidité, ou null si l'élément est valide.
function invalidReason(task) {
  if (task === null || typeof task !== 'object' || Array.isArray(task)) {
    return 'objet attendu';
  }
  if (!Object.hasOwn(task, 'id')) return 'id manquant';
  if (!Number.isInteger(task.id)) return 'id invalide';
  if (!Object.hasOwn(task, 'action') || task.action === '') return 'action manquante';
  if (typeof task.action !== 'string') return 'action invalide';
  if (!Object.hasOwn(task, 'status')) return 'status manquant';
  if (typeof task.status !== 'string') return 'status invalide';
  return null;
}

// EF-03 : le fichier est relu depuis le disque à chaque cycle.
function readTasks() {
  let content;
  try {
    content = readFileSync(TASKS_FILE, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') {
      log('ERROR', `Fichier ${TASKS_FILE} introuvable`);
    } else {
      log('ERROR', `Fichier ${TASKS_FILE} illisible`);
    }
    return null;
  }

  if (content.trim() === '') {
    log('WARN', `Fichier ${TASKS_FILE} vide`);
    return null;
  }

  let data;
  try {
    data = JSON.parse(content);
  } catch (err) {
    const detail = err.message ? ` : ${err.message}` : '';
    log('ERROR', `JSON invalide dans ${TASKS_FILE}${detail}`);
    return null;
  }

  if (!Array.isArray(data)) {
    log('ERROR', 'Format invalide : un tableau de tâches est attendu');
    return null;
  }

  return data;
}

// EF-04 à EF-08 : premier élément valide au statut `pending`, dans l'ordre du tableau.
function cycle() {
  const tasks = readTasks();
  if (tasks === null) return;

  for (const [index, task] of tasks.entries()) {
    const reason = invalidReason(task);
    if (reason !== null) {
      log('WARN', `Tâche ignorée (index ${index}) : ${reason}`);
      continue;
    }
    if (task.status === 'pending') {
      log('INFO', `Tâche #${task.id} en attente : ${task.action}`);
      return;
    }
  }

  log('INFO', 'Aucune tâche en attente');
}

let timer;
let stopping = false;

// ENF-05 : arrêt propre sur SIGTERM (docker stop) ou SIGINT (Ctrl+C).
function stop() {
  if (stopping) return;
  stopping = true;
  clearInterval(timer);
  log('INFO', 'Arrêt du service');
  process.exit(0);
}

process.on('SIGTERM', stop);
process.on('SIGINT', stop);

log('INFO', `Démarrage : surveillance de ${TASKS_FILE} toutes les 5 s`);
cycle(); // EF-02 : premier cycle immédiat.
timer = setInterval(cycle, INTERVAL_MS); // ENF-01 et EF-07.
