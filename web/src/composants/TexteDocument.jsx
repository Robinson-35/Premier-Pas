/**
 * Affiche le contenu d'un document (format Markdown simple) sous forme d'éléments React.
 * Aucun HTML n'est interprété : une balise contenue dans un document s'affiche comme du texte.
 */
export function TexteDocument({ contenu }) {
  const blocs = [];
  let liste = null;
  const fermerListe = () => {
    if (liste) blocs.push(liste);
    liste = null;
  };
  contenu.split('\n').forEach((ligne, i) => {
    const texte = ligne.trim();
    const puce = texte.match(/^(?:[-*]|\d+\.)\s+(.*)$/);
    if (puce) {
      liste ??= { type: /^\d/.test(texte) ? 'ol' : 'ul', elements: [], cle: i };
      liste.elements.push(puce[1]);
      return;
    }
    fermerListe();
    if (!texte) return;
    if (texte.startsWith('## ') || texte.startsWith('### ')) {
      blocs.push({ type: 'h3', texte: texte.replace(/^#+\s*/, ''), cle: i });
    } else if (!texte.startsWith('# ')) {
      blocs.push({ type: 'p', texte, cle: i });
    }
  });
  fermerListe();

  return (
    <div className="texte-document">
      {blocs.map((b) => {
        if (b.type === 'h3') return <h3 key={b.cle}>{b.texte}</h3>;
        if (b.type === 'p') return <p key={b.cle}>{b.texte}</p>;
        const Liste = b.type;
        return (
          <Liste key={b.cle}>
            {b.elements.map((e, j) => (
              <li key={j}>{e}</li>
            ))}
          </Liste>
        );
      })}
    </div>
  );
}
