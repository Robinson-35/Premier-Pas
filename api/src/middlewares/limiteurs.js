import { rateLimit } from 'express-rate-limit';
import { config } from '../config.js';

const reponse = {
  erreur: {
    code: 'trop_de_requetes',
    message: 'Trop de tentatives. Réessayez dans quelques minutes.',
  },
};

// Limites par adresse IP. Elles complètent le blocage par compte (5 échecs en 15 minutes).
const creer = (limit) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: reponse,
    skip: () => config.NODE_ENV === 'test',
  });

export const limiteConnexion = creer(30);
export const limiteAssistant = creer(120);
