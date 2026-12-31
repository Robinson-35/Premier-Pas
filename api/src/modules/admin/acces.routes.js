import { Router } from 'express';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { accesEquipements } from '../../db/schema.js';
import { validerCorps, validerParams } from '../../middlewares/valider.js';
import { schemaId } from '../../commun/schemas.js';
import { introuvable } from '../../commun/erreurs.js';
import { journaliser } from '../../commun/journal.js';

export const routesAccesAdmin = Router();

const schemaStatut = z.object({ statut: z.enum(['a_demander', 'demande', 'pret', 'remis']) });

// US-12 : changement de statut, inscrit au journal avec l'ancien et le nouveau statut.
routesAccesAdmin.patch(
  '/:id',
  validerParams(schemaId),
  validerCorps(schemaStatut),
  async (req, res) => {
    const [avant] = await db
      .select()
      .from(accesEquipements)
      .where(eq(accesEquipements.id, req.parametres.id));
    if (!avant) throw introuvable();
    const [apres] = await db
      .update(accesEquipements)
      .set({ statut: req.corps.statut })
      .where(eq(accesEquipements.id, avant.id))
      .returning();
    await journaliser(
      req.utilisateur.id,
      'statut_modifie',
      'succes',
      `élément ${avant.id} : ${avant.statut} → ${apres.statut}`,
    );
    res.json({ element: apres });
  },
);
