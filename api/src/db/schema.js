import {
  pgTable,
  pgEnum,
  serial,
  integer,
  text,
  boolean,
  date,
  timestamp,
  vector,
  index,
} from 'drizzle-orm/pg-core';
import { DIMENSIONS_VECTEUR } from '../config.js';

export const roleEnum = pgEnum('role', ['arrivant', 'manager', 'rh']);
export const typePosteEnum = pgEnum('type_poste', ['terrain', 'administratif']);
export const statutEnum = pgEnum('statut_acces', ['a_demander', 'demande', 'pret', 'remis']);

// Les huit niveaux reprennent la matrice d'accès du kit, ligne à ligne.
export const NIVEAUX = [
  'tous',
  'direction',
  'service',
  'managers',
  'managers_rh',
  'managers_direction_rh',
  'rh',
  'agent',
];
export const niveauEnum = pgEnum('niveau_diffusion', NIVEAUX);

export const directions = pgTable('directions', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  nom: text('nom').notNull(),
});

export const services = pgTable('services', {
  id: serial('id').primaryKey(),
  directionId: integer('direction_id')
    .notNull()
    .references(() => directions.id),
  code: text('code').notNull().unique(),
  nom: text('nom').notNull(),
  site: text('site').notNull(),
});

export const utilisateurs = pgTable('utilisateurs', {
  id: serial('id').primaryKey(),
  serviceId: integer('service_id')
    .notNull()
    .references(() => services.id),
  nom: text('nom').notNull(),
  prenom: text('prenom').notNull(),
  poste: text('poste').notNull(),
  role: roleEnum('role').notNull(),
  typePoste: typePosteEnum('type_poste').notNull(),
  telephone: text('telephone').unique(),
  identifiant: text('identifiant').unique(),
  motDePasseHache: text('mot_de_passe_hache'),
  dateArrivee: date('date_arrivee'),
});

export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(), // empreinte SHA-256 du jeton : le jeton lui-même n'est jamais stocké
  utilisateurId: integer('utilisateur_id')
    .notNull()
    .references(() => utilisateurs.id, { onDelete: 'cascade' }),
  jetonCsrf: text('jeton_csrf').notNull(),
  expireLe: timestamp('expire_le', { withTimezone: true }).notNull(),
  derniereActivite: timestamp('derniere_activite', { withTimezone: true }).notNull().defaultNow(),
});

export const codesConnexion = pgTable('codes_connexion', {
  id: serial('id').primaryKey(),
  utilisateurId: integer('utilisateur_id')
    .notNull()
    .references(() => utilisateurs.id, { onDelete: 'cascade' }),
  codeHache: text('code_hache').notNull(),
  expireLe: timestamp('expire_le', { withTimezone: true }).notNull(),
  essais: integer('essais').notNull().default(0),
});

export const documents = pgTable('documents', {
  id: serial('id').primaryKey(),
  numero: text('numero').notNull(),
  titre: text('titre').notNull(),
  contenu: text('contenu').notNull(),
  niveau: niveauEnum('niveau_diffusion').notNull(),
  cibleDirectionId: integer('cible_direction_id').references(() => directions.id),
  cibleServiceId: integer('cible_service_id').references(() => services.id),
  cibleUtilisateurId: integer('cible_utilisateur_id').references(() => utilisateurs.id, {
    onDelete: 'cascade',
  }),
  obsolete: boolean('obsolete').notNull().default(false),
  misAJourLe: date('mis_a_jour_le').notNull(),
});

export const extraits = pgTable(
  'extraits',
  {
    id: serial('id').primaryKey(),
    documentId: integer('document_id')
      .notNull()
      .references(() => documents.id, { onDelete: 'cascade' }),
    texte: text('texte').notNull(),
    vecteur: vector('vecteur', { dimensions: DIMENSIONS_VECTEUR }).notNull(),
  },
  (t) => [index('extraits_document_idx').on(t.documentId)],
);

export const interlocuteurs = pgTable('interlocuteurs', {
  id: serial('id').primaryKey(),
  sujet: text('sujet').notNull(),
  roleInterlocuteur: text('role_interlocuteur').notNull(),
  contact: text('contact').notNull(),
  telephone: text('telephone'),
  motsCles: text('mots_cles').array().notNull(),
  ordre: integer('ordre').notNull(),
});

export const accesEquipements = pgTable('acces_equipements', {
  id: serial('id').primaryKey(),
  utilisateurId: integer('utilisateur_id')
    .notNull()
    .references(() => utilisateurs.id, { onDelete: 'cascade' }),
  element: text('element').notNull(),
  serviceResponsable: text('service_responsable').notNull(),
  statut: statutEnum('statut').notNull().default('a_demander'),
});

export const journalAcces = pgTable('journal_acces', {
  id: serial('id').primaryKey(),
  date: timestamp('date', { withTimezone: true }).notNull().defaultNow(),
  utilisateurId: integer('utilisateur_id').references(() => utilisateurs.id, {
    onDelete: 'set null',
  }),
  action: text('action').notNull(),
  resultat: text('resultat').notNull(),
  detail: text('detail'),
});
