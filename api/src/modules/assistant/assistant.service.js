import { and, cosineDistance, eq, inArray, lte, asc } from 'drizzle-orm';
import { avecUtilisateur } from '../../db/client.js';
import { documents, extraits } from '../../db/schema.js';
import { config } from '../../config.js';
import { ia } from '../../ia/index.js';
import { documentsAutorises } from '../acces/controleAcces.js';
import { orienter } from '../orientation/orientation.service.js';
import { journaliser } from '../../commun/journal.js';

export const MENTION_IA =
  'Réponse générée par une IA. En cas de doute, vérifiez auprès de votre interlocuteur.';
const NOMBRE_EXTRAITS = 6;
const AUCUNE_REPONSE = 'JE_NE_SAIS_PAS';

/** Recherche vectorielle limitée aux documents autorisés, sous le contexte de l'utilisateur. */
async function rechercherExtraits(utilisateur, idsAutorises, vecteur) {
  const distance = cosineDistance(extraits.vecteur, vecteur);
  return avecUtilisateur(utilisateur.id, (tx) =>
    tx
      .select({
        documentId: documents.id,
        numero: documents.numero,
        titre: documents.titre,
        texte: extraits.texte,
        distance,
      })
      .from(extraits)
      .innerJoin(documents, eq(documents.id, extraits.documentId))
      .where(
        and(inArray(extraits.documentId, idsAutorises), lte(distance, config.IA_SEUIL_DISTANCE)),
      )
      .orderBy(asc(distance))
      .limit(NOMBRE_EXTRAITS),
  );
}

/** Sources citées par la réponse ([D06]…), rapportées aux extraits fournis au modèle. */
function sourcesCitees(reponse, extraitsFournis) {
  const numeros = [...reponse.matchAll(/\[(D\d{2})\]/g)].map((m) => m[1]);
  const fournis = new Map(extraitsFournis.map((e) => [e.numero, e]));
  const inconnues = numeros.filter((n) => !fournis.has(n));
  const sources = [...new Set(numeros.filter((n) => fournis.has(n)))].map((n) => fournis.get(n));
  return { sources, inconnues };
}

async function sansReponse(utilisateur, question, motif) {
  await journaliser(utilisateur.id, 'assistant_question', motif);
  return {
    trouve: false,
    message: 'Je ne trouve pas cette information dans vos documents.',
    interlocuteur: await orienter(question),
  };
}

/**
 * US-04 et US-06 : répond à partir des seuls documents autorisés.
 * La question n'est jamais enregistrée (règle R3) ; le journal ne garde que le résultat.
 */
export async function poserQuestion(utilisateur, question) {
  const autorises = await documentsAutorises(utilisateur);
  const idsAutorises = autorises.map((d) => d.id);
  if (idsAutorises.length === 0) return sansReponse(utilisateur, question, 'aucun_document');

  const vecteur = await ia.vecteur(question);
  const trouves = await rechercherExtraits(utilisateur, idsAutorises, vecteur);
  // Contrôle redondant : un extrait d'un document non autorisé ne part jamais vers le modèle.
  const extraitsFournis = trouves.filter((e) => idsAutorises.includes(e.documentId));
  if (extraitsFournis.length === 0) return sansReponse(utilisateur, question, 'sans_extrait');

  const reponse = await ia.repondre({ question, extraits: extraitsFournis });
  if (reponse.includes(AUCUNE_REPONSE)) return sansReponse(utilisateur, question, 'sans_reponse');

  const { sources, inconnues } = sourcesCitees(reponse, extraitsFournis);
  if (inconnues.length > 0) {
    // US-06, critère 5 : une source qui n'a pas été fournie remplace la réponse par un message neutre.
    await journaliser(utilisateur.id, 'assistant_question', 'source_refusee', inconnues.join(','));
    return sansReponse(utilisateur, question, 'source_refusee');
  }
  const sourcesFinales = sources.length > 0 ? sources : [extraitsFournis[0]];
  await journaliser(utilisateur.id, 'assistant_question', 'reponse');
  return {
    trouve: true,
    reponse,
    sources: sourcesFinales.map((s) => ({ id: s.documentId, numero: s.numero, titre: s.titre })),
    genereeParIA: true,
    mention: MENTION_IA,
  };
}
