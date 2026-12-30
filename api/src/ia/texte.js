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

export function normaliser(texte) {
  return texte
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}

/** Mots porteurs de sens, ramenés à une forme courte (pluriels, conjugaisons simples). */
export function motsCles(texte) {
  return normaliser(texte)
    .split(/[^a-z0-9]+/)
    .filter((m) => (m.length > 1 || /\d/.test(m)) && !MOTS_VIDES.has(m))
    .map((m) => (m.length > 5 ? m.slice(0, 6) : m.replace(/[sx]$/, '')));
}

export function decouperEnPhrases(texte) {
  return texte
    .replace(/^#+\s*/gm, '')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((p) => p.replace(/^[-*]\s*/, '').trim())
    .filter((p) => p.length > 0);
}
