# L'Audit du Gouffre : simulateur FinOps

## Le system prompt audité

```text
Tu es un agent expert en documentation logicielle.
Ton rôle est de lire le code fourni et de générer des commentaires d'en-tête détaillés pour chaque méthode.
Contraintes : Utilise le format JSDoc, liste tous les paramètres et le type de retour.
Ne génère que les commentaires, n'ajoute aucun autre texte narratif.
Code à analyser :
```

## 1. Poids du prompt en tokens

Mesure faite avec l'outil de tokenisation d'OpenAI, sur les 332 caractères du prompt :

| Tokenizer | Tokens | Caractères |
|---|---|---|
| **GPT-3.5 & GPT-4** (`cl100k_base`) | **86** | 332 |
| GPT-3 (legacy) | 113 | 332 |

**Valeur retenue pour les calculs : 86 tokens** (tokenizer GPT-3.5 & GPT-4, le plus récent des deux).

**Observation :** le même texte pèse 27 tokens de plus avec l'ancien tokenizer GPT-3, soit environ +31 %. Chaque modèle découpe le texte à sa façon, et les anciens tokenizers découpent le français en plus petits morceaux. Comme on paie au token, un nombre de tokens n'a de sens que si l'on précise le tokenizer qui l'a mesuré.

## 2. Hypothèses du scénario

| Élément | Valeur |
|---|---|
| System prompt | 86 tokens |
| Fichier de code injecté | 15 000 tokens |
| Réponse générée par l'agent | 500 tokens |
| Tarif entrée (input) | 5 $ / 1 000 000 tokens, soit 0,000005 $ par token |
| Tarif sortie (output) | 15 $ / 1 000 000 tokens, soit 0,000015 $ par token |

## 3. Coût d'une seule exécution

| | Tokens | Calcul | Coût |
|---|---|---|---|
| Entrée | 86 + 15 000 = 15 086 | 15 086 × 5 / 1 000 000 | 0,07543 $ |
| Sortie | 500 | 500 × 15 / 1 000 000 | 0,00750 $ |
| **Total** | | | **0,08293 $** |

## 4. Boucle d'erreur sur 10 itérations

À chaque itération, l'historique complet est renvoyé : la réponse de 500 tokens du tour précédent s'ajoute au contexte. L'entrée de l'itération *n* vaut donc :

```text
entrée(n) = 15 086 + 500 × (n − 1)
coût(n)   = entrée(n) × 5 / 1 000 000 + 500 × 15 / 1 000 000
```

| Itération | Tokens en entrée | Coût entrée | Coût sortie | Coût de l'itération | Coût cumulé |
|---|---|---|---|---|---|
| 1 | 15 086 | 0,07543 $ | 0,00750 $ | 0,08293 $ | 0,08293 $ |
| 2 | 15 586 | 0,07793 $ | 0,00750 $ | 0,08543 $ | 0,16836 $ |
| 3 | 16 086 | 0,08043 $ | 0,00750 $ | 0,08793 $ | 0,25629 $ |
| 4 | 16 586 | 0,08293 $ | 0,00750 $ | 0,09043 $ | 0,34672 $ |
| 5 | 17 086 | 0,08543 $ | 0,00750 $ | 0,09293 $ | 0,43965 $ |
| 6 | 17 586 | 0,08793 $ | 0,00750 $ | 0,09543 $ | 0,53508 $ |
| 7 | 18 086 | 0,09043 $ | 0,00750 $ | 0,09793 $ | 0,63301 $ |
| 8 | 18 586 | 0,09293 $ | 0,00750 $ | 0,10043 $ | 0,73344 $ |
| 9 | 19 086 | 0,09543 $ | 0,00750 $ | 0,10293 $ | 0,83637 $ |
| 10 | 19 586 | 0,09793 $ | 0,00750 $ | 0,10543 $ | **0,94180 $** |

**Coût cumulé des 10 itérations : 0,94180 $.**

### Analyse

- **Sans croissance du contexte**, 10 exécutions indépendantes coûteraient 10 × 0,08293 = **0,82930 $**.
- **Avec l'historique complet**, la boucle coûte **0,94180 $** : un surcoût de **0,11250 $**, soit environ **+13,6 %**, dû uniquement à l'accumulation des réponses.
- **Le vrai gouffre :** une boucle de 10 essais coûte **environ 11 fois** le prix d'un succès du premier coup. Les 15 000 tokens de code sont renvoyés et repayés à chaque tour.
- **Sur une boucle plus longue, la croissance s'emballe.** Avec 100 itérations, l'historique complet coûterait environ **20,67 $**, contre 8,29 $ pour 100 exécutions indépendantes : **2,5 fois plus**. Le contexte grossit à chaque tour, donc le coût cumulé croît de façon quadratique (proportionnelle au carré du nombre d'itérations).

## 5. Auto-évaluation

### Vérification du calcul cumulé

Chaque itération coûte exactement **0,0025 $** de plus que la précédente (500 tokens supplémentaires × 5 / 1 000 000). Les coûts forment donc une **suite arithmétique**, dont la somme vaut :

```text
total = nombre d'itérations × (première + dernière) / 2
      = 10 × (0,08293 + 0,10543) / 2
      = 0,94180 $
```

Le même résultat, décomposé :

```text
entrée : 10 × 15 086 + 500 × (0 + 1 + … + 9) = 150 860 + 22 500 = 173 360 tokens → 0,86680 $
sortie : 10 × 500                            =   5 000 tokens              → 0,07500 $
total                                                                         = 0,94180 $
```

Le calcul est exact et tient bien compte de la croissance du contexte : les 22 500 tokens d'historique accumulé correspondent aux 0,11250 $ de surcoût.

### Solutions d'optimisation pour limiter la croissance

| Solution | Principe | Effet sur ce scénario |
|---|---|---|
| **Troncature du contexte (fenêtre glissante)** | Ne garder que le prompt, le code et la **dernière** réponse, au lieu de tout l'historique | L'entrée plafonne à 15 586 tokens : les 10 itérations coûtent **0,85180 $** au lieu de 0,94180 $ |
| **Résumé de l'historique** | Remplacer les anciennes réponses par un court résumé des erreurs déjà rencontrées | Le contexte grossit beaucoup moins vite, sans perdre l'information utile |
| **Envoyer moins de code** | Ne transmettre que la méthode à documenter ou à corriger, pas les 15 000 tokens à chaque tour | **Le plus gros levier** : le code représente plus de 99 % de l'entrée de la première itération |
| **Mise en cache du prompt** | Réutiliser une partie fixe (prompt + code) facturée à prix réduit par le fournisseur | Baisse forte du coût des 15 086 tokens répétés |
| **Limiter le nombre de tentatives** | Arrêter la boucle après 3 échecs et alerter un humain | Le coût maximal d'une boucle devient connu et borné |

**Conclusion :** dans un agent, le coût ne dépend pas seulement de la taille d'une requête, mais du **nombre de fois où l'on renvoie le même contexte**. Tronquer l'historique, envoyer le strict nécessaire et plafonner les boucles d'erreur sont les premiers réflexes FinOps à adopter.
