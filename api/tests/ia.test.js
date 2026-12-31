import { describe, it, expect, vi, afterEach } from 'vitest';
import { fournisseurOpenAI } from '../src/ia/openai.js';

// Fournisseur compatible OpenAI (Mistral…), testé avec un faux service : aucun appel réseau.
const vecteur = () => new Array(1024).fill(0.01);
const reponseJson = (corps, status = 200) =>
  new Response(JSON.stringify(corps), { status, headers: { 'Content-Type': 'application/json' } });

afterEach(() => vi.unstubAllGlobals());

describe('Fournisseur d’IA compatible OpenAI', () => {
  it('calcule les vecteurs de plusieurs extraits en un seul appel', async () => {
    const appels = [];
    vi.stubGlobal('fetch', async (url, options) => {
      appels.push({ url, corps: JSON.parse(options.body) });
      return reponseJson({ data: [{ embedding: vecteur() }, { embedding: vecteur() }] });
    });
    const resultat = await fournisseurOpenAI.vecteurs(['premier extrait', 'second extrait']);
    expect(resultat).toHaveLength(2);
    expect(appels).toHaveLength(1);
    expect(appels[0].url).toMatch(/\/embeddings$/);
    expect(appels[0].corps.input).toEqual(['premier extrait', 'second extrait']);
  });

  it('réessaie quand le service est saturé (429)', async () => {
    let n = 0;
    vi.stubGlobal('fetch', async () => {
      n += 1;
      return n === 1 ? reponseJson({}, 429) : reponseJson({ data: [{ embedding: vecteur() }] });
    });
    expect(await fournisseurOpenAI.vecteur('question')).toHaveLength(1024);
    expect(n).toBe(2);
  });

  it('refuse un modèle de vecteurs qui ne produit pas 1 024 dimensions', async () => {
    vi.stubGlobal('fetch', async () => reponseJson({ data: [{ embedding: [0.1, 0.2] }] }));
    await expect(fournisseurOpenAI.vecteur('question')).rejects.toThrow(/1024 dimensions/);
  });

  it('transmet les consignes puis les extraits et la question au modèle', async () => {
    let corps;
    vi.stubGlobal('fetch', async (_url, options) => {
      corps = JSON.parse(options.body);
      return reponseJson({ choices: [{ message: { content: 'Le service sûreté. [D06]' } }] });
    });
    const reponse = await fournisseurOpenAI.repondre({
      question: 'Mon badge ne marche pas',
      extraits: [{ numero: 'D06', titre: 'Contacts utiles', texte: 'Badge : service sûreté.' }],
    });
    expect(reponse).toBe('Le service sûreté. [D06]');
    expect(corps.messages[0].role).toBe('system');
    expect(corps.messages[1].content).toContain('<extrait document="D06"');
  });

  it('signale une indisponibilité sans détail technique', async () => {
    vi.stubGlobal('fetch', async () => reponseJson({ error: 'clé invalide' }, 401));
    await expect(fournisseurOpenAI.repondre({ question: 'q', extraits: [] })).rejects.toMatchObject({
      statut: 502,
      code: 'ia_indisponible',
    });
  });
});
