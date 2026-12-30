import fs from 'node:fs';
import { defineConfig } from 'vitest/config';

// Les tests utilisent une base dédiée (premierpas_test), rechargée avec le jeu de données du kit,
// et le fournisseur d'IA local : ils ne dépendent d'aucun service externe.
if (fs.existsSync('../.env')) process.loadEnvFile('../.env');

const versBaseDeTest = (url) => {
  const u = new URL(url);
  u.pathname = '/premierpas_test';
  return u.toString();
};

const env = {
  NODE_ENV: 'test',
  IA_FOURNISSEUR: 'local',
  COOKIE_SECURE: 'false',
  DATABASE_URL: versBaseDeTest(process.env.DATABASE_URL),
  DATABASE_URL_ADMIN: versBaseDeTest(process.env.DATABASE_URL_ADMIN),
};
Object.assign(process.env, env);

export default defineConfig({
  test: {
    env,
    globalSetup: './tests/preparation.js',
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 120_000,
  },
});
