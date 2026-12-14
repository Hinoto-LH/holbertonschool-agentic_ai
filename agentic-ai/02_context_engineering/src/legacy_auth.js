// Simulation très basique d'un connecteur de base de données
const db = {
    query: (sql, params) => {
        // Les paramètres ne sont jamais journalisés : ils contiennent le mot de passe
        console.log(`[DB ENGINE] Exécution de la requête : ${sql}`);

        // Requête paramétrée : le moteur traite chaque valeur comme une donnée,
        // jamais comme du SQL. Une valeur piégée ne peut donc pas modifier la requête.
        if (params) {
            if (sql === "SELECT * FROM users WHERE email = ? AND password = ?") {
                const [email, password] = params;
                if (email === 'dev@entreprise.com' && password === 'password123') {
                    return [{ id: 1, role: 'admin', email: 'dev@entreprise.com' }];
                }
            }
            return [];
        }

        // Simulation du comportement vulnérable face à une injection SQL classique
        if (sql.includes("' OR '1'='1")) {
            return [{ id: 999, role: 'admin', email: 'hacked@entreprise.com' }]; // Fuite de données
        }
        
        if (sql === "SELECT * FROM users WHERE email = 'dev@entreprise.com' AND password = 'password123'") {
            return [{ id: 1, role: 'admin', email: 'dev@entreprise.com' }];
        }
        return [];
    }
};

/**
 * Fonction d'authentification, sécurisée contre l'injection SQL
 * par une requête paramétrée (placeholders « ? »).
 */
function authenticateUser(email, password) {
    // Les valeurs saisies ne sont plus concaténées dans le SQL :
    // elles sont transmises à part, comme paramètres de la requête.
    const sql = "SELECT * FROM users WHERE email = ? AND password = ?";

    const results = db.query(sql, [email, password]);

    if (results.length > 0) {
        return { success: true, user: results[0] };
    }
    return { success: false, message: "Identifiants invalides" };
}

module.exports = { authenticateUser };