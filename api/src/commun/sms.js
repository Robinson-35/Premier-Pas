import { logger } from './journal.js';
import { config } from '../config.js';

/**
 * Envoi de SMS simulé (MVP) : le message est écrit dans le journal du serveur en développement.
 * La solution cible remplace ce module par un opérateur français, sans toucher au reste du code.
 * Les tests remplacent `envoyeur` pour lire le code reçu.
 */
export const sms = {
  envoyeur: async (telephone, message) => {
    if (config.NODE_ENV === 'production') {
      logger.info('SMS simulé envoyé', { telephone: masquer(telephone) });
    } else {
      logger.info('SMS simulé', { telephone: masquer(telephone), message });
    }
  },
  envoyer(telephone, message) {
    return this.envoyeur(telephone, message);
  },
};

export const masquer = (telephone) => `${telephone.slice(0, 5)}•••${telephone.slice(-2)}`;
