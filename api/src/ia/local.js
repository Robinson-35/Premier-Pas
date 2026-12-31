import crypto from 'node:crypto';
import { DIMENSIONS_VECTEUR } from '../config.js';
import { decouperEnPhrases, motsCles } from './texte.js';

/**
 * Fournisseur d'IA local, sans réseau ni clé : sert aux tests automatiques et aux démonstrations
 * hors ligne. Les vecteurs sont des sacs de mots hachés ; la « génération » est extractive :
 * elle recopie les phrases des extraits qui répondent le mieux à la question.
 */
function indice(mot) {
  const h = crypto.createHash('md5').update(mot).digest();
  return { position: h.readUInt32BE(0) % DIMENSIONS_VECTEUR, signe: h[4] % 2 === 0 ? 1 : -1 };
}

const ECART_MAX = 0.06;

export function vecteurLocal(texte) {
  const v = new Array(DIMENSIONS_VECTEUR).fill(0);
  const mots = motsCles(texte);
  const termes = [...mots, ...mots.slice(1).map((m, i) => `${mots[i]}_${m}`)];
  for (const terme of termes) {
    const { position, signe } = indice(terme);
    v[position] += signe;
  }
  const norme = Math.hypot(...v) || 1;
  return v.map((x) => x / norme);
}

/**
 * Phrases du corps de l'extrait. La première ligne est l'en-tête « titre — section » :
 * les mots de la section sont rattachés à chaque phrase (« Un mois avant l'arrivée »).
 */
function phrasesDe(extrait) {
  const [entete, ...corps] = extrait.texte.split('\n');
  const section = motsCles(entete.split(' — ').at(-1));
  return decouperEnPhrases(corps.join('\n')).map((phrase) => ({
    phrase,
    numero: extrait.numero,
    mots: new Set([...motsCles(phrase), ...section]),
  }));
}

/**
 * Score pondéré : un mot de la question rare parmi les phrases candidates compte davantage
 * qu'un mot présent partout (« application », « jours »).
 */
function noter(candidates, questionMots) {
  const frequence = new Map();
  for (const c of candidates) for (const m of c.mots) frequence.set(m, (frequence.get(m) ?? 0) + 1);
  for (const c of candidates) {
    c.score = 0;
    for (const m of questionMots) if (c.mots.has(m)) c.score += 1 / frequence.get(m);
  }
  return candidates.sort((a, b) => b.score - a.score);
}

export const fournisseurLocal = {
  async vecteur(texte) {
    return vecteurLocal(texte);
  },

  async vecteurs(textes) {
    return textes.map(vecteurLocal);
  },

  async repondre({ question, extraits }) {
    // Seuls les extraits presque aussi proches que le meilleur fournissent des phrases candidates.
    const meilleure = Math.min(...extraits.map((e) => e.distance ?? 0));
    const proches = extraits.filter((e) => (e.distance ?? 0) <= meilleure + ECART_MAX);
    const candidates = noter(proches.flatMap(phrasesDe), new Set(motsCles(question)));
    const [premiere, seconde] = candidates;
    if (!premiere || premiere.score === 0) return 'JE_NE_SAIS_PAS';
    const retenues = [premiere];
    // Une seconde phrase seulement si elle est presque aussi pertinente et du même document.
    if (seconde && seconde.numero === premiere.numero && seconde.score >= premiere.score * 0.5) {
      retenues.push(seconde);
    }
    return retenues.map((c) => `${c.phrase} [${c.numero}]`).join(' ');
  },
};
