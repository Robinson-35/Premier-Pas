import { describe, it, expect, beforeEach, beforeAll } from 'vitest';
import request from 'supertest';
import pg from 'pg';
import {
  app,
  ARRIVANTS,
  AGENTS,
  MOT_DE_PASSE,
  connecter,
  dernierCode,
  rechargerBase,
  smsEnvoyes,
} from './outils.js';
import { reinitialiserEchecs } from '../src/modules/auth/auth.service.js';

const karim = ARRIVANTS.karim;
const requeteAdmin = async (texte, valeurs) => {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL_ADMIN });
  await client.connect();
  try {
    return await client.query(texte, valeurs);
  } finally {
    await client.end();
  }
};

beforeAll(rechargerBase);
beforeEach(() => reinitialiserEchecs());

describe('US-01 Connexion par code reçu par SMS', () => {
  it('envoie un code de 6 chiffres et répond 202', async () => {
    const res = await request(app)
      .post('/api/auth/code/demande')
      .send({ telephone: '06 39 98 00 01' });
    expect(res.status).toBe(202);
    expect(smsEnvoyes.at(-1).telephone).toBe(karim);
    expect(dernierCode()).toMatch(/^\d{6}$/);
  });

  it('donne la même réponse pour un numéro inconnu, sans envoyer de SMS', async () => {
    const avant = smsEnvoyes.length;
    const connu = await request(app).post('/api/auth/code/demande').send({ telephone: karim });
    const inconnu = await request(app)
      .post('/api/auth/code/demande')
      .send({ telephone: '+33639989999' });
    expect(inconnu.status).toBe(connu.status);
    expect(inconnu.body).toEqual(connu.body);
    expect(smsEnvoyes.length).toBe(avant + 1);
  });

  it('stocke le code haché, jamais en clair', async () => {
    await request(app).post('/api/auth/code/demande').send({ telephone: karim });
    const { rows } = await requeteAdmin('SELECT code_hache FROM codes_connexion');
    expect(rows).toHaveLength(1);
    expect(rows[0].code_hache).not.toContain(dernierCode());
    expect(rows[0].code_hache).toMatch(/^[0-9a-f]{64}$/);
  });

  it('ouvre une session avec le bon code, utilisable une seule fois', async () => {
    await request(app).post('/api/auth/code/demande').send({ telephone: karim });
    const code = dernierCode();
    const agent = request.agent(app);
    const ok = await agent.post('/api/auth/code/verification').send({ telephone: karim, code });
    expect(ok.status).toBe(200);
    expect((await agent.get('/api/moi')).body.utilisateur.prenom).toBe('Karim');
    const rejoue = await request(app)
      .post('/api/auth/code/verification')
      .send({ telephone: karim, code });
    expect(rejoue.status).toBe(400);
  });

  it('refuse un code expiré', async () => {
    await request(app).post('/api/auth/code/demande').send({ telephone: karim });
    await requeteAdmin("UPDATE codes_connexion SET expire_le = now() - interval '1 minute'");
    const res = await request(app)
      .post('/api/auth/code/verification')
      .send({ telephone: karim, code: dernierCode() });
    expect(res.status).toBe(400);
  });

  it('invalide le code après 5 essais erronés', async () => {
    await request(app).post('/api/auth/code/demande').send({ telephone: karim });
    const bon = dernierCode();
    const faux = bon === '000000' ? '111111' : '000000';
    const reponses = [];
    for (let i = 0; i < 5; i += 1) {
      reponses.push(
        await request(app)
          .post('/api/auth/code/verification')
          .send({ telephone: karim, code: faux }),
      );
    }
    expect(reponses.at(-1).body.erreur.code).toBe('code_bloque');
    const apres = await request(app)
      .post('/api/auth/code/verification')
      .send({ telephone: karim, code: bon });
    expect(apres.status).toBe(400);
  });
});

describe('US-02 Connexion par identifiant et mot de passe', () => {
  it('ouvre une session avec un cookie httpOnly et SameSite=Strict', async () => {
    const res = await request(app)
      .post('/api/auth/connexion')
      .send({ identifiant: AGENTS.mehdi, motDePasse: MOT_DE_PASSE });
    expect(res.status).toBe(200);
    const cookie = res.headers['set-cookie'].join(';');
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
    expect(JSON.stringify(res.body)).not.toMatch(/mot_de_passe|argon2/i);
  });

  it('renvoie le même message que l’identifiant ou le mot de passe soit faux', async () => {
    const mauvaisMdp = await request(app)
      .post('/api/auth/connexion')
      .send({ identifiant: AGENTS.mehdi, motDePasse: 'mauvais' });
    const inconnu = await request(app)
      .post('/api/auth/connexion')
      .send({ identifiant: 'personne', motDePasse: 'mauvais' });
    expect(mauvaisMdp.status).toBe(401);
    expect(inconnu.body).toEqual(mauvaisMdp.body);
  });

  it('bloque le compte après 5 échecs, même avec le bon mot de passe', async () => {
    for (let i = 0; i < 5; i += 1) {
      await request(app)
        .post('/api/auth/connexion')
        .send({ identifiant: AGENTS.sophie, motDePasse: 'x' });
    }
    const res = await request(app)
      .post('/api/auth/connexion')
      .send({ identifiant: AGENTS.sophie, motDePasse: MOT_DE_PASSE });
    expect(res.status).toBe(429);
  });

  it('stocke les mots de passe hachés avec Argon2id', async () => {
    const { rows } = await requeteAdmin(
      "SELECT mot_de_passe_hache FROM utilisateurs WHERE identifiant = 'nadia.kone'",
    );
    expect(rows[0].mot_de_passe_hache).toMatch(/^\$argon2id\$/);
  });
});

describe('US-03 Accès limité au rôle et déconnexion', () => {
  it('renvoie 401 sans session', async () => {
    expect((await request(app).get('/api/documents')).status).toBe(401);
  });

  it.each([
    ['karim', 'get', '/api/admin/arrivees'],
    ['karim', 'get', '/api/equipe/arrivants'],
    ['mehdi', 'get', '/api/admin/documents'],
    ['mehdi', 'get', '/api/acces/moi'],
    ['nadia', 'post', '/api/assistant/questions'],
  ])('%s reçoit 403 sur %s %s', async (compte, methode, url) => {
    const s = await connecter(compte);
    const res = await s[methode](url).send({ question: 'test' });
    expect(res.status).toBe(403);
  });

  it('refuse une requête qui modifie sans jeton anti-CSRF', async () => {
    const s = await connecter('karim');
    const res = await s.agent.post('/api/assistant/questions').send({ question: 'Mon badge ?' });
    expect(res.status).toBe(403);
    expect(res.body.erreur.code).toBe('csrf_invalide');
  });

  it('invalide la session côté serveur à la déconnexion', async () => {
    const s = await connecter('mehdi');
    expect((await s.post('/api/auth/deconnexion')).status).toBe(204);
    expect((await s.get('/api/moi')).status).toBe(401);
  });

  it('expire une session après 12 heures d’inactivité', async () => {
    const s = await connecter('julien');
    await requeteAdmin("UPDATE sessions SET derniere_activite = now() - interval '13 hours'");
    expect((await s.get('/api/moi')).status).toBe(401);
  });
});
