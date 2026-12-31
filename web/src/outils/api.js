/** Client de l'API : une seule porte d'entrée pour tous les appels de l'interface. */

let jetonCsrf = null;
let surDeconnexion = () => {};

export function definirJeton(jeton) {
  jetonCsrf = jeton;
}

/** Fonction appelée quand l'API répond 401 (session absente ou expirée). */
export function quandDeconnecte(rappel) {
  surDeconnexion = rappel;
}

export class ErreurApi extends Error {
  constructor(statut, erreur) {
    super(erreur?.message ?? 'Une erreur est survenue. Réessayez.');
    this.statut = statut;
    this.code = erreur?.code;
    this.champs = Object.fromEntries((erreur?.champs ?? []).map((c) => [c.champ, c.message]));
  }
}

export async function appeler(chemin, { methode = 'GET', corps } = {}) {
  const options = { method: methode, credentials: 'same-origin', headers: {} };
  if (corps !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(corps);
  }
  if (methode !== 'GET' && jetonCsrf) options.headers['X-CSRF-Token'] = jetonCsrf;

  let reponse;
  try {
    reponse = await fetch(`/api${chemin}`, options);
  } catch {
    throw new ErreurApi(0, { message: 'Connexion impossible. Vérifiez votre réseau.' });
  }
  const donnees = reponse.status === 204 ? null : await reponse.json().catch(() => null);
  if (reponse.status === 401 && !chemin.startsWith('/auth/')) surDeconnexion();
  if (!reponse.ok) throw new ErreurApi(reponse.status, donnees?.erreur);
  return donnees;
}

export const api = {
  get: (chemin) => appeler(chemin),
  post: (chemin, corps) => appeler(chemin, { methode: 'POST', corps }),
  put: (chemin, corps) => appeler(chemin, { methode: 'PUT', corps }),
  patch: (chemin, corps) => appeler(chemin, { methode: 'PATCH', corps }),
};
