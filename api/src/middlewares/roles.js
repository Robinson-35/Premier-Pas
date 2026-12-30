import { interdit } from '../commun/erreurs.js';

/** Réserve une route à certains rôles. Un appel d'un autre rôle reçoit 403 (US-03). */
export function exigerRole(...roles) {
  return (req, _res, next) => {
    if (!roles.includes(req.utilisateur?.role)) throw interdit();
    next();
  };
}
