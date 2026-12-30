import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { sql } from 'drizzle-orm';
import { db } from './db/client.js';
import { chargerSession, exigerSession } from './middlewares/session.js';
import { exigerRole } from './middlewares/roles.js';
import { verifierCsrf } from './middlewares/csrf.js';
import { gererErreurs, routeInconnue } from './middlewares/erreurs.js';
import { routesAuth } from './modules/auth/auth.routes.js';
import { routesDocuments } from './modules/documents/documents.routes.js';
import { routesAssistant } from './modules/assistant/assistant.routes.js';
import { routesOrientation } from './modules/orientation/orientation.routes.js';
import { routesAcces, routesEquipe } from './modules/equipements/equipements.routes.js';
import { routesArrivees } from './modules/admin/arrivees.routes.js';
import { routesAccesAdmin } from './modules/admin/acces.routes.js';
import { routesDocumentsAdmin } from './modules/admin/documents.routes.js';

const specification = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'openapi.yaml');

/** Construit l'application Express. Séparée du serveur pour être testée avec Supertest. */
export function creerApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // l'API est toujours derrière Caddy
  app.use(helmet());
  app.use(express.json({ limit: '200kb' }));
  app.use(cookieParser());

  const api = express.Router();
  api.get('/sante', async (_req, res) => {
    await db.execute(sql`select 1`);
    res.json({ statut: 'ok' });
  });

  api.get('/openapi.yaml', (_req, res) => res.type('application/yaml').sendFile(specification));

  api.use(chargerSession, verifierCsrf);
  api.use('/auth', routesAuth);

  // Refus par défaut (R1) : tout ce qui suit exige une session valide.
  api.use(exigerSession);
  api.get('/moi', (req, res) => res.json({ utilisateur: req.utilisateur }));
  api.get('/csrf', (req, res) => res.json({ jetonCsrf: req.session.jetonCsrf }));
  api.use('/documents', routesDocuments);
  api.use('/assistant', routesAssistant);
  api.use('/interlocuteurs', routesOrientation);
  api.use('/acces', routesAcces);
  api.use('/equipe', routesEquipe);
  api.use('/admin', exigerRole('rh'));
  api.use('/admin/arrivees', routesArrivees);
  api.use('/admin/acces', routesAccesAdmin);
  api.use('/admin/documents', routesDocumentsAdmin);

  app.use('/api', api, routeInconnue);
  app.use(routeInconnue);
  app.use(gererErreurs);
  return app;
}
