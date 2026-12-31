import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { connecter, dernierCode, rechargerBase, smsEnvoyes } from './outils.js';

const sessions = {};
const nouvelle = {
  prenom: 'Yasmine',
  nom: 'Diallo',
  poste: 'Agente de propreté',
  serviceCode: 'PROP',
  typePoste: 'terrain',
  dateArrivee: '2027-02-01',
  telephone: '06 39 98 00 20',
};

async function journal(action) {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL_ADMIN });
  await client.connect();
  const { rows } = await client.query('SELECT * FROM journal_acces WHERE action = $1 ORDER BY id', [
    action,
  ]);
  await client.end();
  return rows;
}

beforeAll(async () => {
  await rechargerBase();
  for (const c of ['nadia', 'karim', 'mehdi']) sessions[c] = await connecter(c);
});

describe('US-10 Enregistrer une arrivée', () => {
  let arrivee;

  it('crée le compte et pré-remplit 7 accès au statut « à demander » pour un poste de terrain', async () => {
    const res = await sessions.nadia.post('/api/admin/arrivees').send(nouvelle);
    expect(res.status).toBe(201);
    arrivee = res.body.arrivee;
    const fiche = await sessions.nadia.get(`/api/admin/arrivees/${arrivee.id}`);
    expect(fiche.body.elements).toHaveLength(7);
    expect(fiche.body.elements.every((e) => e.statut === 'a_demander')).toBe(true);
  });

  it('refuse un numéro déjà utilisé', async () => {
    const res = await sessions.nadia.post('/api/admin/arrivees').send(nouvelle);
    expect(res.status).toBe(409);
  });

  it('valide chaque champ', async () => {
    const res = await sessions.nadia
      .post('/api/admin/arrivees')
      .send({ ...nouvelle, telephone: '12345', dateArrivee: '01/02/2027', prenom: '' });
    expect(res.status).toBe(400);
    const champs = res.body.erreur.champs.map((c) => c.champ);
    expect(champs).toEqual(expect.arrayContaining(['telephone', 'dateArrivee', 'prenom']));
  });

  it('envoie le lien d’accès sans jamais renvoyer le code à l’écran', async () => {
    const res = await sessions.nadia.post(`/api/admin/arrivees/${arrivee.id}/lien`);
    expect(res.status).toBe(200);
    expect(smsEnvoyes.at(-1).telephone).toBe('+33639980020');
    expect(JSON.stringify(res.body)).not.toContain(dernierCode());
  });

  it('filtre la liste des arrivées par service', async () => {
    const res = await sessions.nadia.get('/api/admin/arrivees?service=PROP');
    expect(res.body.arrivees.map((a) => a.prenom).sort()).toEqual(['Karim', 'Yasmine']);
  });

  it('la nouvelle arrivée apparaît chez son manager', async () => {
    const res = await sessions.mehdi.get('/api/equipe/arrivants');
    expect(res.body.arrivants.map((a) => a.prenom)).toContain('Yasmine');
  });
});

describe('US-12 Mettre à jour un statut', () => {
  it('le nouveau statut est visible par l’arrivant et son manager, et inscrit au journal', async () => {
    const { body } = await sessions.karim.get('/api/acces/moi');
    const chaussures = body.elements.find((e) => e.element === 'Chaussures de sécurité');
    const res = await sessions.nadia
      .patch(`/api/admin/acces/${chaussures.id}`)
      .send({ statut: 'pret' });
    expect(res.status).toBe(200);

    const vuParKarim = await sessions.karim.get('/api/acces/moi');
    expect(vuParKarim.body.elements.find((e) => e.id === chaussures.id).statut).toBe('pret');
    const vuParMehdi = await sessions.mehdi.get('/api/equipe/arrivants');
    expect(vuParMehdi.body.arrivants.find((a) => a.prenom === 'Karim').prets).toBe(4);

    const lignes = await journal('statut_modifie');
    expect(lignes.at(-1).detail).toContain('demande → pret');
  });

  it('refuse un statut inconnu', async () => {
    const res = await sessions.nadia.patch('/api/admin/acces/1').send({ statut: 'perdu' });
    expect(res.status).toBe(400);
  });

  it('refuse la modification au manager', async () => {
    const res = await sessions.mehdi.patch('/api/admin/acces/1').send({ statut: 'remis' });
    expect(res.status).toBe(403);
  });

  it('ajoute un élément propre à un arrivant', async () => {
    const karim = await sessions.karim.get('/api/moi');
    const res = await sessions.nadia
      .post(`/api/admin/arrivees/${karim.body.utilisateur.id}/acces`)
      .send({
        element: 'Habilitation à la conduite de balayeuse',
        serviceResponsable: 'Service formation',
      });
    expect(res.status).toBe(201);
  });
});

describe('US-11 Publier un document et choisir sa diffusion', () => {
  const nouveauDocument = {
    numero: 'D21',
    titre: 'Stationnement au dépôt',
    contenu:
      '# Stationnement au dépôt\n\n## Véhicules personnels\nLe stationnement des véhicules personnels est autorisé sur le parking extérieur du dépôt, places 1 à 40.',
    niveau: 'tous',
  };
  const question = 'Où garer mon véhicule personnel au dépôt ?';
  let documentId;

  it('refuse une cible incohérente avec le niveau', async () => {
    const res = await sessions.nadia
      .post('/api/admin/documents')
      .send({ ...nouveauDocument, niveau: 'service' });
    expect(res.status).toBe(400);
    const autre = await sessions.nadia
      .post('/api/admin/documents')
      .send({ ...nouveauDocument, cibleServiceId: 1 });
    expect(autre.status).toBe(400);
  });

  it('rend un document publié aussitôt interrogeable par l’assistant', async () => {
    const res = await sessions.nadia.post('/api/admin/documents').send(nouveauDocument);
    expect(res.status).toBe(201);
    documentId = res.body.document.id;
    const reponse = await sessions.karim.post('/api/assistant/questions').send({ question });
    expect(reponse.body.sources.map((s) => s.numero)).toContain('D21');
  });

  it('applique immédiatement un changement de diffusion à la consultation et à l’assistant', async () => {
    const res = await sessions.nadia
      .put(`/api/admin/documents/${documentId}`)
      .send({ ...nouveauDocument, niveau: 'rh' });
    expect(res.status).toBe(200);
    expect((await sessions.karim.get(`/api/documents/${documentId}`)).status).toBe(404);
    const liste = await sessions.karim.get('/api/documents');
    expect(liste.body.documents.map((d) => d.numero)).not.toContain('D21');
    const reponse = await sessions.karim.post('/api/assistant/questions').send({ question });
    expect(JSON.stringify(reponse.body)).not.toContain('D21');
  });

  it('signale un document obsolète à ses lecteurs', async () => {
    const liste = await sessions.karim.get('/api/documents');
    expect(liste.body.documents.find((d) => d.numero === 'D05').obsolete).toBe(true);
  });

  it('renvoie le contenu tel quel, en JSON : une balise HTML n’est jamais interprétée par l’API', async () => {
    const piege = '<script>alert(1)</script><img src=x onerror=alert(2)>';
    const res = await sessions.nadia
      .post('/api/admin/documents')
      .send({ ...nouveauDocument, numero: 'D22', contenu: piege });
    const lu = await sessions.karim.get(`/api/documents/${res.body.document.id}`);
    expect(lu.headers['content-type']).toMatch(/application\/json/);
    expect(lu.body.document.contenu).toBe(piege);
  });
});
