/** Erreur métier transmise telle quelle au client, avec son statut HTTP. */
export class ErreurHttp extends Error {
  constructor(statut, code, message) {
    super(message);
    this.statut = statut;
    this.code = code;
  }
}

export const nonAuthentifie = () =>
  new ErreurHttp(401, 'non_authentifie', 'Veuillez vous connecter.');
export const interdit = () =>
  new ErreurHttp(403, 'interdit', "Vous n'avez pas accès à cette fonction.");
// 404 plutôt que 403 pour une ressource d'un autre agent : son existence n'est pas révélée.
export const introuvable = () => new ErreurHttp(404, 'introuvable', 'Élément introuvable.');
