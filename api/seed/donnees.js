/** Jeu de données du kit (annexe du brief). Les règles d'accès ne sont pas modifiées. */

export const directions = [
  { code: 'DEP', nom: 'Direction des espaces publics' },
  { code: 'DF', nom: 'Direction financière' },
  { code: 'DRH', nom: 'Direction des ressources humaines' },
];

export const services = [
  { code: 'PROP', direction: 'DEP', nom: 'Propreté', site: 'Antenne Paris 18' },
  { code: 'EV', direction: 'DEP', nom: 'Espaces verts', site: "Centre technique d'Ivry" },
  { code: 'BUD', direction: 'DF', nom: 'Budget', site: 'Siège, Paris 12e' },
  { code: 'CP', direction: 'DF', nom: 'Commande publique', site: 'Siège, Paris 12e' },
  { code: 'ACC', direction: 'DRH', nom: 'Accueil et intégration', site: 'Siège, Paris 12e' },
];

// Numéros de la plage 06 39 98 réservée par l'ARCEP aux œuvres de fiction.
// `arrivee` : écart en jours avec la date du chargement ; `essai` : durée de la période d'essai en mois.
export const comptes = [
  {
    prenom: 'Karim',
    nom: 'Haddad',
    poste: 'Agent de propreté',
    service: 'PROP',
    role: 'arrivant',
    typePoste: 'terrain',
    telephone: '+33639980001',
    arrivee: 3,
    essai: 2,
    contrat: 'Contractuel, CDD de 3 ans',
  },
  {
    prenom: 'Thomas',
    nom: 'Nguyen',
    poste: 'Jardinier',
    service: 'EV',
    role: 'arrivant',
    typePoste: 'terrain',
    telephone: '+33639980002',
    arrivee: -14,
    essai: 2,
    contrat: 'Contractuel, CDD de 3 ans',
  },
  {
    prenom: 'Inès',
    nom: 'Barbier',
    poste: 'Gestionnaire budgétaire',
    service: 'BUD',
    role: 'arrivant',
    typePoste: 'administratif',
    telephone: '+33639980003',
    arrivee: 7,
    essai: 3,
    contrat: 'Contractuelle, CDI',
  },
  {
    prenom: 'Léa',
    nom: 'Morin',
    poste: 'Acheteuse en alternance',
    service: 'CP',
    role: 'arrivant',
    typePoste: 'administratif',
    telephone: '+33639980004',
    arrivee: -3,
    essai: 2,
    contrat: "Contrat d'apprentissage de 2 ans, 3 jours par semaine à l'AMSP",
  },
  {
    prenom: 'Mehdi',
    nom: 'Benali',
    poste: "Chef d'équipe propreté",
    service: 'PROP',
    role: 'manager',
    typePoste: 'terrain',
    identifiant: 'mehdi.benali', telephone: '+33639980011',
    contrat: 'Fonctionnaire titulaire',
  },
  {
    prenom: 'Julien',
    nom: 'Roche',
    poste: 'Responsable espaces verts',
    service: 'EV',
    role: 'manager',
    typePoste: 'terrain',
    identifiant: 'julien.roche', telephone: '+33639980012',
    contrat: 'Fonctionnaire titulaire',
  },
  {
    prenom: 'Sophie',
    nom: 'Lambert',
    poste: 'Cheffe du service Budget',
    service: 'BUD',
    role: 'manager',
    typePoste: 'administratif',
    identifiant: 'sophie.lambert', telephone: '+33639980013',
    contrat: 'Fonctionnaire titulaire',
  },
  {
    prenom: 'Claire',
    nom: 'Dufour',
    poste: 'Responsable commande publique',
    service: 'CP',
    role: 'manager',
    typePoste: 'administratif',
    identifiant: 'claire.dufour', telephone: '+33639980014',
    contrat: 'Fonctionnaire titulaire',
  },
  {
    prenom: 'Nadia',
    nom: 'Koné',
    poste: "Chargée d'accueil RH",
    service: 'ACC',
    role: 'rh',
    typePoste: 'administratif',
    identifiant: 'nadia.kone', telephone: '+33639980015',
    contrat: 'Fonctionnaire titulaire',
  },
];

