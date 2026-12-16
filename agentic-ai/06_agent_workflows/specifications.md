# Spécification fonctionnelle : Watcher de tâches `pending`

## 1. Objectif

Un service lit `tasks.json` toutes les 5 secondes et affiche dans la console l'action de la première tâche au statut `pending`. Il tourne en continu dans un conteneur Docker.

## 2. Périmètre

**Inclus**
- Lecture périodique de `tasks.json`.
- Recherche de la première tâche au statut `pending`.
- Affichage de son action dans la console, avec un horodatage.
- Gestion des erreurs liées au fichier et à son contenu, sans arrêt du service.
- Livraison sous Docker.

**Exclus**
- Exécuter l'action. Le service affiche, il n'exécute rien.
- Modifier `tasks.json`. Le service ne change aucun statut et n'écrit jamais dans le fichier.
- Trier les tâches par `id` ou par priorité.
- Exposer une interface HTTP ou envoyer des notifications.
- Persister un état entre deux cycles ou entre deux redémarrages.

## 3. Données d'entrée

- **Source** : un fichier `tasks.json` à la racine du projet, monté dans le conteneur. Une modification faite sur l'hôte doit être visible par le service sans reconstruire l'image ni redémarrer le conteneur.
- **Encodage** : UTF-8.
- **Structure** : la racine est un tableau JSON. Chaque élément est un objet qui contient :

| Champ | Type | Obligatoire | Règle |
|---|---|---|---|
| `id` | entier | oui | Sert d'identifiant dans les messages. |
| `action` | chaîne | oui | Ne doit pas être vide. |
| `status` | chaîne | oui | Seule la valeur exacte `pending` compte : minuscules, sans espaces. |

**Exemple (le fichier actuel)**

```json
[
  { "id": 1, "action": "sync_database", "status": "pending" },
  { "id": 2, "action": "clear_cache", "status": "pending" },
  { "id": 3, "action": "send_daily_reports", "status": "done" }
]
```

## 4. Exigences fonctionnelles

- **EF-01** : Au démarrage, le service affiche une seule ligne `[<horodatage>] INFO Démarrage : surveillance de tasks.json toutes les 5 s`.
- **EF-02** : Le premier cycle de lecture a lieu immédiatement après le démarrage, sans attendre 5 s.
- **EF-03** : À chaque cycle, le service relit le fichier depuis le disque. Il ne garde aucun contenu en mémoire d'un cycle à l'autre.
- **EF-04** : La « première tâche » est le premier élément au statut `pending` dans l'ordre du tableau, quelle que soit la valeur de son `id`.
- **EF-05** : Si une tâche `pending` existe, le service affiche exactement une ligne : `[<horodatage>] INFO Tâche #<id> en attente : <action>`.
- **EF-06** : Si aucune tâche n'est `pending`, le service affiche exactement une ligne : `[<horodatage>] INFO Aucune tâche en attente`.
- **EF-07** : Le service affiche une ligne par cycle, même si le résultat est identique à celui du cycle précédent.
- **EF-08** : Un élément invalide (pas un objet, champ obligatoire absent, mauvais type, `action` vide) est ignoré. Le service affiche alors une ligne `WARN` qui donne la position de l'élément dans le tableau (index à partir de 0) et la raison. La recherche continue sur les éléments suivants.
- **EF-09** : L'horodatage suit le format ISO 8601 en UTC, à la seconde près (exemple : `2026-12-16T14:46:05Z`).

**Exemple de sortie attendue avec le fichier actuel**

```
[2026-12-16T14:46:00Z] INFO Démarrage : surveillance de tasks.json toutes les 5 s
[2026-12-16T14:46:00Z] INFO Tâche #1 en attente : sync_database
[2026-12-16T14:46:05Z] INFO Tâche #1 en attente : sync_database
```

## 5. Exigences non fonctionnelles

- **ENF-01 (Fréquence)** : Deux cycles consécutifs démarrent à 5 s d'intervalle, avec une tolérance de ± 1 s.
- **ENF-02 (Déploiement)** : Le service démarre avec une seule commande Docker documentée dans le README, lancée depuis la racine du projet.
- **ENF-03 (Déploiement)** : Le service n'a besoin d'aucune dépendance installée sur l'hôte, à part Docker.
- **ENF-04 (Robustesse)** : Aucune erreur liée au fichier ou à son contenu n'arrête le service. Il réessaie au cycle suivant.
- **ENF-05 (Arrêt)** : Quand le conteneur reçoit l'ordre d'arrêt (`docker stop` ou Ctrl+C), le service s'arrête proprement en moins de 2 s. Il affiche alors `[<horodatage>] INFO Arrêt du service`, et le code de sortie vaut 0.
- **ENF-06 (Journaux)** : Les lignes `INFO` vont sur la sortie standard. Les lignes `WARN` et `ERROR` vont sur la sortie d'erreur. Les deux apparaissent dans `docker logs`.
- **ENF-07 (Journaux)** : Toutes les lignes suivent le format `[<horodatage>] <NIVEAU> <message>`, avec l'un des trois niveaux `INFO`, `WARN` ou `ERROR`.
- **ENF-08 (Sécurité)** : Le fichier est monté en lecture seule dans le conteneur.

## 6. Cas d'erreur

