import { describe, it, expect } from 'vitest';
import { peutLire } from '../src/modules/acces/regles.js';

// Test unitaire de la première barrière, sans base de données.
const karim = { id: 1, role: 'arrivant', serviceId: 1, directionId: 1 };
const mehdi = { id: 5, role: 'manager', serviceId: 1, directionId: 1 };
const sophie = { id: 7, role: 'manager', serviceId: 3, directionId: 2 };
const nadia = { id: 9, role: 'rh', serviceId: 5, directionId: 3 };
const doc = (niveau, cibles = {}) => ({
  niveau,
  cibleDirectionId: null,
  cibleServiceId: null,
  cibleUtilisateurId: null,
  ...cibles,
});

describe('peutLire, matrice d’accès du kit', () => {
  it.each([
    ['tous', karim, doc('tous'), true],
    ['direction de l’agent', karim, doc('direction', { cibleDirectionId: 1 }), true],
    ['autre direction', karim, doc('direction', { cibleDirectionId: 2 }), false],
    ['service de l’agent', karim, doc('service', { cibleServiceId: 1 }), true],
    ['autre service', karim, doc('service', { cibleServiceId: 4 }), false],
    ['managers, pour un arrivant', karim, doc('managers'), false],
    ['managers, pour un manager', sophie, doc('managers'), true],
    [
      'D17 pour un manager de la DEP',
      mehdi,
      doc('managers_direction_rh', { cibleDirectionId: 1 }),
      true,
    ],
    [
      'D17 pour un manager de la DF',
      sophie,
      doc('managers_direction_rh', { cibleDirectionId: 1 }),
      false,
    ],
    ['RH uniquement, pour un manager', mehdi, doc('rh'), false],
    ['son propre dossier', karim, doc('agent', { cibleUtilisateurId: 1 }), true],
    [
      'le dossier de son agent, pour un manager',
      mehdi,
      doc('agent', { cibleUtilisateurId: 1 }),
      false,
    ],
    ['tout document, pour la RH', nadia, doc('rh'), true],
    ['niveau inconnu', karim, doc('inconnu'), false],
  ])('%s', (_cas, utilisateur, document, attendu) => {
    expect(peutLire(utilisateur, document)).toBe(attendu);
  });
});
