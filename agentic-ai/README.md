# 🏴‍☠️ Agentic AI : le Log Pose du développeur

> Fiche de révision de tout le projet `agentic-ai`, avec des allusions à **One Piece** pour mieux retenir chaque notion.
> L'idée centrale : **tu es le capitaine, l'IA est ton équipage.** Un équipage brillant, mais qui suit le cap qu'on lui donne… ou qui en invente un s'il n'en a pas.

## 🗺️ La carte du voyage

| Île (dossier) | Livrable | Ce que tu as appris |
|---|---|---|
| `01_llm_finops` | [REPORT.md](01_llm_finops/REPORT.md) | Un LLM **prédit**, il ne **cherche** pas |
| `01_llm_finops` | [FINOPS.md](01_llm_finops/FINOPS.md) | Chaque token se paie, et une boucle coûte cher |
| `02_context_engineering` | [CONTEXT.md](02_context_engineering/CONTEXT.md) | Donner le bon contexte pour que l'IA copie l'existant |
| `02_context_engineering` | [SECURITY_REVIEW.md](02_context_engineering/SECURITY_REVIEW.md) | Piloter un agent et **relire** son travail |

---

# ⚓ Partie 1 : les fondamentaux du LLM (`01_llm_finops`)

## 1. Un LLM est un moteur de prédiction, pas un moteur de recherche

**🎭 Allusion : Usopp et ses histoires.**
Quand Usopp ne sait pas, il ne dit jamais « je ne sais pas » : il raconte l'histoire **la plus crédible possible**, avec un aplomb parfait. Un LLM fait pareil.

Un LLM ne va pas **chercher** une réponse vraie dans une base de données. Il **prédit le token suivant**, puis le suivant, et ainsi de suite. Il produit ce qui **ressemble** le plus à une bonne réponse.

- **Stochastique** : à chaque token, le modèle choisit parmi les suites les plus probables, avec une part de hasard.
- **Hallucination** : une prédiction **plausible mais fausse**. Ce n'est pas un bug, c'est le fonctionnement normal du modèle quand il **manque de contexte**.

**🔍 Vu dans `REPORT.md` :** avec un prompt flou, Claude a inventé un site cible (`quotes.toscrape.com`) et Mistral s'est déguisé en navigateur Chrome. Aucun des deux n'a posé de question : chacun a **prédit** sa propre version.

## 2. Le prompt flou : naviguer sans Log Pose

**🧭 Allusion : le Log Pose de Nami.**
Sur Grand Line, sans Log Pose, impossible de savoir où aller : on vogue au hasard. Un prompt flou, c'est pareil : l'IA choisit seule le langage, la librairie, le format, la sécurité…

**Pourquoi c'est dangereux en production :** le code généré **a l'air** professionnel, mais ses choix (légalité, sécurité, architecture) ont été faits **au hasard de la prédiction**, et ils changent d'un modèle à l'autre pour la même demande.

## 3. Les tokens : la monnaie du LLM

**💰 Allusion : les Berries.**
Sur les mers, tout se paie en Berries. Avec un LLM, tout se paie en **tokens** : des morceaux de mots.

- Un **tokenizer** découpe le texte en tokens, et chaque modèle a le sien.
- **Le même texte ne pèse pas pareil selon le tokenizer.** Tu l'as mesuré : 332 caractères = **86 tokens** avec GPT-3.5 & GPT-4, mais **113 tokens** avec GPT-3 (+31 %).
- C'est comme un même trésor compté en pièces de valeurs différentes : il faut toujours préciser **quelle monnaie** (quel tokenizer) on utilise.

## 4. FinOps : Nami tient les comptes

**🍊 Allusion : Nami, la trésorière de l'équipage.**
Nami compte chaque Berry. En FinOps, on compte chaque token.

| | Prix (exercice) | Pourquoi |
|---|---|---|
| **Input** (lecture) | 5 $ par million | Le modèle lit tout le texte **d'un seul coup**, en parallèle |
| **Output** (génération) | 15 $ par million, **3 fois plus cher** | Le modèle écrit **token par token**, et chaque token demande un calcul complet |

