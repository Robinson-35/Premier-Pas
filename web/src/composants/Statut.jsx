import { STATUTS } from '../outils/libelles.js';

export function Statut({ statut, enRetard }) {
  return (
    <span className="statuts">
      <span className={`statut statut-${statut}`}>{STATUTS[statut]}</span>
      {enRetard && <span className="statut statut-retard">En retard</span>}
    </span>
  );
}