| Situation | Comportement attendu |
|---|---|
| Fichier absent | `ERROR Fichier tasks.json introuvable`. Le service continue. |
| Fichier illisible (permissions) | `ERROR Fichier tasks.json illisible`. Le service continue. |
| Fichier vide (0 octet ou seulement des espaces) | `WARN Fichier tasks.json vide`. Le service continue. |
| JSON mal formé | `ERROR JSON invalide dans tasks.json`, avec le détail de l'erreur s'il est disponible. Le service continue. |
| La racine n'est pas un tableau | `ERROR Format invalide : un tableau de tâches est attendu`. Le service continue. |
| Tableau vide `[]` | `INFO Aucune tâche en attente`. |
| Aucune tâche au statut `pending` | `INFO Aucune tâche en attente`. |
| Élément sans `action`, ou avec une `action` vide | `WARN Tâche ignorée (index N) : action manquante`. La recherche continue. |
| Élément sans `status` | `WARN Tâche ignorée (index N) : status manquant`. La recherche continue. |
| Élément sans `id` | `WARN Tâche ignorée (index N) : id manquant`. La recherche continue. |
| Statut `PENDING` ou `" pending"` | Ce n'est pas `pending` : la tâche est ignorée, sans `WARN`. |
| Fichier modifié pendant la lecture | Le cycle peut échouer avec une `ERROR`. Le cycle suivant lit la nouvelle version. |
| Erreur qui revient à chaque cycle | Le service affiche la même ligne à chaque cycle, sans s'arrêter. |

## 7. Critères d'acceptation

- **CA-01** : **Étant donné** le fichier d'exemple, **quand** je démarre le service, **alors** la console affiche `Tâche #1 en attente : sync_database` dans la seconde qui suit, puis la même ligne toutes les 5 s (± 1 s).
- **CA-02** : **Étant donné** le service en marche, **quand** je passe la tâche 1 en `done` sur l'hôte, **alors** le cycle suivant affiche `Tâche #2 en attente : clear_cache`, sans redémarrage ni reconstruction.
- **CA-03** : **Étant donné** que toutes les tâches sont en `done`, **quand** un cycle s'exécute, **alors** la console affiche `Aucune tâche en attente`.
- **CA-04** : **Étant donné** le service en marche, **quand** je supprime `tasks.json`, **alors** une ligne `ERROR` apparaît à chaque cycle et le conteneur reste en marche (`docker ps`).
- **CA-05** : **Étant donné** que l'erreur de CA-04 est en cours, **quand** je recrée un fichier valide, **alors** le cycle suivant affiche de nouveau la tâche `pending`.
- **CA-06** : **Étant donné** un `tasks.json` qui contient `[{ "id": 1, "action": "x", "status": "pending" }` (crochet fermant manquant), **quand** un cycle s'exécute, **alors** une ligne `ERROR JSON invalide` apparaît et le service continue.
- **CA-07** : **Étant donné** un premier élément `pending` sans `action`, suivi d'un élément `pending` valide, **quand** un cycle s'exécute, **alors** une ligne `WARN` cite l'index 0, puis l'action de l'élément d'index 1 s'affiche.
- **CA-08** : **Étant donné** des tâches `pending` d'id 5 puis d'id 2, dans cet ordre, **quand** un cycle s'exécute, **alors** la console affiche la tâche #5.
- **CA-09** : **Étant donné** le service en marche, **quand** je lance `docker stop`, **alors** le conteneur s'arrête en moins de 2 s, la ligne `Arrêt du service` apparaît, et le code de sortie vaut 0.
- **CA-10** : **Étant donné** une machine qui n'a que Docker, **quand** je lance la commande du README, **alors** le service démarre sans aucune autre installation.
- **CA-11** : **Étant donné** le service en marche, **quand** je compare `tasks.json` avant et après une minute d'exécution, **alors** le fichier est identique, octet pour octet.

## 8. Questions ouvertes et hypothèses

| # | Question | Hypothèse retenue par défaut |
|---|---|---|
| Q1 | Faut-il afficher la tâche à chaque cycle, ou seulement quand elle change ? | À chaque cycle (EF-07). C'est simple et ça montre que le service tourne. |
| Q2 | Le service doit-il passer la tâche affichée en `in_progress` ou en `done` ? | Non. Le service ne fait que lire (périmètre exclu). |
| Q3 | Le chemin du fichier et l'intervalle doivent-ils être configurables ? | Non. Ils sont fixés à `tasks.json` et à 5 s. Une configuration éventuelle ferait l'objet d'une évolution. |
| Q4 | Faut-il afficher l'horodatage en UTC ou à l'heure locale ? | En UTC, pour avoir des journaux comparables d'un environnement à l'autre. |
| Q5 | Faut-il accepter d'autres statuts que `done` et `pending` ? | Oui. Tout statut différent de `pending` est ignoré, sans `WARN`. |
| Q6 | Deux tâches peuvent-elles avoir le même `id` ? | Ce n'est pas contrôlé. Seul l'ordre du tableau compte. |
| Q7 | Les messages doivent-ils être en français ou en anglais ? | En français, comme dans cette spécification. |
| Q8 | Le conteneur doit-il redémarrer tout seul après un crash ? | Non, ce n'est pas exigé. ENF-04 évite déjà les arrêts dus aux données. |

## Validation

Les hypothèses Q1 à Q8 ont été validées par le client le 2026-12-16. Ce document est la Source Unique de Vérité (SSOT) de l'Agent Développeur.
