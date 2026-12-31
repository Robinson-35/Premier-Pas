import { Link } from 'react-router';
import { useSession } from '../outils/session.jsx';
import { dateLisible, ecartJours } from '../outils/libelles.js';

const RACCOURCIS = {
  arrivant: [
    ['/assistant', 'Poser une question', "L'assistant répond à partir des documents de votre poste."],
    ['/documents', 'Mes documents', 'Les procédures et informations qui vous concernent.'],
    ['/interlocuteurs', 'À qui m’adresser', 'Le bon contact pour chaque sujet.'],
    ['/acces', 'Mes accès et équipements', 'Badge, comptes, équipements : où en est-on ?'],
  ],
  manager: [
    ['/equipe', 'Mes arrivants', 'Ce qui est prêt et ce qui manque pour chaque arrivée.'],
    ['/assistant', 'Poser une question', "L'assistant répond à partir de vos documents."],
    ['/documents', 'Documents', 'Dont le guide du manager accueillant.'],
    ['/interlocuteurs', 'Contacts', 'Les interlocuteurs par sujet.'],
  ],
  rh: [
    ['/admin/arrivees', 'Arrivées', 'Enregistrer une arrivée, envoyer le lien, suivre les accès.'],
    ['/admin/documents', 'Documents et diffusion', 'Publier un document et choisir qui le voit.'],
  ],
};

/** E03 Accueil : contenu propre au rôle (US-03). */
export function Accueil() {
  const { utilisateur } = useSession();
  return (
    <>
      <h1>Bonjour {utilisateur.prenom}</h1>
      {utilisateur.role === 'arrivant' && utilisateur.dateArrivee && (
        <p className="bandeau">
          Votre arrivée au service {utilisateur.serviceNom} : <strong>{dateLisible(utilisateur.dateArrivee)}</strong>{' '}
          ({ecartJours(utilisateur.dateArrivee)}).
        </p>
      )}
      <ul className="raccourcis">
        {RACCOURCIS[utilisateur.role].map(([chemin, titre, texte]) => (
          <li key={chemin}>
            <Link to={chemin} className="raccourci">
              <span className="raccourci-titre">{titre}</span>
              <span className="raccourci-texte">{texte}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
