import { NavLink, Outlet } from 'react-router';
import { useSession } from '../outils/session.jsx';
import { ROLES } from '../outils/libelles.js';

const MENUS = {
  arrivant: [
    ['/', 'Accueil'],
    ['/assistant', 'Assistant'],
    ['/documents', 'Documents'],
    ['/interlocuteurs', 'Contacts'],
    ['/acces', 'Mes accès'],
  ],
  manager: [
    ['/', 'Accueil'],
    ['/equipe', 'Mes arrivants'],
    ['/assistant', 'Assistant'],
    ['/documents', 'Documents'],
    ['/interlocuteurs', 'Contacts'],
  ],
  rh: [
    ['/', 'Accueil'],
    ['/admin/arrivees', 'Arrivées'],
    ['/admin/documents', 'Documents'],
  ],
};

/** Gabarit commun : en-tête, contenu, navigation limitée aux écrans du rôle (US-03). */
export function MiseEnPage() {
  const { utilisateur, deconnecter } = useSession();
  return (
    <div className="appli">
      <a className="evitement" href="#contenu">
        Aller au contenu
      </a>
      <header className="entete">
        <img src="/icone.svg" alt="" className="entete-logo" />
        <div className="entete-titre">
          <span className="entete-nom">Premiers Pas</span>
          <span className="entete-role">
            {utilisateur.prenom} {utilisateur.nom} · {ROLES[utilisateur.role]}
          </span>
        </div>
        <button type="button" className="bouton-discret" onClick={deconnecter}>
          Se déconnecter
        </button>
      </header>
      <main id="contenu" className="contenu" tabIndex={-1}>
        <Outlet />
      </main>
      <nav className="navigation" aria-label="Navigation principale">
        <ul>
          {MENUS[utilisateur.role].map(([chemin, libelle]) => (
            <li key={chemin}>
              <NavLink to={chemin} end={chemin === '/'}>
                {libelle}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
