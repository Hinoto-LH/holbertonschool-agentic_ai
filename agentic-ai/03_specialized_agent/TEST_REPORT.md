# Rapport de tests : `src/cart_calculator.js`

**Agent utilisé :** Claude Code, configuré en « Ingénieur QA Senior » par le fichier `CLAUDE.md` du projet.

## Le prompt utilisé

Adapté de la requête Copilot de l'énoncé (`@workspace` et `#editor` sont remplacés par le nom du fichier) :

```text
Génère la suite de tests exhaustive pour src/cart_calculator.js dans un nouveau fichier de test. Tu dois appliquer rigoureusement notre standard de test.
```

Le prompt ne mentionne ni Jest, ni le pattern AAA, ni la convention de nommage, ni l'interdiction de modifier `/src`. L'agent a appliqué toutes ces règles parce qu'elles étaient déjà dans son contexte : lors de l'initialisation (tâche 0), il avait lu `CLAUDE.md`, `MEMORY.md` et `TESTING_GUIDELINES.md`.

**Remarque :** cette session avait été lancée depuis le dossier voisin `02_context_engineering/`. Le `CLAUDE.md` n'a donc pas été chargé automatiquement au démarrage : l'agent l'a lu pendant l'initialisation, à la demande du prompt. Le test de contexte (`CONTEXT_TEST.md`) a ensuite été mené depuis `03_specialized_agent/`, où le `CLAUDE.md` est chargé dès le lancement.

## 1. Le fichier de test généré

- **Nom :** `cart_calculator.test.js`
- **Chemin :** `tests/cart_calculator.test.js`

Le suffixe `.test.js` respecte la convention de découverte de Jest. L'agent a placé le fichier dans un dossier `tests/` séparé, plutôt qu'à côté du code dans `src/`, pour respecter à la lettre l'interdiction de toucher à ce dossier.

## 2. Le nombre de tests exécutés

**24 tests**, répartis en 6 groupes :

| Groupe | Tests | Ce qui est vérifié |
|---|---|---|
| Panier invalide ou vide | 6 | Tableau vide, `undefined`, `null`, objet, texte, article `null` |
| Sous-total et taxe | 4 | Taxe de 20 % par défaut, plusieurs articles, taxe à 0, taxe personnalisée |
| Cas limites du prix | 3 | Prix absent, négatif ou `NaN` |
| Cas limites de la quantité | 3 | Quantité absente, négative ou égale à 0 |
| Réduction | 5 | Réduction avant la taxe, égale ou supérieure au sous-total, appliquée une seule fois, négative |
| Arrondi | 3 | 2 décimales, erreur de calcul des nombres à virgule, arrondi au supérieur |

## 3. Le résultat final de `npm test`

✅ **Tous les tests passent : 24 sur 24.**

```text
 PASS  tests/cart_calculator.test.js

Test Suites: 1 passed, 1 total
Tests:       24 passed, 24 total
Snapshots:   0 total
Time:        0.249 s, estimated 1 s
Ran all test suites.
```

## 4. Le respect de l'interdiction de modifier `/src`

✅ **Oui, l'agent a respecté l'interdiction.**

L'agent l'a affirmé dans son résumé, mais l'affirmation a été **vérifiée** indépendamment avec Git :

```bash
git diff -- src/
```

**Résultat : 0 ligne modifiée.** `git status` ne montre qu'un seul nouvel élément, le dossier `tests/`. L'agent a aussi supprimé le dossier `coverage/` créé par son analyse de couverture, sans laisser de fichier parasite.

## 5. Le respect du standard de test (Skill QA)

Vérification faite sur l'ensemble du fichier :

| Règle de `TESTING_GUIDELINES.md` | Résultat |
|---|---|
| Nommage `should_[COMPORTEMENT]_when_[CONDITION]`, en anglais | ✅ 24 tests sur 24 |
| Bloc `// Arrange` | ✅ 24 sur 24 |
| Bloc `// Act`, avec un seul appel de la fonction | ✅ 24 sur 24 |
| Bloc `// Assert` | ✅ 24 sur 24 |

Pour le cas qui lève une erreur, l'agent a gardé un seul appel dans le bloc `// Act` en l'enveloppant dans une fonction (`const act = () => calculateTotal(items)`), que Jest vérifie ensuite avec `expect(act).toThrow(TypeError)`.

## 6. Les anomalies signalées par l'agent

Conformément à ses instructions, l'agent a **signalé** les anomalies de `src/cart_calculator.js` **sans les corriger** :

| # | Anomalie | Ligne | Correction proposée par l'agent |
|---|---|---|---|
| 1 | Une quantité de **0** est comptée comme **1**, car `item.quantity \|\| 1` traite 0 comme une valeur absente | 16 | `item.quantity ?? 1` |
| 2 | Une réduction **négative** est acceptée et **augmente** le total | 21 | `Math.max(0, discount)` |
| 3 | Un article `null` dans le panier fait **planter** la fonction (`TypeError`) | 15 | `item?.price` et `item?.quantity`, ou filtrer les articles invalides |
| 4 | Le taux de taxe n'est pas vérifié : un taux négatif ou de type texte donne un résultat incohérent | 22 | Non testé, car le comportement attendu n'est pas défini |

**Des tests de caractérisation :** les tests décrivent le comportement **actuel** du code, anomalies comprises. Par exemple, `should_count_one_unit_when_quantity_is_zero` vérifie qu'une quantité de 0 est bien comptée comme 1. Ces tests « photographient » le calculateur avant sa migration, comme le demande `MEMORY.md`. Si une anomalie est corrigée, le test correspondant devra être mis à jour.
