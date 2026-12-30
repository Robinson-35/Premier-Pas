import { config } from '../config.js';
import { fournisseurLocal } from './local.js';
import { fournisseurOpenAI } from './openai.js';

/** Fournisseur choisi par IA_FOURNISSEUR. Les tests peuvent remplacer `ia.fournisseur`. */
export const ia = {
  fournisseur: config.IA_FOURNISSEUR === 'openai' ? fournisseurOpenAI : fournisseurLocal,
  vecteur(texte) {
    return this.fournisseur.vecteur(texte);
  },
  repondre(entree) {
    return this.fournisseur.repondre(entree);
  },
};
