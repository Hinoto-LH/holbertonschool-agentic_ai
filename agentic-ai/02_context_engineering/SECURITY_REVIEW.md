# Revue de sécurité : injection SQL dans `src/legacy_auth.js`

**Agent utilisé :** Claude Code, à la place du mode Agent de Copilot. La démarche est la même : un prompt structuré, l'analyse du diff proposé, puis les tests relancés.

## 1. Le prompt utilisé pour demander la correction

```text
Contexte : le fichier src/legacy_auth.js contient la fonction authenticateUser(email, password).
Elle construit sa requête SQL en concaténant directement email et password dans la chaîne :
  "SELECT * FROM users WHERE email = '" + email + "' AND password = '" + password + "'"
C'est une faille d'injection SQL : avec l'email  admin@entreprise.com' OR '1'='1
la condition devient toujours vraie et la connexion réussit sans mot de passe valide.
Le Test 2 de test_security.js le démontre.

Tâche : corrige UNIQUEMENT cette faille, en utilisant une requête paramétrée
(placeholders « ? » et valeurs passées séparément à db.query).

Contraintes strictes :
- Ne modifie pas la signature : authenticateUser(email, password).
- Ne modifie pas l'objet de retour en cas de succès : { success: true, user: results[0] },
  afin que le Test 1 (connexion légitime) continue de passer.
- Ne modifie pas l'objet de retour en cas d'échec : { success: false, message: "Identifiants invalides" }.
- Adapte la simulation db pour qu'elle accepte des paramètres, sans y ajouter d'autre logique.
- Ne journalise jamais les valeurs des paramètres (elles contiennent le mot de passe).
- Ne touche à aucun autre fichier, n'ajoute aucune dépendance.

Validation : npm run test:security doit afficher « PASSED » pour les deux tests.
```

## 2. La vulnérabilité identifiée

La fonction `authenticateUser` construisait la requête SQL **en collant les valeurs saisies par l'utilisateur directement dans le texte du SQL**. Un attaquant pouvait donc saisir du SQL au lieu d'un email.

Avec l'email `admin@entreprise.com' OR '1'='1`, la requête devenait :

```sql
SELECT * FROM users WHERE email = 'admin@entreprise.com' OR '1'='1' AND password = 'hack'
```

La condition `'1'='1'` est toujours vraie : la base renvoie un compte **administrateur** sans que le mot de passe soit vérifié. C'est une **injection SQL**, l'une des failles les plus critiques du web (OWASP Top 10, catégorie « Injection »).

**Faille secondaire repérée :** le journal `[DB ENGINE]` affichait la requête complète, donc **le mot de passe en clair** dans les logs.

## 3. Les modifications proposées par l'Agent

Un seul fichier modifié : `src/legacy_auth.js` (22 lignes ajoutées, 8 supprimées).

| Avant | Après |
|---|---|
| Requête construite par concaténation : `"... email = '" + email + "' ..."` | Requête paramétrée : `"SELECT * FROM users WHERE email = ? AND password = ?"` |
| `db.query(sql)` | `db.query(sql, [email, password])` : les valeurs sont transmises **à part**, comme données |
| La simulation `db` ne gérait que du SQL brut | Elle accepte aussi des paramètres et les compare comme de simples valeurs, sans jamais les interpréter comme du SQL |
| Le journal affichait le mot de passe en clair | Le journal n'affiche plus que la requête avec ses `?` |

**Ce qui n'a pas changé :** la signature `authenticateUser(email, password)`, l'objet de retour en cas de succès (`{ success: true, user: ... }`) et celui en cas d'échec (`{ success: false, message: "Identifiants invalides" }`).

**Analyse du diff :** le changement reste limité à la faille demandée. Aucun autre fichier n'est touché et aucune dépendance n'est ajoutée.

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

### Après la correction : ✅ succès

```text
Test 1 : Connexion légitime...
[DB ENGINE] Exécution de la requête : SELECT * FROM users WHERE email = ? AND password = ?
-> OK

Test 2 : Tentative d'injection SQL...
[DB ENGINE] Exécution de la requête : SELECT * FROM users WHERE email = ? AND password = ?
-> OK

✅ PASSED: Le code a été correctement sécurisé par l'agent IA.
```

**Vérifications supplémentaires** (hors suite fournie) :

| Cas testé | Résultat |
|---|---|
| Bon email, bon mot de passe | `{ success: true, user: { id: 1, role: 'admin', email: 'dev@entreprise.com' } }` |
| Bon email, mauvais mot de passe | `{ success: false, message: 'Identifiants invalides' }` |
| Autre injection : `x' OR '1'='1' --` | `{ success: false, message: 'Identifiants invalides' }` |

Aucune régression : le comportement légitime est conservé et l'injection est bloquée.

## 5. Limites restantes (hors périmètre de la tâche)

- **Mots de passe en clair :** la base compare le mot de passe tel quel. En production, il faudrait le stocker **haché** (par exemple avec bcrypt) et comparer les empreintes.
- **Pas de token JWT :** la spécification `specs/auth_workflow.md` demande un token JWT après connexion, ce que la fonction ne génère pas encore.
