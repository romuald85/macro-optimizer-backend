const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth'); 
const { optimizeMacros } = require('../utils/optimizer'); // Ce sera notre fonction magique !

// ------------------------------------------------------------------
// GET /api/optimisation
// Calcule la combinaison optimale de restes (Protégé par JWT)
// ------------------------------------------------------------------
router.get('/', auth, async (req, res) => {
    const utilisateur_id = req.userData.userId; 

    try {
        // 1. Récupérer les objectifs de l'utilisateur
        const objectifsQuery = 'SELECT objectif_calorique, objectif_proteines, objectif_glucides, objectif_lipides FROM utilisateurs WHERE id = $1';
        const objectifsResult = await db.query(objectifsQuery, [utilisateur_id]);
        
        if (objectifsResult.rows.length === 0) {
            return res.status(404).json({ error: 'Objectifs utilisateur non trouvés.' });
        }
        const objectifs = objectifsResult.rows[0];

        // 2. Récupérer l'inventaire des restes de l'utilisateur
        const inventaireQuery = `
            SELECT 
                r.id, 
                r.quantite_disponible, 
                r.unite_mesure,
                a.nom_fr,
                a.calories_100g,
                a.proteines_100g,
                a.glucides_100g,
                a.lipides_100g
            FROM restes_utilisateur r
            JOIN aliments a ON r.aliment_id = a.id
            WHERE r.utilisateur_id = $1;
        `;
        const inventaireResult = await db.query(inventaireQuery, [utilisateur_id]);
        const inventaire = inventaireResult.rows;

        // 3. Exécuter la fonction d'optimisation
        const resultatsOptimisation = optimizeMacros(objectifs, inventaire);

        res.status(200).json({
            objectifs_utilises: objectifs,
            inventaire_utilise: inventaire.length,
            resultat_optimal: resultatsOptimisation
        });

    } catch (err) {
        console.error('Erreur lors de l\'optimisation :', err.stack);
        res.status(500).json({ error: 'Erreur interne du serveur lors de l\'optimisation des macros.' });
    }
});

module.exports = router;