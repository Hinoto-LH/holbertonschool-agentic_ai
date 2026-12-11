# Un LLM n'est pas un moteur de recherche, mais un moteur de prédiction

<!--
  Mode d'emploi : remplace chaque « ... » par ton texte.
  Les commentaires comme celui-ci ne s'affichent pas sur GitHub,
  tu peux les laisser ou les supprimer quand tu as fini.
-->

## 1. La demande volontairement floue

<!-- Colle le prompt EXACT, mot pour mot, tel que tu l'as envoyé aux deux IA. -->

```text
...
```

**Ce qui manque volontairement dans ce prompt :**

<!-- Les « trous » que l'IA va devoir combler seule. -->

- ...
- ...
- ...

## 2. Les modèles testés

<!-- Nom exact du modèle (ex. « GPT-4o », pas seulement « ChatGPT »). -->

| | Modèle généraliste | Modèle spécialisé code |
|---|---|---|
| **Nom exact du modèle** | ... | ... |
| **Outil / plateforme utilisé** | ... | ... |
| **Date du test** | ... | ... |

## 3. Comparaison des réponses

<!-- Pour chaque ligne : ce que l'IA a choisi SANS qu'on le lui demande. -->

| Point laissé flou | Modèle généraliste | Modèle spécialisé code |
|---|---|---|
| Langage | ... | ... |
| Librairie(s) | ... | ... |
| Format / lieu de sauvegarde | ... | ... |
| « Gestion des erreurs » interprétée comme… | ... | ... |
| Structure du code (fonctions, classe, script simple…) | ... | ... |
| robots.txt / légalité / limite de requêtes | ... | ... |
| A posé une question avant de répondre ? | ... | ... |

### Résumé des différences observées

<!-- 3 à 5 phrases : qu'est-ce qui saute aux yeux en comparant les deux ? -->

...

## 4. Problèmes et choix arbitraires identifiés

<!-- Au moins deux. Pour chacun : quoi, chez quel modèle, et pourquoi c'est un problème. -->

### Problème 1 : ...

- **Modèle concerné :** ...
- **Ce qu'il a fait :** ...
- **Pourquoi c'est arbitraire ou problématique :** ...

### Problème 2 : ...

- **Modèle concerné :** ...
- **Ce qu'il a fait :** ...
- **Pourquoi c'est arbitraire ou problématique :** ...

## 5. Auto-évaluation

<!--
  Un court paragraphe qui :
  - cite au moins deux hallucinations ou hypothèses d'architecture arbitraires
    (librairie inventée ou inadaptée, architecture non demandée, sécurité absente…) ;
  - explique pourquoi un prompt flou est dangereux en production.
  Piste : qui relit ? que se passe-t-il si on copie-colle tel quel ?
-->

...
