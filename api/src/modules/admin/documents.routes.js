import { Router } from 'express';
import { z } from 'zod';
import { asc, eq } from 'drizzle-orm';
import { avecUtilisateur, db } from '../../db/client.js';
import { directions, documents, services, utilisateurs, NIVEAUX } from '../../db/schema.js';
import { validerCorps, validerParams } from '../../middlewares/valider.js';
import { schemaId } from '../../commun/schemas.js';
import { introuvable } from '../../commun/erreurs.js';
import { journaliser } from '../../commun/journal.js';
import { indexerDocument } from '../documents/indexation.js';

export const routesDocumentsAdmin = Router();

const ciblePourNiveau = {
  direction: 'cibleDirectionId',
  managers_direction_rh: 'cibleDirectionId',
  service: 'cibleServiceId',
  agent: 'cibleUtilisateurId',
};
const CIBLES = ['cibleDirectionId', 'cibleServiceId', 'cibleUtilisateurId'];
const idFacultatif = z.coerce.number().int().positive().nullish();

// US-11, critère 1 : la cible doit correspondre au niveau de diffusion, et à lui seul.
export const schemaDocument = z
  .object({
    numero: z
      .string()
      .trim()
      .regex(/^D\d{2}$/, 'Numéro attendu au format D21.'),
    titre: z.string().trim().min(1).max(200),
    contenu: z.string().trim().min(1).max(100_000),
    niveau: z.enum(NIVEAUX),
    cibleDirectionId: idFacultatif,
    cibleServiceId: idFacultatif,
    cibleUtilisateurId: idFacultatif,
    obsolete: z.boolean().default(false),
  })
  .superRefine((d, ctx) => {
    const attendue = ciblePourNiveau[d.niveau];
    for (const champ of CIBLES) {
      const present = d[champ] !== null && d[champ] !== undefined;
      if (champ === attendue && !present) {
        ctx.addIssue({
          code: 'custom',
          path: [champ],
          message: 'Cible obligatoire pour ce niveau.',
        });
      }
      if (champ !== attendue && present) {
        ctx.addIssue({
          code: 'custom',
          path: [champ],
          message: 'Cible incompatible avec ce niveau.',
        });
      }
    }
  })
  .transform((d) => ({
    ...d,
    cibleDirectionId: d.cibleDirectionId ?? null,
    cibleServiceId: d.cibleServiceId ?? null,
    cibleUtilisateurId: d.cibleUtilisateurId ?? null,
  }));

const aujourdhui = () => new Date().toISOString().slice(0, 10);

routesDocumentsAdmin.get('/', async (req, res) => {
  const liste = await avecUtilisateur(req.utilisateur.id, (tx) =>
    tx
      .select({
        id: documents.id,
        numero: documents.numero,
        titre: documents.titre,
        niveau: documents.niveau,
        cibleDirectionId: documents.cibleDirectionId,
        cibleServiceId: documents.cibleServiceId,
        cibleUtilisateurId: documents.cibleUtilisateurId,
        obsolete: documents.obsolete,
        misAJourLe: documents.misAJourLe,
      })
      .from(documents)
      .orderBy(asc(documents.numero), asc(documents.id)),
  );
  res.json({ documents: liste });
});

// Listes utiles au formulaire d'édition (choix de la cible).
routesDocumentsAdmin.get('/referentiels', async (_req, res) => {
  const [dirs, servs, agents] = await Promise.all([
    db.select().from(directions).orderBy(asc(directions.code)),
    db.select().from(services).orderBy(asc(services.code)),
    db
      .select({ id: utilisateurs.id, prenom: utilisateurs.prenom, nom: utilisateurs.nom })
      .from(utilisateurs)
      .orderBy(asc(utilisateurs.nom)),
  ]);
  res.json({ niveaux: NIVEAUX, directions: dirs, services: servs, agents });
});

routesDocumentsAdmin.get('/:id', validerParams(schemaId), async (req, res) => {
  const [document] = await avecUtilisateur(req.utilisateur.id, (tx) =>
    tx.select().from(documents).where(eq(documents.id, req.parametres.id)),
  );
  if (!document) throw introuvable();
  res.json({ document });
});

// US-11, critères 2 et 3 : enregistrement et indexation dans la même transaction.
routesDocumentsAdmin.post('/', validerCorps(schemaDocument), async (req, res) => {
  const document = await avecUtilisateur(req.utilisateur.id, async (tx) => {
    const [cree] = await tx
      .insert(documents)
      .values({ ...req.corps, misAJourLe: aujourdhui() })
      .returning();
    await indexerDocument(tx, cree);
    return cree;
  });
  await journaliser(req.utilisateur.id, 'document_cree', 'succes', `document ${document.id}`);
  res.status(201).json({ document });
});

routesDocumentsAdmin.put(
  '/:id',
  validerParams(schemaId),
  validerCorps(schemaDocument),
  async (req, res) => {
    const document = await avecUtilisateur(req.utilisateur.id, async (tx) => {
      const [modifie] = await tx
        .update(documents)
        .set({ ...req.corps, misAJourLe: aujourdhui() })
        .where(eq(documents.id, req.parametres.id))
        .returning();
      if (!modifie) throw introuvable();
      await indexerDocument(tx, modifie);
      return modifie;
    });
    await journaliser(req.utilisateur.id, 'document_modifie', 'succes', `document ${document.id}`);
    res.json({ document });
  },
);
