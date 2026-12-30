const TAILLE_CIBLE = 700;

/**
 * Découpe un document en extraits d'environ 700 caractères, sans couper une section.
 * Chaque extrait commence par le titre du document et de sa section, ce qui aide la recherche.
 */
export function decouper(titre, contenu) {
  const sections = contenu.split(/\n(?=#{2,3}\s)/);
  const extraits = [];
  for (const section of sections) {
    const [premiereLigne, ...reste] = section.trim().split('\n');
    const estTitre = /^#{1,3}\s/.test(premiereLigne);
    const sousTitre = estTitre ? premiereLigne.replace(/^#+\s*/, '') : '';
    const corps = (estTitre ? reste.join('\n') : section).trim();
    if (!corps) continue;
    let tampon = '';
    for (const paragraphe of corps.split(/\n{2,}/)) {
      if (tampon && tampon.length + paragraphe.length > TAILLE_CIBLE) {
        extraits.push(entete(titre, sousTitre) + tampon.trim());
        tampon = '';
      }
      tampon += `${paragraphe}\n\n`;
    }
    if (tampon.trim()) extraits.push(entete(titre, sousTitre) + tampon.trim());
  }
  return extraits;
}

const entete = (titre, sousTitre) =>
  sousTitre && sousTitre !== titre ? `${titre} — ${sousTitre}\n` : `${titre}\n`;
