// db.js

const { Pool } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

// Configuration de la connexion à la base de données
const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

// Test de connexion (laissé pour le débogage)
pool.connect((err, client, done) => {
    if (err) {
        console.error('Erreur de connexion à la base de données :', err.stack);
    } else {
        console.log('Connexion à PostgreSQL réussie !');
        client.release();
    }
});

module.exports = {
    // Méthode pour utiliser le pool, ici nous utiliserons le pool direct
    query: (text, params) => pool.query(text, params),
};