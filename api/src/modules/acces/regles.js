// Une règle par niveau de diffusion ; un niveau absent de cette table n'est jamais lisible.
const REGLES = {
  tous: () => true,
  direction: (u, d) => u.directionId === d.cibleDirectionId,
  service: (u, d) => u.serviceId === d.cibleServiceId,
  managers: (u) => u.role === 'manager',
  managers_rh: (u) => u.role === 'manager',
  managers_direction_rh: (u, d) => u.role === 'manager' && u.directionId === d.cibleDirectionId,
  agent: (u, d) => u.id === d.cibleUtilisateurId,
  rh: () => false,
};

/**
 * Première barrière du cloisonnement : la matrice d'accès du kit, écrite en code.
 * La même règle est appliquée une seconde fois par la base (migration 0001_cloisonnement).
 * Fonction pure, sans accès à la base : elle est testée exhaustivement sur les 9 comptes du kit.
 *
 * @param {{id:number, role:string, serviceId:number, directionId:number}} utilisateur
 * @param {{niveau:string, cibleDirectionId:?number, cibleServiceId:?number, cibleUtilisateurId:?number}} document
 */
export function peutLire(utilisateur, document) {
  if (utilisateur.role === 'rh') return true;
  const regle = Object.hasOwn(REGLES, document.niveau) ? REGLES[document.niveau] : null;
  return regle ? regle(utilisateur, document) : false;
}

/** Libellé affiché à l'agent pour regrouper ses documents (US-05). */
export function groupeAffiche(document) {
  const groupes = {
    tous: 'Tous les agents',
    direction: 'Ma direction',
    service: 'Mon service',
    managers: 'Managers',
    managers_rh: 'Managers',
    managers_direction_rh: 'Managers de la direction',
    rh: 'Ressources humaines',
    agent: 'Mon dossier',
  };
  return groupes[document.niveau];
}
