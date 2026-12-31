import { config } from '../config.js';
import { fournisseurLocal } from './local.js';
import { fournisseurMistral } from './mistral.js';

/** Fournisseur choisi par IA_FOURNISSEUR. Les tests peuvent remplacer `ia.fournisseur`. */
export const ia = {
  fournisseur: config.IA_FOURNISSEUR === 'mistral' ? fournisseurMistral : fournisseurLocal,
  vecteur(texte) {
    return this.fournisseur.vecteur(texte);
  },
  /** Plusieurs textes en un seul appel : indispensable pour indexer sans saturer le fournisseur. */
  vecteurs(textes) {
    return this.fournisseur.vecteurs(textes);
  },
  repondre(entree) {
    return this.fournisseur.repondre(entree);
  },
};
