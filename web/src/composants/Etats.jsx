/** Messages d'attente et d'erreur, annoncés aux lecteurs d'écran (R4). */
export function Chargement({ texte = 'Chargement…' }) {
  return (
    <p className="etat" role="status">
      {texte}
    </p>
  );
}

export function MessageErreur({ erreur }) {
  if (!erreur) return null;
  return (
    <p className="alerte" role="alert">
      {erreur.message}
    </p>
  );
}

export function Confirmation({ texte }) {
  if (!texte) return null;
  return (
    <p className="confirmation" role="status">
      {texte}
    </p>
  );
}
