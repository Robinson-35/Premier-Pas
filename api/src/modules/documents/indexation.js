import { eq } from 'drizzle-orm';
import { extraits } from '../../db/schema.js';
import { ia } from '../../ia/index.js';
import { decouper } from './decoupage.js';

/**
 * Remplace les extraits d'un document par un nouveau découpage et calcule leurs vecteurs (US-11).
 * `executeur` est une transaction : sous le contexte RH pour l'API, administrateur pour le chargement.
 */
export async function indexerDocument(executeur, document) {
  const morceaux = decouper(document.titre, document.contenu);
  const vecteurs = [];
  for (const texte of morceaux) vecteurs.push(await ia.vecteur(texte));
  await executeur.delete(extraits).where(eq(extraits.documentId, document.id));
  if (morceaux.length === 0) return 0;
  await executeur
    .insert(extraits)
    .values(morceaux.map((texte, i) => ({ documentId: document.id, texte, vecteur: vecteurs[i] })));
  return morceaux.length;
}