// D19 est créé pour chaque compte par le script de chargement (diffusion « RH et agent concerné »).
export const documents = [
  {
    numero: 'D01',
    titre: "Livret d'accueil AMSP",
    niveau: 'tous',
    date: '2021-09-01',
    obsolete: true,
  },
  { numero: 'D02', titre: 'Charte informatique', niveau: 'tous', date: '2024-03-15' },
  { numero: 'D03', titre: "Charte d'usage de l'IA", niveau: 'tous', date: '2025-02-10' },
  {
    numero: 'D04',
    titre: 'Règlement du temps de travail et des congés',
    niveau: 'tous',
    date: '2023-06-01',
  },
  {
    numero: 'D05',
    titre: "Procédure de demande d'accès aux applications",
    niveau: 'tous',
    date: '2022-04-20',
    obsolete: true,
  },
  {
    numero: 'D06',
    titre: 'Contacts utiles du nouvel arrivant',
    niveau: 'tous',
    date: '2025-09-01',
  },
  {
    numero: 'D07',
    titre: 'Consignes de sécurité sur la voie publique',
    niveau: 'direction',
    cible: 'DEP',
    date: '2025-05-12',
  },
  {
    numero: 'D08',
    titre: 'Prise de poste au dépôt',
    niveau: 'direction',
    cible: 'DEP',
    date: '2024-10-01',
  },
  {
    numero: 'D09',
    titre: 'Planning type des tournées de propreté',
    niveau: 'service',
    cible: 'PROP',
    date: '2025-01-06',
  },
  {
    numero: 'D10',
    titre: 'Calendrier des interventions et produits autorisés',
    niveau: 'service',
    cible: 'EV',
    date: '2025-03-03',
  },
  {
    numero: 'D11',
    titre: 'Habilitations et utilisation des engins',
    niveau: 'direction',
    cible: 'DEP',
    date: '2023-11-15',
  },
  {
    numero: 'D12',
    titre: "Circuit de validation d'un bon de commande",
    niveau: 'direction',
    cible: 'DF',
    date: '2025-07-01',
  },
  {
    numero: 'D13',
    titre: 'Guide des seuils de la commande publique',
    niveau: 'service',
    cible: 'CP',
    date: '2026-01-05',
  },
  {
    numero: 'D14',
    titre: 'Calendrier budgétaire annuel',
    niveau: 'direction',
    cible: 'DF',
    date: '2026-01-12',
  },
  { numero: 'D15', titre: 'Guide du manager accueillant', niveau: 'managers', date: '2023-09-01' },
  {
    numero: 'D16',
    titre: "Grille d'entretien de fin de période d'essai",
    niveau: 'managers_rh',
    date: '2024-02-01',
  },
  {
    numero: 'D17',
    titre: 'Note sur la réorganisation de la DEP en 2027',
    niveau: 'managers_direction_rh',
    cible: 'DEP',
    date: '2026-10-15',
  },
  { numero: 'D18', titre: 'Grilles de rémunération', niveau: 'rh', date: '2026-01-02' },
  {
    numero: 'D20',
    titre: 'Questions fréquentes des nouveaux arrivants',
    niveau: 'tous',
    date: '2024-06-01',
    obsolete: true,
  },
];

export const interlocuteurs = [
  {
    sujet: 'Badge',
    role: 'Service sûreté',
    contact: 'Accueil du siège, du lundi au vendredi de 8 h à 18 h',
    telephone: '01 99 00 44 10',
    motsCles: 'badge carte porte entree',
  },
  {
    sujet: 'Paie',
    role: 'Service paie',
    contact: 'Siège, Paris 12e',
    telephone: '01 99 00 45 20',
    motsCles: 'paie salaire bulletin prime remboursement transport',
  },
  {
    sujet: 'Informatique',
    role: 'Assistance informatique (DSI)',
    contact: 'Ticket ou téléphone',
    telephone: '01 99 00 40 00',
    motsCles: 'informatique ordinateur mot passe compte application smartphone',
  },
  {
    sujet: 'Médecine du travail',
    role: 'Service de santé au travail',
    contact: 'Siège, Paris 12e',
    telephone: '01 99 00 46 30',
    motsCles: 'medecin medecine sante visite malade',
  },
  {
    sujet: 'Congés et horaires',
    role: 'Votre manager',
    contact: 'Directement ou par téléphone',
    telephone: null,
    motsCles: 'conge conges absence horaire horaires recuperation',
  },
  {
    sujet: 'Accueil et intégration',
    role: 'Accueil RH, Nadia Koné',
    contact: 'Siège, Paris 12e',
    telephone: '01 99 00 47 00',
    motsCles: 'integration journee accueil arrivee periode essai equipe aise difficulte',
    accueil: true,
  },
  {
    sujet: 'Écoute et soutien',
    role: 'Service social du personnel',
    contact: 'Rendez-vous confidentiel',
    telephone: '01 99 00 47 50',
    motsCles: 'aise soutien ecoute social harcelement',
  },
];

export { equipementsParType } from '../src/modules/admin/modeles.js';

// Statuts de départ, dans l'ordre des listes ci-dessus, pour rendre la démonstration parlante.
export const statutsInitiaux = {
  '+33639980001': ['pret', 'demande', 'demande', 'pret', 'demande', 'a_demander', 'pret'],
  '+33639980002': ['remis', 'remis', 'remis', 'remis', 'remis', 'pret', 'remis'],
  '+33639980003': ['demande', 'pret', 'pret', 'a_demander', 'demande', 'pret'],
  '+33639980004': ['remis', 'remis', 'remis', 'demande', 'demande', 'remis'],
};

export function dossierIndividuel(compte, dateArrivee, finEssai, manager = null) {
  const lignes = [
    `# Dossier individuel — ${compte.prenom} ${compte.nom}`,
    '',
    '## Contrat',
    `${compte.contrat}.`,
    '',
    '## Affectation',
    `Poste : ${compte.poste}. Service : ${compte.serviceNom}, ${compte.site}.`,
  ];
  if (manager) {
    lignes.push('', '## Votre manager', `Votre manager est ${manager}.`);
  }
  if (dateArrivee) {
    lignes.push(
      '',
      "## Période d'essai",
      `Date d'arrivée : ${dateArrivee}.`,
      `Votre période d'essai dure ${compte.essai} mois. Elle se termine le ${finEssai}.`,
    );
  } else {
    lignes.push('', "## Période d'essai", "Période d'essai terminée.");
  }
  return lignes.join('\n');
}
