// middleware/auth.js

const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');

dotenv.config();

const auth = (req, res, next) => {
    try {
        // 1. Récupérer le jeton du header "Authorization"
        // Le format attendu est "Bearer <TOKEN>"
        const token = req.headers.authorization.split(' ')[1]; 
        
        // 2. Vérifier et décoder le jeton
        const decodedToken = jwt.verify(token, process.env.JWT_SECRET);
        
        // 3. Ajouter l'ID de l'utilisateur à l'objet de requête (req)
        // Cela permettra à toutes les routes protégées de savoir qui fait la requête
        req.userData = { userId: decodedToken.userId, userEmail: decodedToken.userEmail };
        
        // Passer au middleware ou à la fonction de route suivante
        next(); 

    } catch (error) {
        // Erreur si le jeton est manquant, invalide ou expiré
        return res.status(401).json({
            message: 'Authentification échouée. Jeton invalide ou manquant.',
            details: error.message 
        });
    }
};

module.exports = auth;