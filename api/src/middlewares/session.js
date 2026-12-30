import { lireSession, NOM_COOKIE } from '../modules/auth/sessions.js';
import { nonAuthentifie } from '../commun/erreurs.js';

/** Charge l'utilisateur de la session, s'il y en a une. N'interdit rien par lui-même. */
export async function chargerSession(req, _res, next) {
  const jeton = req.cookies?.[NOM_COOKIE];
  if (typeof jeton === 'string' && jeton.length > 0) {
    const session = await lireSession(jeton);
    if (session) {
      req.utilisateur = session.utilisateur;
      req.session = { id: session.sessionId, jetonCsrf: session.jetonCsrf };
    }
  }
  next();
}

/** Refus par défaut (règle R1) : toute route placée après ce middleware exige une session. */
export function exigerSession(req, _res, next) {
  if (!req.utilisateur) throw nonAuthentifie();
  next();
}
