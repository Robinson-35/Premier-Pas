import request from 'supertest';
import { creerApp } from '../src/app.js';
import { sms } from '../src/commun/sms.js';
import { chargerDonnees } from '../seed/charger.js';

export const app = creerApp();
export const MOT_DE_PASSE = process.env.SEED_MOT_DE_PASSE ?? 'PremiersPas-2027!';

export const ARRIVANTS = {
  karim: '+33639980001',
  thomas: '+33639980002',
  ines: '+33639980003',
  lea: '+33639980004',
};
export const AGENTS = {
  mehdi: 'mehdi.benali',
  julien: 'julien.roche',
  sophie: 'sophie.lambert',
  claire: 'claire.dufour',
  nadia: 'nadia.kone',
};

// Les SMS simulés sont capturés ici au lieu d'être écrits dans le journal.
export const smsEnvoyes = [];
sms.envoyeur = async (telephone, message) => {
  smsEnvoyes.push({ telephone, message });
};
export const dernierCode = () => smsEnvoyes.at(-1)?.message.match(/\b(\d{6})\b/)?.[1];

/** Session HTTP qui garde son cookie et ajoute le jeton anti-CSRF à chaque requête qui modifie. */
function session(agent, jetonCsrf) {
  const avecJeton = (methode) => (url) => agent[methode](url).set('X-CSRF-Token', jetonCsrf);
  return {
    agent,
    jetonCsrf,
    get: (url) => agent.get(url),
    post: avecJeton('post'),
    put: avecJeton('put'),
    patch: avecJeton('patch'),
  };
}

export async function connecterAgent(nom) {
  const agent = request.agent(app);
  const res = await agent
    .post('/api/auth/connexion')
    .send({ identifiant: AGENTS[nom], motDePasse: MOT_DE_PASSE });
  if (res.status !== 200) throw new Error(`Connexion impossible pour ${nom} : ${res.status}`);
  return session(agent, res.body.jetonCsrf);
}

export async function connecterArrivant(nom) {
  const agent = request.agent(app);
  const telephone = ARRIVANTS[nom];
  await agent.post('/api/auth/code/demande').send({ telephone });
  const res = await agent
    .post('/api/auth/code/verification')
    .send({ telephone, code: dernierCode() });
  if (res.status !== 200) throw new Error(`Connexion impossible pour ${nom} : ${res.status}`);
  return session(agent, res.body.jetonCsrf);
}

export const connecter = (nom) => (nom in ARRIVANTS ? connecterArrivant(nom) : connecterAgent(nom));

/** À appeler avant un fichier de tests qui modifie les données. */
export const rechargerBase = () => chargerDonnees(process.env.DATABASE_URL_ADMIN);
