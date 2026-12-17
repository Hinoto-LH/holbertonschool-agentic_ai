# Watcher de tâches `pending`

Ce service lit `tasks.json` toutes les 5 secondes. Il affiche dans la console l'action de la première tâche au statut `pending`. Il ne fait que lire : il n'exécute aucune action et n'écrit jamais dans le fichier.

La spécification complète se trouve dans [`specifications.md`](specifications.md).

## Prérequis

Docker seul, avec Docker Compose. Aucune autre installation n'est nécessaire sur l'hôte.

## Démarrer le service

Depuis la racine du projet (`06_agent_workflows/`) :

```bash
docker compose up --build
```

Cette commande construit l'image, puis lance le service au premier plan. Les journaux s'affichent directement dans le terminal.

Exemple de sortie avec le fichier fourni :

```
[2026-12-16T14:46:00Z] INFO Démarrage : surveillance de tasks.json toutes les 5 s
[2026-12-16T14:46:00Z] INFO Tâche #1 en attente : sync_database
[2026-12-16T14:46:05Z] INFO Tâche #1 en attente : sync_database
```

## Modifier les tâches

Modifiez `tasks.json` sur l'hôte. Le cycle suivant lit la nouvelle version, sans reconstruire l'image ni redémarrer le conteneur.

Le dossier du projet est monté en lecture seule dans `/data`. Le service ne peut donc pas modifier `tasks.json`.

## Consulter les journaux

Les lignes `INFO` vont sur la sortie standard. Les lignes `WARN` et `ERROR` vont sur la sortie d'erreur. Les deux apparaissent dans :

```bash
docker logs -f tasks-watcher
```

## Arrêter le service

- Au premier plan : `Ctrl+C`.
- Depuis un autre terminal : `docker stop tasks-watcher`.

Le service affiche `INFO Arrêt du service`, puis il s'arrête avec le code de sortie 0.

Pour supprimer le conteneur :

```bash
docker compose down
```

## Messages possibles

| Niveau | Message |
|---|---|
| `INFO` | `Démarrage : surveillance de tasks.json toutes les 5 s` |
| `INFO` | `Tâche #<id> en attente : <action>` |
| `INFO` | `Aucune tâche en attente` |
| `INFO` | `Arrêt du service` |
| `WARN` | `Fichier tasks.json vide` |
| `WARN` | `Tâche ignorée (index N) : <raison>` |
| `ERROR` | `Fichier tasks.json introuvable` |
| `ERROR` | `Fichier tasks.json illisible` |
| `ERROR` | `JSON invalide dans tasks.json : <détail>` |
| `ERROR` | `Format invalide : un tableau de tâches est attendu` |

Les raisons possibles d'une tâche ignorée sont : `objet attendu`, `id manquant`, `id invalide`, `action manquante`, `action invalide`, `status manquant` et `status invalide`.

Aucune erreur n'arrête le service : il réessaie au cycle suivant.
