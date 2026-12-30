import { Router } from 'express';
import { z } from 'zod';
import { validerCorps } from '../../middlewares/valider.js';
import { exigerRole } from '../../middlewares/roles.js';
import { limiteAssistant } from '../../middlewares/limiteurs.js';
import { poserQuestion } from './assistant.service.js';

export const routesAssistant = Router();

const schemaQuestion = z.object({
  question: z
    .string()
    .trim()
    .min(1, 'Saisissez une question.')
    .max(1000, 'La question compte 1 000 caractères au plus.'),
});

routesAssistant.post(
  '/questions',
  exigerRole('arrivant', 'manager'),
  limiteAssistant,
  validerCorps(schemaQuestion),
  async (req, res) => {
    res.json(await poserQuestion(req.utilisateur, req.corps.question));
  },
);
