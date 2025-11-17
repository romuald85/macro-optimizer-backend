// utils/optimizer.js

/**
 * Fonction heuristique simple pour optimiser les macros.
 * @param {Object} objectifs - Objectifs de l'utilisateur (calories, proteines, glucides, lipides).
 * @param {Array} inventaire - Liste des restes disponibles.
 * @returns {Object} Le meilleur plan trouvé (combinaison et écarts).
 */
const optimizeMacros = (objectifs, inventaire) => {
    // Si l'inventaire est vide, on ne peut rien faire.
    if (!inventaire || inventaire.length === 0) {
        return { combinaison: [], macros_atteintes: {}, ecart_total: Infinity, message: "Inventaire vide." };
    }

    // --- Paramètres de l'algorithme ---
    const MAX_ITERATIONS = 5000; // Nombre de tentatives de combinaisons aléatoires
    const MAX_ITEMS_PER_MEAL = 4; // Limite le nombre d'aliments dans une combinaison
    let meilleurPlan = { combinaison: [], macros_atteintes: {}, ecart_total: Infinity };

    // Fonction pour calculer l'écart quadratique total (plus le score est petit, mieux c'est)
    const calculateError = (currentMacros) => {
        // Nous donnons plus de poids à la protéine pour privilégier la qualité nutritionnelle
        const PROTEIN_WEIGHT = 2; 
        
        const errorCal = Math.pow(currentMacros.calories - objectifs.objectif_calorique, 2);
        const errorProt = Math.pow(currentMacros.proteines - objectifs.objectif_proteines, 2) * PROTEIN_WEIGHT;
        const errorGluc = Math.pow(currentMacros.glucides - objectifs.objectif_glucides, 2);
        const errorLip = Math.pow(currentMacros.lipides - objectifs.objectif_lipides, 2);

        return errorCal + errorProt + errorGluc + errorLip;
    };

    // --- Boucle de Monte Carlo simplifiée ---
    for (let i = 0; i < MAX_ITERATIONS; i++) {
        let currentMacros = { calories: 0, proteines: 0, glucides: 0, lipides: 0 };
        let currentCombinaison = [];
        
        // Sélectionne un nombre aléatoire d'éléments pour ce "repas"
        const numItems = Math.floor(Math.random() * Math.min(inventaire.length, MAX_ITEMS_PER_MEAL)) + 1;
        
        // Choisit des éléments aléatoires de l'inventaire
        const itemsIndices = Array.from({ length: inventaire.length }, (_, k) => k)
            .sort(() => 0.5 - Math.random()) // Mélange l'inventaire
            .slice(0, numItems); // Prend les 'numItems' premiers

        // Calcule les macros et la quantité de chaque élément
        for (const index of itemsIndices) {
            const item = inventaire[index];
            
            // On ne prend jamais plus que la quantité disponible, ni plus de 300g (une portion raisonnable)
            const maxPortion = Math.min(item.quantite_disponible, 300); 
            // Prend une portion aléatoire (entre 50g et maxPortion)
            const portionGrams = Math.random() * (maxPortion - 50) + 50; 
            
            // Calcule les macros pour cette portion
            const ratio = portionGrams / 100;
            const itemMacros = {
                calories: item.calories_100g * ratio,
                proteines: item.proteines_100g * ratio,
                glucides: item.glucides_100g * ratio,
                lipides: item.lipides_100g * ratio,
            };

            // Ajoute à la combinaison actuelle
            currentCombinaison.push({
                nom: item.nom_fr,
                quantite: Math.round(portionGrams),
                unite: item.unite_mesure,
                macros: itemMacros
            });

            // Cumule les macros totales
            currentMacros.calories += itemMacros.calories;
            currentMacros.proteines += itemMacros.proteines;
            currentMacros.glucides += itemMacros.glucides;
            currentMacros.lipides += itemMacros.lipides;
        }
        
        // Calcule le score d'erreur pour cette combinaison
        const currentError = calculateError(currentMacros);

        // Si cette combinaison est meilleure que la meilleure trouvée jusqu'à présent
        if (currentError < meilleurPlan.ecart_total) {
            meilleurPlan = {
                combinaison: currentCombinaison,
                macros_atteintes: currentMacros,
                ecart_total: currentError,
                message: "Optimisation trouvée par heuristique."
            };
        }
    }

    return meilleurPlan;
};

module.exports = {
    optimizeMacros
};