**Image :** lire une carte, ça va vite. La dessiner trait par trait, ça prend bien plus de temps.

⚠️ **Piège :** l'output coûte plus cher **par token**, mais dans un agent, c'est souvent **l'input qui pèse le plus sur la facture**, parce qu'on renvoie le même gros contexte à chaque appel. Dans `FINOPS.md`, l'input représentait **90 %** du coût d'une exécution.

## 5. La boucle d'erreur : le gouffre

**🍖 Allusion : l'appétit de Luffy.**
À chaque repas, Luffy mange plus. À chaque tour de boucle, l'agent renvoie **tout l'historique**, plus sa nouvelle réponse : le contexte grossit, et la facture aussi.

Un LLM **n'a pas de mémoire**. Pour qu'il « se souvienne », on lui renvoie **toute la conversation** à chaque appel, et on la **repaie** à chaque fois.

**Tes chiffres (`FINOPS.md`) :**

| Scénario | Coût |
|---|---|
| 1 exécution | 0,08293 $ |
| 10 exécutions indépendantes | 0,82930 $ |
| 10 tours avec l'historique complet | **0,94180 $** (+13,6 %) |
| 100 tours avec l'historique complet | **environ 20,67 $**, soit 2,5 fois plus que 100 exécutions indépendantes |

La croissance est **quadratique** : discrète au début, elle s'emballe sur la durée.

## 6. Le syndrome de la boucle infinie et la troncature

**🌀 Allusion : Zoro qui tourne en rond.**
Zoro se perd, repasse au même endroit, et recommence… L'agent en boucle, c'est pareil : il relit ses échecs passés et a tendance à les **reproduire**.

**La solution : la troncature du contexte.** On jette les vieilles réponses par-dessus bord pour alléger le navire, et on relance l'agent avec une **consigne resserrée**.

| Solution | Principe |
|---|---|
| **Troncature (fenêtre glissante)** | Ne garder que le prompt, le code et la dernière réponse |
| **Résumé de l'historique** | Remplacer les vieux échanges par un court résumé |
| **Envoyer moins de code** | Seulement la fonction utile, pas tout le fichier |
| **Cache du prompt** | Une partie fixe réutilisée est facturée moins cher |
| **Limiter les tentatives** | Arrêter après 3 échecs et appeler un humain |

❌ **Les fausses bonnes idées :**
- **Température à 0** : l'agent devient prévisible… et répète **la même** erreur.
- **Augmenter `max_tokens`** : plus de tokens de sortie, les plus chers.
- **Ajouter des exemples dans la boucle** : le contexte grossit encore plus vite.

## 7. Lost in the Middle

**📜 Allusion : le long discours de Robin.**
Quand Robin raconte toute l'histoire du Siècle Oublié, l'équipage retient le début et la fin… mais le milieu est flou.

Avec un **très long contexte**, un LLM retrouve bien les informations placées **au début** et **à la fin**, mais il oublie celles **du milieu**.

**Les réflexes :**
- les consignes importantes **au début**, et répétées **à la fin** si le prompt est long ;
- le **strict nécessaire** comme contexte : plus long ne veut pas dire meilleur.

## 8. Clean Code = moins de Berries

**📋 Allusion : les avis de recherche.**
Un avis de recherche clair (« Monkey D. Luffy ») se lit tout de suite. Un nom codé ou abrégé, il faut le déchiffrer.

Le tokenizer découpe les **mots fréquents** en gros morceaux, et les **noms bizarres** en plein de petits bouts :
- `getUserName` → peu de tokens ✅
- `gtUsrNm_x2` → beaucoup de tokens ❌

Un code bien nommé coûte **moins cher** à chaque envoi, et l'IA le comprend mieux.

---

# 🧭 Partie 2 : l'ingénierie de contexte (`02_context_engineering`)

## 9. Intent-Driven Development : le capitaine fixe le cap

**👒 Allusion : Luffy, le capitaine.**
Luffy ne sait pas naviguer, mais il sait **où il veut aller**. Il fixe le cap, et l'équipage exécute avec ses talents.

