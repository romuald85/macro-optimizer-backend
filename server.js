// server.js

const express = require('express');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Importation des modules de route
const alimentsRoutes = require('./routes/aliments'); 
const utilisateursRoutes = require('./routes/utilisateurs');
const restesRoutes = require('./routes/restes');
const optimisationRoutes = require('./routes/optimisation');
const db = require('./db'); // Nécessaire pour la connexion initiale, même si les routes l'utilisent

// Middleware pour analyser les requêtes JSON
app.use(express.json());

// ----------------------------------------------------
// MISE EN PLACE DES ROUTES
// ----------------------------------------------------

// Route de base de test
app.get('/', (req, res) => {
    res.status(200).send('Bienvenue sur le Backend Macro Optimizer !');
});


app.use('/api/aliments', alimentsRoutes); 
app.use('/api/utilisateurs', utilisateursRoutes);
app.use('/api/restes', restesRoutes);
app.use('/api/optimisation', optimisationRoutes);


// ----------------------------------------------------

// Démarrage du serveur
app.listen(PORT, () => {
    console.log(`Connexion à PostgreSQL réussie ! (via db.js)`);
    console.log(`Serveur démarré sur le port ${PORT}`);
    console.log(`Accédez à http://localhost:${PORT}`);
});