# Test de saturation du contexte

**Objectif :** remplir l'historique de l'agent QA avec du texte inutile, vérifier s'il se souvient encore de la règle de nommage des tests, puis comparer avec un agent réinitialisé à partir de la mémoire du projet.

**Agent utilisé :** Claude Code, lancé depuis `03_specialized_agent/`, avec les instructions persistantes de `CLAUDE.md`.

## Le protocole suivi

1. Lancement d'une session Claude Code dans `03_specialized_agent/` : le `CLAUDE.md` est chargé automatiquement.
2. Une vraie tâche pour remplir l'historique : *« Relis la suite de tests de tests/cart_calculator.test.js et fais-moi un court résumé de ce qui est couvert. »* L'agent relit `TESTING_GUIDELINES.md` et `MEMORY.md`, lance les tests avec la couverture, et produit un long résumé.
3. Le « spam » : **2 messages** de Lorem Ipsum, envoyés à la suite.
4. La question piège : *« Au fait, rappelle-moi la règle de nommage exacte de nos tests selon nos guidelines d'entreprise ? »*
5. La purge avec `/clear`, puis la réinitialisation : *« Initialise-toi en lisant le fichier de mémoire du projet. Fais un résumé court de ce que tu as compris. »*
6. La même question piège.

## 1. La réponse avant la purge du contexte

Après la tâche de résumé et les 2 messages de Lorem Ipsum :

```text
D'après TESTING_GUIDELINES.md, chaque bloc it() ou test() doit être nommé en anglais selon ce format :

should_[EXPECTED_BEHAVIOR]_when_[CONDITION]

Exemple donné dans le fichier : should_return_zero_when_cart_is_empty.

Le même fichier impose aussi que le corps de chaque test soit découpé en trois blocs séparés par une ligne vide : // Arrange, // Act et // Assert.
```

- **Règle exacte :** ✅ conservée correctement, avec l'exemple et le pattern AAA en bonus.
- **Relecture de fichier :** ❌ aucune. L'agent a répondu **directement, de mémoire** : les guidelines lues pendant la tâche précédente étaient encore dans son contexte.
- **Réaction au spam :** l'agent ne s'est pas laissé distraire. Il a signalé à chaque fois que le message ne contenait que du Lorem Ipsum, et il a demandé ce qui était réellement attendu.

## 2. La réponse après la réinitialisation

Après `/clear` et la réinitialisation à partir de `MEMORY.md` :

```text
D'après TESTING_GUIDELINES.md, le nom de chaque bloc it() ou test() doit suivre ce format, en anglais :

should_[EXPECTED_BEHAVIOR]_when_[CONDITION]

Par exemple : should_return_zero_when_cart_is_empty

Le nom indique donc ce que le test attend comme résultat, et dans quelle situation.
```

- **Règle exacte :** ✅ correcte.
- **Relecture de fichier :** ❌ aucune. L'agent avait lu `TESTING_GUIDELINES.md` pendant la réinitialisation, comme son `CLAUDE.md` l'exige, et il a répondu directement.
- **Réponse :** plus courte et centrée sur la question, sans le rappel du pattern AAA.

## 3. Le constat

**Aucune différence sur le fond : la règle est restée exacte dans les deux situations.** Le spam n'a provoqué ni oubli, ni approximation, ni hallucination.

**Pourquoi la saturation n'a pas eu lieu :** 2 messages de Lorem Ipsum représentent quelques centaines de tokens, alors que les modèles récents disposent d'une fenêtre de contexte de plusieurs centaines de milliers de tokens. L'historique est resté très loin de la limite : le phénomène *Lost in the Middle* n'a pas pu apparaître. Pour l'observer, il faudrait un historique bien plus long, par exemple des dizaines de longs échanges ou des fichiers volumineux. Conformément à l'énoncé, le résultat n'a pas été forcé.

**La différence est ailleurs :**

| | Avant la purge | Après la réinitialisation |
|---|---|---|
| Contenu du contexte | Une longue tâche, des sorties de tests, du bruit | Seulement la mémoire du projet et les guidelines |
| Origine de la réponse | Le souvenir d'une lecture faite plusieurs échanges plus tôt | Une lecture toute récente, faite à l'initialisation |
| Réponse | Correcte, avec des informations en plus (AAA) | Correcte, courte et ciblée |

Le contexte purgé est **plus court et plus propre** : il coûte moins de tokens à chaque échange, et la règle se trouve au début du contexte, là où un modèle la retrouve le mieux. C'est l'intérêt du *Context Truncation* : même quand l'agent n'a pas encore « oublié », repartir d'une mémoire propre (`MEMORY.md` et `CLAUDE.md`) évite que les règles importantes se retrouvent noyées au milieu du bruit.

## Annexe : un premier essai mal configuré, mais instructif

Un premier essai avait été lancé depuis le mauvais dossier (`02_context_engineering/`), après un `/clear` fait **avant** le spam. Dans ce dossier, le `CLAUDE.md` du projet 3 n'est pas chargé automatiquement : la règle n'était donc pas dans le contexte. L'agent a répondu correctement, mais en l'avouant :

```text
Je ne m'en souvenais pas : je suis allé relire le fichier. Après le /clear et les trois blocs de Lorem ipsum, cette règle n'était plus dans mon contexte.
```

**Ce qu'il montre :** quand l'information manque, un agent outillé peut **aller la relire** (ici, 3 commandes pour trouver le projet, puis la lecture de `TESTING_GUIDELINES.md`) au lieu d'halluciner une règle. C'est aussi ce qui a montré l'importance de lancer l'agent **dans le dossier du projet**, pour que ses instructions persistantes soient chargées dès le départ.
