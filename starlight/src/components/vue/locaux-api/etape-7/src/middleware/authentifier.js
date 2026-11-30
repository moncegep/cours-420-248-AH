import { verifierJeton } from '../jetons.js';

// Lit le jeton dans l'en-tête « Authorization: Bearer <jeton> », ou rend null.
function lireJeton(req) {
  const [type, jeton] = (req.get('Authorization') ?? '').split(' ');
  return type === 'Bearer' && jeton ? jeton : null;
}

/**
 * Middleware : laisse passer la requête seulement si elle porte un jeton valide.
 * La route qui suit trouve la personne connectée dans req.utilisateur.
 */
export function authentifier(req, res, next) {
  const jeton = lireJeton(req);
  const contenu = jeton ? verifierJeton(jeton) : null;

  if (!contenu) {
    return res.status(401).set('WWW-Authenticate', 'Bearer').json({ erreur: 'Connexion requise.' });
  }

  // Le jeton est signé : on peut croire ce qu'il contient, sans consulter le registre.
  req.utilisateur = { matricule: contenu.sub, nom: contenu.nom, role: contenu.role };
  next();   // tout va bien : la requête continue vers la route
}
