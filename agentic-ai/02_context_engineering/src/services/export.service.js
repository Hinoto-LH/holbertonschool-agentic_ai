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
