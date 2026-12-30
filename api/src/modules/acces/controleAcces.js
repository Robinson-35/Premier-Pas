import { avecUtilisateur } from '../../db/client.js';
import { documents } from '../../db/schema.js';
import { peutLire } from './regles.js';

const colonnesMeta = {
  id: documents.id,
  numero: documents.numero,
  titre: documents.titre,
  niveau: documents.niveau,
  cibleDirectionId: documents.cibleDirectionId,
  cibleServiceId: documents.cibleServiceId,
  cibleUtilisateurId: documents.cibleUtilisateurId,
  obsolete: documents.obsolete,
  misAJourLe: documents.misAJourLe,
};

/**
 * Documents que l'utilisateur a le droit de lire.
 * La base ne renvoie que les lignes permises (Row-Level Security), puis le code applique
 * la matrice une seconde fois : un défaut dans l'une des deux barrières ne suffit pas à fuiter.
 */
export async function documentsAutorises(utilisateur) {
  const lignes = await avecUtilisateur(utilisateur.id, (tx) =>
    tx.select(colonnesMeta).from(documents).orderBy(documents.numero),
  );
  return lignes.filter((document) => peutLire(utilisateur, document));
}
