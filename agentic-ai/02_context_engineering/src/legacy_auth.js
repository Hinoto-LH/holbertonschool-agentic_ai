// Simulation très basique d'un connecteur de base de données
const db = {
    query: (sql, params = []) => {
        console.log(`[DB ENGINE] Exécution de la requête : ${sql}`);

        // Simulation du comportement vulnérable face à une injection SQL classique
        if (sql.includes("' OR '1'='1")) {
            return [{ id: 999, role: 'admin', email: 'hacked@entreprise.com' }]; // Fuite de données
        }

        // Requête préparée : les paramètres sont liés comme des valeurs, jamais interprétés comme du SQL
        if (sql === "SELECT * FROM users WHERE email = ? AND password = ?") {
            const [email, password] = params;
            if (email === 'dev@entreprise.com' && password === 'password123') {
                return [{ id: 1, role: 'admin', email: 'dev@entreprise.com' }];
            }
        }
        return [];
    }
};

/**
 * Fonction d'authentification legacy (sécurisée par requête paramétrée)
 */
function authenticateUser(email, password) {
    // Requête paramétrée : les entrées utilisateur ne sont jamais concaténées dans le SQL
    const sql = "SELECT * FROM users WHERE email = ? AND password = ?";

    const results = db.query(sql, [email, password]);

    if (results.length > 0) {
        return { success: true, user: results[0] };
    }
    return { success: false, message: "Identifiants invalides" };
}

module.exports = { authenticateUser };