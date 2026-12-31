import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { api } from '../outils/api.js';
import { useSession } from '../outils/session.jsx';
import { Champ } from '../composants/Champ.jsx';
import { Confirmation, MessageErreur } from '../composants/Etats.jsx';

/** E02 Saisie du code reçu par SMS (US-01). */
export function SaisieCode() {
  const { state } = useLocation();
  const { utilisateur, ouvrir } = useSession();
  const [code, setCode] = useState('');
  const [erreur, setErreur] = useState(null);
  const [info, setInfo] = useState(state?.message);
  const [envoi, setEnvoi] = useState(false);

  if (utilisateur) return <Navigate to="/" replace />;
  if (!state?.telephone) return <Navigate to="/connexion" replace />;

  async function valider(evenement) {
    evenement.preventDefault();
    setEnvoi(true);
    setErreur(null);
    try {
      await ouvrir(await api.post('/auth/code/verification', { telephone: state.telephone, code }));
    } catch (e) {
      setErreur(e);
      setCode('');
      setEnvoi(false);
    }
  }

  async function renvoyer() {
    setErreur(null);
    const { message } = await api.post('/auth/code/demande', { telephone: state.telephone });
    setInfo(message);
  }

  return (
    <div className="page-connexion">
      <img src="/icone.svg" alt="" className="connexion-logo" />
      <h1>Saisissez votre code</h1>
      <div className="carte">
        <Confirmation texte={info} />
        <form onSubmit={valider} noValidate>
          <Champ label="Code à 6 chiffres" aide="Il est valable 10 minutes.">
            {(props) => (
              <input
                {...props}
                className="champ-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              />
            )}
          </Champ>
          <MessageErreur erreur={erreur} />
          <button type="submit" className="bouton" disabled={envoi || code.length !== 6}>
            {envoi ? 'Vérification…' : 'Valider'}
          </button>
        </form>
        <button type="button" className="bouton-lien" onClick={renvoyer}>
          Recevoir un nouveau code
        </button>
      </div>
      <Link to="/connexion" className="lien-retour">
        Changer de numéro
      </Link>
    </div>
  );
}
