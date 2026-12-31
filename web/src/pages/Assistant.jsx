import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../outils/api.js';
import { useSession } from '../outils/session.jsx';
import { lienTelephone } from '../outils/libelles.js';
import { MessageErreur } from '../composants/Etats.jsx';

const LONGUEUR_MAX = 1000;
const EXEMPLES = {
  arrivant: [
    'Qui dois-je appeler si mon badge ne fonctionne pas ?',
    'Comment poser mes premiers jours de congé ?',
    'Où récupérer mes chaussures de sécurité ?',
    'Quand se termine ma période d’essai ?',
    'Quand aura lieu la prochaine journée d’intégration ?',
  ],
  manager: [
    'Que faire un mois avant l’arrivée d’un nouvel agent ?',
    'Comment se déroule l’entretien de fin de période d’essai ?',
    'Qui dois-je appeler si un badge ne fonctionne pas ?',
  ],
};

// Les repères [D06] sont retirés du texte : les sources s'affichent sous la réponse.
const sansReperes = (texte) => texte.replace(/\s*\[D\d{2}\]/g, '').trim();

/**
 * E04 Assistant (US-04, US-06, US-07). L'échange reste dans la page :
 * rien n'est conservé, ni dans le navigateur, ni par l'API.
 */
export function Assistant() {
  const { utilisateur } = useSession();
  const [question, setQuestion] = useState('');
  const [echanges, setEchanges] = useState([]);
  const [attente, setAttente] = useState(false);
  const [erreur, setErreur] = useState(null);
  const zone = useRef(null);

  async function poser(texte) {
    const q = texte.trim();
    if (!q || q.length > LONGUEUR_MAX) return;
    setAttente(true);
    setErreur(null);
    try {
      const reponse = await api.post('/assistant/questions', { question: q });
      setEchanges((liste) => [...liste, { question: q, reponse }]);
      setQuestion('');
    } catch (e) {
      setErreur(e);
    } finally {
      setAttente(false);
      zone.current?.focus();
    }
  }

  const trop = question.length > LONGUEUR_MAX;
  return (
    <>
      <h1>Assistant</h1>
      <p className="intro">
        Posez votre question avec vos mots. L’assistant répond uniquement à partir des documents
        auxquels vous avez accès, et vous indique ses sources.
      </p>

      {echanges.length === 0 && (
        <div className="exemples">
          <p className="exemples-titre">Par exemple :</p>
          <ul>
            {EXEMPLES[utilisateur.role].map((e) => (
              <li key={e}>
                <button type="button" className="puce" onClick={() => poser(e)} disabled={attente}>
                  {e}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="fil" aria-live="polite">
        {echanges.map((e, i) => (
          <Echange key={i} {...e} />
        ))}
        {attente && (
          <p className="etat" role="status">
            L’assistant cherche dans vos documents…
          </p>
        )}
      </div>

      <MessageErreur erreur={erreur} />

      <form
        className="saisie-question"
        onSubmit={(e) => {
          e.preventDefault();
          poser(question);
        }}
      >
        <label htmlFor="question">Votre question</label>
        <textarea
          id="question"
          ref={zone}
          rows={3}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          aria-describedby="compteur"
          aria-invalid={trop || undefined}
        />
        <div className="saisie-pied">
          <span id="compteur" className={trop ? 'compteur compteur-trop' : 'compteur'}>
            {trop
              ? `La question compte 1 000 caractères au plus (${question.length}).`
              : `${question.length} / ${LONGUEUR_MAX}`}
          </span>
          <button type="submit" className="bouton" disabled={attente || !question.trim() || trop}>
            Envoyer
          </button>
        </div>
      </form>
    </>
  );
}

function Echange({ question, reponse }) {
  return (
    <div className="echange">
      <p className="bulle bulle-question">{question}</p>
      {reponse.trouve ? (
        <div className="bulle bulle-reponse">
          <p>{sansReperes(reponse.reponse)}</p>
          <p className="sources-titre">Sources :</p>
          <ul className="sources">
            {reponse.sources.map((s) => (
              <li key={s.id}>
                <Link to={`/documents/${s.id}`}>
                  {s.numero} · {s.titre}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mention-ia">{reponse.mention}</p>
        </div>
      ) : (
        <div className="bulle bulle-reponse">
          <p>{reponse.message}</p>
          <Interlocuteur {...reponse.interlocuteur} />
        </div>
      )}
    </div>
  );
}

function Interlocuteur({ sujet, roleInterlocuteur, contact, telephone }) {
  return (
    <div className="interlocuteur-propose">
      <p className="interlocuteur-titre">Vous pouvez vous adresser à :</p>
      <p>
        <strong>{roleInterlocuteur}</strong> ({sujet})
        <br />
        {contact}
      </p>
      {telephone && (
        <a className="bouton bouton-secondaire" href={lienTelephone(telephone)}>
          Appeler le {telephone}
        </a>
      )}
    </div>
  );
}
