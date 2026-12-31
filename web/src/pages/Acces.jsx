import { Link, useParams } from 'react-router';
import { useDonnees } from '../outils/useDonnees.js';
import { dateLisible, ecartJours } from '../outils/libelles.js';
import { Chargement, MessageErreur } from '../composants/Etats.jsx';
import { Statut } from '../composants/Statut.jsx';

const prets = (elements) => elements.filter((e) => ['pret', 'remis'].includes(e.statut)).length;

export function ListeElements({ elements }) {
  return (
    <ul className="liste">
      {elements.map((e) => (
        <li key={e.id} className="ligne ligne-element">
          <span className="ligne-titre">{e.element}</span>
          <span className="ligne-detail">
            <Statut statut={e.statut} enRetard={e.enRetard} />
            {!['pret', 'remis'].includes(e.statut) && <span>Responsable : {e.serviceResponsable}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Avancement({ elements }) {
  const n = prets(elements);
  return (
    <div className="avancement">
      <label htmlFor="avancement">
        {n} élément{n > 1 ? 's' : ''} prêt{n > 1 ? 's' : ''} sur {elements.length}
      </label>
      <progress id="avancement" value={n} max={elements.length} />
    </div>
  );
}

/** E08 Mes accès et équipements, en lecture seule (US-08). */
export function MesAcces() {
  const { donnees, erreur, chargement } = useDonnees('/acces/moi');
  if (chargement) return <Chargement />;
  if (erreur) return <MessageErreur erreur={erreur} />;
  return (
    <>
      <h1>Mes accès et équipements</h1>
      <Avancement elements={donnees.elements} />
      <ListeElements elements={donnees.elements} />
      <p className="intro">
        Un élément tarde ? Le service responsable est indiqué ; votre manager suit aussi
        l’avancement.
      </p>
    </>
  );
}

/** E09 Arrivants de mon service (US-09). Aucune donnée d'usage de l'application n'est affichée. */
export function MesArrivants() {
  const { donnees, erreur, chargement } = useDonnees('/equipe/arrivants');
  if (chargement) return <Chargement />;
  if (erreur) return <MessageErreur erreur={erreur} />;
  return (
    <>
      <h1>Mes arrivants</h1>
      {donnees.arrivants.length === 0 && <p className="intro">Aucune arrivée prévue dans votre service.</p>}
      <ul className="cartes">
        {donnees.arrivants.map((a) => (
          <li key={a.id}>
            <Link to={`/equipe/${a.id}`} className="carte carte-lien">
              <p className="contact-nom">
                {a.prenom} {a.nom}
              </p>
              <p className="contact-detail">
                {a.poste} · arrivée le {dateLisible(a.dateArrivee)} ({ecartJours(a.dateArrivee)})
              </p>
              <p className="ligne-detail">
                <span>
                  {a.prets} prêts sur {a.total}
                </span>
                {a.retards > 0 && (
                  <span className="statut statut-retard">
                    {a.retards} en retard
                  </span>
                )}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/** E10 Suivi d'un arrivant, en lecture seule (US-09). */
export function SuiviArrivant() {
  const { id } = useParams();
  const { donnees, erreur, chargement } = useDonnees(`/equipe/arrivants/${encodeURIComponent(id)}`);
  if (chargement) return <Chargement />;
  if (erreur) return <MessageErreur erreur={erreur} />;
  const { arrivant, elements } = donnees;
  return (
    <>
      <Link to="/equipe" className="lien-retour">
        ← Mes arrivants
      </Link>
      <h1>
        {arrivant.prenom} {arrivant.nom}
      </h1>
      <p className="intro">
        {arrivant.poste} · arrivée le {dateLisible(arrivant.dateArrivee)}
      </p>
      <Avancement elements={elements} />
      <ListeElements elements={elements} />
    </>
  );
}
