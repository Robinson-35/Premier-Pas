/** Outils de texte partagés par le fournisseur local et le découpage des documents. */

const MOTS_VIDES = new Set(
  (
    'a au aux avec ce ces cette dans de des du elle en et eux il ils je la le les leur lui ma mais me ' +
    'meme mes moi mon ne nos notre nous on ou par pas pour qu que qui sa se ses son sur ta te tes toi ton ' +
    'tu un une vos votre vous c d j l m n s t y est sont etre avoir ai as avez ont suis es etes fait faire ' +
    'comment quand quoi quel quelle quels quelles ou dois doit peux peut puis si plus tres tout tous toute ' +
    'toutes cela ca aussi alors donc car ici la-bas apres avant chez entre sans sous'
  ).split(' '),
);

// Mode local uniquement : rapproche les mots courants d'un même sujet (« heure » et « 6 h »,
// « salaire » et « paie »), faute de modèle de langage pour comprendre les reformulations.
const GROUPES = {
  horaire: 'h heure heures horaire horaires',
  debut: 'commence commencer commencez commencerai debut debute demarre prise',
  paie: 'salaire salaires paie paye payee paiement bulletin virement remuneration',
  sante: 'malade maladie arret medecin medecine sante blesse blessure',
  repas: 'manger mange midi dejeuner repas restaurant cantine',
  equipement: 'gilet gilets tenue epi equipement equipements protection chaussures gants',
  manager: 'chef manager responsable encadrant superieur',
  vestiaire: 'vestiaire vestiaires casier',
  conges: 'conge conges vacances absence repos',
  informatique: 'ordinateur informatique compte identifiant application applications',
  obtenir: 'recuperer recupere recuperez recuperent obtenir obtient recevoir recois donne donnent remis remet remettre fourni',
  telephone: 'telephone smartphone portable mobile',
};
const SYNONYMES = new Map(
  Object.entries(GROUPES).flatMap(([groupe, mots]) => mots.split(' ').map((m) => [m, `#${groupe}`])),
);

export function normaliser(texte) {
  return texte
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}

/** Mots porteurs de sens, ramenés à une forme courte (pluriels, conjugaisons simples). */
export function motsCles(texte) {
  const mots = normaliser(texte).split(/[^a-z0-9]+/);
  const groupes = mots.filter((m) => SYNONYMES.has(m)).map((m) => SYNONYMES.get(m));
  const racines = mots
    .filter((m) => (m.length > 1 || /\d/.test(m)) && !MOTS_VIDES.has(m))
    .map((m) => (m.length > 5 ? m.slice(0, 6) : m.replace(/[sx]$/, '')));
  return [...racines, ...groupes];
}

export function decouperEnPhrases(texte) {
  return texte
    .replace(/^#+\s*/gm, '')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((p) => p.replace(/^[-*]\s*/, '').trim())
    .filter((p) => p.length > 0);
}
