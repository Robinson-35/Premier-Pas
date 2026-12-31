import { useId } from 'react';

/** Champ de formulaire étiqueté, avec son message d'erreur relié (R4). */
export function Champ({ label, erreur, aide, children }) {
  const id = useId();
  const idAide = aide ? `${id}-aide` : undefined;
  const idErreur = erreur ? `${id}-erreur` : undefined;
  const decrit = [idAide, idErreur].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`champ${erreur ? ' champ-erreur' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {aide && (
        <p className="champ-aide" id={idAide}>
          {aide}
        </p>
      )}
      {children({ id, 'aria-describedby': decrit, 'aria-invalid': erreur ? true : undefined })}
      {erreur && (
        <p className="champ-message" id={idErreur}>
          {erreur}
        </p>
      )}
    </div>
  );
}
