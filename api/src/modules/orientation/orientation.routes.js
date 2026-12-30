import { Router } from 'express';
import { listerInterlocuteurs } from './orientation.service.js';

export const routesOrientation = Router();

routesOrientation.get('/', async (req, res) => {
  res.json({ interlocuteurs: await listerInterlocuteurs(req.utilisateur) });
});
