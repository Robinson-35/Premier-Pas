import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, definirJeton, quandDeconnecte } from './api.js';

const ContexteSession = createContext(null);

/** Garde l'utilisateur connecté et le jeton anti-CSRF pour toute l'application. */
export function FournisseurSession({ children }) {
  const [utilisateur, setUtilisateur] = useState(null);
  const [chargement, setChargement] = useState(true);

  const oublier = useCallback(() => {
    definirJeton(null);
    setUtilisateur(null);
  }, []);

  const charger = useCallback(async () => {
    try {
      const { utilisateur: moi } = await api.get('/moi');
      const { jetonCsrf } = await api.get('/csrf');
      definirJeton(jetonCsrf);
      setUtilisateur(moi);
    } catch {
      oublier();
    } finally {
      setChargement(false);
    }
  }, [oublier]);

  useEffect(() => {
    quandDeconnecte(oublier);
    charger();
  }, [charger, oublier]);

  const ouvrir = useCallback(
    async (reponseConnexion) => {
      definirJeton(reponseConnexion.jetonCsrf);
      await charger();
    },
    [charger],
  );

  const deconnecter = useCallback(async () => {
    try {
      await api.post('/auth/deconnexion');
    } finally {
      oublier();
    }
  }, [oublier]);

  const valeur = useMemo(
    () => ({ utilisateur, chargement, ouvrir, deconnecter }),
    [utilisateur, chargement, ouvrir, deconnecter],
  );
  return <ContexteSession.Provider value={valeur}>{children}</ContexteSession.Provider>;
}

export const useSession = () => useContext(ContexteSession);
