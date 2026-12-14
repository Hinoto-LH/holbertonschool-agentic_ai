#file:src/repositories/user.repository.js #file:src/services/user.service.js

Crée un nouveau service src/services/export.service.js qui exporte les données d'un utilisateur au format JSON à partir de son email.

Contraintes strictes :
- Reproduis EXACTEMENT le pattern de user.service.js : une classe ExportService avec des méthodes async, exportée en instance unique avec module.exports = new ExportService().
- Accède aux données uniquement via require('../repositories/user.repository'), comme dans user.service.js.
- N'utilise que la méthode existante findByEmail. N'invente aucune autre méthode du repository.
- Gère les erreurs comme dans user.service.js : si l'utilisateur n'existe pas, throw new Error avec un message en français. Pas de try/catch, pas de classe d'erreur personnalisée.
- N'ajoute aucune dépendance externe et ne modifie aucun fichier existant.Feature: Authentification Utilisateur
  Scenario: Connexion réussie avec identifiants valides
    Given un utilisateur avec l'email "dev@entreprise.com" existe en base
    When l'utilisateur soumet ses identifiants valides
    Then le système doit générer un token JWT valide