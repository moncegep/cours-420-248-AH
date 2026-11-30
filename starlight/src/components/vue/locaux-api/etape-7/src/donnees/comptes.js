// Les comptes : un mot de passe par membre inscrit, gardé sous forme hachée.
// Les mots de passe de démonstration sont dans LISEZMOI.md ; ils ne figurent nulle part ici.
// Karim Haddad (2261390) n'a pas encore de compte : il sert à essayer POST /api/comptes.

export const comptes = [
  { matricule: '2254871', motDePasseHache: '$2b$12$RPnAQ.KQfkb8Vniaalz5C.CapUtNuV/LfHS83cvUiFfc78w9Fpi.W' },
  { matricule: '0045120', motDePasseHache: '$2b$12$a3rwTe0KVs..Oa/TtazgruGxG2rltqtL3izkDj8L6AxwDaYdV43Y2' },
  { matricule: '0012877', motDePasseHache: '$2b$12$VUPF1CAuNwucrhMsQyhLc.yf.B3HJCKqspW25AYrcm4E3wyo5ljI6' },
];

/** Retrouve le compte d'un matricule, ou undefined. */
export function trouverCompte(matricule) {
  return comptes.find((c) => c.matricule === matricule);
}
