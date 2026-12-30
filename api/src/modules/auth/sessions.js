import crypto from 'node:crypto';
import { and, eq, gt, lt, or } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { sessions, utilisateurs, services } from '../../db/schema.js';
import { config } from '../../config.js';

export const NOM_COOKIE = 'pp_session';
const DUREE_MAX_MS = 7 * 24 * 3600 * 1000;
const inactiviteMs = () => config.SESSION_HEURES_INACTIVITE * 3600 * 1000;

const empreinte = (jeton) => crypto.createHash('sha256').update(jeton).digest('hex');

/** Ouvre une session. Le jeton n'est remis qu'au navigateur ; la base n'en garde que l'empreinte. */
export async function creerSession(utilisateurId) {
  const jeton = crypto.randomBytes(32).toString('base64url');
  const jetonCsrf = crypto.randomBytes(32).toString('base64url');
  await db.insert(sessions).values({
    id: empreinte(jeton),
    utilisateurId,
    jetonCsrf,
    expireLe: new Date(Date.now() + DUREE_MAX_MS),
  });
  return { jeton, jetonCsrf };
}

/** Retrouve l'utilisateur d'une session valide et prolonge son activité ; `null` sinon. */
export async function lireSession(jeton) {
  const maintenant = new Date();
  const limiteActivite = new Date(maintenant.getTime() - inactiviteMs());
  const [ligne] = await db
    .select({
      sessionId: sessions.id,
      jetonCsrf: sessions.jetonCsrf,
      id: utilisateurs.id,
      nom: utilisateurs.nom,
      prenom: utilisateurs.prenom,
      poste: utilisateurs.poste,
      role: utilisateurs.role,
      typePoste: utilisateurs.typePoste,
      dateArrivee: utilisateurs.dateArrivee,
      serviceId: utilisateurs.serviceId,
      serviceCode: services.code,
      serviceNom: services.nom,
      directionId: services.directionId,
    })
    .from(sessions)
    .innerJoin(utilisateurs, eq(utilisateurs.id, sessions.utilisateurId))
    .innerJoin(services, eq(services.id, utilisateurs.serviceId))
    .where(
      and(
        eq(sessions.id, empreinte(jeton)),
        gt(sessions.expireLe, maintenant),
        gt(sessions.derniereActivite, limiteActivite),
      ),
    );
  if (!ligne) return null;
  await db
    .update(sessions)
    .set({ derniereActivite: maintenant })
    .where(eq(sessions.id, ligne.sessionId));
  const { sessionId, jetonCsrf, ...utilisateur } = ligne;
  return { sessionId, jetonCsrf, utilisateur };
}

export async function supprimerSession(sessionId) {
  await db.delete(sessions).where(eq(sessions.id, sessionId));
}

/** Nettoyage des sessions expirées, lancé à chaque connexion. */
export async function purgerSessions() {
  const limite = new Date(Date.now() - inactiviteMs());
  await db
    .delete(sessions)
    .where(or(lt(sessions.expireLe, new Date()), lt(sessions.derniereActivite, limite)));
}

export function optionsCookie() {
  return {
    httpOnly: true,
    secure: config.COOKIE_SECURE,
    sameSite: 'strict',
    path: '/',
    maxAge: DUREE_MAX_MS,
  };
}
