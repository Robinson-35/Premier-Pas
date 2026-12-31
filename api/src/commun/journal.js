/* eslint-disable no-console -- seul point de sortie des journaux techniques */
import { db } from '../db/client.js';
import { journalAcces } from '../db/schema.js';

/** Journal technique au format JSON, une ligne par événement. */
export const logger = {
  info: (message, donnees = {}) =>
    console.log(
      JSON.stringify({ niveau: 'info', date: new Date().toISOString(), message, ...donnees }),
    ),
  erreur: (message, donnees = {}) =>
    console.error(
      JSON.stringify({ niveau: 'erreur', date: new Date().toISOString(), message, ...donnees }),
    ),
};

/**
 * Journal des accès (sécurité). Ne contient jamais le texte d'une question ni d'un document.
 * Un échec d'écriture ne doit pas bloquer l'utilisateur : il est signalé dans le journal technique.
 */
export async function journaliser(utilisateurId, action, resultat, detail = null) {
  try {
    await db.insert(journalAcces).values({ utilisateurId, action, resultat, detail });
  } catch (erreur) {
    logger.erreur('Écriture impossible dans le journal des accès', {
      action,
      cause: erreur.message,
    });
  }
}
