import { and, asc, eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { accesEquipements, utilisateurs } from '../../db/schema.js';

export const STATUTS_PRETS = ['pret', 'remis'];

export function listerElements(utilisateurId) {
  return db
    .select({
      id: accesEquipements.id,
      element: accesEquipements.element,
      serviceResponsable: accesEquipements.serviceResponsable,
      statut: accesEquipements.statut,
    })
    .from(accesEquipements)
    .where(eq(accesEquipements.utilisateurId, utilisateurId))
    .orderBy(asc(accesEquipements.id));
}

/** Un élément est en retard s'il n'est pas prêt alors que la date d'arrivée est passée (US-09). */
export function enRetard(element, dateArrivee, aujourdhui = new Date().toISOString().slice(0, 10)) {
  return (
    Boolean(dateArrivee) && dateArrivee <= aujourdhui && !STATUTS_PRETS.includes(element.statut)
  );
}

export function avecRetards(elements, dateArrivee) {
  return elements.map((e) => ({ ...e, enRetard: enRetard(e, dateArrivee) }));
}

/** Arrivants d'un service, avec l'avancement de leurs accès. Aucune donnée d'usage (règle R3). */
export async function arrivantsDuService(serviceId) {
  const arrivants = await db
    .select({
      id: utilisateurs.id,
      prenom: utilisateurs.prenom,
      nom: utilisateurs.nom,
      poste: utilisateurs.poste,
      dateArrivee: utilisateurs.dateArrivee,
    })
    .from(utilisateurs)
    .where(and(eq(utilisateurs.serviceId, serviceId), eq(utilisateurs.role, 'arrivant')))
    .orderBy(asc(utilisateurs.dateArrivee));
  return Promise.all(
    arrivants.map(async (a) => {
      const elements = avecRetards(await listerElements(a.id), a.dateArrivee);
      return {
        ...a,
        prets: elements.filter((e) => STATUTS_PRETS.includes(e.statut)).length,
        total: elements.length,
        retards: elements.filter((e) => e.enRetard).length,
      };
    }),
  );
}
