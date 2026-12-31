import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

/** Charge une ressource de l'API ; renvoie les données, l'erreur éventuelle et de quoi recharger. */
export function useDonnees(chemin) {
  const [etat, setEtat] = useState({ donnees: null, erreur: null, chargement: true });

  const recharger = useCallback(async () => {
    setEtat((e) => ({ ...e, chargement: true }));
    try {
      setEtat({ donnees: await api.get(chemin), erreur: null, chargement: false });
    } catch (erreur) {
      setEtat({ donnees: null, erreur, chargement: false });
    }
  }, [chemin]);

  useEffect(() => {
    recharger();
  }, [recharger]);

  return { ...etat, recharger };
}
