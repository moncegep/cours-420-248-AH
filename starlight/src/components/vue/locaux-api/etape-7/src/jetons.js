import jwt from 'jsonwebtoken';
import { JWT_SECRET } from './config.js';

// Un jeton est valide une heure ; après, il faut se reconnecter.
const DUREE = '1h';

/** Crée un jeton signé qui désigne ce membre, et porte son nom et son rôle. */
export function creerJeton(membre) {
  const contenu = { sub: membre.matricule, nom: membre.nom, role: membre.role };
  return jwt.sign(contenu, JWT_SECRET, { expiresIn: DUREE });
}

/** Rend le contenu du jeton s'il est authentique et encore valide, sinon null. */
export function verifierJeton(jeton) {
  try {
    return jwt.verify(jeton, JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return null;   // signature invalide, jeton expiré ou illisible
  }
}
