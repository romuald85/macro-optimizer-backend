const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth'); // Importation du middleware de protection

// ------------------------------------------------------------------
// POST /api/restes/ajouter
// Ajout d'un reste à l'inventaire de l'utilisateur (Protégé par JWT)
// ------------------------------------------------------------------
router.post('/ajouter', auth, async (req, res) => {
    // req.userData est injecté par le middleware 'auth' et contient l'ID de l'utilisateur
    const utilisateur_id = req.userData.userId; 
    
    // Données attendues du corps de la requête
    const { aliment_id, quantite_disponible, unite_mesure, est_cuisiner } = req.body;

    // Vérification de base des données
    if (!aliment_id || !quantite_disponible || !unite_mesure) {
        return res.status(400).json({ error: 'Les informations sur l\'aliment, la quantité et l\'unité sont requises.' });
    }

    try {
        // La requête préparée insère le reste dans la table 'restes_utilisateur'
        const query = `
            INSERT INTO restes_utilisateur 
            (utilisateur_id, aliment_id, quantite_disponible, unite_mesure, est_cuisiner)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id, date_ajout;
        `;
        const values = [
            utilisateur_id,
            aliment_id,
            quantite_disponible,
            unite_mesure,
            est_cuisiner || false // Utilise false si non spécifié
        ];
        
        const result = await db.query(query, values);
        
        res.status(201).json({ 
            message: "Reste ajouté à l'inventaire avec succès.", 
            reste: result.rows[0] 
        });

    } catch (err) {
        console.error('Erreur lors de l\'ajout du reste :', err.stack);
        // Une erreur 23503 pourrait indiquer que l'aliment_id n'existe pas
        res.status(500).json({ error: 'Erreur interne du serveur lors de l\'ajout du reste.' });
    }
});

// routes/restes.js

// ... (code précédent, y compris l'importation de auth) ...

// ------------------------------------------------------------------
// GET /api/restes/
// Lister l'inventaire complet de l'utilisateur (Protégé par JWT)
// ------------------------------------------------------------------
router.get('/', auth, async (req, res) => {
    // Récupérer l'ID de l'utilisateur connecté
    const utilisateur_id = req.userData.userId;

    try {
        // Sélectionner les restes, en joignant la table 'aliments' pour avoir le nom et les macros
        const query = `
            SELECT 
                r.id, 
                r.quantite_disponible, 
                r.unite_mesure,
                r.est_cuisiner,
                r.date_ajout,
                a.nom_fr,
                a.calories_100g,
                a.proteines_100g,
                a.glucides_100g,
                a.lipides_100g
            FROM restes_utilisateur r
            JOIN aliments a ON r.aliment_id = a.id
            WHERE r.utilisateur_id = $1
            ORDER BY r.date_ajout DESC;
        `;
        const result = await db.query(query, [utilisateur_id]);

        res.status(200).json(result.rows);

    } catch (err) {
        console.error('Erreur lors de la récupération des restes :', err.stack);
        res.status(500).json({ error: 'Erreur interne du serveur lors de la récupération des restes.' });
    }
});

// ------------------------------------------------------------------
// DELETE /api/restes/:id
// Supprimer un reste de l'inventaire (Protégé par JWT)
// ------------------------------------------------------------------
router.delete('/:id', auth, async (req, res) => {
    const reste_id = req.params.id; // L'ID du reste à supprimer (de l'URL)
    const utilisateur_id = req.userData.userId; 

    try {
        // Supprime le reste, mais seulement s'il appartient bien à l'utilisateur connecté
        const query = 'DELETE FROM restes_utilisateur WHERE id = $1 AND utilisateur_id = $2 RETURNING id;';
        const result = await db.query(query, [reste_id, utilisateur_id]);

        if (result.rowCount === 0) {
            return res.status(404).json({ error: "Reste non trouvé ou n'appartient pas à cet utilisateur." });
        }

        res.status(200).json({ message: 'Reste supprimé avec succès.', id_supprime: reste_id });

    } catch (err) {
        console.error('Erreur lors de la suppression du reste :', err.stack);
        res.status(500).json({ error: 'Erreur interne du serveur lors de la suppression.' });
    }
});

// ------------------------------------------------------------------
// PUT /api/restes/:id
// Modifier un reste de l'inventaire (Protégé par JWT)
// ------------------------------------------------------------------
router.put('/:id', auth, async (req, res) => {
    const reste_id = req.params.id;
    const utilisateur_id = req.userData.userId;
    
    // On ne permet de modifier que la quantité et le statut 'est_cuisiner'
    const { quantite_disponible, unite_mesure, est_cuisiner } = req.body; 

    if (!quantite_disponible || !unite_mesure) {
         return res.status(400).json({ error: 'La quantité et l\'unité sont requises pour la mise à jour.' });
    }

    try {
        const query = `
            UPDATE restes_utilisateur 
            SET quantite_disponible = $1, 
                unite_mesure = $2, 
                est_cuisiner = $3,
                date_ajout = NOW()
            WHERE id = $4 AND utilisateur_id = $5
            RETURNING *;
        `;
        const values = [quantite_disponible, unite_mesure, est_cuisiner || false, reste_id, utilisateur_id];
        
        const result = await db.query(query, values);

        if (result.rowCount === 0) {
            return res.status(404).json({ error: "Reste non trouvé ou n'appartient pas à cet utilisateur." });
        }

        res.status(200).json({ message: 'Reste mis à jour avec succès.', reste: result.rows[0] });

    } catch (err) {
        console.error('Erreur lors de la mise à jour du reste :', err.stack);
        res.status(500).json({ error: 'Erreur interne du serveur lors de la mise à jour.' });
    }
});
// À implémenter :

module.exports = router;