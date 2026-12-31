import { Link, useParams } from 'react-router';
import { useDonnees } from '../outils/useDonnees.js';
import { dateLisible } from '../outils/libelles.js';
import { Chargement, MessageErreur } from '../composants/Etats.jsx';
import { TexteDocument } from '../composants/TexteDocument.jsx';

const ORDRE = ['Mon dossier', 'Mon service', 'Ma direction', 'Managers de la direction', 'Managers', 'Tous les agents'];

/** E05 Mes documents : uniquement les documents autorisés, regroupés par diffusion (US-05). */
export function Documents() {
  const { donnees, erreur, chargement } = useDonnees('/documents');
  if (chargement) return <Chargement />;
  if (erreur) return <MessageErreur erreur={erreur} />;

  const groupes = new Map();
  for (const d of donnees.documents) {
    if (!groupes.has(d.groupe)) groupes.set(d.groupe, []);
    groupes.get(d.groupe).push(d);
  }
  const tries = [...groupes.keys()].sort((a, b) => ORDRE.indexOf(a) - ORDRE.indexOf(b));

  return (
    <>
      <h1>Mes documents</h1>
      <p className="intro">{donnees.documents.length} documents vous concernent.</p>
      {tries.map((groupe) => (
        <section key={groupe} className="groupe">
          <h2>{groupe}</h2>
          <ul className="liste">
            {groupes.get(groupe).map((d) => (
              <li key={d.id}>
                <Link to={`/documents/${d.id}`} className="ligne">
                  <span className="ligne-titre">
                    <span className="numero">{d.numero}</span> {d.titre}
                  </span>
                  <span className="ligne-detail">
                    Mis à jour le {dateLisible(d.misAJourLe)}
                    {d.obsolete && <span className="mention-obsolete">En partie obsolète</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

/** E06 Lecture d'un document. Un document non autorisé renvoie « introuvable ». */
export function LectureDocument() {
  const { id } = useParams();
  const { donnees, erreur, chargement } = useDonnees(`/documents/${encodeURIComponent(id)}`);
  if (chargement) return <Chargement />;
  if (erreur) {
    return (
      <>
        <MessageErreur erreur={erreur} />
        <Link to="/documents" className="lien-retour">
          Retour à mes documents
        </Link>
      </>
    );
  }
  const d = donnees.document;
  return (
    <article>
      <Link to="/documents" className="lien-retour">
        ← Mes documents
      </Link>
      <p className="surtitre">
        {d.numero} · {d.groupe}
      </p>
      <h1>{d.titre}</h1>
      <p className="ligne-detail">
        Mis à jour le {dateLisible(d.misAJourLe)}
        {d.obsolete && <span className="mention-obsolete">En partie obsolète</span>}
      </p>
      {d.obsolete && (
        <p className="avertissement">
          Ce document n’est plus entièrement à jour. En cas de doute, vérifiez auprès de votre
          interlocuteur.
        </p>
      )}
      <TexteDocument contenu={d.contenu} />
    </article>
  );
}
