import { describe, it, expect, beforeAll } from 'vitest';
import { connecter, rechargerBase } from './outils.js';

const sessions = {};
beforeAll(async () => {
  await rechargerBase();
  for (const c of ['karim', 'thomas', 'mehdi', 'claire']) sessions[c] = await connecter(c);
});

describe('US-08 Mes accès et équipements', () => {
  it('liste les 7 éléments d’un agent de terrain avec leur statut et le service responsable', async () => {
    const res = await sessions.karim.get('/api/acces/moi');
    expect(res.status).toBe(200);
    expect(res.body.elements).toHaveLength(7);
    for (const e of res.body.elements) {
      expect(['a_demander', 'demande', 'pret', 'remis']).toContain(e.statut);
      expect(e.serviceResponsable).toBeTruthy();
    }
    expect(res.body.elements.map((e) => e.element)).toContain('Chaussures de sécurité');
  });

  it('ne permet pas à l’arrivant de modifier un statut', async () => {
    const { body } = await sessions.karim.get('/api/acces/moi');
    const res = await sessions.karim
      .patch(`/api/admin/acces/${body.elements[0].id}`)
      .send({ statut: 'remis' });
    expect(res.status).toBe(403);
  });
});

describe('US-09 Suivi des arrivants par le manager', () => {
  it('Mehdi ne voit que Karim, avec 3 éléments prêts sur 7', async () => {
    const res = await sessions.mehdi.get('/api/equipe/arrivants');
    expect(res.body.arrivants.map((a) => a.prenom)).toEqual(['Karim']);
    expect(res.body.arrivants[0]).toMatchObject({ prets: 3, total: 7 });
  });

  it('Claire voit les retards de Léa, arrivée il y a 3 jours', async () => {
    const res = await sessions.claire.get('/api/equipe/arrivants');
    expect(res.body.arrivants[0]).toMatchObject({ prenom: 'Léa', retards: 2 });
  });

  it('ne montre aucune donnée d’usage de l’application', async () => {
    const liste = await sessions.mehdi.get('/api/equipe/arrivants');
    const detail = await sessions.mehdi.get(`/api/equipe/arrivants/${liste.body.arrivants[0].id}`);
    expect(JSON.stringify([liste.body, detail.body])).not.toMatch(
      /question|connexion|session|telephone/i,
    );
  });

  it('refuse le suivi d’un arrivant d’un autre service', async () => {
    const thomas = await sessions.thomas.get('/api/moi');
    const res = await sessions.mehdi.get(`/api/equipe/arrivants/${thomas.body.utilisateur.id}`);
    expect(res.status).toBe(404);
  });
});
