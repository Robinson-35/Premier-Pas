import { config } from '../src/config.js';
import { preparerBase } from '../src/db/preparation.js';
import { chargerDonnees } from '../seed/charger.js';

await preparerBase();
const bilan = await chargerDonnees(config.DATABASE_URL_ADMIN);
console.log(
  `Jeu de données du kit chargé : ${bilan.documents} documents, ${bilan.extraits} extraits indexés.`,
);
console.log(`Fournisseur d'IA utilisé pour les vecteurs : ${config.IA_FOURNISSEUR}.`);
process.exit(0);
