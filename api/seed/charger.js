import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as t from '../src/db/schema.js';
import { indexerDocument } from '../src/modules/documents/indexation.js';
import { hacherMotDePasse } from '../src/modules/auth/auth.service.js';
import { motsCles } from '../src/ia/texte.js';
import { afficherTelephone } from '../src/commun/telephone.js';
import * as kit from './donnees.js';

const dossierDocuments = path.join(path.dirname(fileURLToPath(import.meta.url)), 'documents');
const MOT_DE_PASSE_DEMO = process.env.SEED_MOT_DE_PASSE ?? 'PremiersPas-2027!';

const jour = (decalage) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + decalage);
  return d.toISOString().slice(0, 10);
};
const ajouterMois = (dateIso, mois) => {
  const d = new Date(`${dateIso}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + mois);
  return d.toISOString().slice(0, 10);
};
const parCode = (lignes) => Object.fromEntries(lignes.map((l) => [l.code, l]));

async function viderTables(db) {
  await db.execute(sql`TRUNCATE journal_acces, acces_equipements, interlocuteurs, extraits, documents,
    codes_connexion, sessions, utilisateurs, services, directions RESTART IDENTITY CASCADE`);
}

async function chargerOrganisation(db) {
  const dirs = parCode(await db.insert(t.directions).values(kit.directions).returning());
  const servs = parCode(
    await db
      .insert(t.services)
      .values(
        kit.services.map(({ direction, ...s }) => ({ ...s, directionId: dirs[direction].id })),
      )
      .returning(),
  );
  return { dirs, servs };
}

async function chargerComptes(db, servs) {
  const empreinte = await hacherMotDePasse(MOT_DE_PASSE_DEMO);
  const crees = [];
  for (const compte of kit.comptes) {
    const dateArrivee = compte.arrivee === undefined ? null : jour(compte.arrivee);
    const [u] = await db
      .insert(t.utilisateurs)
      .values({
        serviceId: servs[compte.service].id,
        nom: compte.nom,
        prenom: compte.prenom,
        poste: compte.poste,
        role: compte.role,
        typePoste: compte.typePoste,
        telephone: compte.telephone ?? null,
        identifiant: compte.identifiant ?? null,
        motDePasseHache: compte.identifiant ? empreinte : null,
        dateArrivee,
      })
      .returning();
    crees.push({ ...compte, id: u.id, dateArrivee });
  }
  return crees;
}

async function chargerEquipements(db, comptes) {
  for (const c of comptes.filter((c) => c.role === 'arrivant')) {
    const statuts = kit.statutsInitiaux[c.telephone];
    await db.insert(t.accesEquipements).values(
      kit.equipementsParType[c.typePoste].map(([element, serviceResponsable], i) => ({
        utilisateurId: c.id,
        element,
        serviceResponsable,
        statut: statuts[i],
      })),
    );
  }
}

async function chargerDocuments(db, dirs, servs, comptes) {
  const aIndexer = [];
  for (const meta of kit.documents) {
    // Chemin construit à partir de la liste fixe du kit (D01 à D20), jamais d'une saisie.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const contenu = await fs.readFile(path.join(dossierDocuments, `${meta.numero}.md`), 'utf8');
    const [doc] = await db
      .insert(t.documents)
      .values({
        numero: meta.numero,
        titre: meta.titre,
        contenu,
        niveau: meta.niveau,
        cibleDirectionId: ['direction', 'managers_direction_rh'].includes(meta.niveau)
          ? dirs[meta.cible].id
          : null,
        cibleServiceId: meta.niveau === 'service' ? servs[meta.cible].id : null,
        obsolete: meta.obsolete ?? false,
        misAJourLe: meta.date,
      })
      .returning();
    aIndexer.push(doc);
  }
  for (const c of comptes) {
    const service = kit.services.find((s) => s.code === c.service);
    const finEssai = c.dateArrivee ? ajouterMois(c.dateArrivee, c.essai) : null;
    const chef = comptes.find((m) => m.role === 'manager' && m.service === c.service);
    const manager =
      c.role === 'arrivant' && chef
        ? `${chef.prenom} ${chef.nom}, ${chef.poste.toLowerCase()}, joignable au ${afficherTelephone(chef.telephone)}`
        : null;
    const contenu = kit.dossierIndividuel(
      { ...c, serviceNom: service.nom, site: service.site },
      c.dateArrivee,
      finEssai,
      manager,
    );
    const [doc] = await db
      .insert(t.documents)
      .values({
        numero: 'D19',
        titre: `Dossier individuel — ${c.prenom} ${c.nom}`,
        contenu,
        niveau: 'agent',
        cibleUtilisateurId: c.id,
        misAJourLe: c.dateArrivee ?? jour(-400),
      })
      .returning();
    aIndexer.push(doc);
  }
  let total = 0;
  for (const doc of aIndexer) total += await indexerDocument(db, doc);
  return { documents: aIndexer.length, extraits: total };
}

async function chargerInterlocuteurs(db) {
  await db.insert(t.interlocuteurs).values(
    kit.interlocuteurs.map((i, ordre) => ({
      sujet: i.sujet,
      roleInterlocuteur: i.role,
      contact: i.contact,
      telephone: i.telephone,
      motsCles: [...new Set(motsCles(i.motsCles))],
      ordre: i.accueil ? 0 : ordre + 1,
    })),
  );
}

/** Recharge entièrement le jeu de données du kit et indexe les documents. */
export async function chargerDonnees(urlAdmin) {
  const client = new pg.Client({ connectionString: urlAdmin });
  await client.connect();
  try {
    const db = drizzle({ client });
    await viderTables(db);
    const { dirs, servs } = await chargerOrganisation(db);
    const comptes = await chargerComptes(db, servs);
    await chargerEquipements(db, comptes);
    await chargerInterlocuteurs(db);
    return await chargerDocuments(db, dirs, servs, comptes);
  } finally {
    await client.end();
  }
}
