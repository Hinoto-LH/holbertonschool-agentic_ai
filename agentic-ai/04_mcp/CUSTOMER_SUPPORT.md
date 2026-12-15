# CUSTOMER_SUPPORT : un ticket client résolu par MCP

Agent : **Claude Code** v2.1.292 (Opus 5.5), lancé dans `agentic-ai/04_mcp/`, avec le serveur `crm-server` configuré dans [MCP_SETUP.md](MCP_SETUP.md).

## Le prompt utilisé

```text
Un client se plaint que sa commande est bloquée. Son email est `ceo@entreprise.com`. Exécute explicitement l'outil MCP nommé `get_customer_status` pour trouver le statut de sa commande et rédige un brouillon d'email d'excuses techniques.
```

## Le Tool MCP exécuté

| | |
|---|---|
| **Tool** | `get_customer_status` |
| **Serveur** | `crm-server` |
| **Nom complet côté Claude Code** | `mcp__crm-server__get_customer_status` |
| **Argument envoyé** | `{"email": "ceo@entreprise.com"}` |

## Le statut retourné par le CRM

Réponse brute du Tool :

```json
{
  "id": 102,
  "status": "VIP",
  "order_status": "Retardée - Rupture de stock"
}
```

| Champ | Valeur |
|---|---|
| ID client | 102 |
| Statut client | **VIP** |
| Statut de la commande | **Retardée - Rupture de stock** |

## Le brouillon d'e-mail généré par l'agent

Avant le brouillon, l'agent a signalé un écart entre la demande et les données :

> **Attention :** le CRM indique une rupture de stock, pas un problème technique. J'ai donc écrit l'email sur la vraie cause. Parler d'un incident technique au client serait faux, et ça se verrait s'il relance. Le CRM ne donne ni la date de réapprovisionnement ni le nom du client : j'ai laissé des champs `[entre crochets]` à compléter.

---

**Objet :** Votre commande : retard dû à une rupture de stock, nos excuses

Bonjour [Nom du client],

Merci de nous avoir signalé le blocage de votre commande. Nous vous présentons toutes nos excuses pour ce retard.

Nous avons vérifié votre dossier : votre commande n'est pas bloquée par une erreur. Elle est retardée parce qu'un ou plusieurs articles sont en rupture de stock. Nous aurions dû vous prévenir dès le début, et nous le regrettons.

Vous êtes un client prioritaire. Voici ce que nous faisons :

- **Suivi personnel :** [Nom de l'interlocuteur] suit votre commande et sera votre contact direct.
- **Date prévue :** le réapprovisionnement est attendu le [date]. Votre commande partira en priorité dès que le stock arrivera.
- **Autres solutions :** si vous préférez, nous pouvons [vous proposer un article équivalent disponible tout de suite / envoyer tout de suite les articles disponibles / annuler et rembourser la partie concernée].
- **Geste commercial :** [à définir, par exemple livraison express offerte ou remise sur cette commande].

Nous vous tiendrons au courant à chaque étape. Vous pouvez aussi me joindre directement au [téléphone] ou en répondant à cet email.

Encore toutes nos excuses pour ce contretemps, et merci pour votre patience et votre confiance.

Bien cordialement,
[Prénom Nom]
[Poste], Service Client
[Entreprise]

---

L'agent a conclu en proposant, sans les faire : une version « incident technique », et la création du brouillon dans Gmail.

## Constat

1. **L'agent est allé chercher l'information lui-même.** Il a appelé le Tool MCP nommé dans le prompt, au lieu de lire `mcp_server.js` ou de deviner. Aucune donnée client n'a été copiée dans le chat.
2. **Le brouillon s'appuie sur les données réelles.** Le statut **VIP** devient un traitement prioritaire (suivi personnel, envoi en priorité, geste commercial). La **rupture de stock** devient la cause expliquée au client.
3. **L'agent a corrigé la prémisse du prompt.** La demande parlait d'excuses « techniques », mais le CRM indique une rupture de stock. L'agent l'a signalé et a écrit sur la vraie cause. Il n'a pas inventé ce que le CRM ne contient pas (le nom du client, la date de réapprovisionnement) : il a laissé des champs `[entre crochets]`. C'est l'inverse d'une hallucination : la réponse est ancrée dans les données.
4. **Pas d'initiative inattendue.** L'agent avait aussi accès à un connecteur Gmail capable de créer de vrais brouillons. Il ne l'a pas utilisé : il l'a seulement proposé. L'IA propose, le développeur dispose.
