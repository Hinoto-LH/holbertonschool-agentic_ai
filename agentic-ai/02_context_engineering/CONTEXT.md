# Le Défi du Contexte Implicite et de l'Architecture

## Objectif

Faire générer par l'IA un nouveau service d'export de données, sans écrire de code soi-même, en forçant l'outil à **reproduire l'architecture existante** du projet au lieu d'en inventer une.

**Outil utilisé :** Claude Code, à la place de Copilot Chat. Les deux fichiers existants ont été fournis comme contexte avant la génération, comme le ferait l'opérateur `#file` de Copilot.

## 1. Le prompt utilisé

```text
#file:src/repositories/user.repository.js #file:src/services/user.service.js

Crée un nouveau service src/services/export.service.js qui exporte les données d'un utilisateur au format JSON à partir de son email.

Contraintes strictes :
- Reproduis EXACTEMENT le pattern de user.service.js : une classe ExportService avec des méthodes async, exportée en instance unique avec module.exports = new ExportService().
- Accède aux données uniquement via require('../repositories/user.repository'), comme dans user.service.js.
- N'utilise que la méthode existante findByEmail. N'invente aucune autre méthode du repository.
- Gère les erreurs comme dans user.service.js : si l'utilisateur n'existe pas, throw new Error avec un message en français. Pas de try/catch, pas de classe d'erreur personnalisée.
- N'ajoute aucune dépendance externe et ne modifie aucun fichier existant.
```

**Pourquoi ces contraintes :** le repository ne propose qu'une seule méthode, `findByEmail`. Sans la contrainte « n'invente aucune autre méthode », l'IA aurait très probablement appelé un `findAll()` inexistant, le nom le plus probable pour « exporter des utilisateurs ».

## 2. Les fichiers fournis comme contexte

| Fichier | Rôle dans le contexte |
|---|---|
| `src/repositories/user.repository.js` | Montre comment les données sont stockées et les méthodes disponibles (`findByEmail` uniquement) |
| `src/services/user.service.js` | Montre le pattern d'un service : accès au repository et gestion des erreurs |

## 3. Le service généré

- **Nom :** `ExportService` (méthode `exportUserData(email)`)
- **Chemin :** `src/services/export.service.js`

```js
const userRepository = require('../repositories/user.repository');

class ExportService {
    async exportUserData(email) {
        const user = userRepository.findByEmail(email);
        if (!user) {
            throw new Error("Impossible d'exporter : utilisateur introuvable dans le système");
        }
        return JSON.stringify(user, null, 2);
    }
}

module.exports = new ExportService();
```

**Validation :** le service a été exécuté avec Node.js.

- Avec `dev@entreprise.com`, il renvoie le JSON de l'utilisateur (`id`, `name`, `role`).
- Avec un email inconnu, il lève bien une `Error` : « Impossible d'exporter : utilisateur introuvable dans le système ».

## 4. Les éléments de l'architecture existante repris par l'IA

| Élément de l'existant (`user.service.js`) | Repris dans `export.service.js` ? |
|---|---|
| Une classe de service avec des méthodes `async` | ✅ `class ExportService` avec `async exportUserData` |
| Export en instance unique : `module.exports = new …()` | ✅ `module.exports = new ExportService()` |
| Accès direct au repository par `require('../repositories/user.repository')` | ✅ même import, même chemin relatif |
| Appel synchrone de `findByEmail`, sans `await` | ✅ identique |
| Erreur levée par `throw new Error("…")` avec un message en français | ✅ identique, sans `try/catch` ni classe d'erreur maison |
| Aucune méthode inventée dans le repository | ✅ seul `findByEmail` est utilisé |
| Indentation à 4 espaces, même style de code | ✅ identique |

**Résumé :** grâce aux deux fichiers fournis en contexte et aux contraintes explicites, l'IA n'a rien eu à deviner. Elle a reproduit le pattern du projet (singletons, import direct du repository, erreurs simples en français) au lieu d'imposer sa propre architecture. C'est l'inverse du prompt flou de la tâche `01_llm_finops/REPORT.md`, où chaque modèle avait inventé ses propres choix.
