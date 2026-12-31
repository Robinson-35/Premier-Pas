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
  switch (document.niveau) {
    case 'tous':
      return true;
    case 'direction':
      return utilisateur.directionId === document.cibleDirectionId;
    case 'service':
      return utilisateur.serviceId === document.cibleServiceId;
    case 'managers':
    case 'managers_rh':
      return utilisateur.role === 'manager';
    case 'managers_direction_rh':
      return (
        utilisateur.role === 'manager' && utilisateur.directionId === document.cibleDirectionId
      );
    case 'agent':
      return utilisateur.id === document.cibleUtilisateurId;
    case 'rh':
    default:
      return false;
  }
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
