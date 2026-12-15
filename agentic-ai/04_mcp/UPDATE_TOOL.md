# UPDATE_TOOL : un Tool MCP qui modifie les données

Agent : **Claude Code** v2.1.292 (Opus 5.5), lancé dans `agentic-ai/04_mcp/`. Le code a été écrit par l'agent à partir d'un prompt R-C-T-C-F, puis relu avant le test.

## Le Tool ajouté

| | |
|---|---|
| **Nom** | `update_customer_status` |
| **Serveur** | `crm-server` (nom complet côté Claude Code : `mcp__crm-server__update_customer_status`) |
| **Paramètres obligatoires** | `email` (string), `new_status` (string) |
| **Fichier** | [`mcp_server.js`](mcp_server.js), à la place des deux commentaires `TODO (Tâche 3)` |

**Déclaration** (`ListToolsRequestSchema`) :

```js
{
  name: "update_customer_status",
  description: "Met à jour le statut d'un client via son email.",
  inputSchema: {
    type: "object",
    properties: {
      email: { type: "string", description: "L'email du client (ex: dev@entreprise.com)" },
      new_status: { type: "string", description: "Le nouveau statut du client (ex: VIP)" }
    },
    required: ["email", "new_status"]
  }
}
```

**Logique métier** (`CallToolRequestSchema`) :

```js
if (request.params.name === "update_customer_status") {
  const { email, new_status } = request.params.arguments;
  const data = DATABASE[email];

  if (!data) {
    return {
      content: [{ type: "text", text: `Erreur: Aucun client trouvé pour l'email ${email}` }],
      isError: true,
    };
  }

  data.status = new_status;

  return {
    content: [{ type: "text", text: `Succès: Le statut du client ${email} est maintenant "${new_status}"` }]
  };
}
```

**Relecture du diff :** seuls les deux `TODO` ont été remplacés. `get_customer_status` n'a pas changé, l'API du SDK du Starter Kit (`Server`, `setRequestHandler`) est conservée, et un e-mail inconnu renvoie la même erreur que `get_customer_status`, avec `isError: true`. Syntaxe vérifiée avec `node --check`.

**Rechargement :** le serveur déjà lancé gardait l'ancien code et n'exposait qu'un seul Tool. Les sessions Claude Code ont été fermées puis relancées : `/mcp` affiche alors `2 tools`.

## Le test

**Prompt :**

```text
Exécute explicitement l'outil MCP `update_customer_status` pour passer le client dev@entreprise.com en statut Inactif
```

**Paramètres transmis :**

| Paramètre | Valeur |
|---|---|
| `email` | `dev@entreprise.com` |
| `new_status` | `Inactif` |

**Résultat retourné par le Tool :**

```text
Succès: Le statut du client dev@entreprise.com est maintenant "Inactif"
```

## La vérification avant l'autorisation (Human-in-the-Loop)

Claude Code s'est arrêté avant l'appel et a affiché la demande d'autorisation :

```text
Tool use
 crm-server — Update Customer Status Tool: (MCP)
 email: "dev@entreprise.com"
 new_status: "Inactif"
 About the crm-server — Update Customer Status Tool:
 │ Met à jour le statut d'un client via son email.

 Do you want to proceed?
 ❯ 1. Yes
   2. Yes, and don't ask again for crm-server — Update Customer Status commands in …
   3. No
```

**Vérifié avant d'accepter :**

- ✅ le Tool est bien `update_customer_status`, sur le serveur `crm-server` ;
- ✅ `email` vaut `dev@entreprise.com` ;
- ✅ `new_status` vaut `Inactif` ;
- ✅ la description affichée est celle déclarée dans `mcp_server.js`.

L'appel a été autorisé avec **`1. Yes`**, pour cet appel seulement. L'option 2 a été écartée : elle aurait autorisé d'avance tous les appels futurs de ce Tool, sans nouvelle vérification.

## Constat : le premier essai, sans contrôle

Un premier essai a été lancé alors que la session était en **mode auto** (`permissionMode: "auto"` dans l'historique de la session). L'appel `update_customer_status` s'est exécuté **sans aucune demande d'autorisation**, en environ 2 secondes. Le résultat était identique, mais aucune vérification humaine n'avait eu lieu.

Le test a donc été refait après être repassé en mode par défaut, ce qui a produit la demande d'autorisation ci-dessus.

**Leçon :** le Human-in-the-Loop dépend aussi du **mode de permission** de l'agent. Pour un Tool qui **lit**, une exécution automatique est peu risquée. Pour un Tool qui **écrit**, la validation manuelle est le dernier garde-fou : il faut vérifier que le mode actif la déclenche bien.

## Limite : une base en mémoire

`DATABASE` est un objet JavaScript **en mémoire**. Le changement de statut dure tant que le serveur tourne, et il disparaît à chaque redémarrage : après une reconnexion de `crm-server`, `dev@entreprise.com` redevient « Active ». C'est suffisant pour un CRM factice. Un vrai CRM écrirait dans une base de données persistante.
