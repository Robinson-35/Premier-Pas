import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { sql } from 'drizzle-orm';
import { config } from '../config.js';
import * as schema from './schema.js';

// Connexion de l'application : rôle premierpas_app, soumis à la Row-Level Security.
export const pool = new pg.Pool({ connectionString: config.DATABASE_URL, max: 10 });
export const db = drizzle({ client: pool, schema });

/**
 * Exécute `travail` dans une transaction où la base connaît l'utilisateur courant.
 * C'est la seule façon de lire des documents ou des extraits : sans ce contexte,
 * la Row-Level Security ne renvoie aucune ligne.
 */
export function avecUtilisateur(utilisateurId, travail) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.utilisateur_id', ${String(utilisateurId)}, true)`);
    return travail(tx);
  });
}

export async function fermerConnexions() {
  await pool.end();
}
