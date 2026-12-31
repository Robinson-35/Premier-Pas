import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app, connecter } from './outils.js';

describe('Sécurité de l’API', () => {
  it('résiste à une injection SQL dans l’identifiant', async () => {
    const res = await request(app)
      .post('/api/auth/connexion')
      .send({ identifiant: "' OR '1'='1' --", motDePasse: "' OR '1'='1" });
    expect(res.status).toBe(401);
  });

  it('résiste à une injection SQL dans un paramètre d’URL', async () => {
    const s = await connecter('karim');
    const res = await s.get('/api/documents/1%20OR%201=1');
    expect(res.status).toBe(400);
  });

  it('refuse un téléphone mal formé', async () => {
    const res = await request(app)
      .post('/api/auth/code/demande')
      .send({ telephone: "06'; DROP TABLE--" });
    expect(res.status).toBe(400);
  });

  it('envoie les en-têtes de sécurité', async () => {
    const res = await request(app).get('/api/sante');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toBeDefined();
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('répond en JSON, sans détail technique, à une requête illisible', async () => {
    const res = await request(app)
      .post('/api/auth/connexion')
      .set('Content-Type', 'application/json')
      .send('{"identifiant":');
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).not.toMatch(/stack|SyntaxError|at /);
  });

  it('refuse une route inconnue sans session, sans révéler qu’elle n’existe pas (R1)', async () => {
    const res = await request(app).get('/api/inconnue');
    expect(res.status).toBe(401);
  });

  it('répond 404 en JSON sur une route inconnue, une fois connecté', async () => {
    const s = await connecter('karim');
    const res = await s.get('/api/inconnue');
    expect(res.status).toBe(404);
    expect(res.body.erreur.code).toBe('introuvable');
  });
});
