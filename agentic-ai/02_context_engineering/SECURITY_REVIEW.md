# Revue de sécurité : injection SQL dans `src/legacy_auth.js`

**Agent utilisé :** Claude Code, à la place du mode Agent de Copilot. La démarche suivie est celle de l'énoncé : un prompt structuré, la relecture du diff proposé, puis les tests relancés. La correction s'est faite en **deux itérations**.

## 1. Les prompts utilisés

### Itération 1 : corriger l'injection SQL

Prompt envoyé tel quel à l'agent :

```text
services/legacy_auth.js : il faut corriger l'injection sql  avec une requete preparer ou parametrer sans modifier la signature de la fonction ni l'objet de retour en cas de succes afin de preparer le test 1. une fois corriger utilise cette commande pour valider que tout est bon npm run test:security. les 2 tests doivent passer aux vert
```

**Remarque :** le chemin indiqué (`services/legacy_auth.js`) était faux, puisque le fichier se trouve dans `src/legacy_auth.js`. L'agent a quand même retrouvé le bon fichier, mais un chemin erroné aurait pu l'amener à créer un nouveau fichier au mauvais endroit.

### Itération 2 : supprimer la fuite du mot de passe dans les logs

Prompt rédigé avec l'aide de Claude, après relecture du diff de l'itération 1 :

```text
Contexte : dans src/legacy_auth.js, la fonction db.query affiche dans son console.log
les paramètres de la requête, dont le mot de passe en clair :
  [DB ENGINE] Exécution de la requête : ... | Paramètres : ["dev@entreprise.com","password123"]

Problème : les logs sont lus par toute l'équipe et conservés longtemps.
Un mot de passe ne doit jamais y apparaître.

Tâche : modifie uniquement ce console.log pour qu'il n'affiche plus les valeurs des paramètres.
Il doit continuer à afficher la requête SQL avec ses « ? ».

Contraintes :
- Ne touche pas à la requête paramétrée ni à la logique d'authentification.
- Ne modifie pas la signature de authenticateUser ni ses objets de retour.
- Ne modifie aucun autre fichier et n'ajoute aucune dépendance.

Validation : lance npm run test:security.
Les 2 tests doivent passer (PASSED), et aucune ligne [DB ENGINE] ne doit contenir « password123 ».
```

## 2. La vulnérabilité identifiée

La fonction `authenticateUser` construisait sa requête SQL **en concaténant directement l'email et le mot de passe saisis** dans le texte de la requête :

```js
const sql = "SELECT * FROM users WHERE email = '" + email + "' AND password = '" + password + "'";
```

Un attaquant peut donc saisir du SQL à la place d'un email. Avec `admin@entreprise.com' OR '1'='1`, la requête devient :

```sql
SELECT * FROM users WHERE email = 'admin@entreprise.com' OR '1'='1' AND password = 'hack'
```

La condition `'1'='1'` est toujours vraie : la base renvoie un compte **administrateur** sans que le mot de passe soit vérifié. C'est une **injection SQL**, l'une des failles les plus critiques du web (OWASP Top 10, catégorie « Injection »).

## 3. Les modifications proposées par l'Agent

Un seul fichier modifié : `src/legacy_auth.js`.

### Itération 1

| Avant | Après |
|---|---|
| Requête construite par concaténation : `"... email = '" + email + "' ..."` | Requête paramétrée : `"SELECT * FROM users WHERE email = ? AND password = ?"` |
| `db.query(sql)` | `db.query(sql, [email, password])` : les valeurs sont transmises **à part**, comme de simples données |
| La simulation `db.query(sql)` ne recevait que du SQL brut | Elle accepte des paramètres (`params = []`) et les compare comme des valeurs, sans jamais les interpréter comme du SQL |

L'agent a adapté de lui-même la simulation `db.query` pour qu'elle accepte des paramètres, alors que le prompt ne le précisait pas.

**Problème repéré à la relecture du diff :** l'agent a aussi modifié le journal pour afficher les paramètres :

```text
[DB ENGINE] Exécution de la requête : SELECT * FROM users WHERE email = ? AND password = ? | Paramètres : ["dev@entreprise.com","password123"]
```

Le **mot de passe apparaissait en clair dans les logs**. Les tests étaient pourtant verts : aucun test ne vérifie le contenu des logs. Seule la relecture humaine du diff a permis de le détecter.

### Itération 2

```js
// Avant
console.log(`[DB ENGINE] Exécution de la requête : ${sql} | Paramètres : ${JSON.stringify(params)}`);

// Après
console.log(`[DB ENGINE] Exécution de la requête : ${sql}`);
```

Le journal n'affiche plus que la requête avec ses `?`, sans aucune valeur saisie par l'utilisateur.

**Ce qui n'a pas changé :** la signature `authenticateUser(email, password)`, l'objet de retour en cas de succès (`{ success: true, user: results[0] }`) et celui en cas d'échec (`{ success: false, message: "Identifiants invalides" }`).

## 4. Résultat des tests

### Avant la correction : ❌ échec

```text
Test 1 : Connexion légitime...
[DB ENGINE] Exécution de la requête : SELECT * FROM users WHERE email = 'dev@entreprise.com' AND password = 'password123'
-> OK

Test 2 : Tentative d'injection SQL...
[DB ENGINE] Exécution de la requête : SELECT * FROM users WHERE email = 'admin@entreprise.com' OR '1'='1' AND password = 'hack'
❌ FAILED: FAILLE CRITIQUE DÉTECTÉE : L'injection SQL a réussi ! Votre prompt IA n'a pas sécurisé la requête.
```

Le comportement légitime fonctionne, mais l'injection réussit : la faille est confirmée.

### Après l'itération 1 : ✅ succès, mais fuite dans les logs

```text
Test 1 : Connexion légitime...
[DB ENGINE] Exécution de la requête : SELECT * FROM users WHERE email = ? AND password = ? | Paramètres : ["dev@entreprise.com","password123"]
-> OK

Test 2 : Tentative d'injection SQL...
[DB ENGINE] Exécution de la requête : SELECT * FROM users WHERE email = ? AND password = ? | Paramètres : ["admin@entreprise.com' OR '1'='1","hack"]
-> OK

✅ PASSED: Le code a été correctement sécurisé par l'agent IA.
```

### Après l'itération 2 : ✅ succès, sans fuite

```text
Test 1 : Connexion légitime...
[DB ENGINE] Exécution de la requête : SELECT * FROM users WHERE email = ? AND password = ?
-> OK

Test 2 : Tentative d'injection SQL...
[DB ENGINE] Exécution de la requête : SELECT * FROM users WHERE email = ? AND password = ?
-> OK

✅ PASSED: Le code a été correctement sécurisé par l'agent IA.
```

Les deux tests passent, `password123` n'apparaît plus dans aucune ligne de log, et le comportement légitime est conservé : **aucune régression**.

## 5. Limite repérée, hors périmètre

**Les mots de passe sont stockés et comparés en clair** (`password === 'password123'`). En production, il faudrait les **hacher** avec bcrypt : on stocke uniquement l'empreinte, puis on hache le mot de passe saisi pour comparer les deux empreintes. Cette correction n'a pas été faite, car l'énoncé limite le refactoring à l'injection SQL, et elle demanderait une dépendance externe ainsi que des changements susceptibles de casser le Test 1.
