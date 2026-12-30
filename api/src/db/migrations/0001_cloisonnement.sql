-- Deuxième barrière du cloisonnement : la base applique elle-même la matrice d'accès du kit.
-- L'API se connecte avec le rôle premierpas_app, qui n'est ni superutilisateur ni propriétaire
-- des tables : la Row-Level Security s'applique donc à toutes ses requêtes.
-- L'utilisateur courant est transmis par l'API, transaction par transaction, dans app.utilisateur_id.

CREATE FUNCTION app_utilisateur_id() RETURNS integer
LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('app.utilisateur_id', true), '')::integer
$$;
--> statement-breakpoint
CREATE FUNCTION app_est_rh() RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT EXISTS (SELECT 1 FROM utilisateurs WHERE id = app_utilisateur_id() AND role = 'rh')
$$;
--> statement-breakpoint
CREATE FUNCTION app_document_visible(
  p_niveau niveau_diffusion, p_direction integer, p_service integer, p_agent integer
) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1
    FROM utilisateurs u
    JOIN services s ON s.id = u.service_id
    WHERE u.id = app_utilisateur_id()
      AND (
        u.role = 'rh'
        OR p_niveau = 'tous'
        OR (p_niveau = 'direction' AND s.direction_id = p_direction)
        OR (p_niveau = 'service' AND u.service_id = p_service)
        OR (p_niveau IN ('managers', 'managers_rh') AND u.role = 'manager')
        OR (p_niveau = 'managers_direction_rh' AND u.role = 'manager' AND s.direction_id = p_direction)
        OR (p_niveau = 'agent' AND u.id = p_agent)
      )
  )
$$;
--> statement-breakpoint
ALTER TABLE "documents" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "extraits" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "documents_lecture" ON "documents" FOR SELECT
  USING (app_document_visible("niveau_diffusion", "cible_direction_id", "cible_service_id", "cible_utilisateur_id"));
--> statement-breakpoint
CREATE POLICY "documents_gestion_rh" ON "documents" FOR ALL
  USING (app_est_rh()) WITH CHECK (app_est_rh());
--> statement-breakpoint
CREATE POLICY "extraits_lecture" ON "extraits" FOR SELECT
  USING (EXISTS (SELECT 1 FROM "documents" d WHERE d."id" = "extraits"."document_id"));
--> statement-breakpoint
CREATE POLICY "extraits_gestion_rh" ON "extraits" FOR ALL
  USING (app_est_rh()) WITH CHECK (app_est_rh());
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO premierpas_app;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO premierpas_app;
--> statement-breakpoint
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO premierpas_app;
--> statement-breakpoint
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO premierpas_app;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO premierpas_app;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO premierpas_app;
