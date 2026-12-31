export const STATUTS = {
  a_demander: 'À demander',
  demande: 'Demandé',
  pret: 'Prêt',
  remis: 'Remis',
};

export const NIVEAUX = {
  tous: 'Tous les agents',
  direction: 'Une direction',
  service: 'Un service',
  managers: 'Tous les managers',
  managers_rh: 'Managers et RH',
  managers_direction_rh: "Managers d'une direction et RH",
  rh: 'RH uniquement',
  agent: "Un agent (et la RH)",
};

// Niveau de diffusion → champ de cible attendu (même règle que l'API).
export const CIBLE_PAR_NIVEAU = {
  direction: 'cibleDirectionId',
  managers_direction_rh: 'cibleDirectionId',
  service: 'cibleServiceId',
  agent: 'cibleUtilisateurId',
};

export const ROLES = { arrivant: 'Nouvel arrivant', manager: 'Manager', rh: 'Administratrice RH' };

export function dateLisible(iso) {
  if (!iso) return '';
  return new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** « dans 3 jours », « aujourd'hui », « il y a 14 jours » */
export function ecartJours(iso) {
  if (!iso) return '';
  const jour = 24 * 3600 * 1000;
  const aujourdhui = new Date();
  aujourdhui.setHours(12, 0, 0, 0);
  const ecart = Math.round((new Date(`${iso}T12:00:00`) - aujourdhui) / jour);
  if (ecart === 0) return "aujourd'hui";
  if (ecart > 0) return `dans ${ecart} jour${ecart > 1 ? 's' : ''}`;
  return `il y a ${-ecart} jour${ecart < -1 ? 's' : ''}`;
}

export const lienTelephone = (numero) => `tel:${numero.replace(/\s/g, '').replace(/^0/, '+33')}`;
