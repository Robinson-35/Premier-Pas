import pg from 'pg';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { config } from '../config.js';

const dossierMigrations = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations');

/**
 * Prépare la base avec le compte administrateur : crée le rôle applicatif s'il n'existe pas,
 * puis applique les migrations versionnées. Appelée au démarrage de l'API et avant les tests.
 */
export async function preparerBase(urlAdmin = config.DATABASE_URL_ADMIN) {
  const client = new pg.Client({ connectionString: urlAdmin });
  await client.connect();
  try {
    const existe = await client.query("SELECT 1 FROM pg_roles WHERE rolname = 'premierpas_app'");
    if (existe.rowCount === 0) {
      // Le mot de passe ne peut pas être passé en paramètre dans CREATE ROLE :
      // il est échappé par la fonction de PostgreSQL prévue à cet effet.
      const { rows } = await client.query('SELECT quote_literal($1) AS mdp', [
        config.APP_DB_PASSWORD,
      ]);
      await client.query(
        `CREATE ROLE premierpas_app LOGIN NOSUPERUSER NOBYPASSRLS PASSWORD ${rows[0].mdp}`,
      );
    }
    await migrate(drizzle({ client }), { migrationsFolder: dossierMigrations });
  } finally {
    await client.end();
  }
}
