import { randomBytes } from 'node:crypto';

// Une session s'ouvre à la connexion. Elle se termine d'elle-même :
const DUREE_MAX = 8 * 60 * 60 * 1000;      // 8 heures après la connexion, quoi qu'il arrive
const INACTIVITE_MAX = 30 * 60 * 1000;     // ou après 30 minutes sans aucune requête

// jeton → { matricule, creeLe, dernierAcces }
const sessions = new Map();

/** Ouvre une session pour ce membre ; rend le jeton qui la désigne. */
export function ouvrirSession(matricule) {
  const jeton = randomBytes(32).toString('hex');   // 64 caractères tirés au hasard
  const maintenant = Date.now();
  sessions.set(jeton, { matricule, creeLe: maintenant, dernierAcces: maintenant });
  return jeton;
}

/** Rend la session désignée par le jeton, ou null si elle n'existe pas ou a expiré. */
export function trouverSession(jeton) {
  const session = sessions.get(jeton);
  if (!session) return null;

  const maintenant = Date.now();
  const tropVieille = maintenant - session.creeLe > DUREE_MAX;
  const inactive = maintenant - session.dernierAcces > INACTIVITE_MAX;
  if (tropVieille || inactive) {
    sessions.delete(jeton);
    return null;
  }

  session.dernierAcces = maintenant;   // chaque requête repousse l'expiration par inactivité
  return session;
}

/** Ferme une session : son jeton ne vaut plus rien. */
export function fermerSession(jeton) {
  sessions.delete(jeton);
}
