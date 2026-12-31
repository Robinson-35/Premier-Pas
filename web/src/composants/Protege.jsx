import { Navigate } from 'react-router';
import { useSession } from '../outils/session.jsx';

/**
 * Réserve un écran à certains rôles. C'est un confort d'affichage :
 * la vraie protection est faite par l'API, qui refuse toute route d'un autre rôle (403).
 */
export function Protege({ roles, children }) {
  const { utilisateur } = useSession();
  if (!roles.includes(utilisateur.role)) return <Navigate to="/" replace />;
  return children;
}
