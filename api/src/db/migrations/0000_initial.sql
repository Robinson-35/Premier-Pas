CREATE EXTENSION IF NOT EXISTS vector;
--> statement-breakpoint
CREATE TYPE "role" AS ENUM ('arrivant', 'manager', 'rh');
--> statement-breakpoint
CREATE TYPE "type_poste" AS ENUM ('terrain', 'administratif');
--> statement-breakpoint
CREATE TYPE "statut_acces" AS ENUM ('a_demander', 'demande', 'pret', 'remis');
--> statement-breakpoint
CREATE TYPE "niveau_diffusion" AS ENUM ('tous', 'direction', 'service', 'managers', 'managers_rh', 'managers_direction_rh', 'rh', 'agent');
--> statement-breakpoint
CREATE TABLE "directions" (
  "id" serial PRIMARY KEY,
  "code" text NOT NULL UNIQUE,
  "nom" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "services" (
  "id" serial PRIMARY KEY,
  "direction_id" integer NOT NULL REFERENCES "directions"("id"),
  "code" text NOT NULL UNIQUE,
  "nom" text NOT NULL,
  "site" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "utilisateurs" (
  "id" serial PRIMARY KEY,
  "service_id" integer NOT NULL REFERENCES "services"("id"),
  "nom" text NOT NULL,
  "prenom" text NOT NULL,
  "poste" text NOT NULL,
  "role" "role" NOT NULL,
  "type_poste" "type_poste" NOT NULL,
  "telephone" text UNIQUE,
  "identifiant" text UNIQUE,
  "mot_de_passe_hache" text,
  "date_arrivee" date
);
--> statement-breakpoint
CREATE TABLE "sessions" (
  "id" text PRIMARY KEY,
  "utilisateur_id" integer NOT NULL REFERENCES "utilisateurs"("id") ON DELETE CASCADE,
  "jeton_csrf" text NOT NULL,
  "expire_le" timestamptz NOT NULL,
  "derniere_activite" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "codes_connexion" (
  "id" serial PRIMARY KEY,
  "utilisateur_id" integer NOT NULL REFERENCES "utilisateurs"("id") ON DELETE CASCADE,
  "code_hache" text NOT NULL,
  "expire_le" timestamptz NOT NULL,
  "essais" integer NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE "documents" (
  "id" serial PRIMARY KEY,
  "numero" text NOT NULL,
  "titre" text NOT NULL,
  "contenu" text NOT NULL,
  "niveau_diffusion" "niveau_diffusion" NOT NULL,
  "cible_direction_id" integer REFERENCES "directions"("id"),
  "cible_service_id" integer REFERENCES "services"("id"),
  "cible_utilisateur_id" integer REFERENCES "utilisateurs"("id") ON DELETE CASCADE,
  "obsolete" boolean NOT NULL DEFAULT false,
  "mis_a_jour_le" date NOT NULL,
  -- La cible doit correspondre au niveau : une direction, un service ou un agent, jamais autre chose.
  CONSTRAINT "documents_cible_coherente" CHECK (
    ("niveau_diffusion" IN ('direction', 'managers_direction_rh')) = ("cible_direction_id" IS NOT NULL)
    AND ("niveau_diffusion" = 'service') = ("cible_service_id" IS NOT NULL)
    AND ("niveau_diffusion" = 'agent') = ("cible_utilisateur_id" IS NOT NULL)
  )
);
--> statement-breakpoint
CREATE TABLE "extraits" (
  "id" serial PRIMARY KEY,
  "document_id" integer NOT NULL REFERENCES "documents"("id") ON DELETE CASCADE,
  "texte" text NOT NULL,
  "vecteur" vector(1024) NOT NULL
);
--> statement-breakpoint
CREATE INDEX "extraits_document_idx" ON "extraits" ("document_id");
--> statement-breakpoint
CREATE TABLE "interlocuteurs" (
  "id" serial PRIMARY KEY,
  "sujet" text NOT NULL,
  "role_interlocuteur" text NOT NULL,
  "contact" text NOT NULL,
  "telephone" text,
  "mots_cles" text[] NOT NULL,
  "ordre" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "acces_equipements" (
  "id" serial PRIMARY KEY,
  "utilisateur_id" integer NOT NULL REFERENCES "utilisateurs"("id") ON DELETE CASCADE,
  "element" text NOT NULL,
  "service_responsable" text NOT NULL,
  "statut" "statut_acces" NOT NULL DEFAULT 'a_demander'
);
--> statement-breakpoint
CREATE TABLE "journal_acces" (
  "id" serial PRIMARY KEY,
  "date" timestamptz NOT NULL DEFAULT now(),
  "utilisateur_id" integer REFERENCES "utilisateurs"("id") ON DELETE SET NULL,
  "action" text NOT NULL,
  "resultat" text NOT NULL,
  "detail" text
);
