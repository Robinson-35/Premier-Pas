import crypto from 'node:crypto';
import argon2 from 'argon2';
import { and, eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { codesConnexion, utilisateurs } from '../../db/schema.js';
import { config } from '../../config.js';
import { ErreurHttp } from '../../commun/erreurs.js';
import { sms } from '../../commun/sms.js';
import { journaliser } from '../../commun/journal.js';

const DUREE_CODE_MS = 10 * 60 * 1000;
export const ESSAIS_MAX = 5;
const FENETRE_ECHECS_MS = 15 * 60 * 1000;

const hacherCode = (code) =>
  crypto.createHmac('sha256', config.SECRET_CODES).update(code).digest('hex');

const egalEnTempsConstant = (a, b) =>
  a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Génère un nouveau code pour un arrivant et l'envoie par SMS (US-01, US-10). */
export async function envoyerCode(utilisateur) {
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  await db.delete(codesConnexion).where(eq(codesConnexion.utilisateurId, utilisateur.id));
  await db.insert(codesConnexion).values({
    utilisateurId: utilisateur.id,
    codeHache: hacherCode(code),
    expireLe: new Date(Date.now() + DUREE_CODE_MS),
  });
  await sms.envoyer(
    utilisateur.telephone,
    `Premiers Pas : votre code est ${code}. Valable 10 minutes. ${config.APP_URL}`,
  );
}

/**
 * US-01, critère 2 : la réponse est la même que le numéro soit connu ou non,
 * pour ne pas révéler quels numéros existent.
 */
export async function demanderCode(telephone) {
  const [arrivant] = await db
    .select()
    .from(utilisateurs)
    .where(and(eq(utilisateurs.telephone, telephone), eq(utilisateurs.role, 'arrivant')));
  if (arrivant) await envoyerCode(arrivant);
  await journaliser(arrivant?.id ?? null, 'code_demande', arrivant ? 'envoye' : 'numero_inconnu');
}

const codeColonnes = {
  codeHache: codesConnexion.codeHache,
  expireLe: codesConnexion.expireLe,
  essais: codesConnexion.essais,
};

const codeRefuse = () => new ErreurHttp(400, 'code_invalide', 'Code incorrect ou expiré.');

/** Vérifie le code ; renvoie l'identifiant de l'arrivant si le code est bon. */
export async function verifierCode(telephone, code) {
  const [ligne] = await db
    .select({ codeId: codesConnexion.id, utilisateurId: utilisateurs.id, ...codeColonnes })
    .from(codesConnexion)
    .innerJoin(utilisateurs, eq(utilisateurs.id, codesConnexion.utilisateurId))
    .where(and(eq(utilisateurs.telephone, telephone), eq(utilisateurs.role, 'arrivant')));
  if (!ligne || ligne.expireLe < new Date()) throw codeRefuse();

  if (egalEnTempsConstant(hacherCode(code), ligne.codeHache)) {
    await db.delete(codesConnexion).where(eq(codesConnexion.id, ligne.codeId));
    await journaliser(ligne.utilisateurId, 'connexion_code', 'succes');
    return ligne.utilisateurId;
  }

  const essais = ligne.essais + 1;
  await journaliser(ligne.utilisateurId, 'connexion_code', 'echec');
  if (essais >= ESSAIS_MAX) {
    await db.delete(codesConnexion).where(eq(codesConnexion.id, ligne.codeId));
    throw new ErreurHttp(
      400,
      'code_bloque',
      'Trop d’essais : ce code est invalidé. Demandez un nouveau code.',
    );
  }
  await db.update(codesConnexion).set({ essais }).where(eq(codesConnexion.id, ligne.codeId));
  throw codeRefuse();
}

// Échecs de connexion par identifiant (US-02, critère 4). Mémoire du processus : suffisant
// pour le MVP, qui tourne sur une seule instance ; la cible passera par Keycloak.
const echecs = new Map();

function estBloque(identifiant, maintenant) {
  const recents = (echecs.get(identifiant) ?? []).filter((t) => maintenant - t < FENETRE_ECHECS_MS);
  echecs.set(identifiant, recents);
  return recents.length >= ESSAIS_MAX;
}

export function reinitialiserEchecs() {
  echecs.clear();
}

// Empreinte factice : le temps de réponse est le même que l'identifiant existe ou non.
const empreinteFactice = argon2.hash('mot-de-passe-factice', { type: argon2.argon2id });

/** Connexion du manager ou de l'administratrice RH (US-02). */
export async function connecterAvecMotDePasse(identifiant, motDePasse) {
  const maintenant = Date.now();
  if (estBloque(identifiant, maintenant)) {
    throw new ErreurHttp(429, 'compte_bloque', 'Trop d’échecs. Réessayez dans 15 minutes.');
  }
  const [agent] = await db
    .select()
    .from(utilisateurs)
    .where(eq(utilisateurs.identifiant, identifiant));
  const empreinte = agent?.motDePasseHache ?? (await empreinteFactice);
  const valide = (await argon2.verify(empreinte, motDePasse)) && agent?.role !== 'arrivant';
  if (!agent || !valide) {
    echecs.get(identifiant).push(maintenant);
    await journaliser(agent?.id ?? null, 'connexion_mot_de_passe', 'echec');
    throw new ErreurHttp(401, 'identifiants_invalides', 'Identifiant ou mot de passe incorrect.');
  }
  echecs.delete(identifiant);
  await journaliser(agent.id, 'connexion_mot_de_passe', 'succes');
  return agent.id;
}

export const hacherMotDePasse = (motDePasse) => argon2.hash(motDePasse, { type: argon2.argon2id });
