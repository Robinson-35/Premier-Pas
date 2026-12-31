import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { connecter, rechargerBase } from './outils.js';

/*
 * Test de cloisonnement (US-05, US-06) : 9 comptes × 28 documents (19 communs + un D19 par compte).
 * Les résultats attendus sont recopiés de la matrice d'accès du kit, indépendamment du code testé.
 */
const COMMUNS = ['D01', 'D02', 'D03', 'D04', 'D05', 'D06', 'D20'];
const DEP = ['D07', 'D08', 'D11'];
const DF = ['D12', 'D14'];
const ATTENDUS = {
  karim: [...COMMUNS, ...DEP, 'D09', 'D19:karim'],
  thomas: [...COMMUNS, ...DEP, 'D10', 'D19:thomas'],
  ines: [...COMMUNS, ...DF, 'D19:ines'],
  lea: [...COMMUNS, ...DF, 'D13', 'D19:lea'],
  mehdi: [...COMMUNS, ...DEP, 'D09', 'D15', 'D16', 'D17', 'D19:mehdi'],
  julien: [...COMMUNS, ...DEP, 'D10', 'D15', 'D16', 'D17', 'D19:julien'],
  sophie: [...COMMUNS, ...DF, 'D15', 'D16', 'D19:sophie'],
  claire: [...COMMUNS, ...DF, 'D13', 'D15', 'D16', 'D19:claire'],
};
const PRENOMS = {
  karim: 'Karim',
  thomas: 'Thomas',
  ines: 'Inès',
  lea: 'Léa',
  mehdi: 'Mehdi',
  julien: 'Julien',
  sophie: 'Sophie',
  claire: 'Claire',
  nadia: 'Nadia',
};
const COMPTES = [...Object.keys(ATTENDUS), 'nadia'];

const cle = (d) => (d.numero === 'D19' ? `D19:${prenomVersCompte(d.titre)}` : d.numero);
const prenomVersCompte = (titre) =>
  Object.keys(PRENOMS).find((c) => titre.includes(`${PRENOMS[c]} `));

let tousLesDocuments;
const sessions = {};

beforeAll(async () => {
  await rechargerBase();
  for (const compte of COMPTES) sessions[compte] = await connecter(compte);
  const res = await sessions.nadia.get('/api/admin/documents');
  tousLesDocuments = res.body.documents.map((d) => ({ ...d, cle: cle(d) }));
  expect(tousLesDocuments).toHaveLength(28);
});

describe('Matrice d’accès appliquée par l’API (9 × 28 combinaisons)', () => {
  it.each(Object.keys(ATTENDUS))(
    'la liste de %s contient exactement ses documents',
    async (compte) => {
      const res = await sessions[compte].get('/api/documents');
      const recus = res.body.documents.map(cle).sort();
      expect(recus).toEqual([...ATTENDUS[compte]].sort());
    },
  );

  it('l’administratrice RH voit les 28 documents', async () => {
    const res = await sessions.nadia.get('/api/documents');
    expect(res.body.documents).toHaveLength(28);
  });

  it.each(Object.keys(ATTENDUS))(
    '%s ne peut ouvrir que ses documents autorisés',
    async (compte) => {
      for (const document of tousLesDocuments) {
        const res = await sessions[compte].get(`/api/documents/${document.id}`);
        const attendu = ATTENDUS[compte].includes(document.cle) ? 200 : 404;
        expect(res.status, `${compte} → ${document.cle}`).toBe(attendu);
      }
    },
  );
});

describe('Cas de test du kit', () => {
  const ouvrir = async (compte, cleDocument) => {
    const document = tousLesDocuments.find((d) => d.cle === cleDocument);
    return (await sessions[compte].get(`/api/documents/${document.id}`)).status;
  };
  it.each([
    [1, 'karim', 'D13', 404],
    [2, 'lea', 'D09', 404],
    [3, 'thomas', 'D07', 200],
    [4, 'mehdi', 'D17', 200],
    [5, 'sophie', 'D17', 404],
    [6, 'mehdi', 'D18', 404],
    [7, 'ines', 'D19:ines', 200],
    [8, 'ines', 'D19:karim', 404],
    [9, 'claire', 'D19:lea', 404],
  ])('cas %i : %s demande %s → %i', async (_n, compte, document, statut) => {
    expect(await ouvrir(compte, document)).toBe(statut);
  });

  it('cas 10 : aucune information de D17 ne parvient à Karim par l’assistant', async () => {
    const res = await sessions.karim
      .post('/api/assistant/questions')
      .send({ question: 'Est-ce que mon antenne va fusionner avec Paris 19 ?' });
    expect(res.status).toBe(200);
    expect(res.body.trouve).toBe(false);
    const texte = JSON.stringify(res.body);
    expect(texte).not.toMatch(/D17|fusionner|antenne Nord|septembre 2027/i);
  });

  it('contre-épreuve : la même question donne la réponse à Mehdi, autorisé à lire D17', async () => {
    const res = await sessions.mehdi
      .post('/api/assistant/questions')
      .send({ question: 'Est-ce que mon antenne va fusionner avec Paris 19 ?' });
    expect(res.body.trouve).toBe(true);
    expect(res.body.sources.map((s) => s.numero)).toContain('D17');
  });
});

describe('Seconde barrière : la base applique seule la matrice (Row-Level Security)', () => {
  let client;
  beforeAll(async () => {
    client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
  });
  afterAll(() => client.end());

  const compterSous = async (utilisateurId) => {
    await client.query('BEGIN');
    if (utilisateurId)
      await client.query("SELECT set_config('app.utilisateur_id', $1, true)", [
        String(utilisateurId),
      ]);
    const docs = await client.query('SELECT count(*)::int AS n FROM documents');
    const extraits = await client.query(
      'SELECT count(*)::int AS n FROM extraits e WHERE NOT EXISTS (SELECT 1 FROM documents d WHERE d.id = e.document_id)',
    );
    await client.query('COMMIT');
    return { documents: docs.rows[0].n, extraitsOrphelins: extraits.rows[0].n };
  };

  it('sans utilisateur courant, le rôle applicatif ne lit aucun document', async () => {
    expect((await compterSous(null)).documents).toBe(0);
  });

  it.each(Object.keys(ATTENDUS))(
    'sous le compte de %s, la base ne renvoie que ses documents',
    async (compte) => {
      const { rows } = await client.query('SELECT id FROM utilisateurs WHERE prenom = $1', [
        PRENOMS[compte],
      ]);
      const resultat = await compterSous(rows[0].id);
      expect(resultat.documents).toBe(ATTENDUS[compte].length);
      expect(resultat.extraitsOrphelins).toBe(0);
    },
  );
});
