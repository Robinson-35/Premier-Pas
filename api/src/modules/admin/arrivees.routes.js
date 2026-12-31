import { Router } from 'express';
import { z } from 'zod';
import { and, asc, eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { accesEquipements, services, utilisateurs } from '../../db/schema.js';
import { validerCorps, validerParams, validerRequete } from '../../middlewares/valider.js';
import { schemaId } from '../../commun/schemas.js';
import { schemaTelephone } from '../../commun/telephone.js';
import { ErreurHttp, introuvable } from '../../commun/erreurs.js';
import { journaliser } from '../../commun/journal.js';
import { envoyerCode } from '../auth/auth.service.js';
import {
  arrivantsDuService,
  avecRetards,
  listerElements,
} from '../equipements/equipements.service.js';
import { equipementsParType } from './modeles.js';

export const routesArrivees = Router();

const texte = (max) => z.string().trim().min(1, 'Champ obligatoire.').max(max);
const schemaArrivee = z.object({
  prenom: texte(80),
  nom: texte(80),
  poste: texte(120),
  serviceCode: texte(10),
  typePoste: z.enum(['terrain', 'administratif']),
  dateArrivee: z.string().date('Date attendue au format AAAA-MM-JJ.'),
  telephone: schemaTelephone,
});
const schemaFiltre = z.object({ service: z.string().trim().max(10).optional() });
const schemaElement = z.object({ element: texte(120), serviceResponsable: texte(120) });

async function trouverArrivant(id) {
  const [arrivant] = await db
    .select({
      id: utilisateurs.id,
      prenom: utilisateurs.prenom,
      nom: utilisateurs.nom,
      poste: utilisateurs.poste,
      dateArrivee: utilisateurs.dateArrivee,
      telephone: utilisateurs.telephone,
      serviceCode: services.code,
      serviceNom: services.nom,
    })
    .from(utilisateurs)
    .innerJoin(services, eq(services.id, utilisateurs.serviceId))
    .where(and(eq(utilisateurs.id, id), eq(utilisateurs.role, 'arrivant')));
  if (!arrivant) throw introuvable();
  return arrivant;
}

// US-10 : liste des arrivées, filtrable par service.
routesArrivees.get('/', validerRequete(schemaFiltre), async (req, res) => {
  const liste = await db
    .select({ id: services.id, code: services.code, nom: services.nom })
    .from(services)
    .orderBy(asc(services.code));
  const retenus = req.filtres.service ? liste.filter((s) => s.code === req.filtres.service) : liste;
  const parService = await Promise.all(
    retenus.map(async (s) =>
      (await arrivantsDuService(s.id)).map((a) => ({
        ...a,
        serviceCode: s.code,
        serviceNom: s.nom,
      })),
    ),
  );
  res.json({ arrivees: parService.flat() });
});

// US-10 : création du compte et pré-remplissage des accès selon le type de poste.
routesArrivees.post('/', validerCorps(schemaArrivee), async (req, res) => {
  const { serviceCode, ...donnees } = req.corps;
  const [service] = await db.select().from(services).where(eq(services.code, serviceCode));
  if (!service) throw new ErreurHttp(400, 'service_inconnu', 'Ce service n’existe pas.');
  const arrivant = await db
    .transaction(async (tx) => {
      const [cree] = await tx
        .insert(utilisateurs)
        .values({ ...donnees, serviceId: service.id, role: 'arrivant' })
        .returning({ id: utilisateurs.id });
      await tx.insert(accesEquipements).values(
        equipementsParType[donnees.typePoste].map(([element, serviceResponsable]) => ({
          utilisateurId: cree.id,
          element,
          serviceResponsable,
        })),
      );
      return cree;
    })
    .catch((erreur) => {
      if (erreur.code === '23505' || erreur.cause?.code === '23505') {
        throw new ErreurHttp(409, 'telephone_utilise', 'Ce numéro de téléphone est déjà utilisé.');
      }
      throw erreur;
    });
  await journaliser(req.utilisateur.id, 'arrivee_creee', 'succes', `arrivant ${arrivant.id}`);
  res.status(201).json({ arrivee: await trouverArrivant(arrivant.id) });
});

routesArrivees.get('/:id', validerParams(schemaId), async (req, res) => {
  const arrivant = await trouverArrivant(req.parametres.id);
  const elements = avecRetards(await listerElements(arrivant.id), arrivant.dateArrivee);
  res.json({ arrivee: arrivant, elements });
});

// US-10, critère 3 : envoi du lien d'accès ; la réponse ne contient jamais le code.
routesArrivees.post('/:id/lien', validerParams(schemaId), async (req, res) => {
  const arrivant = await trouverArrivant(req.parametres.id);
  await envoyerCode(arrivant);
  await journaliser(req.utilisateur.id, 'lien_envoye', 'succes', `arrivant ${arrivant.id}`);
  res.json({ envoye: true, message: 'Le lien d’accès a été envoyé par SMS.' });
});

// US-12, critère 2 : élément propre à un arrivant.
routesArrivees.post(
  '/:id/acces',
  validerParams(schemaId),
  validerCorps(schemaElement),
  async (req, res) => {
    const arrivant = await trouverArrivant(req.parametres.id);
    const [element] = await db
      .insert(accesEquipements)
      .values({ utilisateurId: arrivant.id, ...req.corps })
      .returning();
    await journaliser(req.utilisateur.id, 'element_ajoute', 'succes', `élément ${element.id}`);
    res.status(201).json({ element });
  },
);
