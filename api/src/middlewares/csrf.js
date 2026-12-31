import crypto from 'node:crypto';
import { ErreurHttp } from '../commun/erreurs.js';

const METHODES_SURES = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Protection anti-CSRF par jeton synchronisé : chaque session a son jeton, que l'interface
 * lit sur GET /api/csrf et renvoie dans l'en-tête X-CSRF-Token de toute requête qui modifie.
 * S'ajoute au cookie SameSite=Strict.
 */
export function verifierCsrf(req, _res, next) {
  if (METHODES_SURES.has(req.method) || !req.session) return next();
  const recu = req.get('x-csrf-token') ?? '';
  const attendu = req.session.jetonCsrf;
  const valide =
    recu.length === attendu.length &&
    crypto.timingSafeEqual(Buffer.from(recu), Buffer.from(attendu));
  if (!valide)
    throw new ErreurHttp(403, 'csrf_invalide', 'Jeton de sécurité manquant ou invalide.');
  next();
}
