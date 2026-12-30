import { config } from './config.js';
import { creerApp } from './app.js';
import { preparerBase } from './db/preparation.js';
import { logger } from './commun/journal.js';

// Les migrations sont appliquées à chaque démarrage, avec le compte administrateur.
await preparerBase();
creerApp().listen(config.PORT, () => {
  logger.info('API Premiers Pas démarrée', { port: config.PORT, ia: config.IA_FOURNISSEUR });
});
