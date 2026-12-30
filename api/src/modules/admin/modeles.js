/** Accès et équipements pré-remplis à la création d'une arrivée, selon le type de poste (US-10). */
export const equipementsParType = {
  terrain: [
    ["Badge d'accès au dépôt", 'Service sûreté'],
    ['Smartphone professionnel', 'Assistance informatique (DSI)'],
    ['Compte de messagerie mobile', 'Assistance informatique (DSI)'],
    ['Équipements de protection individuelle', 'Magasin du dépôt'],
    ['Chaussures de sécurité', 'Magasin du dépôt'],
    ["Accès à l'application de planning", 'Assistance informatique (DSI)'],
    ['Vestiaire', 'Chef de dépôt'],
  ],
  administratif: [
    ["Badge d'accès au siège", 'Service sûreté'],
    ['Ordinateur portable', 'Assistance informatique (DSI)'],
    ['Compte et messagerie', 'Assistance informatique (DSI)'],
    ["Accès à l'application de gestion des temps", 'Assistance informatique (DSI)'],
    ["Accès à l'application financière", 'Assistance informatique (DSI)'],
    ['Poste de travail attribué', 'Services généraux'],
  ],
};
