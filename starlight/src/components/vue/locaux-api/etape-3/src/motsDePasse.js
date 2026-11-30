import bcrypt from 'bcryptjs';
import { trouverMembre } from './donnees/membres.js';
import { trouverCompte } from './donnees/comptes.js';

// Le coût du hachage : chaque unité de plus double le temps de calcul.
const COUT = 12;

/** Transforme un mot de passe en une empreinte qu'on peut conserver. */
export function hacher(motDePasse) {
  return bcrypt.hash(motDePasse, COUT);
}

/**
 * Vérifie un matricule et son mot de passe.
 * Rend le membre, ou null si quoi que ce soit ne concorde pas.
 */
export async function verifierIdentifiants(matricule, motDePasse) {
  const membre = trouverMembre(matricule);
  const compte = trouverCompte(matricule);
  if (!membre || !membre.actif || !compte || typeof motDePasse !== 'string') {
    return null;
  }

  // bcrypt hache le mot de passe reçu de la même façon, puis compare les empreintes.
  const correct = await bcrypt.compare(motDePasse, compte.motDePasseHache);
  return correct ? membre : null;
}