Le développeur pose un **cadre strict** (langage, librairies, contraintes, format, tests), et l'IA génère **dans ce cadre**. C'est l'inverse du prompt flou : l'IA n'a plus rien à deviner.

## 10. Le framework R-C-T-C-F

**🏴‍☠️ Allusion : recruter un membre d'équipage.**
On ne recrute pas « quelqu'un » : on recrute un sabreur, pour une île précise, avec une mission, des règles d'honneur, et un compte rendu attendu.

| Lettre | Composant | Exemple | Allusion |
|---|---|---|---|
| **R** | **Rôle** | « Tu es un expert en sécurité Node.js » | Zoro est **le sabreur** |
| **C** | **Contexte** | « Projet Node.js, repository en mémoire » | L'**île** où l'on débarque |
| **T** | **Tâche** | « Corrige l'injection SQL » | La **mission** |
| **C** | **Contraintes** | « Ne modifie pas la signature » | Le **code d'honneur** |
| **F** | **Format** | « Uniquement le code, aucun texte » | La **carte** que Nami exige, au bon format |

**Le Format** sert à imposer **la structure de la réponse**, pour pouvoir l'intégrer directement. Bonus : une réponse courte, c'est moins de tokens de sortie, les plus chers.

## 11. Zero-Shot, One-Shot, Few-Shot

**🍳 Allusion : Sanji et ses recettes.**
Pour apprendre un plat, on ne donne pas un cours théorique à Sanji : on lui fait **goûter un exemple**, et il le reproduit à la perfection.

| Nom | Exemples dans le prompt |
|---|---|
| **Zero-Shot** | Aucun, juste la consigne |
| **One-Shot** | Un seul exemple |
| **Few-Shot** | Quelques exemples (2 à 5) |

Un LLM étant un moteur de prédiction, face à des exemples, la suite la plus probable est… **quelque chose qui leur ressemble**. Selon le cours, un exemple augmente la conformité du code d'environ **75 %** par rapport au Zero-Shot.

**🔍 Vu dans `CONTEXT.md` :** en donnant `user.service.js` comme modèle, tu as fait du **One-Shot**, et `export.service.js` en a copié le style à la perfection.

⚠️ Les exemples, ce sont des tokens : mets-les **une seule fois** au début, pas à chaque tour de boucle.

## 12. Les trois modes d'interaction

**⚙️ Allusion : les Gears de Luffy.**
Plus le Gear est élevé, plus il est puissant… et plus il demande d'efforts.

| Mode | Portée | Vitesse | Usage idéal | Allusion |
|---|---|---|---|---|
| **Inline** (ghost text) | Fichier actif + onglets ouverts | Ultra-rapide (< 200 ms) | Compléter des lignes, du code répétitif | Un coup de sabre rapide de Zoro |
| **Chat** | Les fichiers ciblés | Modérée (2-4 s) | Expliquer, diagnostiquer, réfléchir | La discussion autour de la table du Sunny |
| **Agent** (Edits) | Tout le projet, plusieurs fichiers | Lente, itérative | Refactoring, migrations | Franky qui rénove tout le navire |

**La vraie différence :**
- **Chat** : il **parle**, il ne touche pas au code.
- **Agent** : il **planifie**, **modifie plusieurs fichiers** et propose des **diffs**.

⚠️ **Un agent propose, l'humain valide.** Il n'applique rien sans ton accord : c'est toi le capitaine.

## 13. FIM : Fill-In-the-Middle

**📜 Allusion : Robin et un Poneglyph abîmé.**
Si le milieu d'un Poneglyph est effacé, Robin lit **le début** et **la fin**, et elle **déduit** ce qui manque.

L'autocomplétion Inline découpe le fichier en trois zones :

```js
async function processOrder(orderId) {
    const order = await database.findOrder(orderId);   // ← PRÉFIXE (au-dessus du curseur)
    █                                                   // ← MILIEU (à prédire)
    return database.save(order);                        // ← SUFFIXE (en dessous du curseur)
}
```

