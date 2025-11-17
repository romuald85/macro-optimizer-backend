// routes/aliments.js

const express = require('express');
const router = express.Router(); // Crée un nouvel objet router Express
const db = require('../db');    // Assurez-vous que le chemin vers db.js est correct !

// Point d'API : GET /api/aliments
// Récupère la liste de tous les aliments
router.get('/', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM aliments ORDER BY nom_fr ASC');
        
        // Note : On utilise '/' car le chemin complet sera /api/aliments (voir server.js)
        res.status(200).json(result.rows); 
    } catch (err) {
        console.error('Erreur lors de la récupération des aliments :', err.stack);
        res.status(500).json({ error: 'Erreur interne du serveur' });
    }
});

// Exportez l'objet router pour qu'il soit utilisable dans server.js
module.exports = router;