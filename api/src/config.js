import { z } from 'zod';

// Toute la configuration vient des variables d'environnement, validées au démarrage :
// une valeur manquante ou invalide arrête l'API avec un message clair.
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(3000),
  DATABASE_URL: z.url(),
  DATABASE_URL_ADMIN: z.url(),
  APP_DB_PASSWORD: z.string().min(12),
  SECRET_CODES: z.string().min(32),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
  SESSION_HEURES_INACTIVITE: z.coerce.number().positive().default(12),
  IA_FOURNISSEUR: z.enum(['local', 'mistral']).default('local'),
  IA_URL: z.url().default('https://api.mistral.ai/v1'),
  IA_CLE: z.string().default(''),
  IA_MODELE: z.string().default('mistral-small-latest'),
  IA_MODELE_VECTEURS: z.string().default('mistral-embed'),
  IA_ENVOYER_DIMENSIONS: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  IA_SEUIL_DISTANCE: z.coerce.number().min(0).max(2).optional(),
  APP_URL: z.url().default('https://localhost:8443'),
});

function lireConfig(env = process.env) {
  const resultat = schema.safeParse(env);
  if (!resultat.success) {
    const champs = resultat.error.issues.map((i) => i.path.join('.')).join(', ');
    throw new Error(`Configuration invalide : ${champs}. Voir le fichier .env.example.`);
  }
  const config = resultat.data;
  if (config.IA_FOURNISSEUR === 'mistral' && !config.IA_CLE) {
    throw new Error('IA_CLE est obligatoire quand IA_FOURNISSEUR=mistral.');
  }
  // Seuil de pertinence : au-delà de cette distance cosinus, un extrait est jugé hors sujet.
  // Avec un vrai modèle, le seuil reste large : c'est le modèle qui écarte les extraits sans rapport.
  config.IA_SEUIL_DISTANCE ??= config.IA_FOURNISSEUR === 'local' ? 0.85 : 0.6;
  return config;
}

export const config = lireConfig();
export const DIMENSIONS_VECTEUR = 1024;
