import { ZodError } from 'zod';
import { ErreurHttp } from '../commun/erreurs.js';
import { logger } from '../commun/journal.js';

export function routeInconnue(_req, _res, next) {
  next(new ErreurHttp(404, 'introuvable', 'Route inconnue.'));
}

/** Gestionnaire d'erreurs unique : réponses au même format, jamais de détail technique (R6). */
// eslint-disable-next-line no-unused-vars -- Express reconnaît ce middleware à ses 4 arguments
export function gererErreurs(erreur, req, res, _next) {
  if (erreur instanceof ZodError) {
    return res.status(400).json({
      erreur: {
        code: 'donnees_invalides',
        message: 'Certaines informations sont invalides.',
        champs: erreur.issues.map((i) => ({ champ: i.path.join('.'), message: i.message })),
      },
    });
  }
  if (erreur instanceof ErreurHttp) {
    return res
      .status(erreur.statut)
      .json({ erreur: { code: erreur.code, message: erreur.message } });
  }
  if (erreur.type === 'entity.parse.failed' || erreur.type === 'entity.too.large') {
    return res
      .status(400)
      .json({ erreur: { code: 'requete_invalide', message: 'Requête illisible.' } });
  }
  logger.erreur('Erreur inattendue', { route: req.originalUrl, cause: erreur.message });
  return res
    .status(500)
    .json({ erreur: { code: 'erreur_serveur', message: 'Une erreur est survenue. Réessayez.' } });
}