Le modèle voit `return database.save(order)` dans le **suffixe**, donc il devine qu'il faut **modifier `order`** avant de le sauvegarder (par exemple `order.status = "PAID"`).

## 14. Le RAG local et les onglets ouverts

**🃏 Allusion : la Vivre Card.**
Une Vivre Card indique où se trouve quelqu'un, mais seulement si on l'a **dans la poche**.

**RAG** (*Retrieval-Augmented Generation*) : avant de répondre, Copilot **récupère** des morceaux de code utiles et les ajoute en arrière-plan à ton prompt. Il les choisit surtout parmi **les fichiers ouverts dans tes onglets**.

**Règle d'or : un fichier fermé est un fichier invisible** pour l'autocomplétion. Garde ouverts tes fichiers de référence (interfaces, schémas, specs), et ferme ceux qui ne servent à rien.

## 15. Les opérateurs de ciblage

**🐌 Allusion : les Den Den Mushi.**
Chaque escargophone sert à joindre **une personne précise**. Les opérateurs servent à joindre **une source précise** de contexte.

### Les participants `@` : appeler un spécialiste

| Opérateur | Ce qu'il lit | Allusion |
|---|---|---|
| `@terminal` | Le terminal, les dernières commandes et les erreurs | **Chopper**, le médecin, qui diagnostique le malade |
| `@git` | L'historique Git : commits, branches, staging | Le **journal de bord** du navire |

**Note :** `@workspace` n'est presque plus utile. L'IA lit déjà ton projet en arrière-plan : c'est le **contexte implicite**. Ton rôle est maintenant de **restreindre** son attention avec les `#`.

### Les variables `#` : viser une cible précise

| Opérateur | Ce qu'il injecte | Allusion |
|---|---|---|
| `#file:chemin` | Tout un fichier, même fermé | L'**Eternal Pose** : il pointe toujours vers **une** île précise |
| `#selection` | Seulement les lignes surlignées | Un coup de sabre **chirurgical** de Zoro |
| `#editor` | Le fichier visible au premier plan | Ce que la vigie voit **en ce moment** |
| `#terminalOutput` | Le texte brut du terminal (erreurs, stack trace) | Le message reçu par le Den Den Mushi |

**Selon le cours**, bien cibler le contexte fait chuter le taux d'hallucination d'environ **90 %**.

**🔍 Vu dans `CONTEXT.md` :** en donnant `user.repository.js` et `user.service.js` comme contexte, l'IA a recopié l'architecture existante, et elle n'a même pas inventé de `findAll()`.

## 16. La leçon de l'environnement

**🔨 Allusion : Franky et ses matériaux.**
Franky construit avec ce qu'il a. Donne-lui du bois d'Adam, il fait le Thousand Sunny. Donne-lui des planches, il fait un radeau.

L'IA travaille **avec ce que ton projet lui donne**. Dans un dossier vide, sans `package.json`, elle évite d'inventer des dépendances et recode tout à la main. Avec un vrai projet, elle s'intègre à l'existant.

**La qualité de sortie de l'IA dépend de l'état de l'environnement que tu lui donnes.**

---

# 🛡️ Partie 3 : la sécurité avec un agent

## 17. L'injection SQL

**🎭 Allusion : Bon Clay et le fruit Mane Mane.**
Bon Clay prend l'apparence de n'importe qui. Un garde qui ne vérifie que le visage le laisse entrer.

Dans `legacy_auth.js`, l'email était **collé** dans la requête SQL. Un attaquant tapait `admin@entreprise.com' OR '1'='1` : son texte se **déguisait en code SQL**, la condition devenait toujours vraie, et il entrait comme **administrateur** sans mot de passe.

**La parade : la requête paramétrée.**

```js
// ❌ Avant : les valeurs sont collées dans le SQL
"SELECT * FROM users WHERE email = '" + email + "' AND password = '" + password + "'"

// ✅ Après : le SQL d'un côté, les valeurs de l'autre
db.query("SELECT * FROM users WHERE email = ? AND password = ?", [email, password])
```

