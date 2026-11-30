import { trouverSession } from '../sessions.js';
import { trouverMembre } from '../donnees/membres.js';

// Lit le jeton dans l'en-tête « Authorization: Bearer <jeton> », ou rend null.
function lireJeton(req) {
  const [type, jeton] = (req.get('Authorization') ?? '').split(' ');
  return type === 'Bearer' && jeton ? jeton : null;
}

/**
 * Middleware : laisse passer la requête seulement si elle porte un jeton valide.
 * La route qui suit trouve le membre connecté dans req.utilisateur.
 */
export function authentifier(req, res, next) {
  const jeton = lireJeton(req);
  const session = jeton ? trouverSession(jeton) : null;
  const membre = session ? trouverMembre(session.matricule) : null;

  if (!membre || !membre.actif) {
    return res.status(401).set('WWW-Authenticate', 'Bearer').json({ erreur: 'Connexion requise.' });
  }

  req.utilisateur = membre;
  req.jeton = jeton;
  next();   // tout va bien : la requête continue vers la route
}
