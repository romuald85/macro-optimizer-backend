const express = require('express');
const router = express.Router();
const db = require('../db');
const bcrypt = require('bcryptjs'); 
const jwt = require('jsonwebtoken'); // Importation nécessaire pour les JWT
const auth = require('../middleware/auth');

// ------------------------------------------------------------------
// POST /api/utilisateurs/inscription
// Créer un nouvel utilisateur avec hachage du mot de passe
// ------------------------------------------------------------------
router.post('/inscription', async (req, res) => {
    const { nom_utilisateur, email, mot_de_passe, objectifs } = req.body;
    
    if (!nom_utilisateur || !email || !mot_de_passe || !objectifs) {
        return res.status(400).json({ error: 'Tous les champs sont requis.' });
    }

    try {
        // 1. Hacher le mot de passe avant de le stocker
        const salt = await bcrypt.genSalt(10);
        const mot_de_passe_hash = await bcrypt.hash(mot_de_passe, salt);

        // 2. Insérer l'utilisateur dans la base de données (Requête préparée)
        const query = `
            INSERT INTO utilisateurs 
            (nom_utilisateur, email, mot_de_passe_hash, objectif_calorique, objectif_proteines, objectif_glucides, objectif_lipides)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING id, nom_utilisateur, email;
        `;
        const values = [
            nom_utilisateur, 
            email, 
            mot_de_passe_hash, 
            objectifs.calories, 
            objectifs.proteines, 
            objectifs.glucides, 
            objectifs.lipides
        ];
        
        const result = await db.query(query, values);
        
        res.status(201).json({ 
            message: "Utilisateur créé avec succès.", 
            utilisateur: result.rows[0] 
        });

    } catch (err) {
        // Gestion de l'erreur d'email déjà utilisé
        if (err.code === '23505') {
            return res.status(409).json({ error: 'Cet email est déjà utilisé.' });
        }
        console.error('Erreur inscription :', err.stack);
        res.status(500).json({ error: 'Erreur interne du serveur lors de l\'inscription.' });
    }
});


// ------------------------------------------------------------------
// POST /api/utilisateurs/connexion
// Gérer la connexion de l'utilisateur et générer un JWT
// ------------------------------------------------------------------
router.post('/connexion', async (req, res) => {
    const { email, mot_de_passe } = req.body;
    
    if (!email || !mot_de_passe) {
        return res.status(400).json({ error: 'L\'email et le mot de passe sont requis.' });
    }

    try {
        // 1. Chercher l'utilisateur par son email (requête préparée)
        const userQuery = 'SELECT id, email, mot_de_passe_hash FROM utilisateurs WHERE email = $1';
        const result = await db.query(userQuery, [email]);

        const utilisateur = result.rows[0];

        // Vérification 1 : L'utilisateur n'existe pas
        if (!utilisateur) {
            return res.status(401).json({ error: 'Identifiants invalides.' });
        }

        // 2. Comparer le mot de passe fourni avec le hachage stocké
        const estValide = await bcrypt.compare(mot_de_passe, utilisateur.mot_de_passe_hash);

        // Vérification 2 : Le mot de passe est incorrect
        if (!estValide) {
            return res.status(401).json({ error: 'Identifiants invalides.' });
        }

        // 3. Succès de la connexion : GÉNÉRER LE JETON JWT
        
        // Payload (L'ID et l'email sont nécessaires pour identifier l'utilisateur plus tard)
        const payload = {
            userId: utilisateur.id,
            userEmail: utilisateur.email
        };
        
        // Création du jeton signé
        const token = jwt.sign(
            payload, 
            process.env.JWT_SECRET, 
            { expiresIn: '1h' } // Le jeton expire après 1 heure
        );

        // Supprimer le hachage avant de renvoyer l'objet utilisateur
        delete utilisateur.mot_de_passe_hash; 
        
        res.status(200).json({
            message: 'Connexion réussie.',
            utilisateur: utilisateur,
            token: token // Le client (application mobile) doit stocker ce jeton
        });

    } catch (err) {
        console.error('Erreur connexion :', err.stack);
        res.status(500).json({ error: 'Erreur interne du serveur lors de la connexion.' });
    }
});

// ------------------------------------------------------------------
// PUT /api/utilisateurs/objectifs
// Modifier les objectifs de macros de l'utilisateur (Protégé par JWT)
// ------------------------------------------------------------------
router.put('/objectifs', auth, async (req, res) => {
    // ID de l'utilisateur tiré du jeton JWT
    const utilisateur_id = req.userData.userId; 
    
    // Données attendues
    const { calories, proteines, glucides, lipides } = req.body;

    if (!calories || !proteines || !glucides || !lipides) {
        return res.status(400).json({ error: 'Tous les objectifs (calories, protéines, glucides, lipides) sont requis.' });
    }

    try {
        const query = `
            UPDATE utilisateurs 
            SET objectif_calorique = $1, 
                objectif_proteines = $2, 
                objectif_glucides = $3, 
                objectif_lipides = $4
            WHERE id = $5
            RETURNING id, objectif_calorique, objectif_proteines, objectif_glucides, objectif_lipides;
        `;
        const values = [calories, proteines, glucides, lipides, utilisateur_id];
        
        const result = await db.query(query, values);

        if (result.rowCount === 0) {
            // Ne devrait jamais arriver si le token est valide
            return res.status(404).json({ error: 'Utilisateur non trouvé.' }); 
        }

        res.status(200).json({ 
            message: 'Objectifs mis à jour avec succès.', 
            nouveaux_objectifs: result.rows[0] 
        });

    } catch (err) {
        console.error('Erreur lors de la mise à jour des objectifs :', err.stack);
        res.status(500).json({ error: 'Erreur interne du serveur lors de la mise à jour des objectifs.' });
    }
});

module.exports = router;