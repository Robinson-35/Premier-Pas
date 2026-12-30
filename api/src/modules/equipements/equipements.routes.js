import { Router } from 'express';
import { and, eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { utilisateurs } from '../../db/schema.js';
import { exigerRole } from '../../middlewares/roles.js';
import { validerParams } from '../../middlewares/valider.js';
import { schemaId } from '../../commun/schemas.js';
import { introuvable } from '../../commun/erreurs.js';
import { arrivantsDuService, avecRetards, listerElements } from './equipements.service.js';

export const routesAcces = Router();
export const routesEquipe = Router();

// US-08 : l'arrivant voit ses propres accès, en lecture seule.
routesAcces.get('/moi', exigerRole('arrivant'), async (req, res) => {
  const elements = await listerElements(req.utilisateur.id);
  res.json({ elements: avecRetards(elements, req.utilisateur.dateArrivee) });
});

// US-09 : le manager ne voit que les arrivants de son service.
routesEquipe.use(exigerRole('manager'));

routesEquipe.get('/arrivants', async (req, res) => {
  res.json({ arrivants: await arrivantsDuService(req.utilisateur.serviceId) });
});

routesEquipe.get('/arrivants/:id', validerParams(schemaId), async (req, res) => {
  const [arrivant] = await db
    .select({
      id: utilisateurs.id,
      prenom: utilisateurs.prenom,
      nom: utilisateurs.nom,
      poste: utilisateurs.poste,
      dateArrivee: utilisateurs.dateArrivee,
    })
    .from(utilisateurs)
    .where(
      and(
        eq(utilisateurs.id, req.parametres.id),
        eq(utilisateurs.role, 'arrivant'),
        eq(utilisateurs.serviceId, req.utilisateur.serviceId),
      ),
    );
  if (!arrivant) throw introuvable();
  const elements = avecRetards(await listerElements(arrivant.id), arrivant.dateArrivee);
  res.json({ arrivant, elements });
});
