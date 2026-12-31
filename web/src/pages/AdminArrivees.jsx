import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../outils/api.js';
import { useDonnees } from '../outils/useDonnees.js';
import { dateLisible, STATUTS } from '../outils/libelles.js';
import { Champ } from '../composants/Champ.jsx';
import { Chargement, Confirmation, MessageErreur } from '../composants/Etats.jsx';
import { Statut } from '../composants/Statut.jsx';

const SERVICES = [
  ['PROP', 'Propreté'],
  ['EV', 'Espaces verts'],
  ['BUD', 'Budget'],
  ['CP', 'Commande publique'],
  ['ACC', 'Accueil et intégration'],
];

/** E11 Arrivées, filtrables par service (US-10). */
export function Arrivees() {
  const [service, setService] = useState('');
  const { donnees, erreur, chargement } = useDonnees(
    `/admin/arrivees${service ? `?service=${service}` : ''}`,
  );
  return (
    <>
      <div className="titre-actions">
        <h1>Arrivées</h1>
        <Link to="/admin/arrivees/nouvelle" className="bouton">
          Nouvelle arrivée
        </Link>
      </div>
      <div className="champ champ-filtre">
        <label htmlFor="filtre-service">Service</label>
        <select id="filtre-service" value={service} onChange={(e) => setService(e.target.value)}>
          <option value="">Tous les services</option>
          {SERVICES.map(([code, nom]) => (
            <option key={code} value={code}>
              {nom}
            </option>
          ))}
        </select>
      </div>
      {chargement && <Chargement />}
      <MessageErreur erreur={erreur} />
      {donnees && (
        <ul className="cartes">
          {donnees.arrivees.map((a) => (
            <li key={a.id}>
              <Link to={`/admin/arrivees/${a.id}`} className="carte carte-lien">
                <p className="contact-nom">
                  {a.prenom} {a.nom}
                </p>
                <p className="contact-detail">
                  {a.poste} · {a.serviceNom} · arrivée le {dateLisible(a.dateArrivee)}
                </p>
                <p className="ligne-detail">
                  <span>
                    {a.prets} prêts sur {a.total}
                  </span>
                  {a.retards > 0 && <span className="statut statut-retard">{a.retards} en retard</span>}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

const VIDE = {
  prenom: '',
  nom: '',
  poste: '',
  serviceCode: 'PROP',
  typePoste: 'terrain',
  dateArrivee: '',
  telephone: '',
};

/** E12 Nouvelle arrivée : création du compte et des accès pré-remplis (US-10). */
export function NouvelleArrivee() {
  const naviguer = useNavigate();
  const [valeurs, setValeurs] = useState(VIDE);
  const [erreur, setErreur] = useState(null);
  const [envoi, setEnvoi] = useState(false);
  const champ = (cle) => ({
    value: valeurs[cle],
    onChange: (e) => setValeurs((v) => ({ ...v, [cle]: e.target.value })),
  });

  async function enregistrer(evenement) {
    evenement.preventDefault();
    setEnvoi(true);
    setErreur(null);
    try {
      const { arrivee } = await api.post('/admin/arrivees', valeurs);
      naviguer(`/admin/arrivees/${arrivee.id}`, { state: { cree: true } });
    } catch (e) {
      setErreur(e);
      setEnvoi(false);
    }
  }

  const e = erreur?.champs ?? {};
  return (
    <>
      <Link to="/admin/arrivees" className="lien-retour">
        ← Arrivées
      </Link>
      <h1>Nouvelle arrivée</h1>
      <form className="carte formulaire" onSubmit={enregistrer} noValidate>
        <div className="grille-2">
          <Champ label="Prénom" erreur={e.prenom}>
            {(p) => <input {...p} {...champ('prenom')} autoComplete="off" />}
          </Champ>
          <Champ label="Nom" erreur={e.nom}>
            {(p) => <input {...p} {...champ('nom')} autoComplete="off" />}
          </Champ>
        </div>
        <Champ label="Poste" erreur={e.poste}>
          {(p) => <input {...p} {...champ('poste')} />}
        </Champ>
        <div className="grille-2">
          <Champ label="Service" erreur={e.serviceCode}>
            {(p) => (
              <select {...p} {...champ('serviceCode')}>
                {SERVICES.map(([code, nom]) => (
                  <option key={code} value={code}>
                    {nom}
                  </option>
                ))}
              </select>
            )}
          </Champ>
          <Champ
            label="Type de poste"
            erreur={e.typePoste}
            aide="Détermine les accès et équipements pré-remplis."
          >
            {(p) => (
              <select {...p} {...champ('typePoste')}>
                <option value="terrain">Terrain</option>
                <option value="administratif">Administratif</option>
              </select>
            )}
          </Champ>
        </div>
        <div className="grille-2">
          <Champ label="Date d’arrivée" erreur={e.dateArrivee}>
            {(p) => <input {...p} type="date" {...champ('dateArrivee')} />}
          </Champ>
          <Champ label="Téléphone" erreur={e.telephone} aide="Le lien d’accès sera envoyé par SMS.">
            {(p) => <input {...p} type="tel" inputMode="tel" {...champ('telephone')} />}
          </Champ>
        </div>
        {!erreur?.champs || Object.keys(erreur.champs).length === 0 ? (
          <MessageErreur erreur={erreur} />
        ) : null}
        <button type="submit" className="bouton" disabled={envoi}>
          {envoi ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </form>
    </>
  );
}

/** E13 Fiche d'une arrivée : lien d'accès, statuts modifiables, élément ajouté (US-10, US-12). */
export function FicheArrivee() {
  const { id } = useParams();
  const chemin = `/admin/arrivees/${encodeURIComponent(id)}`;
  const { donnees, erreur, chargement, recharger } = useDonnees(chemin);
  const [message, setMessage] = useState(null);
  const [erreurAction, setErreurAction] = useState(null);

  async function agir(action, succes) {
    setErreurAction(null);
    setMessage(null);
    try {
      await action();
      setMessage(succes);
      await recharger();
    } catch (e) {
      setErreurAction(e);
    }
  }

  if (chargement && !donnees) return <Chargement />;
  if (erreur) return <MessageErreur erreur={erreur} />;
  const { arrivee, elements } = donnees;

  return (
    <>
      <Link to="/admin/arrivees" className="lien-retour">
        ← Arrivées
      </Link>
      <h1>
        {arrivee.prenom} {arrivee.nom}
      </h1>
      <p className="intro">
        {arrivee.poste} · {arrivee.serviceNom} · arrivée le {dateLisible(arrivee.dateArrivee)}
      </p>
      <button
        type="button"
        className="bouton"
        onClick={() => agir(() => api.post(`${chemin}/lien`), 'Le lien d’accès a été envoyé par SMS.')}
      >
        Envoyer le lien d’accès
      </button>
      <Confirmation texte={message} />
      <MessageErreur erreur={erreurAction} />

      <h2>Accès et équipements</h2>
      <ul className="liste">
        {elements.map((el) => (
          <li key={el.id} className="ligne ligne-element ligne-edition">
            <span className="ligne-titre">{el.element}</span>
            <span className="ligne-detail">
              <Statut statut={el.statut} enRetard={el.enRetard} />
              <span>{el.serviceResponsable}</span>
            </span>
            <label className="visuellement-cache" htmlFor={`statut-${el.id}`}>
              Statut de {el.element}
            </label>
            <select
              id={`statut-${el.id}`}
              value={el.statut}
              onChange={(e) =>
                agir(
                  () => api.patch(`/admin/acces/${el.id}`, { statut: e.target.value }),
                  `${el.element} : ${STATUTS[e.target.value].toLowerCase()}.`,
                )
              }
            >
              {Object.entries(STATUTS).map(([cle, libelle]) => (
                <option key={cle} value={cle}>
                  {libelle}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ul>
      <AjoutElement chemin={chemin} agir={agir} />
    </>
  );
}

function AjoutElement({ chemin, agir }) {
  const [element, setElement] = useState('');
  const [serviceResponsable, setServiceResponsable] = useState('');
  return (
    <form
      className="carte formulaire"
      onSubmit={(e) => {
        e.preventDefault();
        agir(async () => {
          await api.post(`${chemin}/acces`, { element, serviceResponsable });
          setElement('');
          setServiceResponsable('');
        }, 'Élément ajouté.');
      }}
    >
      <h3>Ajouter un élément propre à cet arrivant</h3>
      <div className="grille-2">
        <Champ label="Élément" aide="Par exemple : habilitation à la conduite d’engins.">
          {(p) => <input {...p} value={element} onChange={(e) => setElement(e.target.value)} />}
        </Champ>
        <Champ label="Service responsable">
          {(p) => (
            <input {...p} value={serviceResponsable} onChange={(e) => setServiceResponsable(e.target.value)} />
          )}
        </Champ>
      </div>
      <button type="submit" className="bouton bouton-secondaire" disabled={!element || !serviceResponsable}>
        Ajouter
      </button>
    </form>
  );
}