La base reçoit **le code** d'un côté et **les valeurs** de l'autre. Quoi que tape l'utilisateur, c'est traité comme un simple texte : le déguisement ne trompe plus personne.

## 18. Relire le diff : le Haki de l'observation

**👁️ Allusion : le Haki de l'observation.**
Les tests verts ne voient pas tout. Il faut **sentir** ce qui cloche.

**🔍 Vu dans `SECURITY_REVIEW.md` :** après l'itération 1, les tests étaient **verts**… mais l'agent affichait le mot de passe **en clair dans les logs**. Seule ta relecture du diff l'a repéré, et une 2ᵉ itération l'a corrigé.

**Un mot de passe dans des logs**, c'est comme publier la cachette du trésor dans le journal de Morgans : tout le monde peut le lire.

## 19. Hacher n'est pas chiffrer

**🍲 Allusion : un plat de Sanji.**
Une fois le plat cuisiné, impossible de retrouver les ingrédients crus. Pour vérifier une recette, Sanji **recuisine** et compare les deux plats.

| | Chiffrer | Hacher (bcrypt) |
|---|---|---|
| Réversible ? | ✅ Oui, avec la clé (un coffre fermé à clé) | ❌ Non, jamais (le plat cuisiné) |
| Pour les mots de passe ? | ❌ Si la clé fuite, tout fuite | ✅ La bonne pratique |

Pour vérifier un mot de passe haché, on **hache ce que l'utilisateur a tapé** et on compare les deux empreintes.

---

# 🏆 Le One Piece : le trésor à retenir

```text
Prompt flou ──▶ l'IA devine (hallucinations) ──▶ échecs ──▶ boucle avec l'historique
            ──▶ contexte qui grossit ──▶ le modèle se perd au milieu ──▶ la facture explose 💸

Solution : un cap clair (R-C-T-C-F) + le bon contexte (#file, onglets, exemples)
         + un contexte tronqué + des tentatives limitées + la relecture humaine du diff
```

**Les 5 règles du capitaine :**

1. 🧭 **Fixe le cap** : une intention claire, structurée en R-C-T-C-F.
2. 🗺️ **Donne la bonne carte** : `#file`, les fichiers de référence ouverts, un exemple à imiter.
3. ✂️ **Allège le navire** : seulement le contexte utile, et la troncature dans les boucles.
4. 💰 **Compte tes Berries** : chaque token se paie, la sortie coûte plus cher, et le contexte se repaie à chaque tour.
5. 👁️ **Relis toujours** : un agent propose, le capitaine valide.

## 📖 Glossaire express

| Terme | En une phrase |
|---|---|
| **LLM** | Un modèle qui prédit le token suivant le plus probable |
| **Token** | Un morceau de mot : l'unité de calcul et de facturation |
| **Tokenizer** | L'outil qui découpe le texte en tokens, propre à chaque modèle |
| **Hallucination** | Une prédiction plausible mais fausse, née d'un manque de contexte |
| **Stochastique** | Probabiliste, avec une part de hasard |
| **Fenêtre de contexte** | La quantité maximale de tokens que le modèle peut lire en une fois |
| **FinOps** | La gestion et l'optimisation des coûts |
| **Troncature** | Couper l'historique pour limiter la taille du contexte |
| **Lost in the Middle** | Le modèle oublie les informations au milieu d'un long contexte |
| **Intent-Driven Development** | Le développeur fixe un cadre strict, l'IA génère dedans |
| **R-C-T-C-F** | Rôle, Contexte, Tâche, Contraintes, Format |
| **Few-Shot** | Donner quelques exemples dans le prompt pour être imité |
| **FIM** | L'autocomplétion qui prédit le milieu à partir du préfixe et du suffixe |
| **RAG** | Récupérer du contenu utile et l'ajouter au prompt avant de générer |
| **Contexte implicite** | Le projet que l'IA lit d'elle-même, en arrière-plan |
| **Injection SQL** | Une saisie qui se fait passer pour du code SQL |
| **Requête paramétrée** | Le SQL et les valeurs envoyés séparément à la base |
| **Diff** | La liste exacte des lignes ajoutées et supprimées par une modification |
