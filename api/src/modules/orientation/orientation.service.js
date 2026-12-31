import { and, asc, eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { interlocuteurs, utilisateurs } from '../../db/schema.js';
import { motsCles } from '../../ia/texte.js';
import { afficherTelephone } from '../../commun/telephone.js';

async function managerDuService(serviceId) {
  const [manager] = await db
    .select({
      prenom: utilisateurs.prenom,
      nom: utilisateurs.nom,
      poste: utilisateurs.poste,
      telephone: utilisateurs.telephone,
    })
    .from(utilisateurs)
    .where(and(eq(utilisateurs.serviceId, serviceId), eq(utilisateurs.role, 'manager')));
  return manager;
}

/** Liste des interlocuteurs, manager et accueil RH en tête (US-07). */
export async function listerInterlocuteurs(utilisateur) {
  const liste = await db.select().from(interlocuteurs).orderBy(asc(interlocuteurs.ordre));
  const manager =
    utilisateur.role === 'arrivant' ? await managerDuService(utilisateur.serviceId) : null;
  const resultat = liste.map(({ motsCles: _m, ...i }) =>
    i.roleInterlocuteur === 'Votre manager' && manager
      ? {
          ...i,
          roleInterlocuteur: `${manager.prenom} ${manager.nom}, ${manager.poste}`,
          telephone: afficherTelephone(manager.telephone),
        }
      : i,
  );
  if (manager) {
    resultat.unshift({
      id: 0,
      sujet: 'Mon manager',
      roleInterlocuteur: `${manager.prenom} ${manager.nom}`,
      contact: manager.poste,
      telephone: afficherTelephone(manager.telephone),
      ordre: -1,
    });
  }
  return resultat;
}

/**
 * Interlocuteur le plus proche d'une question restée sans réponse (US-07, critère 4) :
 * celui dont les mots-clés recoupent le plus la question, à défaut l'accueil RH.
 */
export async function orienter(question) {
  const mots = new Set(motsCles(question));
  const liste = await db.select().from(interlocuteurs).orderBy(asc(interlocuteurs.ordre));
  let meilleur = liste[0];
  let meilleurScore = 0;
  for (const i of liste) {
    const score = i.motsCles.filter((m) => mots.has(m)).length;
    if (score > meilleurScore) {
      meilleur = i;
      meilleurScore = score;
    }
  }
  const { motsCles: _m, ...interlocuteur } = meilleur;
  return interlocuteur;
}
