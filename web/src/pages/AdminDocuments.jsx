import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../outils/api.js';
import { useDonnees } from '../outils/useDonnees.js';
import { CIBLE_PAR_NIVEAU, dateLisible, NIVEAUX } from '../outils/libelles.js';
import { Champ } from '../composants/Champ.jsx';
import { Chargement, MessageErreur } from '../composants/Etats.jsx';

function libelleCible(d, ref) {
  if (!ref) return '';
  if (d.cibleDirectionId) return ref.directions.find((x) => x.id === d.cibleDirectionId)?.nom;
  if (d.cibleServiceId) return ref.services.find((x) => x.id === d.cibleServiceId)?.nom;
  if (d.cibleUtilisateurId) {
    const a = ref.agents.find((x) => x.id === d.cibleUtilisateurId);
    return a && `${a.prenom} ${a.nom}`;
  }
  return '';
}

/** E14 Documents et diffusion (US-11). */
export function DocumentsAdmin() {
  const liste = useDonnees('/admin/documents');
  const ref = useDonnees('/admin/documents/referentiels');
  if (liste.chargement) return <Chargement />;
  if (liste.erreur) return <MessageErreur erreur={liste.erreur} />;
  return (
    <>
      <div className="titre-actions">
        <h1>Documents et diffusion</h1>
        <Link to="/admin/documents/nouveau" className="bouton">
          Ajouter un document
        </Link>
      </div>
      <div className="tableau-defilant">
        <table className="tableau">
          <caption className="visuellement-cache">Documents et niveau de diffusion</caption>
          <thead>
            <tr>
              <th scope="col">N°</th>
              <th scope="col">Titre</th>
              <th scope="col">Diffusion</th>
              <th scope="col">Mise à jour</th>
            </tr>
          </thead>
          <tbody>
            {liste.donnees.documents.map((d) => (
              <tr key={d.id}>
                <td>{d.numero}</td>
                <td>
                  <Link to={`/admin/documents/${d.id}`}>{d.titre}</Link>
                  {d.obsolete && <span className="mention-obsolete">En partie obsolète</span>}
                </td>
                <td>
                  {NIVEAUX[d.niveau]}
                  {libelleCible(d, ref.donnees) && <span className="cible"> · {libelleCible(d, ref.donnees)}</span>}
                </td>
                <td>{dateLisible(d.misAJourLe)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

const VIDE = {
  numero: '',
  titre: '',
  contenu: '',
  niveau: 'tous',
  cibleDirectionId: null,
  cibleServiceId: null,
  cibleUtilisateurId: null,
  obsolete: false,
};

function ChoixCible({ niveau, valeurs, modifier, referentiels: ref, erreur }) {
  const champ = CIBLE_PAR_NIVEAU[niveau];
  if (!champ || !ref) return null;
  const options = {
    cibleDirectionId: ref.directions.map((x) => [x.id, x.nom]),
    cibleServiceId: ref.services.map((x) => [x.id, x.nom]),
    cibleUtilisateurId: ref.agents.map((x) => [x.id, `${x.prenom} ${x.nom}`]),
  }[champ];
  const libelle = { cibleDirectionId: 'Direction', cibleServiceId: 'Service', cibleUtilisateurId: 'Agent' }[champ];
  return (
    <Champ label={libelle} erreur={erreur}>
      {(p) => (
        <select
          {...p}
          value={valeurs[champ] ?? ''}
          onChange={(e) => modifier({ [champ]: e.target.value ? Number(e.target.value) : null })}
        >
          <option value="">Choisir…</option>
          {options.map(([id, nom]) => (
            <option key={id} value={id}>
              {nom}
            </option>
          ))}
        </select>
      )}
    </Champ>
  );
}

/** E15 Édition d'un document : contenu, diffusion et cible ; effet immédiat (US-11). */
export function EditionDocument() {
  const { id } = useParams();
  const naviguer = useNavigate();
  const creation = !id;
  const ref = useDonnees('/admin/documents/referentiels');
  const [valeurs, setValeurs] = useState(creation ? VIDE : null);
  const [erreur, setErreur] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (creation) return;
    api
      .get(`/admin/documents/${encodeURIComponent(id)}`)
      .then(({ document: d }) => setValeurs({ ...VIDE, ...d }))
      .catch(setErreur);
  }, [id, creation]);

  const modifier = (changement) => setValeurs((v) => ({ ...v, ...changement }));

  function changerNiveau(niveau) {
    // Changer de niveau efface les cibles qui ne lui correspondent plus.
    modifier({ niveau, cibleDirectionId: null, cibleServiceId: null, cibleUtilisateurId: null });
  }

  async function importer(fichier) {
    if (!fichier) return;
    modifier({ contenu: await fichier.text() });
  }

  async function enregistrer(evenement) {
    evenement.preventDefault();
    setEnvoi(true);
    setErreur(null);
    const corps = {
      numero: valeurs.numero,
      titre: valeurs.titre,
      contenu: valeurs.contenu,
      niveau: valeurs.niveau,
      cibleDirectionId: valeurs.cibleDirectionId,
      cibleServiceId: valeurs.cibleServiceId,
      cibleUtilisateurId: valeurs.cibleUtilisateurId,
      obsolete: valeurs.obsolete,
    };
    try {
      if (creation) await api.post('/admin/documents', corps);
      else await api.put(`/admin/documents/${encodeURIComponent(id)}`, corps);
      naviguer('/admin/documents');
    } catch (e) {
      setErreur(e);
      setEnvoi(false);
    }
  }

  if (!valeurs) return erreur ? <MessageErreur erreur={erreur} /> : <Chargement />;
  const e = erreur?.champs ?? {};
  const erreurCible = e.cibleDirectionId ?? e.cibleServiceId ?? e.cibleUtilisateurId;

  return (
    <>
      <Link to="/admin/documents" className="lien-retour">
        ← Documents
      </Link>
      <h1>{creation ? 'Ajouter un document' : `Modifier ${valeurs.numero}`}</h1>
      <form className="carte formulaire" onSubmit={enregistrer} noValidate>
        <div className="grille-2">
          <Champ label="Numéro" erreur={e.numero} aide="Format D21.">
            {(p) => <input {...p} value={valeurs.numero} onChange={(ev) => modifier({ numero: ev.target.value })} />}
          </Champ>
          <Champ label="Titre" erreur={e.titre}>
            {(p) => <input {...p} value={valeurs.titre} onChange={(ev) => modifier({ titre: ev.target.value })} />}
          </Champ>
        </div>
        <div className="grille-2">
          <Champ label="Diffusion" erreur={e.niveau} aide="Qui peut lire ce document et l’interroger.">
            {(p) => (
              <select {...p} value={valeurs.niveau} onChange={(ev) => changerNiveau(ev.target.value)}>
                {Object.entries(NIVEAUX).map(([cle, libelle]) => (
                  <option key={cle} value={cle}>
                    {libelle}
                  </option>
                ))}
              </select>
            )}
          </Champ>
          <ChoixCible
            niveau={valeurs.niveau}
            valeurs={valeurs}
            modifier={modifier}
            referentiels={ref.donnees}
            erreur={erreurCible}
          />
        </div>
        <Champ label="Importer un fichier (.md ou .txt)" aide="Remplace le contenu ci-dessous.">
          {(p) => <input {...p} type="file" accept=".md,.txt,text/plain,text/markdown" onChange={(ev) => importer(ev.target.files[0])} />}
        </Champ>
        <Champ label="Contenu" erreur={e.contenu} aide="Titres avec ## ; listes avec un tiret en début de ligne.">
          {(p) => (
            <textarea {...p} rows={14} value={valeurs.contenu} onChange={(ev) => modifier({ contenu: ev.target.value })} />
          )}
        </Champ>
        <div className="case">
          <input
            id="obsolete"
            type="checkbox"
            checked={valeurs.obsolete}
            onChange={(ev) => modifier({ obsolete: ev.target.checked })}
          />
          <label htmlFor="obsolete">Signaler comme « en partie obsolète »</label>
        </div>
        {Object.keys(e).length === 0 && <MessageErreur erreur={erreur} />}
        <button type="submit" className="bouton" disabled={envoi}>
          {envoi ? 'Enregistrement et indexation…' : 'Enregistrer'}
        </button>
      </form>
    </>
  );
}
