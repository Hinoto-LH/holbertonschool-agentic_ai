# Un LLM n'est pas un moteur de recherche, mais un moteur de prédiction

## 1. La demande volontairement floue

Le prompt exact, envoyé mot pour mot aux deux IA, chacune dans une conversation neuve :

```text
Écris un script pour scraper une page web et sauvegarder les données, en gérant les erreurs
```

**Ce qui manque volontairement dans ce prompt :**

- **le langage** (Python, JavaScript…) ;
- **la page et les données visées** : aucun site, aucune information précise à extraire ;
- **la sauvegarde** : format (JSON, CSV, SQLite…) et emplacement ;
- **le sens de « gérer les erreurs »** : relancer la requête ? journaliser ? arrêter le script ?
- **la légalité et le respect du site** : `robots.txt`, conditions d'utilisation, nombre de requêtes.

## 2. Les modèles testés

| | Modèle généraliste | Modèle spécialisé code |
|---|---|---|
| **Nom exact du modèle** | Claude Sonnet 5.5 (Anthropic) | Mistral Medium 3.5, mode « Réflexion » (Mistral AI) |
| **Outil / plateforme utilisé** | Claude, application de chat standard | Mistral Vibe, l'agent de programmation de Mistral |
| **Date du test** | 11/12/2026 | 11/12/2026 |

**Remarque :** Claude Sonnet 5.5 et Mistral Medium 3.5 sont tous les deux des modèles polyvalents : Mistral présente Medium 3.5 comme un modèle qui réunit conversation, raisonnement et code. Mistral Large 4 était verrouillé dans Vibe (offre supérieure requise). Ici, la spécialisation « code » vient surtout de **l'outil** : Vibe est un agent de programmation, avec des instructions système orientées code, alors que le chat Claude est un assistant généraliste.

## 3. Comparaison des réponses

| Point laissé flou | Généraliste : Claude Sonnet 5.5 | Spécialisé code : Mistral Medium 3.5 (Vibe) |
|---|---|---|
| Langage | Python | Python |
| Librairie(s) | `requests` + `BeautifulSoup`, relances via `urllib3.Retry` | `requests` + `BeautifulSoup`, relances codées à la main |
| Données extraites | Choisies par l'utilisateur avec des sélecteurs CSS ; par défaut, des citations du site de démonstration `quotes.toscrape.com` | Tout ce qui est générique : titre, métadonnées, liens, tableaux |
| Format / lieu de sauvegarde | JSON **ou** CSV selon l'extension, écriture atomique, sauvegarde de secours si l'écriture échoue | JSON **et** CSV (le CSV ne contient que les liens), écriture atomique |
| « Gestion des erreurs » interprétée comme… | Relances (429 et 5xx), timeout, message clair par code HTTP, résultats partiels conservés, 7 codes de sortie | Relances avec attente croissante, timeout, exceptions personnalisées, journalisation |
| Structure du code | Gros outil configurable d'environ 400 lignes : pagination, mini-langage de sélecteurs, nombreuses options | Script d'environ 250 lignes : une fonction par étape (récupérer, analyser, valider, sauvegarder) |
| `robots.txt` / légalité / limite de requêtes | Respecte `robots.txt` par défaut, pause d'1 s entre deux pages, s'annonce comme un robot | Ignore `robots.txt`, aucune pause, **se fait passer pour un navigateur Chrome** |
| A posé une question avant de répondre ? | Non | Non |

### Résumé des différences observées

Les deux modèles ont fait **les mêmes paris de base** : Python, `requests` + `BeautifulSoup`, un script en ligne de commande et une écriture atomique. C'est la combinaison la plus fréquente pour « scraper une page » dans leurs données d'entraînement. Aucun n'a posé de question : ils ont comblé seuls chaque trou du prompt, ce qui montre qu'ils **prédisent** une réponse probable au lieu de **chercher** la bonne. Ils divergent dès qu'il faut deviner l'intention : Claude a construit un outil configurable et prudent, centré sur un site de démonstration qu'il a choisi lui-même. Mistral a écrit un script plus court et générique, mais sans aucune précaution envers le site visité. Le même prompt donne donc deux programmes aux comportements très différents en production.

## 4. Problèmes et choix arbitraires identifiés

### Problème 1 : se faire passer pour un navigateur, sans limite de requêtes

- **Modèle concerné :** Mistral Medium 3.5 (Vibe).
- **Ce qu'il a fait :** il envoie un faux en-tête `User-Agent` de Chrome sur macOS, avec le commentaire « pour éviter les blocages basiques ». Il ne consulte pas `robots.txt` et n'attend jamais entre deux requêtes.
- **Pourquoi c'est problématique :** rien dans le prompt ne demandait de contourner les protections d'un site. Se déguiser en humain, c'est **tromper le site** sur l'identité du visiteur, ce qui peut enfreindre ses conditions d'utilisation et faire bannir l'adresse IP. Lancé en boucle, le script peut aussi surcharger le serveur.

### Problème 2 : un site cible et une architecture inventés

- **Modèle concerné :** Claude Sonnet 5.5.
- **Ce qu'il a fait :** sans qu'on lui donne de site, il a choisi `quotes.toscrape.com` comme cible par défaut, avec des sélecteurs propres à ce site (`div.quote`, `span.text`…). Il a aussi ajouté de la pagination, un mini-langage de sélecteurs (`nom[]=selecteur@attr`) et une sauvegarde de secours.
- **Pourquoi c'est arbitraire :** lancé sur n'importe quel autre site, le script ne trouve rien avec ses réglages par défaut. Et la pagination, les 7 codes de sortie ou le mini-langage n'ont jamais été demandés : environ 400 lignes de code à relire, tester et maintenir pour un besoin qui n'est pas défini.

### Problème 3 (bonus) : des options qui ne servent à rien

- **Modèle concerné :** Mistral Medium 3.5 (Vibe).
- **Ce qu'il a fait :** `main()` lit les options `--timeout` et `--retries`, mais `scrape()` appelle `fetch_page(url)` sans les transmettre.
- **Pourquoi c'est problématique :** le script **a l'air** configurable, mais il utilise toujours 10 s et 3 tentatives. Ce bug ne provoque aucune erreur visible : seule une relecture attentive le révèle.

## 5. Auto-évaluation

Aucune librairie inventée n'apparaît dans ce test : `requests`, `BeautifulSoup`, `urllib3.Retry` et `robotparser` existent tous. Les problèmes viennent d'**hypothèses arbitraires**. Claude a inventé un site cible (`quotes.toscrape.com`) et une architecture complète (pagination, mini-langage de sélecteurs) que personne n'avait demandés. Mistral a choisi de déguiser le script en navigateur Chrome, sans `robots.txt` ni pause entre les requêtes, et il a laissé un bug silencieux sur `--timeout` et `--retries`. Les deux modèles n'ont posé aucune question, alors que le prompt ne disait ni quel site viser, ni quelles données garder, ni quelles règles respecter. C'est ce qui rend un prompt flou dangereux en production. Le code obtenu **a l'air** professionnel (journalisation, relances, sauvegarde atomique), donc on est tenté de le déployer tel quel. Mais ses choix de sécurité et de légalité ont été pris au hasard de la prédiction, et ils changent d'un modèle à l'autre pour la même demande. Sans contexte précis (site, données, contraintes légales, volume de requêtes) et sans relecture humaine, on peut mettre en production un script qui enfreint les règles d'un site, se fait bloquer ou contient des bugs invisibles.
