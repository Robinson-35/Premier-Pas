import { Router } from 'express';
import { z } from 'zod';
import { schemaTelephone } from '../../commun/telephone.js';
import { validerCorps } from '../../middlewares/valider.js';
import { exigerSession } from '../../middlewares/session.js';
import { limiteConnexion } from '../../middlewares/limiteurs.js';
import { connecterAvecMotDePasse, demanderCode, verifierCode } from './auth.service.js';
import {
  creerSession,
  NOM_COOKIE,
  optionsCookie,
  purgerSessions,
  supprimerSession,
} from './sessions.js';

export const routesAuth = Router();

const schemaDemande = z.object({ telephone: schemaTelephone });
const schemaVerification = z.object({
  telephone: schemaTelephone,
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Le code compte 6 chiffres.'),
});
const schemaConnexion = z.object({
  identifiant: z.string().trim().min(1).max(100),
  motDePasse: z.string().min(1).max(200),
});

async function ouvrirSession(res, utilisateurId) {
  await purgerSessions();
  const { jeton, jetonCsrf } = await creerSession(utilisateurId);
  res.cookie(NOM_COOKIE, jeton, optionsCookie());
  return jetonCsrf;
}

routesAuth.post('/code/demande', limiteConnexion, validerCorps(schemaDemande), async (req, res) => {
  await demanderCode(req.corps.telephone);
  res.status(202).json({ message: 'Si ce numéro est enregistré, un code vient d’être envoyé.' });
});

routesAuth.post(
  '/code/verification',
  limiteConnexion,
  validerCorps(schemaVerification),
  async (req, res) => {
    const utilisateurId = await verifierCode(req.corps.telephone, req.corps.code);
    const jetonCsrf = await ouvrirSession(res, utilisateurId);
    res.json({ connecte: true, jetonCsrf });
  },
);

routesAuth.post('/connexion', limiteConnexion, validerCorps(schemaConnexion), async (req, res) => {
  const utilisateurId = await connecterAvecMotDePasse(req.corps.identifiant, req.corps.motDePasse);
  const jetonCsrf = await ouvrirSession(res, utilisateurId);
  res.json({ connecte: true, jetonCsrf });
});

routesAuth.post('/deconnexion', exigerSession, async (req, res) => {
  await supprimerSession(req.session.id);
  res.clearCookie(NOM_COOKIE, { ...optionsCookie(), maxAge: undefined });
  res.status(204).end();
});
