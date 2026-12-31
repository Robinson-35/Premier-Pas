import { Router } from 'express';
import { eq } from 'drizzle-orm';
import { avecUtilisateur } from '../../db/client.js';
import { documents } from '../../db/schema.js';
import { documentsAutorises } from '../acces/controleAcces.js';
import { groupeAffiche, peutLire } from '../acces/regles.js';
import { validerParams } from '../../middlewares/valider.js';
import { schemaId } from '../../commun/schemas.js';
import { introuvable } from '../../commun/erreurs.js';
import { journaliser } from '../../commun/journal.js';

export const routesDocuments = Router();

const resume = (d) => ({
  id: d.id,
  numero: d.numero,
  titre: d.titre,
  groupe: groupeAffiche(d),
  obsolete: d.obsolete,
  misAJourLe: d.misAJourLe,
});

// US-05 : la liste ne contient que les documents autorisés.
routesDocuments.get('/', async (req, res) => {
  const liste = await documentsAutorises(req.utilisateur);
  res.json({ documents: liste.map(resume) });
});

// US-05 : un document non autorisé renvoie 404, sans révéler son existence.
routesDocuments.get('/:id', validerParams(schemaId), async (req, res) => {
  const [document] = await avecUtilisateur(req.utilisateur.id, (tx) =>
    tx.select().from(documents).where(eq(documents.id, req.parametres.id)),
  );
  if (!document || !peutLire(req.utilisateur, document)) {
    await journaliser(
      req.utilisateur.id,
      'lecture_document',
      'refus',
      `document ${req.parametres.id}`,
    );
    throw introuvable();
  }
  res.json({ document: { ...resume(document), contenu: document.contenu } });
});
