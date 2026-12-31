import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { api } from '../outils/api.js';
import { useSession } from '../outils/session.jsx';
import { Champ } from '../composants/Champ.jsx';
import { MessageErreur } from '../composants/Etats.jsx';

/** E01 Connexion : téléphone pour l'arrivant (US-01), identifiant et mot de passe sinon (US-02). */
export function Connexion() {
  const { utilisateur, ouvrir } = useSession();
  const [onglet, setOnglet] = useState('arrivant');
  if (utilisateur) return <Navigate to="/" replace />;

  return (
    <div className="page-connexion">
      <img src="/icone.svg" alt="" className="connexion-logo" />
      <h1>Premiers Pas</h1>
      <p className="connexion-accroche">Votre arrivée à l'AMSP, pas à pas.</p>

      <div className="onglets" role="tablist" aria-label="Type de compte">
        {[
          ['arrivant', 'Nouvel arrivant'],
          ['agent', 'Manager ou RH'],
        ].map(([cle, libelle]) => (
          <button
            key={cle}
            type="button"
            role="tab"
            aria-selected={onglet === cle}
            className={onglet === cle ? 'onglet actif' : 'onglet'}
            onClick={() => setOnglet(cle)}
          >
            {libelle}
          </button>
        ))}
      </div>

      <div className="carte" role="tabpanel">
        {onglet === 'arrivant' ? <FormulaireTelephone /> : <FormulaireAgent ouvrir={ouvrir} />}
      </div>
    </div>
  );
}

function FormulaireTelephone() {
  const naviguer = useNavigate();
  const [telephone, setTelephone] = useState('');
  const [erreur, setErreur] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  async function envoyer(evenement) {
    evenement.preventDefault();
    setEnvoi(true);
    setErreur(null);
    try {
      const { message } = await api.post('/auth/code/demande', { telephone });
      naviguer('/connexion/code', { state: { telephone, message } });
    } catch (e) {
      setErreur(e);
      setEnvoi(false);
    }
  }

  return (
    <form onSubmit={envoyer} noValidate>
      <Champ
        label="Numéro de téléphone"
        aide="Le numéro indiqué lors de votre recrutement. Vous recevrez un code par SMS."
        erreur={erreur?.champs?.telephone}
      >
        {(props) => (
          <input
            {...props}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={telephone}
            onChange={(e) => setTelephone(e.target.value)}
            required
          />
        )}
      </Champ>
      {!erreur?.champs?.telephone && <MessageErreur erreur={erreur} />}
      <button type="submit" className="bouton" disabled={envoi || !telephone}>
        {envoi ? 'Envoi…' : 'Recevoir un code'}
      </button>
    </form>
  );
}

function FormulaireAgent({ ouvrir }) {
  const [identifiant, setIdentifiant] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  async function envoyer(evenement) {
    evenement.preventDefault();
    setEnvoi(true);
    setErreur(null);
    try {
      await ouvrir(await api.post('/auth/connexion', { identifiant, motDePasse }));
    } catch (e) {
      setErreur(e);
      setEnvoi(false);
    }
  }

  return (
    <form onSubmit={envoyer} noValidate>
      <Champ label="Identifiant">
        {(props) => (
          <input
            {...props}
            autoComplete="username"
            value={identifiant}
            onChange={(e) => setIdentifiant(e.target.value)}
          />
        )}
      </Champ>
      <Champ label="Mot de passe">
        {(props) => (
          <input
            {...props}
            type="password"
            autoComplete="current-password"
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
          />
        )}
      </Champ>
      <MessageErreur erreur={erreur} />
      <button type="submit" className="bouton" disabled={envoi || !identifiant || !motDePasse}>
        {envoi ? 'Connexion…' : 'Se connecter'}
      </button>
    </form>
  );
}
