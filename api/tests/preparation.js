import pg from 'pg';

/** Crée la base de test si besoin, applique les migrations et charge le jeu de données du kit. */
export default async function preparation() {
  const urlAdmin = new URL(process.env.DATABASE_URL_ADMIN);
  const nomBase = urlAdmin.pathname.slice(1);
  const maintenance = new URL(urlAdmin);
  maintenance.pathname = '/postgres';
  const client = new pg.Client({ connectionString: maintenance.toString() });
  await client.connect();
  const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [
    nomBase,
  ]);
  if (rowCount === 0) await client.query(`CREATE DATABASE "${nomBase}"`);
  await client.end();

  const { preparerBase } = await import('../src/db/preparation.js');
  const { chargerDonnees } = await import('../seed/charger.js');
  await preparerBase();
  await chargerDonnees(process.env.DATABASE_URL_ADMIN);
}
